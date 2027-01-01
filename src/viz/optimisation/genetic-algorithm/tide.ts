import { breedMasks, maskPopulation } from "./model";

export const slots = Array.from({ length: 8 }, (_, i) => i);
export const flipsOf = (bits: number) => slots.map(i => Boolean(bits & 1 << i));
const orders = [[7,6,4,2],[4,6,5,1],[2,1,2,16],[5,0,3,8]];

export function order(round: number, replay: number) {
  const [a,b,seam,flip] = round === 2 ? orders[replay % orders.length]
    : [0,1,round === 0 && replay % 2 ? 1 : 2,round === 1 ? replay % 2 ? 32 : 16 : 0];
  const start = { mode: 0, phase: 0, a, b, bits: 0, cut: round === 1 ? 2 : 7 };
  const target = breedMasks(maskPopulation[a], maskPopulation[b], seam, flipsOf(flip)).child;
  return { start, target, won: (child: string, phase: number) => child === target && (round !== 2 || phase === 2) };
}

export function loom(phone: boolean, first: string, second: string, cut: number, flips: boolean[], made: boolean, hidden: boolean, won: boolean) {
  return [+phone,cut,+won,+made,...Array.from(first + second, Number),...flips.map(Number),+hidden];
}
