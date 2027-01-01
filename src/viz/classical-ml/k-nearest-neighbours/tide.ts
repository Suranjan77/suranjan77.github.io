import type { Mark } from "@/viz/kit/scene/run";
import { neighbourFixture, scaledNeighbours } from "./model";
import type { LabelledPoint } from "../shared/data";

export type Vote = ReturnType<typeof scaledNeighbours>;
export const fruit = ["plum", "date"];
export const letter = (i: number) => String.fromCharCode(65+i);
export const trials = [[0,0],[-.3,.2],[-.25,0]];
export function voyage(i: number, replay: number) {
  const [x,y] = i === 2 ? trials[replay%3] : i ? [0,[0,.1,-.1][replay%3]] : [[0,0],[.06,0],[-.05,.1]][replay%3];
  const k = i === 2 ? 1 : 3;
  const before = scaledNeighbours(neighbourFixture,x,y,k,1);
  return { x,y,k, before, target:1-before.label };
}
export function lands(i: number, replay: number, vote: Vote, cast: boolean) {
  const { before,target } = voyage(i,replay);
  if (i === 1) return vote.neighbours.includes(2) && vote.neighbours.includes(3) && vote.radius === before.radius;
  return vote.label === target && (i === 0 || (cast && vote.votes[target] > vote.votes[1-target]));
}

export function zones(points: LabelledPoint[], k: number, scale: number) {
  return Array.from({length:1024}, (_,i) => scaledNeighbours(points, ((i%32+.5)/32-.5)*5.5, (.5-(Math.floor(i/32)+.5)/32)*5.5, k, scale).label);
}

// Keep each letter beside its fruit even when the player piles several together.
export function labels([centre,...marks]: readonly Mark[], small: boolean) {
  const used: Pick<Mark,"x"|"y">[] = [centre];
  const width = small ? 360 : 1000;
  return marks.map(p => {
    for (let r = small ? 20 : 29; r < 250; r += 12) for (let j=0;j<12;j++) {
      const a = j*Math.PI/6, x = p.x+r*Math.cos(a), y = p.y+r*Math.sin(a);
      if (x<14 || x>width-14 || y<31 || y>460) continue;
      if (used.some(q => Math.hypot(q.x-x,q.y-y)<(small ? 21 : 29))) continue;
      if (marks.some(q => Math.hypot(q.x-x,q.y-y)<(small ? 15 : 23))) continue;
      const pos = {x,y};
      used.push(pos);
      return pos;
    }
    return p;
  });
}
