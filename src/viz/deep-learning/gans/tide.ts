import type { spec } from "./Explorer";
import { judge, optimalJudge, playerSnapshot, realPoints, uniformDensity } from "./players";

export type State = Record<keyof typeof spec, number>;
export const mm = (u: number) => 30 + 5*u;
export const bin = (u: number) => u >= -2.6 && u <= -1.4 ? 0 : u >= 1.4 && u <= 2.6 ? 2 : 1;
export const sizes = ["small", "odd", "large"];

export function press({ a,b,d0,d1,d2,curve,optimal,seen }: State) {
  const coeff = [d0,d1,d2] as const;
  const run = playerSnapshot([a,b],coeff);
  const score = (x: number) => judge(x,coeff).probability;
  const flat = !d0 && !d1 && !d2, graph = !!(curve || optimal || !flat);
  const counts = sizes.map((_,i) => run.fake.filter(x => bin(x)===i).length);
  const edges = [...new Set([-2,2,a,b].flatMap(u => [u-.3,u+.3]))].sort((l,r) => l-r);
  const best = !optimal ? [] : edges.slice(1).flatMap((to,i) => {
    const mid = (edges[i]+to)/2, real = uniformDensity(mid,[-2,2]), fake = uniformDensity(mid,[a,b]);
    return real+fake ? [edges[i],to,optimalJudge(real,fake)] : [];
  });
  const input = (small: boolean, won: boolean) => [+small,seen,+graph,+won,a,b,score(a),score(b),...realPoints,...run.fake,
    ...Array.from({length:61},(_,i) => score(i/10-3)),best.length/3,...best];
  return { run, score, flat, graph, counts, coeff, input };
}

const clip = (v: number, limit: number) => Math.max(-limit,Math.min(limit,v));
export function train({a,b,d0,d1,d2}: State, checker: boolean) {
  for (let i=0;i<10;i++) {
    const {dGrad,gGrad} = playerSnapshot([a,b],[d0,d1,d2]);
    if (checker) {
      d0 = clip(d0-dGrad[0],6);
      d1 = clip(d1-dGrad[1],6);
      d2 = clip(d2-dGrad[2],6);
    } else {
      a = clip(a-gGrad[0],3);
      b = clip(b-gGrad[1],3);
    }
  }
  return checker ? {d0,d1,d2,curve:1} : {a,b,curve:1,seen:0};
}

export function order(i: number,replay: number) {
  const u = replay%2 ? 2 : -2;
  const start: State = {a:u,b:i===1 ? u : 0,d0:0,d1:0,d2:0,seen:i===1 ? 18 : 0,player:0,curve:1,optimal:0};
  const win = (s: State) => {
    const {counts,score} = press(s);
    if (s.seen!==18) return false;
    if (i===0) return counts[bin(u)]===18;
    if (i===1) return score(u)<.4 && score(-u)>.6 && counts[bin(u)]===18;
    return counts[0]===9 && counts[2]===9;
  };
  return {start,win,u};
}
