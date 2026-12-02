import {
  DecisionClient,
  RateLimiter,
  backoffMs,
  redact,
  MAX_REQUESTS_PER_SECOND,
} from "../src/optimus/decisionClient";
import {
  ScreenshotAnalyzer,
  sniffMime,
  sha256,
  MAX_IMAGE_BYTES,
  MAX_OBSERVATIONS,
} from "../src/optimus/screenshotAnalysis";
import { MicrosoftDecisionRouter, EXECUTION_TARGETS } from "../src/optimus/decisionRouter";

const PNG = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
]);
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
const WEBP = new Uint8Array([
  0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x20,
]);
const GIF = new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0, 0, 0, 0, 0, 0]);

const jsonRes = (body: unknown, status = 200) =>
  ({ ok: status >= 200 && status < 300, status, json: async () => body }) as unknown as Response;

describe("rate limiter", () => {
  it("refuses a ceiling above the runbook maximum", () => {
    expect(() => new RateLimiter(MAX_REQUESTS_PER_SECOND + 1)).toThrow();
    expect(() => new RateLimiter(0)).toThrow();
    expect(() => new RateLimiter(-1)).toThrow();
  });

  it("enforces the minimum interval between starts", () => {
    let t = 1000;
    const limiter = new RateLimiter(2, () => t);
    limiter.mark();
    expect(limiter.waitFor()).toBe(500);
    t += 200;
    expect(limiter.waitFor()).toBe(300);
    t += 300;
    expect(limiter.waitFor()).toBe(0);
  });
});

describe("backoff", () => {
  it("grows exponentially and stays bounded by its jitter band", () => {
    expect(backoffMs(0, () => 0)).toBe(250);
    expect(backoffMs(1, () => 0)).toBe(500);
    expect(backoffMs(2, () => 0)).toBe(1000);
    expect(backoffMs(0, () => 1)).toBe(350);
    expect(backoffMs(1, () => 1)).toBe(700);
  });
});

describe("redaction", () => {
  it("strips keys, bearer tokens and long hex", () => {
    const out = redact("failed sk_live_abcdef123456 with Bearer abc.def.ghi and a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6");
    expect(out).not.toContain("sk_live_abcdef123456");
    expect(out).not.toContain("abc.def.ghi");
    expect(out).not.toContain("a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6");
  });
});

describe("decision client", () => {
  const base = { model: "microsoft/microsoft-decision-1.1", prompt: "route this", images: [], choices: EXECUTION_TARGETS };
  const okBody = { choice: "OPTIMUS_DOER_API", probabilities: { OPTIMUS_DOER_API: 0.9 }, risk: 0.1 };

  it("refuses to construct without a key", () => {
    expect(() => new DecisionClient({ apiKey: "" })).toThrow();
    expect(() => new DecisionClient({ apiKey: "short" })).toThrow();
  });

  it("returns the raw body on success", async () => {
    const calls: number[] = [];
    const client = new DecisionClient({
      apiKey: "test-key-123456",
      fetchImpl: (async () => { calls.push(Date.now()); return jsonRes(okBody); }) as unknown as typeof fetch,
      sleep: async () => {},
    });
    const raw = await client.transport()(base);
    expect(raw.choice).toBe("OPTIMUS_DOER_API");
    expect(calls.length).toBe(1);
  });

  it("retries 429 then succeeds", async () => {
    let n = 0;
    const client = new DecisionClient({
      apiKey: "test-key-123456",
      fetchImpl: (async () => {
        n++;
        return n === 1 ? jsonRes({}, 429) : jsonRes(okBody);
      }) as unknown as typeof fetch,
      sleep: async () => {},
    });
    const raw = await client.transport()(base);
    expect(n).toBe(2);
    expect(raw.choice).toBe("OPTIMUS_DOER_API");
  });

  it("gives up after the retry budget instead of looping", async () => {
    let n = 0;
    const events: string[] = [];
    const client = new DecisionClient({
      apiKey: "test-key-123456",
      maxRetries: 2,
      fetchImpl: (async () => { n++; return jsonRes({}, 503); }) as unknown as typeof fetch,
      sleep: async () => {},
      onEvent: (e) => events.push(e.outcome),
    });
    await expect(client.transport()(base)).rejects.toThrow(/DECISION_EXHAUSTED/);
    expect(n).toBe(3);
    expect(events.filter((e) => e === "fail").length).toBe(1);
  });

  it("does not retry a 400", async () => {
    let n = 0;
    const client = new DecisionClient({
      apiKey: "test-key-123456",
      fetchImpl: (async () => { n++; return jsonRes({}, 400); }) as unknown as typeof fetch,
      sleep: async () => {},
    });
    await expect(client.transport()(base)).rejects.toThrow(/DECISION_FAILED/);
    expect(n).toBe(1);
  });

  it("times out a hung socket and retries", async () => {
    let n = 0;
    const client = new DecisionClient({
      apiKey: "test-key-123456",
      timeoutMs: 30,
      maxRetries: 1,
      fetchImpl: ((_u: string, init: RequestInit) => {
        n++;
        return new Promise((_resolve, reject) => {
          init.signal?.addEventListener("abort", () => {
            const err = new Error("aborted");
            err.name = "AbortError";
            reject(err);
          });
        });
      }) as unknown as typeof fetch,
      sleep: async () => {},
    });
    await expect(client.transport()(base)).rejects.toThrow(/DECISION_EXHAUSTED/);
    expect(n).toBe(2);
  });

  it("rejects a non-object body", async () => {
    const client = new DecisionClient({
      apiKey: "test-key-123456",
      fetchImpl: (async () => jsonRes([1, 2, 3])) as unknown as typeof fetch,
      sleep: async () => {},
    });
    await expect(client.transport()(base)).rejects.toThrow(/DECISION_FAILED/);
  });

  it("never puts the key in an event", async () => {
    const events: string[] = [];
    const client = new DecisionClient({
      apiKey: "sk_live_shouldnotleak123456",
      fetchImpl: (async () => jsonRes({}, 400)) as unknown as typeof fetch,
      sleep: async () => {},
      onEvent: (e) => events.push(JSON.stringify(e)),
    });
    await expect(client.transport()(base)).rejects.toThrow();
    expect(events.join(" ")).not.toContain("shouldnotleak");
  });
});

