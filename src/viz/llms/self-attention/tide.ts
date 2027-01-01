import type { Mark } from "@/viz/kit/scene/run";
import { attention, keys, values, type Pair } from "./experiment";

export function trial(round: number, replay: number) {
  const i = replay % 4;
  const query = round === 1 ? 3 : 1;
  const k: Pair[] = round === 2 ? [[1 + Math.SQRT2 * Math.log(3), 0], ...keys.slice(1)] : keys;
  const v: Pair[] = round === 1 ? [[[2,-2,4,-4][i], 0], ...values.slice(1)] : values;
  const aim = round === 0 ? [1.5,.5,-1,-.5][i] : [-3, .75, 3, -1.5][i];
  const target: Pair = round === 1 ? [v[0][0]/2, 1] : [aim, round === 0 ? 1 : .5];
  return { k, v, target, start: { query, token: 0, causal: round !== 1, k: k.flat().join(","), v: v.flat().join(","), pin: "" },
    initial: attention(query, round !== 1, k, v), hits: (point: Pair) => point.every((n, j) => Math.abs(n - target[j]) < 1e-8) };
}

export const snap = (n: number) => Math.round(10 * Math.max(-4, Math.min(4, n))) / 10 || 0;

// Invert the projected axes, even while the plate rocks.
export function read([o, x, y]: readonly Mark[], p: { x: number; y: number }): Pair {
  const a = x.x-o.x, b = x.y-o.y, c = y.x-o.x, d = y.y-o.y, det = a*d-b*c;
  return [snap(((p.x-o.x)*d-(p.y-o.y)*c)/det), snap(((p.y-o.y)*a-(p.x-o.x)*b)/det)];
}

export function names(faces: Mark[], avoid: Mark[], phone: boolean) {
  const w = phone ? 22 : 29, h = phone ? 11 : 14;
  const placed: { x: number; y: number; on: boolean }[] = [];
  for (const face of faces) {
    const clear = (x: number, y: number) => !placed.some(p => Math.abs(x-p.x) < 2*w && Math.abs(y-p.y) < 2*h);
    const on = face.v >= w && clear(face.x, face.y) && !faces.some(p => p !== face && Math.abs(face.x-p.x) < p.v+w && Math.abs(face.y-p.y) < p.v+h);
    let best = { x: face.x, y: face.y, on }, cost = Infinity;
    if (!on) {
      const obstacles = [...faces, ...avoid];
      for (let y = 40; y <= 350; y += 6) for (let x = phone ? 60 : 96; x <= (phone ? 321 : 930); x += 6) {
        const dist = Math.abs(x-face.x) + Math.abs(y-face.y);
        if (dist >= cost || !clear(x,y)) continue;
        if (obstacles.some(p => Math.max(0, Math.abs(x-p.x)-w)**2 + Math.max(0, Math.abs(y-p.y)-h)**2 < (Math.max(10,p.v)+3)**2)) continue;
        best = { x, y, on };
        cost = dist;
      }
    }
    placed.push(best);
  }
  return placed;
}

export function share(w: number) {
  if (!w) return "masked";
  if (w === 1) return "100%";
  if (w < .01) return "<1%";
  if (w > .99) return ">99%";
  return Math.round(w * 100) + "%";
}
