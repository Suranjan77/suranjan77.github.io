/**
 * The field's form for "matrices as transformations", in three dimensions:
 * a lattice of light, the unit cube's image (a parallelepiped whose volume is
 * det A), the data a layer reshapes, the arrows î′, ĵ′ and k̂′, the readout
 * neuron's wall at x′ = 0 and the equation of the moment, all written as
 * particle targets. The camera orbits the stage's centre (see pose()).
 *
 * Pure: no DOM and no three.js, so it is tested directly.
 */
import type { Pose } from "@/features/field/camera";
import type { FieldForm, FormFrame, Linear } from "@/features/field/types";
import { apply3, det3, identity3, type Mat3, type Vec3 } from "@/viz/kit/math/mat3";
import { createRng } from "@/viz/kit/math/rng";
import { correct, PER_CLASS, type Dataset } from "./data";

/** Where the stage is on screen, and how many pixels one unit spans at depth 0. */
export interface StageView {
  cx: number;
  cy: number;
  unit: number;
  top: number;
  height: number;
}

/** Units of space the stage must show from its centre, across and down. */
export const VIEW_REACH = { x: 2.4, y: 2.6 };

export function viewFor(left: number, top: number, width: number, height: number): StageView {
  const unit = Math.max(8, Math.min(width / (2 * VIEW_REACH.x), height / (2 * VIEW_REACH.y)));
  return { cx: left + width / 2, cy: top + height / 2, unit, top, height };
}

/** A point of space in the forms' frame: CSS pixels, y down, z towards the viewer. */
export const toFrame = (v: StageView, p: Vec3): Vec3 => [v.cx + p[0] * v.unit, v.cy - p[1] * v.unit, p[2] * v.unit];
/** A displacement in the forms' frame back into units of space. */
export const fromFrame = (v: StageView, q: Vec3): Vec3 => [(q[0] - v.cx) / v.unit, (v.cy - q[1]) / v.unit, q[2] / v.unit];

export const Kind = {
  lattice: 0,
  axis: 1,
  dust: 2,
  cellEdge: 3,
  cellFill: 4,
  data: 5,
  ghost: 6,
  wall: 7,
  equation: 8,
  shaftI: 9,
  shaftJ: 10,
  shaftK: 11,
  headI: 12,
  headJ: 13,
  headK: 14,
} as const;
export type KindId = (typeof Kind)[keyof typeof Kind];

export interface MatrixLayout {
  count: number;
  kind: Uint8Array;
  /**
   * Per kind: a point of space (lattice, dust, cell, idle equation dust), the
   * data index in bx, a wall point (by, bz), or a position along an arrow (bx)
   * and within its head (bx, by, bz).
   */
  bx: Float32Array;
  by: Float32Array;
  bz: Float32Array;
  vary: Float32Array;
}

/** The lattice spans −REACH … REACH on every axis and fades out towards its edge. */
export const LATTICE_REACH = 2;
export const WALL_REACH = 1.9;
const FULL = { perLine: 56, dust: 1500, edge: 36, fill: 700, wall: 900, equation: 1600, shaft: 170, head: 70 };
const HEAD_PX = 15;

/** 1 inside, fading to 0 at the lattice's edge (a sphere, so the cube's corners don't poke out). */
export function edgeFade(x: number, y: number, z: number): number {
  const r = Math.hypot(x, y, z);
  return Math.max(0, Math.min(1, (LATTICE_REACH + 0.9 - r) / 1.4));
}

const CUBE_EDGES: [Vec3, Vec3][] = (() => {
  const edges: [Vec3, Vec3][] = [];
  for (let a = 0; a < 3; a++) {
    for (const p of [0, 1]) {
      for (const q of [0, 1]) {
        const from = [0, 0, 0];
        const to = [0, 0, 0];
        from[(a + 1) % 3] = p;
        from[(a + 2) % 3] = q;
        to[(a + 1) % 3] = p;
        to[(a + 2) % 3] = q;
        to[a] = 1;
        edges.push([from as unknown as Vec3, to as unknown as Vec3]);
      }
    }
  }
  return edges;
})();

