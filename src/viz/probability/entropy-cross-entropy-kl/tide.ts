import { compareModels, dividedModel } from "./experiment";

export const weather = [[.5,.25,.25], [.5,.5], [.75,.25]];
export const names = ["Sun", "Rain", "Snow"];
export type Plan = { data: number; left: number; right: number };

export function cargo({ data, left, right }: Plan) {
  const p = weather[data], two = p.length === 2;
  const q = dividedModel(left, right, two);
  const cuts = two ? [left] : [Math.min(left, right), right];
  const bill = compareModels(p, q);
  const saved = -bill.terms.reduce((a,b) => a+Math.min(0,b), 0);
  return { p, q, cuts, saved, ...bill };
}

export function voyages(replay: number) {
  const i = replay % 4;
  return [
    { start: { data: 1, left: [225,75,240,60][i], right: 300 }, allowance: [.1,.05,.08,.04][i] },
    { start: { data: 2, left: i%2 ? 0 : 300, right: 300 }, allowance: [0.01,0.02,0.03,0.04][i] },
    { start: { data: [0,2,1,0][i], left: [100,150,225,180][i], right: [200,300,300,270][i] }, allowance: [.01,.005,.005,.002][i] },
  ].map(({ start, allowance }, round) => ({
    start, allowance,
    won: (s: Plan, sent: boolean) => s.data===start.data && (round!==2 || sent) && cargo(s).kl <= allowance,
  }));
}
