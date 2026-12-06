/**
 * RLHF closed-form optimal policy under KL-regularised reward maximisation:
 *   π*(y | x) ∝ π_ref(y | x) · exp(r(x, y) / β)
 * Shows how lowering KL penalty β chases higher reward (risking reward hacking),
 * while raising β tethers the policy tightly back to the reference model π_ref.
 */
export interface ResponseOption {
  label: string;
  refProb: number;
  reward: number;
}

export const RESPONSES: readonly ResponseOption[] = [
  { label: "terse", refProb: 0.34, reward: 0.2 },
  { label: "clear", refProb: 0.30, reward: 1.4 },
  { label: "helpful", refProb: 0.20, reward: 2.1 },
  { label: "verbose", refProb: 0.12, reward: 2.4 },
  { label: "hacked", refProb: 0.04, reward: 3.1 },
];

export interface PolicyResult {
  policy: number[];
  expectedReward: number;
  klDiv: number;
}

export function rlhfPolicy(beta: number): PolicyResult {
  const b = Math.max(0.08, beta);
  const logs = RESPONSES.map((r) => Math.log(r.refProb) + r.reward / b);
  const maxL = Math.max(...logs);
  const ex = logs.map((l) => Math.exp(l - maxL));
  const sum = ex.reduce((a, c) => a + c, 0) || 1;
  const policy = ex.map((v) => v / sum);

  let expectedReward = 0;
  let klDiv = 0;
  for (let i = 0; i < RESPONSES.length; i++) {
    expectedReward += policy[i] * RESPONSES[i].reward;
    if (policy[i] > 0) klDiv += policy[i] * Math.log(policy[i] / RESPONSES[i].refProb);
  }
  return { policy, expectedReward, klDiv };
}
