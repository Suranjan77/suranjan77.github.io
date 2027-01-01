import type { paint } from "@/viz/kit/paint/gl";
import type { Lamp } from "./vastLight";
import { shoreCells } from "@/viz/kit/paint/atlas";

type Point = readonly [number, number];
/** A place painted as one picture, and what the painter marked in it. Lengths are pixels of the painting. */
export type Plan = {
  name: string; w: number; h: number; across: number; down: number;
  /** Where its upper left corner lies in the world. */
  corner: Point;
  /** From here down the water is broad and deep enough for a boat. */
  still: Point;
  work: readonly (readonly [row: number, x: number, y: number, side: number, pace: number])[];
  chimneys: Point[]; windows: Point[]; leaves: readonly [number, number, number][];
};
const unit = 6;
export type Ground = ReturnType<typeof ground>;

/** What lies where in a painting. One byte for every six pixels: 1 to walk on, 2 water, with its direction above them. */
export function ground(plan: Plan, x: number, y: number, bytes: Uint8Array) {
  const wide = Math.ceil(plan.w / unit), at = (u: number, v: number) =>
    bytes[Math.floor((u - x) / unit) + wide * Math.floor((v - y) / unit)];
  return {
    plan, x, y,
    /** The painting's own ground begins where its edge is no longer ragged. */
    has: (u: number, v: number, margin = 110) => u > x + margin && v > y + margin && u < x + plan.w - margin && v < y + plan.h - margin,
    walk: (u: number, v: number) => (at(u, v) & 1) === 1 && !plan.work.some(([, a, b]) => Math.hypot((u - x - a) / 52, (v - y - b + 5) / 22) < 1),
    wet: (u: number, v: number) => (at(u, v) & 2) === 2,
    sail: (u: number, v: number) => (at(u, v) & 3) === 2 && v > y + plan.still[1],
    /** Direction of the current in sixteenths of a turn. */
    flow: (u: number, v: number) => (at(u, v) >> 4) * Math.PI / 8,
  };
}

