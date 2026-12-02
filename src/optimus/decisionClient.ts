/**
 * Live transport for Decision-1.1.
 *
 * The router decides *what to do* with an answer. This decides *how to get one*
 * without melting the upstream or lying about failures:
 *
 *   - a token bucket keeps the call rate at or under a configured ceiling
 *   - 429, 502, 503, 504 and network failures retry with jittered backoff
 *   - every attempt has a hard timeout, so a hung socket cannot stall a build
 *   - a reply that is not the declared shape is rejected, never coerced
 *   - secrets are redacted from anything that reaches an audit sink
 *
 * Fails closed: when retries run out it throws, and the router turns that into
 * COMPLIANCE_HUMAN_ESCALATION. It never invents a route to keep a pipeline moving.
 */

import type { DecisionTransport, RawDecision, ExecutionTarget } from "./decisionRouter";

export interface DecisionClientEvent {
  at: string;
  attempt: number;
  outcome: "ok" | "retry" | "fail" | "throttled";
  status?: number;
  detail?: string;
  latencyMs: number;
}

export interface DecisionClientOptions {
  apiKey: string;
  endpoint?: string;
  model?: string;
  timeoutMs?: number;
  maxRetries?: number;
  requestsPerSecond?: number;
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
  random?: () => number;
  onEvent?: (event: DecisionClientEvent) => void;
}

export const DEFAULT_ENDPOINT = "https://openrouter.ai/api/v1/decisions";
export const DEFAULT_MODEL = "microsoft/microsoft-decision-1.1";
/** The runbook ceiling. Anything faster needs an explicit, recorded override. */
export const MAX_REQUESTS_PER_SECOND = 2;

const RETRYABLE_STATUS = new Set([408, 425, 429, 500, 502, 503, 504]);

/** Redact anything that looks like a credential before it reaches a log. */
export const redact = (text: string): string =>
  text
    .replace(/\b(sk|pk|ghp|gho|github_pat)_[A-Za-z0-9_\-]{8,}/g, "[redacted-key]")
    .replace(/\bBearer\s+[A-Za-z0-9._\-]{8,}/gi, "Bearer [redacted]")
    .replace(/\b[A-Fa-f0-9]{32,}\b/g, "[redacted-hex]");

/**
 * Token bucket with a strict minimum interval.
 *
 * Simpler than a true bucket and easier to prove: it guarantees no two calls
 * start closer together than 1000/rps milliseconds, which is the property the
 * runbook actually cares about.
 */
export class RateLimiter {
  private nextAllowed = 0;
  private readonly intervalMs: number;

  constructor(requestsPerSecond: number, private readonly now: () => number = () => Date.now()) {
    if (!(requestsPerSecond > 0) || requestsPerSecond > MAX_REQUESTS_PER_SECOND) {
      throw new Error(
        `requestsPerSecond must be > 0 and <= ${MAX_REQUESTS_PER_SECOND}; got ${requestsPerSecond}`
      );
    }
    this.intervalMs = 1000 / requestsPerSecond;
  }

  /** Milliseconds the caller must wait before its next attempt may start. */
  waitFor(): number {
    const t = this.now();
    return Math.max(0, this.nextAllowed - t);
  }

  mark(): void {
    this.nextAllowed = this.now() + this.intervalMs;
  }
}

/** Backoff for attempt n: 250ms, 500ms, 1000ms... with up to 40% jitter. */
export const backoffMs = (attempt: number, random: () => number = Math.random): number => {
  const base = 250 * Math.pow(2, Math.max(0, attempt));
  return Math.round(base + base * 0.4 * random());
};

const isRawDecision = (v: unknown): v is RawDecision =>
  typeof v === "object" && v !== null && !Array.isArray(v);

export class DecisionClient {
  private readonly endpoint: string;
  private readonly model: string;
  private readonly timeoutMs: number;
  private readonly maxRetries: number;
  private readonly fetchImpl: typeof fetch;
  private readonly sleep: (ms: number) => Promise<void>;
  private readonly now: () => number;
  private readonly random: () => number;
  private readonly limiter: RateLimiter;
  private readonly onEvent?: (event: DecisionClientEvent) => void;

