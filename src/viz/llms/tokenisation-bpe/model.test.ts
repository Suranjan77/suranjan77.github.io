import { describe, expect, it } from "vitest";
import { MAX_MERGES, pairCounts, SAMPLE_TEXTS, trainBpe, type SampleId } from "./model";

const PINNED_OBSERVATORY_MERGES: ReadonlyArray<readonly [[string, string], string, number]> = [
  [["w", "e"], "we", 4],
  [["l", "o"], "lo", 3],
  [["s", "t"], "st", 3],
  [["lo", "we"], "lowe", 2],
  [["n", "e"], "ne", 2],
  [["ne", "we"], "newe", 2],
  [["w", "i"], "wi", 2],
  [["wi", "d"], "wid", 2],
  [["wid", "e"], "wide", 2],
];

const PINNED_OBSERVATORY_COUNTS = [42, 38, 35, 32, 30, 28, 26, 24, 22, 20];

describe("tokenisation-bpe model", () => {
  it("pins the observatory trace across steps 0 to 16", () => {
    const trace = trainBpe(SAMPLE_TEXTS.observatory, MAX_MERGES);
    expect(trace.merges.length).toBe(PINNED_OBSERVATORY_MERGES.length);

    trace.merges.forEach((rule, i) => {
      const [pair, merged, count] = PINNED_OBSERVATORY_MERGES[i];
      expect(rule.pair).toEqual(pair);
      expect(rule.merged).toBe(merged);
      expect(rule.count).toBe(count);
    });

    for (let m = 0; m <= MAX_MERGES; m++) {
      const expectedLen = PINNED_OBSERVATORY_COUNTS[Math.min(m, PINNED_OBSERVATORY_COUNTS.length - 1)];
      expect(trace.tokensAt(m)).toHaveLength(expectedLen);
    }

    // At 7 merges cast: 24 sorts; at 9+ merges: 20 sorts (more than half of 42 shrunk).
    expect(trace.tokensAt(0)).toHaveLength(42);
    expect(trace.tokensAt(7)).toHaveLength(24);
    expect(trace.tokensAt(9)).toEqual([
      "lo", "w", " ", "lowe", "r", " ", "lowe", "st", " ",
      "newe", "r", " ", "newe", "st", " ", "wide", "r", " ", "wide", "st",
    ]);
    // Steps past the final merge clamp to the final token list.
    for (let m = 10; m <= MAX_MERGES; m++) {
      expect(trace.tokensAt(m)).toEqual(trace.tokensAt(9));
    }
  });

  it("ensures every merge rule has count >= 2 and never spans a space", () => {
    for (const id of Object.keys(SAMPLE_TEXTS) as SampleId[]) {
      const trace = trainBpe(SAMPLE_TEXTS[id], MAX_MERGES);
      for (const rule of trace.merges) {
        expect(rule.count).toBeGreaterThanOrEqual(2);
        expect(rule.pair[0]).not.toContain(" ");
        expect(rule.pair[1]).not.toContain(" ");
        expect(rule.merged).toBe(rule.pair[0] + rule.pair[1]);
      }
      // Token count strictly decreases on every merge step.
      for (let m = 0; m < trace.merges.length; m++) {
        expect(trace.tokensAt(m + 1).length).toBeLessThan(trace.tokensAt(m).length);
      }
    }
  });

  it("aligns the ledger's top pair with the exact next merge at every step", () => {
    for (const id of Object.keys(SAMPLE_TEXTS) as SampleId[]) {
      const trace = trainBpe(SAMPLE_TEXTS[id], MAX_MERGES);
      for (let m = 0; m < trace.merges.length; m++) {
        const ledger = pairCounts(trace.tokensAt(m));
        expect(ledger[0].pair).toEqual(trace.merges[m].pair);
        expect(ledger[0].count).toBe(trace.merges[m].count);
      }
      // After the last merge, no adjacent pair appears twice.
      const finalLedger = pairCounts(trace.tokensAt(trace.merges.length));
      for (const entry of finalLedger) {
        expect(entry.count).toBeLessThan(2);
      }
    }
  });

  it("shows that the numbers text merges badly and leaves digits short", () => {
    const trace = trainBpe(SAMPLE_TEXTS.numbers, MAX_MERGES);
    expect(trace.merges).toEqual([
      { pair: ["9", "9"], merged: "99", count: 5 },
      { pair: ["99", "99"], merged: "9999", count: 2 },
    ]);
    const finalTokens = trace.tokensAt(MAX_MERGES);
    expect(finalTokens).toEqual([
      "1", "0", "2", "4", " ", "+", " ", "2", "0", "4", "8", " ",
      "=", " ", "3", "0", "7", "2", " ", "a", "n", "d", " ", "9999", "99",
    ]);
  });

  it("trains the neural sample monotonically and joins subword stems", () => {
    const trace = trainBpe(SAMPLE_TEXTS.neural, MAX_MERGES);
    expect(trace.merges.length).toBe(10);
    expect(trace.tokensAt(0)).toHaveLength(44);
    expect(trace.tokensAt(10)).toHaveLength(23);
    expect(trace.tokensAt(10)).toContain("tokenis");
    expect(trace.tokensAt(10)).toContain("ion");
  });
});
