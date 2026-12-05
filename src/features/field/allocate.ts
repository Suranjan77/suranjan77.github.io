/**
 * Chooses which particles of the pool a form borrows, and which slot each one
 * fills, so that the form visibly gathers from somewhere (the law: every
 * arrival has a source). Pure.
 *
 * A form's slots fall into groups by `source`:
 * - group 0 borrows from the lesson's track cloud first, then from the
 *   particles whose homes lie nearest that cloud;
 * - every other group (a wall, an equation) borrows the particles nearest, on
 *   screen, to where that group will form.
 *
 * Within a group, particles and slots are paired along a Hilbert curve over
 * their screen positions, so neighbours stay neighbours: a cloud unfolds into
 * the shape instead of crossing itself.
 */

/** Position of (x, y) in [0, 1)² along a Hilbert curve of 2^order cells per side. */
export function hilbertKey(x: number, y: number, order = 10): number {
  const n = 1 << order;
  let px = Math.max(0, Math.min(n - 1, Math.floor(x * n)));
  let py = Math.max(0, Math.min(n - 1, Math.floor(y * n)));
  let d = 0;
  for (let s = n >> 1; s > 0; s >>= 1) {
    const rx = (px & s) > 0 ? 1 : 0;
    const ry = (py & s) > 0 ? 1 : 0;
    d += s * s * ((3 * rx) ^ ry);
    // Rotate the quadrant so the curve stays continuous.
    if (ry === 0) {
      if (rx === 1) {
        px = s - 1 - px;
        py = s - 1 - py;
      }
      const t = px;
      px = py;
      py = t;
    }
  }
  return d;
}

/** Keys for points (2 floats each) after scaling their bounding box to the unit square. */
function curveKeys(xy: Float32Array, indices: readonly number[]): Map<number, number> {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const i of indices) {
    minX = Math.min(minX, xy[2 * i]);
    maxX = Math.max(maxX, xy[2 * i]);
    minY = Math.min(minY, xy[2 * i + 1]);
    maxY = Math.max(maxY, xy[2 * i + 1]);
  }
  const span = Math.max(maxX - minX, maxY - minY, 1e-9);
  const keys = new Map<number, number>();
  for (const i of indices) keys.set(i, hilbertKey((xy[2 * i] - minX) / span, (xy[2 * i + 1] - minY) / span));
  return keys;
}

export interface AllocationInput {
  /** Slots the form needs. */
  count: number;
  /** Particles in the pool. */
  capacity: number;
  /** Group per slot (length count); absent means every slot is group 0. */
  source?: Uint8Array;
  /** Where each slot will first appear on screen: x, y per slot. */
  slotScreen: Float32Array;
  /** Where each particle is on screen now: x, y per particle. */
  particleScreen: Float32Array;
  /** Each particle's home in the nebula: x, y, z per particle. */
  home: Float32Array;
  /** Each particle's cloud (255 for none). */
  cloud: Uint8Array;
  /** The lesson's cloud, or −1 for none. */
  track: number;
}

/**
 * Returns a permutation of the pool: entry k is the particle (by its current
 * index) that should move to index k. Entries 0 … count−1 are the form's
 * slots in order; the rest keep their current order.
 */
export function allocate(input: AllocationInput): Int32Array {
  const { count, capacity, source, slotScreen, particleScreen, home, cloud, track } = input;
  const taken = new Uint8Array(capacity);
  const groups = new Map<number, number[]>();
  for (let k = 0; k < count; k++) {
    const g = source ? source[k] : 0;
    let list = groups.get(g);
    if (!list) groups.set(g, (list = []));
    list.push(k);
  }
  const chosen = new Map<number, number[]>();
  const take = (g: number, particles: number[]) => chosen.set(g, [...(chosen.get(g) ?? []), ...particles]);

  // 1. The track group takes its own cloud first.
  const trackSlots = groups.get(0) ?? [];
  if (trackSlots.length && track >= 0) {
    const own: number[] = [];
    for (let i = 0; i < capacity && own.length < trackSlots.length; i++) {
      if (cloud[i] === track) {
        own.push(i);
        taken[i] = 1;
      }
    }
    take(0, own);
  }

  // 2. Every other group takes the free particles nearest its place on screen.
  for (const [g, slots] of groups) {
    if (g === 0) continue;
    let cx = 0;
    let cy = 0;
    for (const k of slots) {
      cx += slotScreen[2 * k];
      cy += slotScreen[2 * k + 1];
    }
    cx /= slots.length;
    cy /= slots.length;
    take(g, nearest(capacity, taken, slots.length, (i) => Math.hypot(particleScreen[2 * i] - cx, particleScreen[2 * i + 1] - cy)));
  }

  // 3. The track group tops up from the homes nearest its cloud (or nearest the form, without a track).
  const still = trackSlots.length - (chosen.get(0)?.length ?? 0);
  if (still > 0) {
    let hx = 0;
    let hy = 0;
    let hz = 0;
    let members = 0;
    for (let i = 0; i < capacity; i++) {
      if (cloud[i] !== track || track < 0) continue;
      hx += home[3 * i];
      hy += home[3 * i + 1];
      hz += home[3 * i + 2];
      members++;
    }
    if (members) {
      hx /= members;
      hy /= members;
      hz /= members;
      take(0, nearest(capacity, taken, still, (i) => Math.hypot(home[3 * i] - hx, home[3 * i + 1] - hy, home[3 * i + 2] - hz)));
    } else {
      let cx = 0;
      let cy = 0;
      for (const k of trackSlots) {
        cx += slotScreen[2 * k];
        cy += slotScreen[2 * k + 1];
      }
      cx /= trackSlots.length;
      cy /= trackSlots.length;
      take(0, nearest(capacity, taken, still, (i) => Math.hypot(particleScreen[2 * i] - cx, particleScreen[2 * i + 1] - cy)));
    }
  }

  // Pair particles with slots along the curve, group by group.
  const perm = new Int32Array(capacity);
  for (const [g, slots] of groups) {
    const particles = chosen.get(g) ?? [];
    const slotKeys = curveKeys(slotScreen, slots);
    const particleKeys = curveKeys(particleScreen, particles);
    const orderedSlots = [...slots].sort((a, b) => slotKeys.get(a)! - slotKeys.get(b)!);
    const orderedParticles = [...particles].sort((a, b) => particleKeys.get(a)! - particleKeys.get(b)!);
    orderedSlots.forEach((slot, n) => (perm[slot] = orderedParticles[n]));
  }
  let next = count;
  for (let i = 0; i < capacity; i++) if (!taken[i]) perm[next++] = i;
  return perm;
}

/** The `want` untaken particles with the smallest `distance`; marks them taken. */
function nearest(capacity: number, taken: Uint8Array, want: number, distance: (i: number) => number): number[] {
  const free: number[] = [];
  const d = new Float32Array(capacity);
  for (let i = 0; i < capacity; i++) {
    if (taken[i]) continue;
    free.push(i);
    d[i] = distance(i);
  }
  free.sort((a, b) => d[a] - d[b]);
  const out = free.slice(0, want);
  for (const i of out) taken[i] = 1;
  return out;
}

/** Reorders `values` (stride floats per particle) so index k holds what index perm[k] held. */
export function permute<T extends Float32Array | Uint8Array>(values: T, perm: Int32Array, stride: number, scratch: T): void {
  scratch.set(values);
  for (let k = 0; k < perm.length; k++) {
    const from = perm[k] * stride;
    const to = k * stride;
    for (let c = 0; c < stride; c++) values[to + c] = scratch[from + c];
  }
}
