export type Features = readonly [number, number, number];

export function norm(features: Features) {
  const mean = (features[0] + features[1] + features[2]) / 3;
  const centered = features.map((x) => x - mean) as unknown as Features;
  const variance = centered.reduce((acc, x) => acc + x * x, 0) / 3;
  const values = centered.map((x) => x / Math.sqrt(variance + 1e-5)) as unknown as Features;
  return { mean, variance, centered, values };
}

export function compareBlocks(x: Features, gain: number) {
  const diagonal = [1, -0.5, 0.75];
  const branch = (input: Features) => input.map((v, i) => v * gain * diagonal[i]);
  const initial = norm(x);
  const preBranch = branch(initial.values);
  const postBranch = branch(x);
  const preSum = x.map((v, i) => v + preBranch[i]) as unknown as Features;
  const postSum = x.map((v, i) => v + postBranch[i]) as unknown as Features;
  const joined = norm(postSum);
  return {
    pre: { stats: initial, normInput: x, branch: preBranch, sum: preSum, output: preSum },
    post: { stats: joined, normInput: postSum, branch: postBranch, sum: postSum, output: joined.values },
  };
}