describe("router over the live client", () => {
  it("escalates when the client exhausts its retries", async () => {
    const client = new DecisionClient({
      apiKey: "test-key-123456",
      maxRetries: 1,
      fetchImpl: (async () => jsonRes({}, 502)) as unknown as typeof fetch,
      sleep: async () => {},
    });
    const router = new MicrosoftDecisionRouter(client.transport(), () => 0);
    const out = await router.evaluateAndRoute("do something risky");
    expect(out.selectedRoute).toBe("COMPLIANCE_HUMAN_ESCALATION");
    expect(out.abstained).toBe(true);
    expect(out.escalationReason).toMatch(/transport failure/);
  });

  it("routes through when confidence and risk are acceptable", async () => {
    const client = new DecisionClient({
      apiKey: "test-key-123456",
      fetchImpl: (async () => jsonRes({ choice: "SKILL_FRESH_IDEAS", probabilities: { SKILL_FRESH_IDEAS: 0.88 }, risk: 0.05 })) as unknown as typeof fetch,
      sleep: async () => {},
    });
    const router = new MicrosoftDecisionRouter(client.transport(), () => 0);
    const out = await router.evaluateAndRoute("brainstorm");
    expect(out.selectedRoute).toBe("SKILL_FRESH_IDEAS");
    expect(out.abstained).toBe(false);
  });
});

describe("screenshot types", () => {
  it("sniffs real formats from bytes", () => {
    expect(sniffMime(PNG)).toBe("image/png");
    expect(sniffMime(JPEG)).toBe("image/jpeg");
    expect(sniffMime(WEBP)).toBe("image/webp");
  });

  it("rejects anything that is not an image, including gif and short buffers", () => {
    expect(sniffMime(GIF)).toBeNull();
    expect(sniffMime(new Uint8Array([1, 2, 3]))).toBeNull();
  });

  it("hashes deterministically", () => {
    expect(sha256(PNG)).toBe(sha256(PNG));
    expect(sha256(PNG)).not.toBe(sha256(JPEG));
    expect(sha256(PNG)).toHaveLength(64);
  });
});

