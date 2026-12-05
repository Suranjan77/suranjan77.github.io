/**
 * The field at rest: a nebula. Particles fill a deep volume around and behind
 * the page: most as faint motes spread evenly, the rest gathered into eight
 * clouds, one per track, each tinted with its track's colour and always in the
 * same place. A lesson borrows its particles from its track's cloud, and they
 * drift home when it lets them go. They drift slowly and twinkle. Pure.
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
  /** The track cloud a particle belongs to (an index into `trackIds`), or NO_CLOUD. */
  cloud: Uint8Array;
  /** How strongly a cloud particle takes its track's colour. */
  tintAmount: Float32Array;
}

/** The volume's extent: x and y as viewport fractions, z as height fractions. */
export const NEBULA = { x: [-0.5, 1.5], y: [-0.4, 1.4], z: [-1.6, 0.25] } as const;
export const NO_CLOUD = 255;
/** One cloud per track. */
export const CLOUDS = 8;
const CLOUD_SHARE = 0.55;

/**
 * Where cloud k sits: evenly round a wide ellipse about the page, at
 * alternating depths, so every page shows a few of them and the camera's
 * heading picks which.
 */
export function cloudCentre(k: number): [number, number, number] {
  const angle = (k / CLOUDS) * Math.PI * 2 + 0.35;
  return [0.5 + 0.62 * Math.cos(angle), 0.5 + 0.46 * Math.sin(angle), -0.45 - 0.35 * (k % 3)];
}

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
    cloud: new Uint8Array(count).fill(NO_CLOUD),
    tintAmount: new Float32Array(count),
  };
  const span = (r: readonly [number, number]) => r[0] + (r[1] - r[0]) * rng.next();
  const clouds = Array.from({ length: CLOUDS }, (_, k) => {
    const [x, y, z] = cloudCentre(k);
    // Elongated, tilted blobs read as gas rather than balls.
    return { x, y, z, sx: 0.1 + 0.08 * rng.next(), sy: 0.05 + 0.05 * rng.next(), sz: 0.1 + 0.1 * rng.next(), lean: (rng.next() - 0.5) * 1.6 };
  });
  for (let i = 0; i < count; i++) {
    if (rng.next() < CLOUD_SHARE) {
      const k = Math.floor(rng.next() * CLOUDS);
      const c = clouds[k];
      const u = rng.normal(0, c.sx);
      const v = rng.normal(0, c.sy);
      layout.hx[i] = c.x + u * Math.cos(c.lean) - v * Math.sin(c.lean);
      layout.hy[i] = c.y + u * Math.sin(c.lean) + v * Math.cos(c.lean);
      layout.hz[i] = Math.min(NEBULA.z[1], c.z + rng.normal(0, c.sz));
      layout.cloud[i] = k;
      layout.tintAmount[i] = 0.45 + 0.45 * rng.next();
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
    const cloud = layout.cloud[i] !== NO_CLOUD;
    // Cloud motes are larger and softer, so a cloud reads as glowing gas.
    // Most are big and faint, overlapping into haze; a few are sharp specks inside it.
    const haze = cloud && rng.next() < 0.7;
    layout.size[i] = bright ? 2.6 + 1.8 * rng.next() : haze ? 5 + 9 * rng.next() : cloud ? 1.6 + 1.6 * rng.next() : 1.1 + 1.4 * rng.next();
    layout.glow[i] = bright ? 0.8 : haze ? 0.05 + 0.07 * rng.next() : cloud ? 0.25 + 0.3 * rng.next() : 0.12 + 0.3 * rng.next();
  }
  return layout;
}

/**
 * Writes noise targets for every particle not marked in `owned` (those a form
 * holds this frame). `drift` (0 or 1) scales the motion, so reduced motion can
 * hold the field still; `recede` (a fraction of the height) pushes the whole
 * nebula deeper, so a form reads first without anything dimming.
 */
export function writeNoise(
  layout: NoiseLayout,
  owned: Uint8Array | null,
  count: number,
  width: number,
  height: number,
  time: number,
  drift: number,
  target: Float32Array,
  size: Float32Array,
  alpha: Float32Array,
  recede = 0,
): void {
  const amp = Math.min(width, height) * 0.03 * drift;
  const back = recede * height;
  for (let i = 0; i < count; i++) {
    if (owned && owned[i]) continue;
    const p = layout.phase[i];
    const w = layout.rate[i];
    const o = i * 3;
    target[o] = layout.hx[i] * width + amp * Math.sin(time * w + p);
    target[o + 1] = layout.hy[i] * height + amp * Math.cos(time * w * 0.8 + p * 1.3);
    target[o + 2] = layout.hz[i] * height - back + amp * 0.6 * Math.sin(time * w * 0.6 + p * 0.7);
    size[i] = layout.size[i];
    // Twinkle is texture (jitter), never a fade: it stays well above zero.
    const twinkle = drift ? 0.75 + 0.25 * Math.sin(time * w * 3 + p * 2) : 1;
    alpha[i] = layout.glow[i] * twinkle;
  }
}
