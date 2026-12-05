/**
 * Particle motion for the field: every particle is tied to its target by a
 * damped spring. Slightly under-damped springs give the field its elastic,
 * physical feel; per-particle stiffness staggers arrivals so forms flow into
 * place instead of snapping. Pure and allocation-free, so it can run for tens
 * of thousands of particles per frame and be unit-tested.
 */

/** Largest single integration step, in seconds. Longer frames are substepped. */
export const MAX_SUBSTEP = 1 / 120;

export interface SpringParams {
  /** Damping ratio: 1 is critical, below 1 overshoots a little. */
  zeta: number;
}

/**
 * Advances `count` particles by `dt` seconds with semi-implicit Euler.
 * `pos`, `vel` and `target` hold xyz triples; `stiffness` holds one spring
 * constant (s⁻²) per particle.
 */
export function stepSprings(
  pos: Float32Array,
  vel: Float32Array,
  target: Float32Array,
  stiffness: Float32Array,
  count: number,
  dt: number,
  { zeta }: SpringParams,
): void {
  if (dt <= 0) return;
  const steps = Math.max(1, Math.ceil(dt / MAX_SUBSTEP));
  const h = dt / steps;
  for (let i = 0; i < count; i++) {
    const k = stiffness[i];
    const c = 2 * zeta * Math.sqrt(k);
    const o = i * 3;
    let px = pos[o];
    let py = pos[o + 1];
    let pz = pos[o + 2];
    let vx = vel[o];
    let vy = vel[o + 1];
    let vz = vel[o + 2];
    const tx = target[o];
    const ty = target[o + 1];
    const tz = target[o + 2];
    for (let s = 0; s < steps; s++) {
      vx += (k * (tx - px) - c * vx) * h;
      vy += (k * (ty - py) - c * vy) * h;
      vz += (k * (tz - pz) - c * vz) * h;
      px += vx * h;
      py += vy * h;
      pz += vz * h;
    }
    pos[o] = px;
    pos[o + 1] = py;
    pos[o + 2] = pz;
    vel[o] = vx;
    vel[o + 1] = vy;
    vel[o + 2] = vz;
  }
}

/** Moves every value of `current` towards `target` with time constant 1/rate seconds. */
export function easeTowards(current: Float32Array, target: Float32Array, length: number, dt: number, rate: number): void {
  const k = 1 - Math.exp(-dt * rate);
  for (let i = 0; i < length; i++) current[i] += (target[i] - current[i]) * k;
}

/**
 * Pushes particles within `radius` of (x, y) outwards, strongest at the
 * centre: the field's response to a touch.
 */
export function radialImpulse(pos: Float32Array, vel: Float32Array, count: number, x: number, y: number, radius: number, strength: number): void {
  const r2 = radius * radius;
  for (let i = 0; i < count; i++) {
    const o = i * 3;
    const dx = pos[o] - x;
    const dy = pos[o + 1] - y;
    const d2 = dx * dx + dy * dy;
    if (d2 >= r2 || d2 < 1e-6) continue;
    const d = Math.sqrt(d2);
    const fall = 1 - d / radius;
    const push = strength * fall * fall;
    vel[o] += (dx / d) * push;
    vel[o + 1] += (dy / d) * push;
  }
}