describe("screenshot analyzer", () => {
  const routerStub = (route: string, confidence: number) =>
    new MicrosoftDecisionRouter(
      async () => ({ choice: route, probabilities: { [route]: confidence }, risk: 0.05 }),
      () => 0
    );

  it("rejects an empty batch and an empty prompt", async () => {
    const a = new ScreenshotAnalyzer(routerStub("SKILL_FRESH_IDEAS", 0.9));
    await expect(a.analyze({ prompt: "look", shots: [] })).rejects.toThrow(/at least one image/);
    await expect(a.analyze({ prompt: "   ", shots: [{ id: "a", bytes: PNG }] })).rejects.toThrow(/needs a prompt/);
  });

  it("rejects non-image bytes even with an image id", () => {
    const a = new ScreenshotAnalyzer(routerStub("SKILL_FRESH_IDEAS", 0.9));
    expect(() => a.prepare([{ id: "a", bytes: GIF }])).toThrow(/not a png, jpeg or webp/);
  });

  it("enforces the per-image size cap", () => {
    const a = new ScreenshotAnalyzer(routerStub("SKILL_FRESH_IDEAS", 0.9));
    const big = new Uint8Array(MAX_IMAGE_BYTES + 1);
    big.set(PNG);
    expect(() => a.prepare([{ id: "big", bytes: big }])).toThrow(/over the/);
  });

  it("enforces the image count cap", () => {
    const a = new ScreenshotAnalyzer(routerStub("SKILL_FRESH_IDEAS", 0.9));
    const shots = Array.from({ length: 9 }, (_, i) => ({
      id: `s${i}`,
      bytes: new Uint8Array([...PNG, i]),
    }));
    expect(() => a.prepare(shots)).toThrow(/too many images/);
  });

  it("drops duplicate frames but keeps distinct ones", () => {
    const a = new ScreenshotAnalyzer(routerStub("SKILL_FRESH_IDEAS", 0.9));
    const { records } = a.prepare([
      { id: "a", bytes: PNG },
      { id: "b", bytes: PNG },
      { id: "c", bytes: new Uint8Array([...PNG, 7]) },
    ]);
    expect(records.map((r) => r.id)).toEqual(["a", "c"]);
  });

  it("collapses an all-duplicate batch to a single frame", () => {
    const a = new ScreenshotAnalyzer(routerStub("SKILL_FRESH_IDEAS", 0.9));
    const { records } = a.prepare([{ id: "a", bytes: PNG }, { id: "b", bytes: PNG }]);
    expect(records).toHaveLength(1);
    expect(records[0].id).toBe("a");
  });

  it("returns the route with an audit record per image", async () => {
    const a = new ScreenshotAnalyzer(routerStub("SKILL_PREP_MEETINGS", 0.91));
    const out = await a.analyze({ prompt: "what is on screen", shots: [{ id: "s1", bytes: PNG }] });
    expect(out.decision.selectedRoute).toBe("SKILL_PREP_MEETINGS");
    expect(out.escalated).toBe(false);
    expect(out.images[0].sha256).toBe(sha256(PNG));
    expect(out.images[0].mime).toBe("image/png");
  });

  it("escalates low-confidence analysis rather than guessing", async () => {
    const a = new ScreenshotAnalyzer(routerStub("SKILL_FRESH_IDEAS", 0.4));
    const out = await a.analyze({ prompt: "unclear", shots: [{ id: "s1", bytes: PNG }] });
    expect(out.escalated).toBe(true);
    expect(out.decision.selectedRoute).toBe("COMPLIANCE_HUMAN_ESCALATION");
    expect(out.images).toHaveLength(1);
  });

  it("returns no observations when the model returns none", async () => {
    const a = new ScreenshotAnalyzer(routerStub("SKILL_FRESH_IDEAS", 0.9));
    const out = await a.analyzeWithFindings({ prompt: "x", shots: [{ id: "s", bytes: PNG }] });
    expect(out.observations).toEqual([]);
  });

  it("keeps only well-formed observations and caps them", () => {
    const many = Array.from({ length: 40 }, (_, i) => `observation ${i}`);
    const kept = ScreenshotAnalyzer.observationsFrom({ observations: [1, null, "", ...many, "x".repeat(900)] });
    expect(kept.length).toBe(MAX_OBSERVATIONS);
    expect(kept.every((o) => typeof o === "string" && o.length <= 500)).toBe(true);
    expect(ScreenshotAnalyzer.observationsFrom({})).toEqual([]);
    expect(ScreenshotAnalyzer.observationsFrom(null)).toEqual([]);
  });
});
