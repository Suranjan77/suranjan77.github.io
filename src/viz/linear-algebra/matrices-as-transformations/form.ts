/**
 * The field's form for "matrices as transformations", in three dimensions:
 * a lattice of light, the unit cube's image (a parallelepiped whose volume is
 * det A), the data a layer reshapes, the arrows î′, ĵ′ and k̂′, the readout
 * neuron's wall at x′ = 0 and the equation of the moment, all written as
 * particle targets. The camera orbits the stage's centre (see pose()).
 *
 * It obeys the law (docs/world-vision.md): no particle is hidden by alpha.
 * Shapes that come and go (the wall, the equation, the null-space beam,
 * sparks) free their slots, so their particles return to the haze they were
 * gathered from. The cues come from conservation: the cube's fill is a fixed
 * number of particles, so its density is 1/|det|; its skin has an outside and
 * an inside layer, so when det < 0 the inside shows; when space flattens,
 * points of different classes merge and throw sparks.
 *
 * Pure: no DOM and no three.js, so it is tested directly.
 */
import type { Pose } from "@/features/field/camera";
import type { FieldForm, FormFrame, Linear } from "@/features/field/types";
import { apply3, det3, identity3, type Mat3, type Vec3 } from "@/viz/kit/math/mat3";
import { createRng } from "@/viz/kit/math/rng";
import { correct, PER_CLASS, type Dataset } from "./data";
import { FLAT } from "./model";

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
  /** The cube's skin: a layer just outside each face, and one just inside. */
  faceOut: 15,
  faceIn: 16,
  /** The unit cube before the map, for comparing densities. */
  refEdge: 17,
  /** The direction (or plane) the map crushes, while space is flat. */
  beam: 18,
  /** Information lost: points of different classes landing on one spot. */
  spark: 19,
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
const FULL = { perLine: 56, dust: 1500, edge: 36, fill: 900, face: 120, ref: 16, wall: 900, equation: 1600, beam: 280, spark: 150, shaft: 170, head: 70 };
const HEAD_PX = 15;
/** How far the skin's two layers sit from the face, in units of space. */
const SKIN = 0.07;
/** Below this |det| space counts as flat (the same line the gauges use): the beam gathers and merged points spark. */
export const COLLAPSE = FLAT;
/** Points of different classes closer than this (units, after the map) have merged. */
export const MERGED = 0.08;
/** Where slots come from (FieldForm.source): the track cloud, or the haze nearest each shape. */
export const Source = { cloud: 0, wall: 1, equation: 2, stage: 3 } as const;

/**
 * 1 inside, falling towards the lattice's edge (a sphere, so the cube's
 * corners don't poke out), but never below EDGE_FLOOR: a particle in the pool
 * always shows at least as faint haze.
 */