/** Lays out every layer of the form within `budget` particles. The data and its ghost are never thinned. */
export function buildMatrixLayout(budget: number, seed = 3): MatrixLayout {
  const rng = createRng(seed);
  const lines = 3 * (2 * LATTICE_REACH + 1) ** 2;
  const fixed = 4 * PER_CLASS;
  const scalable = lines * FULL.perLine + FULL.dust + 12 * FULL.edge + FULL.fill + FULL.wall + FULL.equation + 3 * (FULL.shaft + FULL.head);
  const f = Math.max(0.2, Math.min(1, (budget - fixed) / scalable));
  const n = (k: number) => Math.max(8, Math.floor(k * f));
  const items: [KindId, number, number, number][] = [];

  const perLine = n(FULL.perLine);
  for (let a = 0; a < 3; a++) {
    for (let p = -LATTICE_REACH; p <= LATTICE_REACH; p++) {
      for (let q = -LATTICE_REACH; q <= LATTICE_REACH; q++) {
        const kind = p === 0 && q === 0 ? Kind.axis : Kind.lattice;
        for (let s = 0; s < perLine; s++) {
          const t = -LATTICE_REACH - 0.6 + ((2 * LATTICE_REACH + 1.2) * (s + 0.5)) / perLine;
          const v = [0, 0, 0];
          v[a] = t;
          v[(a + 1) % 3] = p;
          v[(a + 2) % 3] = q;
          items.push([kind, v[0], v[1], v[2]]);
        }
      }
    }
  }
  const scatter = (): [number, number, number] => [(rng.next() * 2 - 1) * 2.4, (rng.next() * 2 - 1) * 2.4, (rng.next() * 2 - 1) * 2.4];
  for (let i = 0; i < n(FULL.dust); i++) items.push([Kind.dust, ...scatter()]);
  const perEdge = n(FULL.edge);
  for (const [from, to] of CUBE_EDGES) {
    for (let s = 0; s < perEdge; s++) {
      const t = (s + 0.5) / perEdge;
      items.push([Kind.cellEdge, from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, from[2] + (to[2] - from[2]) * t]);
    }
  }
  for (let i = 0; i < n(FULL.fill); i++) items.push([Kind.cellFill, rng.next(), rng.next(), rng.next()]);
  for (let i = 0; i < 2 * PER_CLASS; i++) items.push([Kind.data, i, 0, 0]);
  for (let i = 0; i < 2 * PER_CLASS; i++) items.push([Kind.ghost, i, 0, 0]);
  // The wall: a frame and a few ruled lines, thin enough to see through.
  const wall = n(FULL.wall);
  for (let i = 0; i < wall; i++) {
    const t = -WALL_REACH + 2 * WALL_REACH * rng.next();
    const r = rng.next();
    const rule = -WALL_REACH + ((2 * WALL_REACH) / 6) * Math.floor(rng.next() * 7);
    if (r < 0.3) items.push([Kind.wall, 0, t, rng.next() < 0.5 ? -WALL_REACH : WALL_REACH]);
    else if (r < 0.6) items.push([Kind.wall, 0, rng.next() < 0.5 ? -WALL_REACH : WALL_REACH, t]);
    else if (r < 0.8) items.push([Kind.wall, 0, t, rule]);
    else items.push([Kind.wall, 0, rule, t]);
  }
  for (let i = 0; i < n(FULL.equation); i++) items.push([Kind.equation, ...scatter()]);
  for (const [shaft, head] of [
    [Kind.shaftI, Kind.headI],
    [Kind.shaftJ, Kind.headJ],
    [Kind.shaftK, Kind.headK],
  ] as const) {
    const count = n(FULL.shaft);
    for (let i = 0; i < count; i++) items.push([shaft, (i + 0.5) / count, 0, 0]);
    for (let i = 0; i < n(FULL.head); i++) {
      // A cone with its tip at 0 and its base disc (radius ½) at −1 along the arrow.
      const along = Math.sqrt(rng.next());
      const angle = rng.next() * Math.PI * 2;
      const radius = 0.45 * along * Math.sqrt(rng.next());
      items.push([head, -along, radius * Math.cos(angle), radius * Math.sin(angle)]);
    }
  }

  const count = Math.min(items.length, budget);
  const layout: MatrixLayout = {
    count,
    kind: new Uint8Array(count),
    bx: new Float32Array(count),
    by: new Float32Array(count),
    bz: new Float32Array(count),
    vary: new Float32Array(count),
  };
  for (let i = 0; i < count; i++) {
    layout.kind[i] = items[i][0];
    layout.bx[i] = items[i][1];
    layout.by[i] = items[i][2];
    layout.bz[i] = items[i][3];
    layout.vary[i] = rng.next();
  }
  return layout;
}

