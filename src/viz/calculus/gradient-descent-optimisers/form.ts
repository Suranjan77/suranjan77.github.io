/**
 * Pilot-grade 3D light instrument for "Gradient descent: momentum and Adam":
 * Sculpted 3D contoured ravine / Rosenbrock banana / saddle floating in open
 * darkness (no box!) with volumetric ribbon-tailed racing comets:
 *   SGD (white), Momentum (amber), RMSProp (cyan), Adam (mint).
 */
import type { Pose } from "@/features/field/camera";
import { drawCircle, toFrame, viewFor, type StageView } from "@/features/field/optics/stage";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldForm, FormFrame } from "@/features/field/types";
import type { Vec } from "@/viz/kit/math/landscapes";
import { optimiserIds, run, terrains, type OptimiserId, type TerrainId } from "./model";

export interface OptimisersLightState {
  terrainId: TerrainId;
  start: Vec;
  progress: number;
  noise: number;
  enabled: Record<OptimiserId, boolean>;
}

const OPT_COLOURS: Record<OptimiserId, readonly [number, number, number]> = {
  sgd: [0.92, 0.9, 0.85],
  momentum: [0.95, 0.62, 0.28],
  rmsprop: [0.38, 0.82, 0.96],
  adam: [0.55, 0.95, 0.68],
};

const MAX_PHOTONS = 1400;

export class OptimisersLightForm implements FieldForm {
  readonly count: number;
  readonly damping = 0.9;
  state: OptimisersLightState;
  private cachedKey = "";
  private paths: Record<OptimiserId, Vec[]> = { sgd: [], momentum: [], rmsprop: [], adam: [] };

  constructor(capacity: number, private view: () => StageView | null, initial: OptimisersLightState) {
    this.count = Math.min(MAX_PHOTONS, maxLessonBudget(capacity));
    this.state = initial;
  }

  private ensurePaths(): void {
    const { terrainId, start, noise } = this.state;
    const key = `${terrainId}|${start[0].toFixed(2)},${start[1].toFixed(2)}|${noise.toFixed(2)}`;
    if (key === this.cachedKey) return;
    this.cachedKey = key;
    const t = terrains[terrainId];
    for (const id of optimiserIds) {
      const lr = id === "sgd" || id === "momentum" ? t.lr : t.adaptiveLr;
      this.paths[id] = run(t.landscape, id, start, { lr, steps: 240, noise, seed: 7 });
    }
  }

  pose(): Pose | null {
    const v = this.view();
    if (!v) return null;
    return { pivotX: v.cx, pivotY: v.cy, yaw: -0.22, pitch: 0.4, zoom: 1 };
  }

  write(frame: FormFrame): void {
    this.ensurePaths();
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.4, 2.5);
    const { terrainId, progress, enabled } = this.state;
    const l = terrains[terrainId].landscape;
    const [x0, x1] = l.domain.x;
    const [y0, y1] = l.domain.y;
    const { accent, counter, ink } = frame.palette;

    const to3 = (sx: number, sy: number, dz = 0): readonly [number, number, number] => {
      const wx = ((sx - x0) / (x1 - x0) - 0.5) * 5.2;
      const wy = ((sy - y0) / (y1 - y0) - 0.5) * 4.2;
      const raw = l.f(sx, sy);
      const z = Math.max(-0.9, Math.min(1.3, Math.log1p(Math.max(0, raw + 1)) * 0.42 - 0.35)) + dz;
      return toFrame(v, wx, wy, z);
    };

    const nTerrain = Math.min(900, Math.floor(this.count * 0.68));
    const side = Math.floor(Math.sqrt(nTerrain));
    const gridCount = side * side;
    for (let i = 0; i < gridCount; i++) {
      const o = i * 3;
      const r = Math.floor(i / side);
      const c = i % side;
      const sx = x0 + (c / (side - 1)) * (x1 - x0);
      const sy = y0 + (r / (side - 1)) * (y1 - y0);
      const q = to3(sx, sy);
      const fv = l.f(sx, sy);
      const band = Math.abs(((Math.log1p(Math.abs(fv)) * 2.5) % 1 + 1) % 1 - 0.5);
      const onLine = band < 0.09 ? 1 : 0;
      const col = fv >= 0 ? counter : accent;
      frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
      frame.colour[o] = col[0] * 0.55 + ink[0] * (0.35 * onLine);
      frame.colour[o + 1] = col[1] * 0.55 + ink[1] * (0.35 * onLine);
      frame.colour[o + 2] = col[2] * 0.55 + ink[2] * (0.35 * onLine);
      frame.size[i] = 2.4 + 2.0 * onLine;
      frame.alpha[i] = 0.08 + 0.28 * onLine;
      frame.free[i] = 0;
    }

