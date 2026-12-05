/**
 * The field at rest: a nebula. Particles fill a deep volume around and behind
 * the page: most as faint motes spread evenly, the rest gathered into clouds,
 * some tinted with the page's accent or counter colour. They drift slowly and
 * twinkle. Pure.
 */
import { createRng } from "@/viz/kit/math/rng";

export interface NoiseLayout {
  /**
   * Home position per particle: x and y as fractions of the viewport (the
   * volume reaches well past the edges, so the camera can turn), z as a
   * fraction of the viewport height (negative into the screen).
   */
  hx: Float32Array;
  hy: Float32Array;
  hz: Float32Array;
  /** Phases and rates for drift and twinkle. */
  phase: Float32Array;
  rate: Float32Array;
  /** Base size (px) and brightness. */
  size: Float32Array;
  glow: Float32Array;
  /** 0 plain, 1 accent, 2 counter; `tintAmount` says how strongly. */
  tint: Uint8Array;
  tintAmount: Float32Array;
}

/** The volume's extent: x and y as viewport fractions, z as height fractions. */
export const NEBULA = { x: [-0.5, 1.5], y: [-0.4, 1.4], z: [-1.6, 0.25] } as const;
const CLOUDS = 9;
const CLOUD_SHARE = 0.55;

export function createNoiseLayout(count: number, seed = 7): NoiseLayout {
  const rng = createRng(seed);
  const layout: NoiseLayout = {
    hx: new Float32Array(count),
    hy: new Float32Array(count),
    hz: new Float32Array(count),
    phase: new Float32Array(count),
    rate: new Float32Array(count),
    size: new Float32Array(count),
    glow: new Float32Array(count),
    tint: new Uint8Array(count),
    tintAmount: new Float32Array(count),
  };
  const span = (r: readonly [number, number]) => r[0] + (r[1] - r[0]) * rng.next();
  const clouds = Array.from({ length: CLOUDS }, (_, k) => ({
    x: span([-0.2, 1.2]),
    y: span([-0.1, 1.1]),
    z: span([-1.3, -0.25]),
    // Elongated, tilted blobs read as gas rather than balls.
    sx: 0.08 + 0.2 * rng.next(),
    sy: 0.04 + 0.1 * rng.next(),
    sz: 0.08 + 0.2 * rng.next(),
    lean: (rng.next() - 0.5) * 1.6,
    tint: k % 3,
  }));
  for (let i = 0; i < count; i++) {
    if (rng.next() < CLOUD_SHARE) {
      const c = clouds[Math.floor(rng.next() * CLOUDS)];
      const u = rng.normal(0, c.sx);
      const v = rng.normal(0, c.sy);
      layout.hx[i] = c.x + u * Math.cos(c.lean) - v * Math.sin(c.lean);
      layout.hy[i] = c.y + u * Math.sin(c.lean) + v * Math.cos(c.lean);
      layout.hz[i] = Math.min(NEBULA.z[1], c.z + rng.normal(0, c.sz));
      layout.tint[i] = c.tint;
      layout.tintAmount[i] = c.tint ? 0.45 + 0.45 * rng.next() : 0.001;
    } else {
      layout.hx[i] = span(NEBULA.x);
      layout.hy[i] = span(NEBULA.y);
      // Denser towards the screen plane, thinning into the deep.
      layout.hz[i] = NEBULA.z[1] - (NEBULA.z[1] - NEBULA.z[0]) * Math.pow(rng.next(), 0.8);
    }
    layout.phase[i] = rng.next() * Math.PI * 2;
    layout.rate[i] = 0.15 + 0.35 * rng.next();
    // A few bright stars among many faint motes.
    const bright = rng.next() < 0.04;
    const cloud = layout.tintAmount[i] > 0 || layout.tint[i] > 0;
    // Cloud motes are larger and softer, so a cloud reads as glowing gas.
    // Most are big and faint, overlapping into haze; a few are sharp specks inside it.
    const haze = cloud && rng.next() < 0.7;
    layout.size[i] = bright ? 2.6 + 1.8 * rng.next() : haze ? 5 + 9 * rng.next() : cloud ? 1.6 + 1.6 * rng.next() : 1.1 + 1.4 * rng.next();
    layout.glow[i] = bright ? 0.8 : haze ? 0.05 + 0.07 * rng.next() : cloud ? 0.25 + 0.3 * rng.next() : 0.12 + 0.3 * rng.next();
  }
  return layout;
}

/**
 * Writes noise targets for particles `from` … count−1. `drift` (0 or 1) scales
 * the motion, so reduced motion can hold the field still.
 */
export function writeNoise(
  layout: NoiseLayout,
  from: number,
  count: number,
  width: number,
  height: number,
  time: number,
  drift: number,
  target: Float32Array,
  size: Float32Array,
  alpha: Float32Array,
): void {
  const amp = Math.min(width, height) * 0.03 * drift;
  for (let i = from; i < count; i++) {
    const p = layout.phase[i];
    const w = layout.rate[i];
    const o = i * 3;
    target[o] = layout.hx[i] * width + amp * Math.sin(time * w + p);
    target[o + 1] = layout.hy[i] * height + amp * Math.cos(time * w * 0.8 + p * 1.3);
    target[o + 2] = layout.hz[i] * height + amp * 0.6 * Math.sin(time * w * 0.6 + p * 0.7);
    size[i] = layout.size[i];
    const twinkle = drift ? 0.75 + 0.25 * Math.sin(time * w * 3 + p * 2) : 1;
    alpha[i] = layout.glow[i] * twinkle;
  }
}