/** Points of a phrase drawn in particles: (x, y) pairs in CSS pixels around the phrase's centre. */
export interface Equation {
  points: Float32Array;
}

export interface CameraAim {
  yaw: number;
  pitch: number;
  zoom: number;
}

export interface MatrixFormState {
  /** The map the field shows. */
  m: Mat3;
  /** The other composition order, drawn as a ghost cloud; null to hide it. */
  other: Mat3 | null;
  data: Dataset;
  /** How the readout neuron reads x′ (see data.readout). */
  polarity: 1 | -1;
  /** Show the readout wall and mark points it gets wrong. */
  showReadout: boolean;
  /** The equation of the moment, condensed from particles near the top of the stage; null scatters them back into the dust. */
  equation: Equation | null;
  /** Where the camera looks from. */
  camera: CameraAim;
}

interface Style {
  colour: Linear;
  size: number;
  alpha: number;
}

/** The equation's centre sits this fraction of the way down the stage. */
const EQUATION_Y = 0.1;

const mix = (a: Linear, b: Linear, t: number): Linear => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Two unit vectors perpendicular to `d` (and to each other). */
function perpendiculars(d: Vec3): [Vec3, Vec3] {
  const helper: Vec3 = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  let u: Vec3 = [d[1] * helper[2] - d[2] * helper[1], d[2] * helper[0] - d[0] * helper[2], d[0] * helper[1] - d[1] * helper[0]];
  const nu = Math.hypot(u[0], u[1], u[2]) || 1;
  u = [u[0] / nu, u[1] / nu, u[2] / nu];
  const w: Vec3 = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
  return [u, w];
}

/** The form the field draws; React updates `state` and supplies the stage's position. */
export class MatrixForm implements FieldForm {
  readonly count: number;
  state: MatrixFormState;

  constructor(
    private layout: MatrixLayout,
    private view: () => StageView | null,
    initial: Pick<MatrixFormState, "data" | "camera">,
  ) {
    this.count = layout.count;
    this.state = { m: identity3, other: null, polarity: 1, showReadout: false, equation: null, ...initial };
  }

  pose(): Pose | null {
    const view = this.view();
    if (!view) return null;
    return { pivotX: view.cx, pivotY: view.cy, ...this.state.camera };
  }

