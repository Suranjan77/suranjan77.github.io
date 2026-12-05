import { describe, expect, it } from "vitest";
import { allocate, hilbertKey, permute } from "./allocate";

/** A pool of `n` particles on a line, x = i, with the first `inCloud` in cloud 3. */
function pool(n: number, inCloud: number) {
  const particleScreen = new Float32Array(2 * n);
  const home = new Float32Array(3 * n);
  const cloud = new Uint8Array(n).fill(255);
  for (let i = 0; i < n; i++) {
    particleScreen[2 * i] = i;
    particleScreen[2 * i + 1] = 0;
    home[3 * i] = i;
    if (i < inCloud) cloud[i] = 3;
  }
  return { particleScreen, home, cloud };
}

describe("hilbert key", () => {
  it("visits every cell once, and neighbours along the curve are neighbours in space", () => {
    const order = 3;
    const n = 1 << order;
    const seen = new Map<number, [number, number]>();
    for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) seen.set(hilbertKey((x + 0.5) / n, (y + 0.5) / n, order), [x, y]);
    expect(seen.size).toBe(n * n);
    for (let d = 1; d < n * n; d++) {
      const [ax, ay] = seen.get(d - 1)!;
      const [bx, by] = seen.get(d)!;
      expect(Math.abs(ax - bx) + Math.abs(ay - by)).toBe(1);
    }
  });
});

describe("allocation", () => {
  it("is a permutation of the pool", () => {
    const { particleScreen, home, cloud } = pool(50, 10);
    const slotScreen = new Float32Array(2 * 20);
    const perm = allocate({ count: 20, capacity: 50, slotScreen, particleScreen, home, cloud, track: 3 });
    expect([...perm].sort((a, b) => a - b)).toEqual(Array.from({ length: 50 }, (_, i) => i));
  });

  it("borrows the track's cloud first, then the homes nearest it", () => {
    const { particleScreen, home, cloud } = pool(100, 10);
    const slotScreen = new Float32Array(2 * 15);
    const perm = allocate({ count: 15, capacity: 100, slotScreen, particleScreen, home, cloud, track: 3 });
    const used = [...perm.slice(0, 15)].sort((a, b) => a - b);
    expect(used).toEqual(Array.from({ length: 15 }, (_, i) => i));
  });

  it("builds other groups from the particles nearest where they form", () => {
    const { particleScreen, home, cloud } = pool(100, 10);
    const count = 15;
    const source = new Uint8Array(count);
    const slotScreen = new Float32Array(2 * count);
    for (let k = 10; k < count; k++) {
      source[k] = 1;
      slotScreen[2 * k] = 80;
    }
    const perm = allocate({ count, capacity: 100, source, slotScreen, particleScreen, home, cloud, track: 3 });
    for (let k = 10; k < count; k++) expect(Math.abs(perm[k] - 80)).toBeLessThanOrEqual(2);
    for (let k = 0; k < 10; k++) expect(perm[k]).toBeLessThan(10);
  });

  it("keeps order: neighbouring slots get neighbouring particles", () => {
    const { particleScreen, home, cloud } = pool(40, 40);
    const count = 40;
    const slotScreen = new Float32Array(2 * count);
    // Slots in reverse order along the same line.
    for (let k = 0; k < count; k++) slotScreen[2 * k] = count - 1 - k;
    const perm = allocate({ count, capacity: 40, slotScreen, particleScreen, home, cloud, track: 3 });
    for (let k = 0; k < count; k++) expect(perm[k]).toBe(count - 1 - k);
  });

  it("permutes particle state with it", () => {
    const values = new Float32Array([0, 0, 1, 1, 2, 2]);
    permute(values, new Int32Array([2, 0, 1]), 2, new Float32Array(6));
    expect([...values]).toEqual([2, 2, 0, 0, 1, 1]);
  });
});
