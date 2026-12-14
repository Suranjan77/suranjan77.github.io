import { crossEntropy, entropy, kl, surprisal } from "./model";

export function dividedModel(left: number, right: number, binary: boolean) {
  const a = Math.min(left, right);
  return binary ? [left / 300, (300 - left) / 300] : [a / 300, (right - a) / 300, (300 - right) / 300];
}

export function compareModels(p: readonly number[], q: readonly number[]) {
  const heights = surprisal(q);
  const reference = surprisal(p);
  const terms = p.map((mass, i) => mass ? mass * (heights[i] - reference[i]) : 0);
  return { heights, reference, terms, entropy: entropy(p), total: crossEntropy(p, q), kl: kl(p, q) };
}