  write(frame: FormFrame): void {
    const { layout } = this;
    const { target, colour, size, alpha, palette, time, rig } = frame;
    const view = this.view() ?? viewFor(0, 0, frame.width, frame.height);
    const { m, other, data, polarity, showReadout, equation } = this.state;
    const flipped = det3(m) < -0.02;
    const classColour: [Linear, Linear] = [palette.accent, palette.counter];
    const cellTone = flipped ? palette.counter : palette.ink;
    const styles: Record<KindId, Style> = {
      [Kind.lattice]: { colour: palette.accent, size: 2.4, alpha: 0.42 },
      [Kind.axis]: { colour: palette.ink, size: 2.8, alpha: 0.6 },
      [Kind.dust]: { colour: palette.muted, size: 2, alpha: 0.22 },
      [Kind.cellEdge]: { colour: mix(cellTone, palette.muted, 0.2), size: 2.8, alpha: 0.75 },
      [Kind.cellFill]: { colour: mix(cellTone, palette.muted, 0.4), size: 2.2, alpha: 0.2 },
      [Kind.data]: { colour: palette.ink, size: 6.5, alpha: 1 },
      [Kind.ghost]: { colour: palette.faint, size: 4.2, alpha: other ? 0.5 : 0 },
      [Kind.wall]: { colour: palette.ink, size: 2.4, alpha: showReadout ? 0.34 : 0 },
      [Kind.equation]: { colour: equation ? palette.ink : palette.muted, size: equation ? 2.6 : 2, alpha: equation ? 0.95 : 0.22 },
      [Kind.shaftI]: { colour: palette.ink, size: 3.6, alpha: 0.95 },
      [Kind.shaftJ]: { colour: palette.ink, size: 3.6, alpha: 0.72 },
      [Kind.shaftK]: { colour: palette.ink, size: 3.6, alpha: 0.5 },
      [Kind.headI]: { colour: palette.ink, size: 3, alpha: 0.95 },
      [Kind.headJ]: { colour: palette.ink, size: 3, alpha: 0.72 },
      [Kind.headK]: { colour: palette.ink, size: 3, alpha: 0.5 },
    };

    const columns: Vec3[] = [
      [m[0], m[3], m[6]],
      [m[1], m[4], m[7]],
      [m[2], m[5], m[8]],
    ];
    const heads = columns.map((c) => {
      const len = Math.hypot(c[0], c[1], c[2]);
      const d: Vec3 = len > 1e-4 ? [c[0] / len, c[1] / len, c[2] / len] : [1, 0, 0];
      const [u, w] = perpendiculars(d);
      // Short arrows get smaller heads, so a collapsed vector still reads as a point.
      const scale = Math.min(HEAD_PX / view.unit, len * 0.4);
      return { c, d, u, w, scale };
    });

    const points = data.points;
    const nData = points.length;
    const eqPoints = equation?.points;
    const eqCount = eqPoints ? eqPoints.length / 2 : 0;
    // The equation faces the camera, pinned near the top of the stage whatever the angle.
    const zoom = rig.focal / rig.distance;
    const lift = (view.cy - (view.top + view.height * EQUATION_Y)) / zoom;
    const anchor: Vec3 = [view.cx - rig.down[0] * lift, view.cy - rig.down[1] * lift, -rig.down[2] * lift];

    for (let i = 0; i < layout.count; i++) {
      const kind = layout.kind[i] as KindId;
      const bx = layout.bx[i];
      const by = layout.by[i];
      const bz = layout.bz[i];
      const v = layout.vary[i];
      const s = styles[kind];
      let p: Vec3;
      let c = s.colour;
      let a = s.alpha * (0.75 + 0.25 * v);
      let sz = s.size * (0.8 + 0.4 * v);
      let screen: Vec3 | null = null;

      if (kind === Kind.data || kind === Kind.ghost) {
        const index = bx | 0;
        if (index < nData) {
          const map = kind === Kind.ghost && other ? other : m;
          p = apply3(map, points[index]);
          if (kind === Kind.data) {
            c = classColour[data.labels[index]];
            a = 1;
            if (showReadout && !correct(m, data, index, polarity)) {
              // Points the neuron gets wrong flicker, dimmed.
              a = 0.35 + 0.25 * Math.sin(time * 6 + v * 12);
              sz *= 0.8;
            }
          }
        } else {
          p = [0, 0, 0];
          a = 0;
        }
      } else if (kind >= Kind.shaftI && kind <= Kind.shaftK) {
        const col = columns[kind - Kind.shaftI];
        p = [col[0] * bx, col[1] * bx, col[2] * bx];
      } else if (kind >= Kind.headI) {
        const h = heads[kind - Kind.headI];
        const k = h.scale;
        p = [
          h.c[0] + k * (bx * h.d[0] + by * h.u[0] + bz * h.w[0]),
          h.c[1] + k * (bx * h.d[1] + by * h.u[1] + bz * h.w[1]),
          h.c[2] + k * (bx * h.d[2] + by * h.u[2] + bz * h.w[2]),
        ];
      } else if (kind === Kind.wall) {
        // The readout neuron's wall, x′ = 0: fixed in the output space, since it looks at the output.
        p = [0, by, bz];
      } else if (kind === Kind.equation && eqPoints && eqCount) {
        const k = (i * 7919) % eqCount;
        const gx = eqPoints[2 * k] / zoom;
        const gy = eqPoints[2 * k + 1] / zoom;
        screen = [anchor[0] + rig.right[0] * gx + rig.down[0] * gy, anchor[1] + rig.right[1] * gx + rig.down[1] * gy, anchor[2] + rig.right[2] * gx + rig.down[2] * gy];
        p = [0, 0, 0];
      } else {
        p = apply3(m, [bx, by, bz]);
        if (kind <= Kind.dust || kind === Kind.equation) a *= edgeFade(bx, by, bz);
      }

      const o = i * 3;
      if (screen) {
        target[o] = screen[0];
        target[o + 1] = screen[1];
        target[o + 2] = screen[2];
      } else {
        target[o] = view.cx + p[0] * view.unit;
        target[o + 1] = view.cy - p[1] * view.unit;
        target[o + 2] = p[2] * view.unit;
      }
      colour[o] = c[0];
      colour[o + 1] = c[1];
      colour[o + 2] = c[2];
      size[i] = sz;
      alpha[i] = a;
    }
  }
}