  constructor(private readonly options: DecisionClientOptions) {
    if (!options.apiKey || options.apiKey.trim().length < 8) {
      throw new Error("DecisionClient needs a non-empty apiKey; refusing to call upstream anonymously");
    }
    this.endpoint = options.endpoint ?? DEFAULT_ENDPOINT;
    this.model = options.model ?? DEFAULT_MODEL;
    this.timeoutMs = options.timeoutMs ?? 20_000;
    this.maxRetries = options.maxRetries ?? 3;
    this.fetchImpl = options.fetchImpl ?? fetch;
    this.sleep = options.sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
    this.now = options.now ?? (() => Date.now());
    this.random = options.random ?? Math.random;
    this.onEvent = options.onEvent;
    this.limiter = new RateLimiter(options.requestsPerSecond ?? MAX_REQUESTS_PER_SECOND, this.now);
  }

  private emit(event: Omit<DecisionClientEvent, "at">): void {
    this.onEvent?.({ at: new Date(this.now()).toISOString(), ...event });
  }

  /** One attempt, with a hard timeout. Throws on anything that is not a JSON object. */
  private async attempt(req: {
    prompt: string;
    images: string[];
    choices: readonly ExecutionTarget[];
  }): Promise<{ raw: RawDecision; status: number; latencyMs: number }> {
    const wait = this.limiter.waitFor();
    if (wait > 0) await this.sleep(wait);
    this.limiter.mark();

    const started = this.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const res = await this.fetchImpl(this.endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.options.apiKey}`,
          "Content-Type": "application/json",
          "X-Zero-Data-Retention": "true",
        },
        body: JSON.stringify({
          model: this.model,
          state: { prompt: req.prompt, images: req.images },
          questions: [{ id: "route", type: "choice", options: req.choices }],
        }),
        signal: controller.signal,
      });
      const latencyMs = this.now() - started;
      if (!res.ok) {
        const err = new Error(`DECISION_HTTP_${res.status}`) as Error & { status?: number };
        err.status = res.status;
        throw err;
      }
      const body: unknown = await res.json();
      if (!isRawDecision(body)) {
        // A 200 that is not a decision object is a contract violation, not a blip.
        const bad = new Error("DECISION_MALFORMED_BODY") as Error & { nonRetryable?: boolean };
        bad.nonRetryable = true;
        throw bad;
      }
      return { raw: body, status: res.status, latencyMs };
    } finally {
      clearTimeout(timer);
    }
  }

  /** Transport for MicrosoftDecisionRouter. Retries, then throws. */
  public transport(): DecisionTransport {
    return async (req) => {
      let lastDetail = "unknown failure";
      for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
        const started = this.now();
        try {
          const { raw, status, latencyMs } = await this.attempt(req);
          this.emit({ attempt, outcome: "ok", status, latencyMs });
          return raw;
        } catch (e) {
          const err = e as Error & { status?: number; nonRetryable?: boolean };
          const status = err.status;
          const aborted = err.name === "AbortError";
          const retryable =
            !err.nonRetryable && (aborted || status === undefined || RETRYABLE_STATUS.has(status));
          lastDetail = aborted ? `timeout after ${this.timeoutMs}ms` : err.message;

          if (!retryable) {
            this.emit({ attempt, outcome: "fail", status, detail: redact(lastDetail), latencyMs: this.now() - started });
            throw new Error(`DECISION_FAILED: ${redact(lastDetail)}`);
          }
          if (attempt === this.maxRetries) {
            this.emit({ attempt, outcome: "fail", status, detail: redact(lastDetail), latencyMs: this.now() - started });
            throw new Error(`DECISION_EXHAUSTED after ${attempt + 1} attempts: ${redact(lastDetail)}`);
          }
          const delay = backoffMs(attempt, this.random);
          this.emit({
            attempt,
            outcome: status === 429 ? "throttled" : "retry",
            status,
            detail: redact(`${lastDetail}; retrying in ${delay}ms`),
            latencyMs: this.now() - started,
          });
          await this.sleep(delay);
        }
      }
      throw new Error(`DECISION_EXHAUSTED: ${redact(lastDetail)}`);
    };
  }

  /** Cheap reachability probe. Never throws; returns the reason instead. */
  public async healthCheck(): Promise<{ ok: boolean; status?: number; detail?: string }> {
    try {
      const res = await this.fetchImpl(this.endpoint, {
        method: "OPTIONS",
        headers: { Authorization: `Bearer ${this.options.apiKey}` },
      });
      return { ok: res.ok, status: res.status };
    } catch (e) {
      return { ok: false, detail: redact((e as Error).message) };
    }
  }
}
