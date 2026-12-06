import { describe, expect, it } from "vitest";
import { makeBlobs } from "../shared/data";
import { forestProbs, predictForest, trainForest } from "./model";

describe("random-forests model", () => {
  it("produces probabilities summing to 1 and classifies blobs accurately", () => {
    const pts = makeBlobs(1, 14, 0.65);
    const forest = trainForest(pts, 12, 5, 7);
    const probs = forestProbs(forest, -1.1, 0.9);
    expect(probs.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 6);
    const acc = pts.filter((p) => predictForest(forest, p.x, p.y) === p.c).length / pts.length;
    expect(acc).toBeGreaterThan(0.8);
  });
});
