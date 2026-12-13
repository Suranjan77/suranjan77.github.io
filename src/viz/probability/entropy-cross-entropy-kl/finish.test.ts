import { describe, expect, it } from "vitest";
import { isPlateLesson } from "@/viz/plate-lessons";
import { crossEntropy, CROPS, entropy, FLOOR, kl, perplexity, setProbability, surprisal } from "./model";
import { checkMet, type Seen } from "./checks";

const U = [0.2, 0.2, 0.2, 0.2, 0.2];      // level grain: five equal sacks
const P = [0.45, 0.25, 0.2, 0.07, 0.03];  // today's truth row — the story starts here
const Q50 = [0.5, 0.2, 0.15, 0.1, 0.05];  // the lopsided belief row

describe("entropy-cross-entropy-kl finish", () => {
  it("the lesson stands as a plate", () => {
    expect(isPlateLesson("entropy-cross-entropy-kl")).toBe(true);
  });

  it("the folder hangs together: the model and the four gates all answer", () => {
    expect(typeof surprisal).toBe("function");
    expect(typeof entropy).toBe("function");
    expect(typeof crossEntropy).toBe("function");
    expect(typeof kl).toBe("function");
    expect(typeof perplexity).toBe("function");
    expect(typeof setProbability).toBe("function");
    expect(typeof checkMet).toBe("function");
    expect(CROPS).toEqual(["wheat", "barley", "oats", "rye", "beans"]);
    expect(FLOOR).toBe(0.001);
  });

  it("the design's numbers hold end to end", () => {
    // The level slat: five equal sacks cost log₂ 5 — step two's reading.
    expect(entropy(U)).toBeCloseTo(Math.log2(5), 12);
    // The brim: wheat hauled to the top of its band, exactly 1 − 4·FLOOR, and the slat
    // reads ≈ zero within the 0.05 slack.
    const brimmed = setProbability(U, 0, 1);
    expect(brimmed[0]).toBe(0.996);
    expect(entropy(brimmed)).toBeLessThan(0.05);
    // The pour: the truth lands in the belief whole and the gap shuts to zero —
    // H(p, p) is H(p), to a double's breath.
    expect(kl(P, P)).toBe(0);
    expect(crossEntropy(P, P)).toBeCloseTo(entropy(P), 12);
    // Step four's collapse: at brim-full truth the paid slat reads one slate's number
    // within a tenth of a bit — the printer's 0.0087 corner with a lopsided q — and the
    // gate answers true from state alone, no seen flag to raise.
    expect(crossEntropy(brimmed, Q50) - surprisal(Q50)[0]).toBeCloseTo(0.0087, 3);
    const none: Seen = { qMoved: false, poured: false, pNudged: false, pLevel: false, pCertain: false };
    expect(checkMet({ step: 3, controls: { p: brimmed, q: Q50 }, seen: none })).toBe(true);
  });
});
