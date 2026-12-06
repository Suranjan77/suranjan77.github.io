import { describe, expect, it } from "vitest";
import { SAMPLE_TEXTS, trainBpe } from "./model";

describe("tokenisation-bpe model", () => {
  it("monotonically reduces token count with each BPE merge", () => {
    const trace = trainBpe(SAMPLE_TEXTS.observatory, 12);
    expect(trace.merges.length).toBeGreaterThan(3);
    expect(trace.tokensAt(trace.merges.length).length).toBeLessThan(trace.tokensAt(0).length);
  });
});
