import { branchTrace } from "./experiment";

/** Both planks turn on a pivot at 0 and are pushed at +1. A clip at mark m therefore moves m times as far as the push. */
export function planks(x: number, h: number, cover: number) {
  const { firstOrder, derivative, remainder } = branchTrace(x, h);
  const hooked = [cover !== 1, cover !== 2];
  return {
    marks: [2 * x, 3], hooked, moves: firstOrder,
    total: firstOrder.reduce((sum, move, i) => hooked[i] ? sum + move : sum, 0),
    /** The square bends, so its clip really travels a little further than its straight plank says. */
    bend: hooked[0] ? remainder : 0,
    rate: derivative,
    felt: [2 * x, 3].reduce((sum, mark, i) => hooked[i] ? sum + mark : sum, 0),
  };
}

