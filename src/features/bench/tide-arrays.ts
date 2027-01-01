import { advanceGrowth, freshGrowth, letters, nextMove, type Growth } from "./array-blocks";
import { series } from "./arrays";

const route = [freshGrowth()];
while (nextMove(route.at(-1)!).kind !== "done") route.push(advanceGrowth(route.at(-1)!));

export function postRun(replay: number) {
  const minute = [3,2,4][replay%3], full = replay%2 ? 4 : 2;
  const start = route.find(g => g.capacity === full && g.copied === Math.floor(replay/2)%full)!;
  const first = [0,2,3][replay%3], last = [5,4,5][replay%3];
  const before = route.find(g => g.size === first)!, after = route.find(g => g.size === last)!;
  const cost = after.copies-before.copies;
  return { minute, start, before, after, cost, goal: letters[last-1],
    found: (index: number) => index+1 === minute,
    moved: (g: Growth) => g.capacity === full*2 && g.size === full && g.copied === null,
    paid: (sent: boolean, beads: number) => sent && cost === beads };
}

export type PostState = { mode: 0 | 1 | 2; selected?: number; growth?: Growth; copy?: boolean; edited?: boolean; preview?: boolean };
export function postInput(phone: boolean, state: PostState, won: boolean, budget = -1, previous = 0) {
  const {mode,selected = 0,growth,copy,edited,preview} = state;
  const size = mode === 0 ? series.length : 2;
  const end = growth && route.findIndex(g => g.size === growth.size && g.capacity === growth.capacity && g.copied === growth.copied);
  const frames = end === undefined || end < 0 ? [{capacity:size,size,copied:null,copies:0}] : route.slice(0,end+1);
  return [+phone,mode,selected,+!!copy,+!!edited,+!!preview,+won,budget,...series,frames.length,
    ...frames.flatMap(g => [g.capacity,g.size,g.copied ?? -1,Math.max(0,g.copies-previous)])];
}