export const EDGE_FLOOR = 0.3;
export function edgeFade(x: number, y: number, z: number): number {
  const r = Math.hypot(x, y, z);
  return Math.max(EDGE_FLOOR, Math.min(1, (LATTICE_REACH + 0.9 - r) / 1.4));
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
  const scalable = lines * FULL.perLine + FULL.dust + 12 * FULL.edge + FULL.fill + 12 * FULL.face + 12 * FULL.ref + FULL.wall + FULL.equation + FULL.beam + FULL.spark + 3 * (FULL.shaft + FULL.head);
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
  // The skin: per face, a point on it, coded as (axis + 3·side, u, v).
  for (const kind of [Kind.faceOut, Kind.faceIn]) {
    for (let face = 0; face < 6; face++) for (let i = 0; i < n(FULL.face); i++) items.push([kind, face, rng.next(), rng.next()]);
  }
  const perRef = n(FULL.ref);
  for (const [from, to] of CUBE_EDGES) {
    for (let s = 0; s < perRef; s++) {
      const t = (s + 0.5) / perRef;
      items.push([Kind.refEdge, from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, from[2] + (to[2] - from[2]) * t]);
    }
  }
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
  for (let i = 0; i < n(FULL.equation); i++) items.push([Kind.equation, 0, 0, 0]);
  // The beam: a position along the line (−1 … 1), an angle and a radius for the plane case.
  for (let i = 0; i < n(FULL.beam); i++) items.push([Kind.beam, rng.next() * 2 - 1, rng.next(), Math.sqrt(rng.next())]);
  for (let i = 0; i < n(FULL.spark); i++) items.push([Kind.spark, i, rng.next() * Math.PI * 2, 0.6 + 0.8 * rng.next()]);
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
  /** The equation of the moment, gathered from the haze near the top of the stage; null lets those particles go back to it. */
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

/** The image of a face's outward normal under the map: the cofactor vector, continuous through det = 0. */
function faceNormals(columns: Vec3[]): Vec3[] {
  const out: Vec3[] = [];
  for (let face = 0; face < 6; face++) {
    const a = face % 3;
    const side = face < 3 ? -1 : 1;
    const p = columns[(a + 1) % 3];
    const q = columns[(a + 2) % 3];
    const c = cross(p, q);
    // Clamp the length to 1, so a stretched face's skin stays thin.
    const k = side / Math.max(1, Math.hypot(c[0], c[1], c[2]));
    out.push([c[0] * k, c[1] * k, c[2] * k]);
  }
  return out;
}

const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** What space is crushed along while the map is flat: a line, a plane, or nothing to show. */
type Crushed = { kind: "line"; d: Vec3 } | { kind: "plane"; u: Vec3; w: Vec3 } | null;

function crushed(m: Mat3): Crushed {
  const rows: Vec3[] = [
    [m[0], m[1], m[2]],
    [m[3], m[4], m[5]],
    [m[6], m[7], m[8]],
  ];
  let best: Vec3 = [0, 0, 0];
  let size = 0;
  for (const [a, b] of [
    [0, 1],
    [1, 2],
    [2, 0],
  ]) {
    const c = cross(rows[a], rows[b]);
    const l = Math.hypot(c[0], c[1], c[2]);
    if (l > size) {
      size = l;
      best = c;
    }
  }
  // Two independent rows: their cross product is the one direction every row ignores.
  if (size > 0.05) return { kind: "line", d: [best[0] / size, best[1] / size, best[2] / size] };
  // One row left: the whole plane at right angles to it is crushed.
  const longest = rows.reduce((a, b) => (Math.hypot(...b) > Math.hypot(...a) ? b : a));
  const l = Math.hypot(...longest);
  if (l < 1e-3) return null;
  const [u, w] = perpendiculars([longest[0] / l, longest[1] / l, longest[2] / l]);
  return { kind: "plane", u, w };
}

/** Pairs of differently labelled points that the map has put (nearly) on one spot. */
export function mergedPairs(mapped: readonly Vec3[], labels: ArrayLike<number>, limit: number, within = MERGED): [number, number][] {
  const pairs: [number, number][] = [];
  const r2 = within * within;
  for (let i = 0; i < mapped.length && pairs.length < limit; i++) {
    const p = mapped[i];
    for (let j = i + 1; j < mapped.length; j++) {
      if (labels[i] === labels[j]) continue;
      const q = mapped[j];
      const dx = p[0] - q[0];
      const dy = p[1] - q[1];
      const dz = p[2] - q[2];
      if (dx * dx + dy * dy + dz * dz < r2) {
        pairs.push([i, j]);
        break;
      }
    }
  }
  return pairs;
}

/** A point crossing the wall: a ring that runs out across it and dies away. */
interface Ripple {
  y: number;
  z: number;
  born: number;
}
const RIPPLE_LIFE = 1.4;
const RIPPLE_GAP = 0.35;
const RIPPLES = 3;

/** The form the field draws; React updates `state` and supplies the stage's position. */
export class MatrixForm implements FieldForm {
  readonly count: number;
  readonly source: Uint8Array;
  state: MatrixFormState;
  private sides: Int8Array | null = null;
  private ripples: Ripple[] = [];
  private pairsFor = "";
  private pairs: [number, number][] = [];

  constructor(
    private layout: MatrixLayout,
    private view: () => StageView | null,
    initial: Pick<MatrixFormState, "data" | "camera">,
  ) {
    this.count = layout.count;
    this.state = { m: identity3, other: null, polarity: 1, showReadout: false, equation: null, ...initial };
    this.source = new Uint8Array(layout.count);
    for (let i = 0; i < layout.count; i++) {
      const kind = layout.kind[i];
      this.source[i] = kind === Kind.wall ? Source.wall : kind === Kind.equation ? Source.equation : kind === Kind.beam || kind === Kind.spark ? Source.stage : Source.cloud;
    }
  }

  pose(): Pose | null {
    const view = this.view();
    if (!view) return null;
    return { pivotX: view.cx, pivotY: view.cy, ...this.state.camera };
  }

  /** Ripples now running on the wall (for tests and the scene's notes). */
  get rippleCount(): number {
    return this.ripples.length;
  }

  write(frame: FormFrame): void {
    const { layout } = this;
    const { target, colour, size, alpha, free, palette, time, rig } = frame;
    const view = this.view() ?? viewFor(0, 0, frame.width, frame.height);
    const { m, other, data, polarity, showReadout, equation } = this.state;
    const det = det3(m);
    const flat = Math.abs(det) < COLLAPSE;
    const classColour: [Linear, Linear] = [palette.accent, palette.counter];
    const styles: Record<KindId, Style> = {
      [Kind.lattice]: { colour: palette.accent, size: 2.4, alpha: 0.42 },
      [Kind.axis]: { colour: palette.ink, size: 2.8, alpha: 0.6 },
      [Kind.dust]: { colour: palette.muted, size: 2, alpha: 0.22 },
      [Kind.cellEdge]: { colour: mix(palette.ink, palette.muted, 0.2), size: 2.8, alpha: 0.75 },
      // The ink: a fixed count, so the cube's glow thins as it grows and gathers as it shrinks.
      [Kind.cellFill]: { colour: mix(palette.ink, palette.muted, 0.3), size: 2.4, alpha: 0.4 },
      [Kind.faceOut]: { colour: mix(palette.ink, palette.muted, 0.15), size: 2.4, alpha: 0.55 },
      [Kind.faceIn]: { colour: mix(palette.counter, palette.ink, 0.1), size: 2.4, alpha: 0.55 },
      [Kind.refEdge]: { colour: palette.muted, size: 2, alpha: 0.3 },
      [Kind.data]: { colour: palette.ink, size: 6.5, alpha: 1 },
      // Without a second order the ghost sits exactly on the data: one point to the eye.
      [Kind.ghost]: { colour: palette.faint, size: 4.2, alpha: 0.4 },
      [Kind.wall]: { colour: palette.ink, size: 2.4, alpha: 0.34 },
      [Kind.equation]: { colour: palette.ink, size: 2.6, alpha: 0.95 },
      [Kind.beam]: { colour: palette.muted, size: 2.2, alpha: 0.45 },
      [Kind.spark]: { colour: palette.ink, size: 2.8, alpha: 0.9 },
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
    const normals = faceNormals(columns);
    const centre = apply3(m, [0.5, 0.5, 0.5]);

    const points = data.points;
    const nData = points.length;
    const mapped = points.map((x) => apply3(m, x));

    // Flat space: what is crushed, and which points of different classes merged.
    const beam = flat ? crushed(m) : null;
    const sparks = layout.kind.reduce((n, k) => n + (k === Kind.spark ? 1 : 0), 0);
    const key = flat ? `${m.map((v) => v.toFixed(3)).join(",")}|${nData}` : "";
    if (key !== this.pairsFor) {
      this.pairsFor = key;
      this.pairs = flat ? mergedPairs(mapped, data.labels, Math.floor(sparks / 3)) : [];
    }

    // A point crossing the wall sends a ripple across it; a few at most, so it stays rare.
    if (showReadout && frame.dt > 0) {
      const sides = this.sides && this.sides.length === nData ? this.sides : null;
      const next = new Int8Array(nData);
      for (let i = 0; i < nData; i++) {
        next[i] = mapped[i][0] >= 0 ? 1 : -1;
        const latest = this.ripples.length ? this.ripples[this.ripples.length - 1].born : -Infinity;
        if (sides && sides[i] !== next[i] && this.ripples.length < RIPPLES && time - latest > RIPPLE_GAP) {
          this.ripples.push({ y: Math.max(-WALL_REACH, Math.min(WALL_REACH, mapped[i][1])), z: Math.max(-WALL_REACH, Math.min(WALL_REACH, mapped[i][2])), born: time });
        }
      }
      this.sides = next;
    } else if (!showReadout) {
      this.sides = null;
    }
    this.ripples = this.ripples.filter((r) => time - r.born < RIPPLE_LIFE && time >= r.born);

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
      let p: Vec3 = [0, 0, 0];
      let c = s.colour;
      let a = s.alpha * (0.75 + 0.25 * v);
      let sz = s.size * (0.8 + 0.4 * v);
      let screen: Vec3 | null = null;
      let release = false;

      if (kind === Kind.data || kind === Kind.ghost) {
        const index = bx | 0;
        if (index < nData) {
          p = kind === Kind.ghost && other ? apply3(other, points[index]) : mapped[index];
          if (kind === Kind.data) {
            c = classColour[data.labels[index]];
            a = 1;
            if (showReadout && !correct(m, data, index, polarity)) {
              // Points the neuron gets wrong flicker (flicker means error), never fading out.
              a = 0.45 + 0.25 * Math.sin(time * 6 + v * 12);
              sz *= 0.8;
            }
          }
        } else {
          release = true;
        }
      } else if (kind >= Kind.shaftI && kind <= Kind.shaftK) {
        const col = columns[kind - Kind.shaftI];
        p = [col[0] * bx, col[1] * bx, col[2] * bx];
      } else if (kind >= Kind.headI && kind <= Kind.headK) {
        const h = heads[kind - Kind.headI];
        const k = h.scale;
        p = [
          h.c[0] + k * (bx * h.d[0] + by * h.u[0] + bz * h.w[0]),
          h.c[1] + k * (bx * h.d[1] + by * h.u[1] + bz * h.w[1]),
          h.c[2] + k * (bx * h.d[2] + by * h.u[2] + bz * h.w[2]),
        ];
      } else if (kind === Kind.faceOut || kind === Kind.faceIn) {
        // A point on the face, then a step off it along the face's (mapped) outward normal.
        // When det < 0 that normal points into the image, so the inside layer ends up outside.
        const face = bx | 0;
        const axis = face % 3;
        const b = [0, 0, 0];
        b[axis] = face < 3 ? 0 : 1;
        b[(axis + 1) % 3] = by;
        b[(axis + 2) % 3] = bz;
        const on = apply3(m, b as unknown as Vec3);
        const nrm = normals[face];
        const step = kind === Kind.faceOut ? SKIN : -SKIN;
        p = [on[0] + nrm[0] * step, on[1] + nrm[1] * step, on[2] + nrm[2] * step];
        // Whichever layer now lies outside the box is the one you see; the other glows faintly through.
        const out = Math.hypot(p[0] - centre[0], p[1] - centre[1], p[2] - centre[2]) - Math.hypot(on[0] - centre[0], on[1] - centre[1], on[2] - centre[2]);
        const seen = Math.max(0, Math.min(1, 0.5 + out / SKIN));
        a *= 0.3 + 0.9 * seen;
        sz *= 0.75 + 0.45 * seen;
      } else if (kind === Kind.refEdge) {
        p = [bx, by, bz];
      } else if (kind === Kind.wall) {
        // The readout neuron's wall, x′ = 0: fixed in the output space, since it looks at the output.
        let dx = 0;
        for (const r of this.ripples) {
          const age = time - r.born;
          const dist = Math.hypot(by - r.y, bz - r.z);
          const front = dist - age * 2.2;
          dx += 0.12 * Math.exp(-age * 2.4) * Math.exp(-front * front * 18);
        }
        p = [dx, by, bz];
        release = !showReadout;
      } else if (kind === Kind.equation) {
        if (eqPoints && eqCount) {
          const k = (i * 7919) % eqCount;
          const gx = eqPoints[2 * k] / zoom;
          const gy = eqPoints[2 * k + 1] / zoom;
          screen = [anchor[0] + rig.right[0] * gx + rig.down[0] * gy, anchor[1] + rig.right[1] * gx + rig.down[1] * gy, anchor[2] + rig.right[2] * gx + rig.down[2] * gy];
        } else {
          // Where it would gather, so the field borrows the haze nearest that spot.
          screen = anchor;
          release = true;
        }
      } else if (kind === Kind.beam) {
        if (beam?.kind === "line") {
          const t = bx * 2.2;
          p = [beam.d[0] * t, beam.d[1] * t, beam.d[2] * t];
        } else if (beam?.kind === "plane") {
          const angle = by * Math.PI * 2;
          const r = bz * 1.8;
          p = [(beam.u[0] * Math.cos(angle) + beam.w[0] * Math.sin(angle)) * r, (beam.u[1] * Math.cos(angle) + beam.w[1] * Math.sin(angle)) * r, (beam.u[2] * Math.cos(angle) + beam.w[2] * Math.sin(angle)) * r];
        } else {
          release = true;
        }
      } else if (kind === Kind.spark) {
        const pair = this.pairs[Math.floor(bx / 3)];
        if (pair) {
          const [i0, i1] = pair;
          const mid: Vec3 = [(mapped[i0][0] + mapped[i1][0]) / 2, (mapped[i0][1] + mapped[i1][1]) / 2, (mapped[i0][2] + mapped[i1][2]) / 2];
          // Sparks crackle round the spot where two identities became one.
          const phase = by + time * 5 * bz;
          const r = 0.05 + 0.03 * Math.sin(time * 9 + by * 3);
          p = [mid[0] + r * Math.cos(phase), mid[1] + r * Math.sin(phase * 1.3), mid[2] + r * Math.sin(phase)];
          c = mix(palette.accent, palette.counter, 0.5 + 0.5 * Math.sin(time * 7 + by));
        } else {
          release = true;
        }
      } else {
        p = apply3(m, [bx, by, bz]);
        if (kind <= Kind.dust) a *= edgeFade(bx, by, bz);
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
      free[i] = release ? 1 : 0;
    }
  }
}
