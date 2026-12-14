import { describe, expect, it } from "vitest";
import { checkMet, START } from "./checks";
import { MAX_MERGES, pairCounts, SAMPLE_TEXTS, trainBpe } from "./model";
import { countBarMetrics } from "./draw-count-bar";
import { layoutGalley } from "./draw-galley";
import { layoutLedgerRows, statusAnnouncement } from "./draw-ledger";
import { LAYOUT } from "./Scene";

describe("tokenisation-bpe finish", () => {
  it("connects model, ledger, galley, count bar and step checks end to end", () => {
    const trace = trainBpe(SAMPLE_TEXTS.observatory, MAX_MERGES);
    expect(START).toHaveLength(4);

    // Step 1 arrival: 0 merges, 42 loose sorts, full count bar, unmet until inspected.
    const rawTokens = trace.tokensAt(0);
    expect(rawTokens).toHaveLength(42);
    expect(countBarMetrics(rawTokens.length, 42, LAYOUT.countBar).ratio).toBe(1);
    expect(layoutGalley(rawTokens, 42, LAYOUT.galley).every((b) => !b.isLigature)).toBe(true);
    expect(checkMet({ step: 0, controls: START[0], settled: true, seen: { touched: false, maxMerges: 0 } })).toBe(false);
    expect(checkMet({ step: 0, controls: START[0], settled: true, seen: { touched: true, maxMerges: 0 } })).toBe(true);

    // Step 2: pulling to 7 merges casts 7 ligatures, shrinks to 24 sorts, and stains the next pair.
    const mergedTokens = trace.tokensAt(7);
    expect(mergedTokens).toHaveLength(24);
    const topPair = pairCounts(mergedTokens)[0];
    expect(topPair).toEqual({ pair: ["wi", "d"], count: 2 });
    const rows = layoutLedgerRows(pairCounts(mergedTokens), LAYOUT.ledger);
    expect(rows[0].stained).toBe(true);
    expect(statusAnnouncement(7, mergedTokens.length, topPair)).toBe(
      "7 merges cast; 24 sorts; the next pair is 'wid' with 2 counts; the ledger's top line is stained",
    );
    expect(
      checkMet({ step: 1, controls: { merges: 7, sample: "observatory" }, settled: true, seen: { touched: true, maxMerges: 7 } }),
    ).toBe(true);
  });
});
