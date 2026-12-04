import type { Vec2 } from "./math/vec";

/**
 * A square maths plane drawn in SVG user units: the origin at the centre,
 * y pointing up, `unit` user units per maths unit, and draggable points
 * clamped to ±limit.
 */
export interface Plane {
  size: number;
  unit: number;
  limit: number;
  toX(x: number): number;
  toY(y: number): number;
  /** SVG point → maths point, clamped and rounded to 0.01. */
  fromSvg(px: number, py: number): Vec2;
}

export function createPlane(size = 600, unit = 100, limit = 2.8): Plane {
  const c = size / 2;
  const clampRound = (v: number) => Math.round(Math.max(-limit, Math.min(limit, v)) * 100) / 100;
  return {
    size,
    unit,
    limit,
    toX: (x) => c + x * unit,
    toY: (y) => c - y * unit,
    fromSvg: (px, py) => [clampRound((px - c) / unit), clampRound((c - py) / unit)],
  };
}

/** The background grid and axes of a plane. */
export function PlaneGrid({ plane, step = 0.5 }: { plane: Plane; step?: number }) {
  const { size, toX, toY, unit } = plane;
  const reach = size / 2 / unit;
  const lines = [];
  for (let v = -Math.floor(reach / step) * step; v <= reach + 1e-9; v += step) {
    const axis = Math.abs(v) < 1e-9;
    const major = Math.abs(v - Math.round(v)) < 1e-9;
    const stroke = axis ? "var(--color-line-strong)" : "var(--viz-grid)";
    const opacity = axis ? 1 : major ? 1 : 0.5;
    lines.push(
      <line key={`x${v.toFixed(3)}`} x1={toX(v)} y1={0} x2={toX(v)} y2={size} stroke={stroke} strokeOpacity={opacity} />,
      <line key={`y${v.toFixed(3)}`} x1={0} y1={toY(v)} x2={size} y2={toY(v)} stroke={stroke} strokeOpacity={opacity} />,
    );
  }
  return <g aria-hidden="true">{lines}</g>;
}

/** "M x y L x y …" for a closed polygon of maths points. */
export function polygonPath(plane: Plane, points: readonly Vec2[]): string {
  return points.map(([x, y], i) => `${i ? "L" : "M"} ${plane.toX(x).toFixed(2)} ${plane.toY(y).toFixed(2)}`).join(" ") + " Z";
}

/** "M … L …" for an open polyline of maths points. */
export function polylinePath(plane: Plane, points: readonly Vec2[]): string {
  return points.map(([x, y], i) => `${i ? "L" : "M"} ${plane.toX(x).toFixed(2)} ${plane.toY(y).toFixed(2)}`).join(" ");
}
