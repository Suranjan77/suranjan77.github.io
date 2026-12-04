/**
 * Shared canvas drawing for the diffusion lessons: a square view of
 * [−R, R]², a smoothed density underlay, and point clouds.
 */
import type { CanvasSize } from "@/viz/kit/hooks";
import { mixRgba, rgba, type Rgba, type VizPalette } from "@/viz/kit/tokens";

export const R = 3;

export function view(size: CanvasSize, range = R) {
  const k = Math.min(size.width, size.height) / (2 * range);
  const cx = size.width / 2;
  const cy = size.height / 2;
  return {
    k,
    X: (x: number) => cx + x * k,
    Y: (y: number) => cy - y * k,
    /** Canvas CSS pixels back to data coordinates. */
    invert: (px: number, py: number): [number, number] => [(px - cx) / k, (cy - py) / k],
  };
}

const RES = 96;

/**
 * Paints exp(logDensity) as a smoothed heatmap from void to `colour`.
 * `scratch` holds an offscreen canvas between calls.
 */
export function drawDensity(
  ctx: CanvasRenderingContext2D,
  size: CanvasSize,
  logDensity: (x: number, y: number) => number,
  p: VizPalette,
  scratch: { current: HTMLCanvasElement | null },
  { colour = p.accent, strength = 0.5, range = R }: { colour?: Rgba; strength?: number; range?: number } = {},
) {
  if (!scratch.current) {
    scratch.current = document.createElement("canvas");
    scratch.current.width = RES;
    scratch.current.height = RES;
  }
  const off = scratch.current.getContext("2d")!;
  const img = off.createImageData(RES, RES);
  const values = new Float32Array(RES * RES);
  let max = -Infinity;
  for (let j = 0; j < RES; j++) {
    const y = range - ((j + 0.5) / RES) * 2 * range;
    for (let i = 0; i < RES; i++) {
      const x = -range + ((i + 0.5) / RES) * 2 * range;
      const v = logDensity(x, y);
      values[j * RES + i] = v;
      if (v > max) max = v;
    }
  }
  for (let k = 0; k < values.length; k++) {
    const t = Math.sqrt(Math.exp(values[k] - max));
    const c = mixRgba(p.void, colour, strength * t);
    img.data[4 * k] = c.r;
    img.data[4 * k + 1] = c.g;
    img.data[4 * k + 2] = c.b;
    img.data[4 * k + 3] = 255;
  }
  off.putImageData(img, 0, 0);
  const side = Math.min(size.width, size.height);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(scratch.current, (size.width - side) / 2, (size.height - side) / 2, side, side);
}

/** Faint axes through the origin and a unit-circle hint of N(0, I). */
export function drawAxes(ctx: CanvasRenderingContext2D, size: CanvasSize, p: VizPalette, range = R) {
  const v = view(size, range);
  ctx.strokeStyle = rgba(p.ink, 0.08);
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let g = -Math.floor(range); g <= Math.floor(range); g++) {
    ctx.moveTo(v.X(g), v.Y(-range));
    ctx.lineTo(v.X(g), v.Y(range));
    ctx.moveTo(v.X(-range), v.Y(g));
    ctx.lineTo(v.X(range), v.Y(g));
  }
  ctx.stroke();
}

/** Draws interleaved (x, y) points as small squares (fast for thousands). */
export function drawPoints(ctx: CanvasRenderingContext2D, size: CanvasSize, points: ArrayLike<number>, colour: string, radius = 1.6, range = R) {
  const v = view(size, range);
  ctx.fillStyle = colour;
  const d = radius * 2;
  for (let i = 0; i < points.length; i += 2) {
    const x = v.X(points[i]);
    const y = v.Y(points[i + 1]);
    if (x < -d || y < -d || x > size.width + d || y > size.height + d) continue;
    ctx.fillRect(x - radius, y - radius, d, d);
  }
}

export function drawPath(ctx: CanvasRenderingContext2D, size: CanvasSize, path: readonly (readonly [number, number])[], colour: string, width = 1.5, range = R) {
  const v = view(size, range);
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  path.forEach(([x, y], i) => (i ? ctx.lineTo(v.X(x), v.Y(y)) : ctx.moveTo(v.X(x), v.Y(y))));
  ctx.stroke();
}
