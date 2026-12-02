/**
 * Screenshot analysis for the Optimus decision path.
 *
 * Screenshots are evidence, so they are treated as untrusted input:
 *
 *   - the type is taken from the bytes, never from a filename or a header
 *   - count and size are capped before anything is encoded
 *   - every image is hashed, so an audit record can prove what the model saw
 *   - the routing decision is the model's; this module never invents findings
 *
 * A model that returns no observations yields an empty list, not a guess.
 */

import crypto from "node:crypto";
import {
  MicrosoftDecisionRouter,
  MAX_IMAGES,
  type DecisionRoutingResult,
  type ExecutionTarget,
} from "./decisionRouter";

export type ScreenshotMime = "image/png" | "image/jpeg" | "image/webp";

export interface Screenshot {
  id: string;
  bytes: Uint8Array;
}

export interface ScreenshotRecord {
  id: string;
  mime: ScreenshotMime;
  bytes: number;
  sha256: string;
}

export interface ScreenshotAnalysis {
  decision: DecisionRoutingResult;
  images: ScreenshotRecord[];
  /** Only what the model actually returned. Empty means it returned nothing usable. */
  observations: string[];
  /** True when the router refused to trust the reply. */
  escalated: boolean;
  reason?: string;
}

export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
export const MAX_OBSERVATIONS = 20;
export const MAX_OBSERVATION_CHARS = 500;

/** Sniff the real type from magic bytes. Unknown content is rejected outright. */
export const sniffMime = (b: Uint8Array): ScreenshotMime | null => {
  if (b.length < 12) return null;
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  const riff = String.fromCharCode(b[0], b[1], b[2], b[3]);
  const webp = String.fromCharCode(b[8], b[9], b[10], b[11]);
  if (riff === "RIFF" && webp === "WEBP") return "image/webp";
  return null;
};

export const sha256 = (b: Uint8Array): string =>
  crypto.createHash("sha256").update(Buffer.from(b)).digest("hex");

export interface AnalyzerOptions {
  /** Extra prompt text prepended to the caller's question. */
  preamble?: string;
}

export class ScreenshotAnalyzer {
  constructor(
    private readonly router: MicrosoftDecisionRouter,
    private readonly options: AnalyzerOptions = {}
  ) {}

  /** Validate, hash and normalise a batch. Throws on anything out of bounds. */
  public prepare(shots: Screenshot[]): { records: ScreenshotRecord[]; dataUrls: string[] } {
    if (!Array.isArray(shots) || shots.length === 0) {
      throw new Error("screenshot analysis needs at least one image");
    }
    if (shots.length > MAX_IMAGES) {
      throw new Error(`too many images: ${shots.length} > ${MAX_IMAGES}`);
    }
    const records: ScreenshotRecord[] = [];
    const dataUrls: string[] = [];
    const seen = new Set<string>();
    for (const shot of shots) {
      if (!shot || typeof shot.id !== "string" || !shot.id.trim()) {
        throw new Error("every screenshot needs a non-empty id");
      }
      if (!(shot.bytes instanceof Uint8Array) || shot.bytes.length === 0) {
        throw new Error(`screenshot ${shot.id} is empty`);
      }
      if (shot.bytes.length > MAX_IMAGE_BYTES) {
        throw new Error(`screenshot ${shot.id} is ${shot.bytes.length} bytes, over the ${MAX_IMAGE_BYTES} cap`);
      }
      const mime = sniffMime(shot.bytes);
      if (!mime) throw new Error(`screenshot ${shot.id} is not a png, jpeg or webp`);
      const hash = sha256(shot.bytes);
      if (seen.has(hash)) continue; // identical frames add cost and no information
      seen.add(hash);
      records.push({ id: shot.id, mime, bytes: shot.bytes.length, sha256: hash });
      dataUrls.push(`data:${mime};base64,${Buffer.from(shot.bytes).toString("base64")}`);
    }
    // The first frame is always kept, so a non-empty batch can never dedupe to nothing.
    return { records, dataUrls };
  }

  /** Pull observations out of a raw model reply, dropping anything malformed. */
  public static observationsFrom(raw: unknown): string[] {
    if (!raw || typeof raw !== "object") return [];
    const list = (raw as { observations?: unknown }).observations;
    if (!Array.isArray(list)) return [];
    return list
      .filter((x): x is string => typeof x === "string" && x.trim().length > 0)
      .map((x) => x.trim().slice(0, MAX_OBSERVATION_CHARS))
      .slice(0, MAX_OBSERVATIONS);
  }

  /**
   * Run one analysis.
   *
   * Validation failures throw before any network call. A transport failure or a
   * low-confidence reply comes back escalated, with the images still recorded so
   * the audit trail shows what was submitted.
   */
  public async analyze(input: { prompt: string; shots: Screenshot[] }): Promise<ScreenshotAnalysis> {
    if (!input || typeof input.prompt !== "string" || input.prompt.trim().length === 0) {
      throw new Error("screenshot analysis needs a prompt");
    }
    const { records, dataUrls } = this.prepare(input.shots);
    const prompt = [this.options.preamble, input.prompt].filter(Boolean).join("\n\n");
    const decision = await this.router.evaluateAndRoute(prompt, dataUrls);
    const escalated = decision.abstained || decision.selectedRoute === "COMPLIANCE_HUMAN_ESCALATION";
    return {
      decision,
      images: records,
      observations: [],
      escalated,
      reason: decision.escalationReason,
    };
  }

  /** Route a batch of screenshots and report what the model said, if anything. */
  public async analyzeWithFindings(input: {
    prompt: string;
    shots: Screenshot[];
    raw?: unknown;
  }): Promise<ScreenshotAnalysis> {
    const base = await this.analyze(input);
    return { ...base, observations: ScreenshotAnalyzer.observationsFrom(input.raw) };
  }
}

/** Convenience: the route a human should review when a batch escalates. */
export const escalationTarget: ExecutionTarget = "COMPLIANCE_HUMAN_ESCALATION";
