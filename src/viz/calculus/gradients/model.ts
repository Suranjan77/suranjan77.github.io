// model.ts — the hill country: a single closed-form surface, its exact gradient,
// directional climb, and marching-squares contours. Pure maths, no imports.

export type Vec = readonly [number, number];

export interface Pt {
  x: number;
  y: number;
}

/** The math window the map sheet shows: 4.4 wide by 2.9 tall (aspect ≈ 1.517). */
export const WINDOW = { x0: -2.2, x1: 2.2, y0: -1.45, y1: 1.45 } as const;

/** The needle's length cap in math units; the ledger always prints the true |∇f|. */
export const CAP = 2;

/** The hill country: two cubic ridges in x and y, separable and smooth everywhere.
 *  Summit (1, −1) at height 4; pit (−1, 1) at height −4; saddles (±1, ±1) at height 0. */
export const f = (x: number, y: number): number => -(x ** 3) + 3 * x + y ** 3 - 3 * y;

/** Exact partial derivatives: ∂f/∂x = −3x² + 3, ∂f/∂y = 3y² − 3. */
export const grad = (x: number, y: number): Vec => [-3 * x * x + 3, 3 * y * y - 3];

/** The climb along direction u at (x, y): ∇f · û, normalising u internally. */
export const climb = (x: number, y: number, u: Vec): number => {
  const g = grad(x, y);
  const n = Math.hypot(u[0], u[1]);
  if (n < 1e-12) return 0;
  return (g[0] * u[0] + g[1] * u[1]) / n;
};

export interface Level {
  id: number;
  height: number;
  loops: [number, number][][];
}

// Marching-squares edge table: pairs of edges [eA, eB] for each 4-bit corner mask
// (bit 0 = BL, bit 1 = BR, bit 2 = TR, bit 3 = TL; edges 0 = bottom, 1 = right, 2 = top, 3 = left).
const EDGE_PAIRS: readonly (readonly [number, number][])[] = [
  [],
  [[3, 0]],
  [[0, 1]],
  [[3, 1]],
  [[1, 2]],
  [[3, 2], [0, 1]], // saddle (mask 5) — resolved by centre value below
  [[0, 2]],
  [[3, 2]],
  [[2, 3]],
  [[2, 0]],
  [[3, 0], [1, 2]], // saddle (mask 10) — resolved by centre value below
  [[2, 1]],
  [[1, 3]],
  [[1, 0]],
  [[0, 3]],
  [],
];

const NX = 200;
const NY = 132;

function interpEdge(
  edge: number,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  v0: number,
  v1: number,
  v2: number,
  v3: number,
  h: number,
): [number, number] {
  const t = (a: number, b: number) => (Math.abs(b - a) < 1e-15 ? 0.5 : (h - a) / (b - a));
  switch (edge) {
    case 0:
      return [x0 + (x1 - x0) * t(v0, v1), y0];
    case 1:
      return [x1, y0 + (y1 - y0) * t(v1, v2)];
    case 2:
      return [x0 + (x1 - x0) * t(v3, v2), y1];
    default:
      return [x0, y0 + (y1 - y0) * t(v0, v3)];
  }
}

