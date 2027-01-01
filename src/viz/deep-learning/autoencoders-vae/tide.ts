import { decodeGlyph, exemplar, means, posteriorDraw } from "./posterior";
import type { spec } from "./Explorer";

export type State = Record<keyof typeof spec, number>;
type Pair = readonly [number, number];
export function weave(state: State) {
  const { glyph, priorMean, sx, sy, sample, ex, ey, pinX, pinY, kept } = state;
  const mu = priorMean ? [0,0] as const : means[glyph];
  const draw = posteriorDraw(mu,[sx,sy],sample ? [ex,ey] : [0,0]);
  const saved = posteriorDraw(mu,[sx,sy],[pinX,pinY]);
  const original = exemplar(glyph), image = decodeGlyph(draw.z);
  const mse = image.reduce((v,p,i) => v + (p-original[i])**2,0)/256;
  function input(small: boolean, target: Pair, won: boolean) {
    const reach = Math.max(2.25, ...draw.offset.map(Math.abs), ...(kept ? saved.offset.map(Math.abs) : []));
    const unit = (small ? 119 : 170)/reach;
    return [+small, unit, sx, sy, sample ? ex : 0, sample ? ey : 0, pinX, pinY, kept, ...target, +won,
      ...original, ...decodeGlyph(mu), ...image, ...decodeGlyph(saved.z)];
  }
  return { mu, draw, mse, input };
}

export function task(i: number, replay: number) {
  const k = replay%3;
  const target: Pair = i === 0 ? ([[1,0],[-1,0],[0,1]] as const)[k] :
    i === 1 ? ([[1,.5],[1.5,.5],[2,.5]] as const)[k] : ([[1,-1],[1.5,-1],[.5,-1.5]] as const)[k];
  const start: State = { glyph: 6, ex: i ? 1 : 0, ey: i === 2 ? -2 : i === 1 ? 1 : 0, seed: 0, priorMean: 0,
    sx: .5, sy: i === 2 ? 1 : .5, sample: 1, pinX: 1, pinY: -1, kept: 0 };
  function win(s: State, released: boolean) {
    const {offset} = posteriorDraw(means[s.glyph],[s.sx,s.sy],s.sample ? [s.ex,s.ey] : [0,0]);
    return (i !== 2 || released) && Math.hypot(offset[0]-target[0],offset[1]-target[1]) < (i ? .01 : .16);
  }
  return { start, target, win };
}
