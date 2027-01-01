import { optimum, policyReward, redistribute, reference } from "./experiment";
import type { spec } from "./Explorer";

export type State = Record<keyof typeof spec, number>;

export function winds(s: State) {
  const rewards = [s.reward, 0, 0], best = optimum(rewards, s.beta);
  const policy = s.adopted ? optimum([s.oldReward, 0, 0], s.oldBeta) : s.free ? best : redistribute(s.a, s.share);
  const start = policyReward(reference, rewards, s.beta), now = policyReward(policy, rewards, s.beta);
  const gain = now.expected - start.expected, cost = s.beta * now.kl;
  const rest = policy[1] + policy[2], share = rest ? policy[1] / rest : s.share;
  return { rewards, best, policy, now, gain, cost, net: gain - cost, share };
}

export function shrine(s: State, small: boolean, target: number, lit: boolean) {
  const { policy, gain, cost } = winds(s);
  return [+small, gain, cost, policy[0], policy[1], target, +lit];
}

export function hoops(s: State, replay: number) {
  const flip = !!(replay % 2);
  const base = { a: .5, share: .6, reward: 1, beta: 0, free: 0, adopted: 0, oldReward: 1, oldBeta: 1 };
  const heavy = { ...base, a: flip ? .95 : .8, beta: flip ? 1.5 : 2 };
  const split = { ...base, a: flip ? .7 : .8, share: flip ? 1 : 0, beta: 1 };
  const { net } = winds(s);
  return [
    { start: base, target: flip ? .2 : .3 },
    { start: heavy, target: winds({ ...heavy, free: 1 }).net },
    { start: split, target: winds({ ...split, share: .6 }).net },
  ].map(h => ({ ...h, won: Math.abs(Math.atan(net / .2) - Math.atan(h.target / .2)) < .045 }));
}
