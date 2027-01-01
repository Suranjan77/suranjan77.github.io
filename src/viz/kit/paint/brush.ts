import type { paint } from "./gl";

type Point = readonly [number, number];
/** Where a thing lies on its sheet, the point of it that stands on the measured place, and other points by name. */
export type Cel = { rect: readonly [number, number, number, number]; foot: Point; mast?: Point; flame?: Point; loop?: Point };
export type Cels = Record<string, Cel>;
export type Put = {
  /** Size beside the painting's own, and how far it is turned away sideways. */
  k?: number; wide?: number; turn?: number; fade?: number; fx?: number; lean?: number;
  /** How much of it shows, from the foot up. */
  up?: number;
};
type Art = ReturnType<typeof paint>;
type Colour = readonly [number, number, number];
/** Two painted pixels make one unit of the picture. */
const UNIT = .5;

export function brush(art: Art, home: string, cels: Cels) {
  const sheet = home + "cels";
  const offset = ([x, y]: Point, { k = 1, wide = 1, turn = 0 }: Put): Point => {
    const a = x * UNIT * k * wide, b = y * UNIT * k, c = Math.cos(turn), s = Math.sin(turn);
    return [a * c - b * s, a * s + b * c];
  };
  /** Draws a thing with its foot at x, y. */
  function put(name: string, x: number, y: number, how: Put = {}) {
    const { k = 1, wide = 1, turn = 0, fade = 1, fx = 30, lean = 0, up = 1 } = how;
    const cel = cels[name];
    if (!cel) throw Error(`No ${name} in ${home}`);
    const size = art.size(sheet);
    if (!size || up <= 0 || fade <= 0) return;
    const [left, top, w, h] = cel.rect, cut = h * (1 - up);
    const [dx, dy] = offset([w / 2 - cel.foot[0], (cut + h) / 2 - cel.foot[1]], how);
    art.add([sheet, left / size[0], (top + cut) / size[1], w / size[0], h * up / size[1]], x + dx, y + dy, w * UNIT * k * wide, h * up * UNIT * k, turn, fade, fx, lean);
  }
  return {
    art, put, cels,
    /** Where a named point of a thing is once the thing is put at x, y. */
    point(name: string, point: "mast" | "flame" | "loop", x: number, y: number, how: Put = {}): Point {
      const cel = cels[name], [px, py] = cel[point] ?? cel.foot, [dx, dy] = offset([px - cel.foot[0], py - cel.foot[1]], how);
      return [x + dx, y + dy];
    },
    /** Lays the whole painting so that its middle is at x, y. It grows if the screen shows more than it holds. */
    plate([left, top, w, h]: readonly number[], x: number, y: number, k = 1, fx = 0) {
      const [pw, ph] = [1440, 810], far = (at: number, from: number, wide: number) => 2 * Math.max(at - from, from + wide - at);
      const size = Math.max(k, far(x, left, w) / pw, far(y, top, h) / ph);
      art.add([home + "plate", 0, 0, 1, 1], x, y, pw * size, ph * size, 0, 1, fx);
      return size;
    },
    /** Light that is added to what it falls on. */
    glow(x: number, y: number, w: number, h: number, [r, g, b]: Colour, fade = 1, tight = .5) { art.add([sheet, r, g, b, tight], x, y, w, h, 0, fade, 33); },
    /** A straight thread or wire. `beat` gives it strands. */
    line([x, y]: Point, [u, v]: Point, wide: number, [r, g, b]: Colour, fade = 1, beat = 0) {
      art.add([sheet, r, g, b, beat], (x + u) / 2, (y + v) / 2, wide * 2, Math.hypot(u - x, v - y), Math.atan2(x - u, v - y), fade, 34);
    },
    tile(x: number, y: number, w: number, h: number, [r, g, b]: Colour, fade = 1) { art.add([sheet, r, g, b, 0], x, y, w, h, 0, fade, 35); },
    /** A ring of foam whose crest has exactly this half width and half height. */
    ring(x: number, y: number, rx: number, ry: number, [r, g, b]: Colour, fade = 1, thick = 1.4) { art.add([sheet, r, g, b, thick], x, y, rx * 2 / .9, ry * 2 / .9, 0, fade, 37); },
  };
}
export type Brush = ReturnType<typeof brush> & { area: readonly [number, number, number, number] };
