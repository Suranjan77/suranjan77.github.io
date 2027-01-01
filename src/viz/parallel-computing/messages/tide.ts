import { rendezvous, type MessageAction } from "./model";

export const plan = (first: number): MessageAction[] => first ? ["receive", "send"] : ["send", "receive"];

export function mail(a: number, b: number, turn: number) {
  const plans = [plan(a), plan(b)];
  const pair = rendezvous(plans.map(p => p[0]));
  return { plans, sender: pair.keys().next().value, arrived: pair.size ? turn : 0, stuck: !pair.size && turn > 0 };
}

export const deliveries = (replay: number) => [
  { a:0, b:0, sender:replay%2, need:1 },
  { a:1, b:1, sender:1-replay%2, need:2 },
  { a:replay%2, b:replay%2, sender:Math.floor((replay+1)/2)%2, need:2 },
];
