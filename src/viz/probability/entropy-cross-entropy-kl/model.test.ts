import { describe, expect, it } from "vitest";
import { createRng } from "@/viz/kit/math/rng";
import { crossEntropy, entropy, FLOOR, kl, normalise, oneHot, perplexity, setProbability, surprisal } from "./model";

const randomDist = (rng: ReturnType<typeof createRng>, n = 5) => normalise(Array.from({ length: n }, () => rng.next() + 0.01));

describe("entropy, cross-entropy and KL", () => {
  it("gives log₂ n bits for a uniform distribution and zero for a certain one", () => {
    expect(entropy(normalise([1, 1, 1, 1, 1]))).toBeCloseTo(Math.log2(5), 12);
    expect(entropy(normalise([1, 1, 1, 1]))).toBeCloseTo(2, 12);
    expect(entropy(oneHot(2))).toBe(0);
  });

  it("splits cross-entropy into entropy plus KL", () => {
    const rng = createRng(4);
    for (let k = 0; k < 50; k++) {
      const p = randomDist(rng);
      const q = randomDist(rng);
      expect(crossEntropy(p, q)).toBeCloseTo(entropy(p) + kl(p, q), 10);
    }
  });

  it("never lets KL go negative, and makes it zero only when q = p (Gibbs' inequality)", () => {
    const rng = createRng(8);
    for (let k = 0; k < 200; k++) expect(kl(randomDist(rng), randomDist(rng))).toBeGreaterThanOrEqual(0);
    const p = randomDist(rng);
    expect(kl(p, p)).toBeCloseTo(0, 12);
  });

  it("is not symmetric", () => {
    const p = [0.8, 0.1, 0.05, 0.03, 0.02];
    const q = [0.2, 0.2, 0.2, 0.2, 0.2];
    expect(kl(p, q)).not.toBeCloseTo(kl(q, p), 3);
  });

  it("reduces to the classification loss when p is one-hot", () => {
    const q = [0.6, 0.2, 0.1, 0.07, 0.03];
    expect(crossEntropy(oneHot(0), q)).toBeCloseTo(-Math.log2(0.6), 12);
    expect(crossEntropy(oneHot(0), q)).toBeCloseTo(surprisal(q)[0], 12);
    expect(perplexity(oneHot(0), q)).toBeCloseTo(1 / 0.6, 12);
  });

  it("gives a perplexity of n for a uniform guess at a uniform truth", () => {
    const u = normalise([1, 1, 1, 1, 1]);
    expect(perplexity(u, u)).toBeCloseTo(5, 10);
  });

  it("sets one probability and keeps the rest in proportion", () => {
    const q = setProbability([0.4, 0.3, 0.2, 0.1], 0, 0.7);
    expect(q[0]).toBeCloseTo(0.7, 12);
    expect(q.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
    expect(q[1] / q[2]).toBeCloseTo(1.5, 12);
    const floored = setProbability([0.25, 0.25, 0.25, 0.25], 1, 1, FLOOR);
    expect(Math.min(...floored)).toBeGreaterThanOrEqual(FLOOR * 0.99);
  });
});
