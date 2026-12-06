import { describe, expect, it } from "vitest";
import { meanCrossEntropy, nextTokenProbs, scalingLoss } from "./model";

describe("next-token-training model", () => {
  it("reduces cross-entropy during training and follows a monotone scaling law", () => {
    expect(meanCrossEntropy(nextTokenProbs(1))).toBeLessThan(meanCrossEntropy(nextTokenProbs(0)));
    expect(scalingLoss(24)).toBeLessThan(scalingLoss(19));
  });
});
