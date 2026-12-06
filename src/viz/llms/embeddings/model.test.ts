import { describe, expect, it } from "vitest";
import { analogy, cosineSim, VOCAB } from "./model";

describe("embeddings model", () => {
  it("solves king - man + woman = queen and paris - france + japan = tokyo", () => {
    expect(analogy("king", "man", "woman").best).toBe("queen");
    expect(analogy("paris", "france", "japan").best).toBe("tokyo");
    expect(cosineSim(VOCAB[0].v, VOCAB[0].v)).toBeCloseTo(1, 6);
  });
});
