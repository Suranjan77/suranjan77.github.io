import { fewestRounds, race, raceOver, treeOf, type Add } from "./threads";

export function shift(replay: number) {
  const first = replay%2, other = 1-first;
  const tickets = replay%2 ? [7,4,2,9,3,6,8,5] : [5,2,8,3];
  const limit = fewestRounds(tickets.length);
  const target = [4,3,5][replay%3];
  const steps = (n:number,t:number) => Array<number>(2*n).fill(t);
  function delayed(wait:number) {
    return [first,...steps(wait,other),first,...steps(3-wait,other),...steps(2,first)];
  }
  return {first,other,tickets,target,limit,delayed,
    safe:(order:number[]) => {
      const state = race(order,1);
      return raceOver(state,1) && state.board===2;
    },
    stacked:(adds:Add[]) => {
      const tree = treeOf(tickets,adds);
      return tree.finished && tree.rounds===limit;
    },
    reproduced:(sent:boolean,wait:number) => sent && race(delayed(wait),3).board===target,
  };
}

export function gateInput(phone:boolean, times:number, order:number[], won:boolean, queue=-1, door=-1) {
  const made = race(order,times).order;
  return [+phone,0,+won,times,made.length,...made,queue,door];
}

export function liftInput(phone:boolean, numbers:number[], adds:Add[], held:number|null, won:boolean) {
  const pairs = treeOf(numbers,adds).sums.flatMap(s => s.from ? [s.from] : []);
  return [+phone,1,+won,numbers.length,pairs.length,held ?? -1,...numbers,...pairs.flat()];
}