export async function whole(plan: Plan, art: ReturnType<typeof paint>, signal: AbortSignal, wake: () => void) {
  const file = async (name: string) => {
    const r = await fetch(`/tidefall/whole/${plan.name}${name}`, { signal });
    if (!r.ok) throw Error(name);
    return createImageBitmap(await r.blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" });
  };
  const small = await file("-walk.png"), c = document.createElement("canvas");
  c.width = small.width; c.height = small.height;
  const ink = c.getContext("2d")!;
  ink.drawImage(small, 0, 0);
  const seen = ink.getImageData(0, 0, c.width, c.height).data;
  const land = ground(plan, plan.corner[0], plan.corner[1], Uint8Array.from({ length: seen.length / 4 }, (_, i) => seen[i * 4]));
  const tiles = Array.from({ length: plan.across * plan.down }, (_, i) => `whole/${plan.name}-${i}`);
  const [tw, th] = [plan.w / plan.across, plan.h / plan.down], [x, y] = plan.corner;
  const springs: [number, number, number][] = [];
  for (let v = 20; v < plan.h; v += 42) for (let u = 20 + v % 84 / 2; u < plan.w; u += 46)
    if (land.wet(x + u, y + v)) springs.push([x + u, y + v, springs.length]);
  // Light from a window falls on the first open ground below it.
  const lamps = plan.windows.map(([u, v]): Lamp => {
    let down = v;
    while (down < v + 420 && down < plan.h - 12 && !land.walk(x + u, y + down)) down += 6;
    return [x + u, y + down + 10, down + 10 - v, 300 + (down - v) * .5];
  });
  let asked = false, standing = false;
  const chance = (a: number, b: number) => { const r = Math.sin(a * 12.989 + b * 78.233) * 43758.545; return r - Math.floor(r); };
  return {
    ...land, lamps, box: [x, y, plan.w, plan.h] as const,
    /** Fetch the painting when somebody comes near. True once all of it is there. */
    near(cx: number, cy: number, w: number, h: number) {
      const close = cx + w / 2 > x - 1500 && cx - w / 2 < x + plan.w + 1500 && cy + h / 2 > y - 1500 && cy - h / 2 < y + plan.h + 1500;
      if (close && !asked) {
        asked = true;
        void Promise.all([...tiles.map(art.load), file("-map.webp").then(map => { art.stand([x, y, plan.w, plan.h], map); map.close(); standing = true; })])
          .then(wake).catch(error => { asked = false; if (!signal.aborted) console.warn("Could not paint " + plan.name, error); });
      }
      if (!close && asked && standing && tiles.every(art.ready)) { tiles.forEach(art.drop); art.stand(undefined); asked = standing = false; }
      return close && standing && tiles.every(art.ready);
    },
    draw(time: number, still: boolean, seen: (u: number, v: number, pad: number) => boolean) {
      tiles.forEach((name, i) => art.add([name, 0, 0, 1, 1], x + (i % plan.across + .5) * tw, y + (Math.floor(i / plan.across) + .5) * th, tw, th, 0, 1, 26));
      if (still) return;
      // The current carries short strokes of light. Each lives for a moment and travels with the water under it.
      for (const [u, v, i] of springs) {
        if (!seen(u, v, 60)) continue;
        const life = 1.7 + 1.5 * chance(i, 1), age = time / life + chance(i, 2), n = Math.floor(age), t = age - n;
        if (chance(i, n + 3) < .35) continue;
        const a = land.flow(u, v), far = (t - .5) * 46, side = (chance(i, n) - .5) * 34;
        const p = u + Math.cos(a) * far - Math.sin(a) * side, q = v + (Math.sin(a) * far + Math.cos(a) * side) * .8;
        // Falling water draws long marks along its way. On the calm pool the same light lies level, and drifts.
        const falls = v < plan.still[1] + y, tilt = falls ? Math.atan2(Math.sin(a) * .8, Math.cos(a)) : .06 * Math.sin(i);
        if (land.wet(p, q)) art.add(shoreCells[0], p, q, (falls ? 10 : 16) + 26 * chance(i, n + 1), 1.7 + chance(i, n + 2), tilt, (falls ? .6 : .42) * Math.sin(t * Math.PI), 20);
      }
    },
    /** What the air carries: leaves that fall and land, smoke that rises and thins, lamplight behind glass. */
    air(time: number, night: number, seen: (u: number, v: number, pad: number) => boolean) {
      plan.windows.forEach(([u, v], i) => {
        if (seen(x + u, y + v, 60)) art.add(shoreCells[0], x + u, y + v, 74, 74, 0, .30 + .45 * night + .07 * Math.sin(time * 5 + i * 2) + .05 * Math.sin(time * 13 + i), 23);
      });
      plan.chimneys.forEach(([u, v], i) => {
        if (!seen(x + u, y + v, 300)) return;
        for (let k = 0; k < 9; k++) {
          const t = (time * .13 + k / 9 + i * .37) % 1;
          art.add(shoreCells[0], x + u + 74 * t * t + 9 * Math.sin(t * 9 + k), y + v - 190 * t + 40 * t * t, 20 + 88 * t, 18 + 66 * t, k, .42 * Math.sin(Math.min(1, t * 5) * 1.57) * (1 - t), 28);
        }
      });
      plan.leaves.forEach(([u, v, drop], i) => {
        if (!seen(x + u, y + v, 400)) return;
        for (let k = 0; k < 3; k++) {
          // It swings as it falls, turns with the swing, and lies still for a while where it comes down.
          const whole = drop / 52 + 3.5, age = time / whole + chance(i, k), n = Math.floor(age), s = (age - n) * whole;
          const fall = Math.min(s, drop / 52), swing = 2.1 + chance(i, k + n), turn = chance(n, i + k) * 6;
          const p = u + (chance(i + k, n) - .5) * 190 + 17 * fall + 21 * Math.sin(fall * swing), q = v + 52 * fall - 9 * Math.abs(Math.cos(fall * swing));
          art.add(shoreCells[0], x + p, y + q, 15, 9 - 4 * Math.abs(Math.sin(fall * swing)), turn + .9 * Math.cos(fall * swing), Math.min(1, (whole - s) * 1.2), 27, chance(k, i + n));
        }
      });
    },
  };
}
export type Whole = Awaited<ReturnType<typeof whole>>;