    const remaining = this.count - gridCount;
    const perOpt = Math.floor(remaining / optimiserIds.length);
    let slot = gridCount;
    for (const id of optimiserIds) {
      const path = this.paths[id];
      const maxIdx = Math.max(1, Math.floor(progress * (path.length - 1)));
      const col = OPT_COLOURS[id];
      const on = enabled[id];
      for (let j = 0; j < perOpt && slot < this.count; j++, slot++) {
        const o = slot * 3;
        if (!on || path.length === 0) { frame.free[slot] = 1; continue; }
        const frac = j / Math.max(1, perOpt - 1);
        const idx = Math.min(path.length - 1, Math.floor(frac * maxIdx));
        const [px, py] = path[idx];
        const q = to3(Math.max(x0, Math.min(x1, px)), Math.max(y0, Math.min(y1, py)), 0.1);
        const head = frac > 0.88 ? 1 : 0;
        frame.target[o] = q[0]; frame.target[o + 1] = q[1]; frame.target[o + 2] = q[2];
        frame.colour[o] = col[0]; frame.colour[o + 1] = col[1]; frame.colour[o + 2] = col[2];
        frame.size[slot] = head ? 7.2 : 3.4;
        frame.alpha[slot] = head ? 0.92 : 0.28 + 0.4 * frac;
        frame.free[slot] = 0;
      }
    }
    for (; slot < this.count; slot++) frame.free[slot] = 1;
  }

  writeOptics(draw: OpticsDraw, frame: FormFrame): void {
    this.ensurePaths();
    const v = this.view() ?? viewFor(0, 0, frame.width, frame.height, 3.4, 2.5);
    const { terrainId, progress, enabled } = this.state;
    const l = terrains[terrainId].landscape;
    const [x0, x1] = l.domain.x;
    const [y0, y1] = l.domain.y;
    const { ink } = frame.palette;

    const toW = (sx: number, sy: number): [number, number] => [
      ((sx - x0) / (x1 - x0) - 0.5) * 5.2,
      ((sy - y0) / (y1 - y0) - 0.5) * 4.2,
    ];
    const zAt = (sx: number, sy: number) => Math.max(-0.9, Math.min(1.3, Math.log1p(Math.max(0, l.f(sx, sy) + 1)) * 0.42 - 0.35));
    const to3 = (sx: number, sy: number, dz = 0.09): readonly [number, number, number] => {
      const [wx, wy] = toW(sx, sy);
      return toFrame(v, wx, wy, zAt(sx, sy) + dz);
    };

    for (const id of optimiserIds) {
      if (!enabled[id]) continue;
      const path = this.paths[id];
      const maxIdx = Math.min(path.length - 1, Math.floor(progress * (path.length - 1)));
      const col = OPT_COLOURS[id];
      const stride = Math.max(1, Math.floor(maxIdx / 85));
      for (let i = 0; i < maxIdx; i += stride) {
        const next = Math.min(maxIdx, i + stride);
        const [ax, ay] = path[i];
        const [bx, by] = path[next];
        if (Math.abs(ax) > 10 || Math.abs(bx) > 10) break;
        const frac = i / Math.max(1, maxIdx);
        draw.ribbon(to3(ax, ay), to3(bx, by), 2.0 + 3.2 * frac, 2.0 + 3.2 * frac, col, 0.25 + 0.48 * frac);
      }
      if (maxIdx < path.length) {
        const [hx, hy] = path[maxIdx];
        if (Math.abs(hx) <= 10 && Math.abs(hy) <= 10) {
          const [wx, wy] = toW(hx, hy);
          drawCircle(draw, v, wx, wy, 0.1, col, 0.98, 2.4, 20, zAt(hx, hy) + 0.12);
        }
      }
    }

    if (l.minimum) {
      const [mx, my] = l.minimum;
      const [wx, wy] = toW(mx, my);
      drawCircle(draw, v, wx, wy, 0.16, ink, 0.92, 2.0, 24, zAt(mx, my) + 0.1, true);
    }
  }
}
