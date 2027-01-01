import { annealingSchedule, freshEnergy, proposalDecision, toyEnergy } from "./model";
import type { spec } from "./Explorer";

export const lift = (temperature: number) => -temperature * Math.log(.4);
export const costsOf = (profile: number) => profile ? freshEnergy : toyEnergy;
export const jump = (profile: number, t: number) => proposalDecision(costsOf(profile),0,1,.4,t);

export function challenge(i: number, replay: number) {
  const profile = i === 1 ? 1 - replay%2 : replay%2;
  const rise = costsOf(profile)[1], budget = rise + .5, limit = rise + (replay%4 < 2 ? .25 : .5);
  const start = { mode: 0, profile, temp: i === 1 ? 4 : .5, commit: 0 };
  const won = (temp: number, fired: boolean) => fired && jump(profile,temp).accepted &&
    (i !== 1 || temp <= budget) && (i !== 2 || lift(temp) <= limit);
  return { start, rise, budget, limit, won };
}

export function apparatus(state: Record<keyof typeof spec, number>) {
  const { mode, profile, seed, index, temp, commit, saved } = state;
  const costs = costsOf(profile), paired = !!mode, fired = !paired && !!commit;
  const t = fired ? saved : temp;
  const single = jump(profile,t);
  const path = (rate: number) => annealingSchedule(costs,t,rate,30,seed);
  const slow = path(.94), fast = path(.65);
  const a = slow[index-1], b = fast[index-1];
  const fork = fast.findIndex((p,k) => p.next !== slow[k].next);
  const values = (phone: boolean, won: boolean, attempt: number, limit: number) =>
    [+phone,mode,t,+won,+single.accepted,+fired,single.draw,fired ? attempt+1 : 0,
      a.next,b.next,a.best,b.best,...costs,+(limit > 0),limit];
  return {paired,fired,t,single,costs,slow,fast,a,b,fork,values};
}