function chainSegments(segs: [[number, number], [number, number]][]): [number, number][][] {
  if (segs.length === 0) return [];
  const scale = 1e6;
  const keyOf = (p: [number, number]) => `${Math.round(p[0] * scale)},${Math.round(p[1] * scale)}`;
  const adj = new Map<string, number[]>();
  const addEnd = (p: [number, number], idx: number) => {
    const k = keyOf(p);
    let list = adj.get(k);
    if (!list) {
      list = [];
      adj.set(k, list);
    }
    list.push(idx);
  };
  for (let i = 0; i < segs.length; i++) {
    addEnd(segs[i][0], i);
    addEnd(segs[i][1], i);
  }

  const used = new Uint8Array(segs.length);
  const close = (a: [number, number], b: [number, number]) =>
    Math.abs(a[0] - b[0]) <= 1e-9 && Math.abs(a[1] - b[1]) <= 1e-9;

  const findNext = (pt: [number, number]): { idx: number; other: [number, number] } | null => {
    const bx = Math.round(pt[0] * scale);
    const by = Math.round(pt[1] * scale);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const list = adj.get(`${bx + dx},${by + dy}`);
        if (!list) continue;
        for (const idx of list) {
          if (used[idx]) continue;
          const [a, b] = segs[idx];
          if (close(a, pt)) return { idx, other: b };
          if (close(b, pt)) return { idx, other: a };
        }
      }
    }
    return null;
  };

  const loops: [number, number][][] = [];
  for (let i = 0; i < segs.length; i++) {
    if (used[i]) continue;
    used[i] = 1;
    const forward: [number, number][] = [segs[i][0], segs[i][1]];
    for (;;) {
      const next = findNext(forward[forward.length - 1]);
      if (!next) break;
      used[next.idx] = 1;
      forward.push(next.other);
    }
    const backward: [number, number][] = [];
    let head = forward[0];
    for (;;) {
      const prev = findNext(head);
      if (!prev) break;
      used[prev.idx] = 1;
      backward.push(prev.other);
      head = prev.other;
    }
    backward.reverse();
    loops.push([...backward, ...forward]);
  }
  return loops;
}

/** Marching squares over the pinned 200 × 132 grid across WINDOW.
 *  Levels are the multiples of step strictly inside (−4, 4), ascending. */
export const contourLevels = (step: number): Level[] => {
  if (step <= 0) return [];
  const xs = new Float64Array(NX);
  const ys = new Float64Array(NY);
  for (let i = 0; i < NX; i++) xs[i] = WINDOW.x0 + ((WINDOW.x1 - WINDOW.x0) * i) / (NX - 1);
  for (let j = 0; j < NY; j++) ys[j] = WINDOW.y0 + ((WINDOW.y1 - WINDOW.y0) * j) / (NY - 1);

  const vals = new Float64Array(NX * NY);
  for (let j = 0; j < NY; j++) {
    const y = ys[j];
    const row = j * NX;
    for (let i = 0; i < NX; i++) vals[row + i] = f(xs[i], y);
  }

  const heights: number[] = [];
  const kMin = Math.ceil(-4 / step);
  const kMax = Math.floor(4 / step);
  for (let k = kMin; k <= kMax; k++) {
    const h = k * step;
    if (h > -4 + 1e-12 && h < 4 - 1e-12) heights.push(h === 0 ? 0 : h);
  }

  return heights.map((height, id) => {
    const segs: [[number, number], [number, number]][] = [];
    for (let j = 0; j < NY - 1; j++) {
      const y0 = ys[j];
      const y1 = ys[j + 1];
      const r0 = j * NX;
      const r1 = (j + 1) * NX;
      for (let i = 0; i < NX - 1; i++) {
        const v0 = vals[r0 + i];
        const v1 = vals[r0 + i + 1];
        const v2 = vals[r1 + i + 1];
        const v3 = vals[r1 + i];
        const mask =
          (v0 >= height ? 1 : 0) |
          (v1 >= height ? 2 : 0) |
          (v2 >= height ? 4 : 0) |
          (v3 >= height ? 8 : 0);
        if (mask === 0 || mask === 15) continue;
        let pairs = EDGE_PAIRS[mask];
        if (mask === 5 || mask === 10) {
          const vc = (v0 + v1 + v2 + v3) * 0.25;
          const above = vc >= height;
          if (mask === 5) pairs = above ? [[3, 2], [0, 1]] : [[3, 0], [1, 2]];
          else pairs = above ? [[3, 0], [1, 2]] : [[3, 2], [0, 1]];
        }
        const x0 = xs[i];
        const x1 = xs[i + 1];
        for (const [eA, eB] of pairs) {
          segs.push([
            interpEdge(eA, x0, x1, y0, y1, v0, v1, v2, v3, height),
            interpEdge(eB, x0, x1, y0, y1, v0, v1, v2, v3, height),
          ]);
        }
      }
    }
    return { id, height, loops: chainSegments(segs) };
  });
};
