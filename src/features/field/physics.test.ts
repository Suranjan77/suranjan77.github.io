import { describe, expect, it } from "vitest";
import { CLOUDS, cloudCentre, createNoiseLayout, NEBULA, NO_CLOUD, writeNoise } from "./noise";
import { easeTowards, radialImpulse, stepSprings } from "./physics";

const triple = (x: number, y: number, z: number) => new Float32Array([x, y, z]);

describe("field physics", () => {
  it("springs settle on their targets", () => {
    const pos = triple(0, 0, 0);
    const vel = triple(0, 0, 0);
    const target = triple(100, -50, 20);
    for (let i = 0; i < 300; i++) stepSprings(pos, vel, target, new Float32Array([40]), 1, 1 / 60, { zeta: 0.68 });
    expect(pos[0]).toBeCloseTo(100, 1);
    expect(pos[1]).toBeCloseTo(-50, 1);
    expect(pos[2]).toBeCloseTo(20, 1);
  });

  it("overshoots a little when under-damped, never when critically damped", () => {
    const peak = (zeta: number) => {
      const pos = triple(0, 0, 0);
      const vel = triple(0, 0, 0);
      let max = 0;
      for (let i = 0; i < 400; i++) {
        stepSprings(pos, vel, triple(1, 0, 0), new Float32Array([40]), 1, 1 / 60, { zeta });
        max = Math.max(max, pos[0]);
      }
      return max;
    };
    expect(peak(0.68)).toBeGreaterThan(1.02);
    expect(peak(0.68)).toBeLessThan(1.1);
    expect(peak(1)).toBeLessThanOrEqual(1.0001);
  });

  it("gives the same motion for one long frame as for many short ones", () => {
    const run = (frames: number) => {
      const pos = triple(0, 0, 0);
      const vel = triple(0, 0, 0);
      for (let i = 0; i < frames; i++) stepSprings(pos, vel, triple(10, 0, 0), new Float32Array([30]), 1, 0.2 / frames, { zeta: 0.7 });
      return pos[0];
    };
    expect(run(1)).toBeCloseTo(run(24), 1);
  });

  it("eases values towards their targets without passing them", () => {
    const current = new Float32Array([0, 10]);
    easeTowards(current, new Float32Array([1, 0]), 2, 0.1, 5);
    expect(current[0]).toBeGreaterThan(0);
    expect(current[0]).toBeLessThan(1);
    expect(current[1]).toBeLessThan(10);
    expect(current[1]).toBeGreaterThan(0);
  });

  it("pushes nearby particles outwards and leaves distant ones alone", () => {
    const pos = new Float32Array([10, 0, 0, 0, -20, 0, 500, 0, 0]);
    const vel = new Float32Array(9);
    radialImpulse(pos, vel, 3, 0, 0, 100, 300);
    expect(vel[0]).toBeGreaterThan(0);
    expect(vel[4]).toBeLessThan(0);
    expect(vel[6]).toBe(0);
  });
});

describe("field noise", () => {
  it("is reproducible from its seed", () => {
    expect(createNoiseLayout(50, 4).hx).toEqual(createNoiseLayout(50, 4).hx);
  });

  it("fills a deep volume around the viewport, mostly within the nebula's bounds", () => {
    const n = 4000;
    const layout = createNoiseLayout(n);
    const target = new Float32Array(n * 3);
    writeNoise(layout, null, n, 1000, 800, 0, 0, target, new Float32Array(n), new Float32Array(n));
    let inside = 0;
    let deep = 0;
    for (let i = 0; i < n; i++) {
      const x = target[i * 3] / 1000;
      const y = target[i * 3 + 1] / 800;
      const z = target[i * 3 + 2] / 800;
      expect(z).toBeLessThanOrEqual(NEBULA.z[1] + 1e-6);
      if (x >= NEBULA.x[0] && x <= NEBULA.x[1] && y >= NEBULA.y[0] && y <= NEBULA.y[1] && z >= NEBULA.z[0]) inside++;
      if (z < -0.8) deep++;
    }
    expect(inside / n).toBeGreaterThan(0.97);
    expect(deep / n).toBeGreaterThan(0.15);
  });

  it("gathers about half the particles into one cloud per track, each at its own fixed place", () => {
    const layout = createNoiseLayout(8000);
    const members = new Array(CLOUDS).fill(0);
    const sums = Array.from({ length: CLOUDS }, () => [0, 0]);
    for (let i = 0; i < 8000; i++) {
      const k = layout.cloud[i];
      if (k === NO_CLOUD) continue;
      members[k]++;
      sums[k][0] += layout.hx[i];
      sums[k][1] += layout.hy[i];
    }
    const total = members.reduce((a, b) => a + b, 0);
    expect(total / 8000).toBeGreaterThan(0.45);
    expect(total / 8000).toBeLessThan(0.65);
    for (let k = 0; k < CLOUDS; k++) {
      expect(members[k]).toBeGreaterThan(300);
      const [x, y] = cloudCentre(k);
      expect(Math.abs(sums[k][0] / members[k] - x)).toBeLessThan(0.05);
      expect(Math.abs(sums[k][1] / members[k] - y)).toBeLessThan(0.05);
    }
    // The same place whatever the pool's size: a cloud is a landmark.
    expect(createNoiseLayout(9000).cloud.filter((k) => k === 2).length).toBeGreaterThan(300);
  });

  it("recedes in depth instead of dimming", () => {
    const n = 50;
    const layout = createNoiseLayout(n);
    const near = new Float32Array(n * 3);
    const far = new Float32Array(n * 3);
    const a = new Float32Array(n);
    const b = new Float32Array(n);
    writeNoise(layout, null, n, 800, 600, 0, 0, near, new Float32Array(n), a);
    writeNoise(layout, null, n, 800, 600, 0, 0, far, new Float32Array(n), b, 0.3);
    for (let i = 0; i < n; i++) expect(far[i * 3 + 2]).toBeCloseTo(near[i * 3 + 2] - 180, 3);
    expect(Array.from(b)).toEqual(Array.from(a));
  });

  it("holds still when drift is off", () => {
    const n = 20;
    const layout = createNoiseLayout(n);
    const a = new Float32Array(n * 3);
    const b = new Float32Array(n * 3);
    writeNoise(layout, null, n, 800, 600, 0, 0, a, new Float32Array(n), new Float32Array(n));
    writeNoise(layout, null, n, 800, 600, 9, 0, b, new Float32Array(n), new Float32Array(n));
    expect(Array.from(b)).toEqual(Array.from(a));
  });

  it("writes only the particles a form leaves free", () => {
    const n = 10;
    const target = new Float32Array(n * 3).fill(-1);
    const owned = new Uint8Array(n);
    owned.fill(1, 0, 4);
    writeNoise(createNoiseLayout(n), owned, n, 800, 600, 0, 1, target, new Float32Array(n), new Float32Array(n));
    expect(Array.from(target.slice(0, 12))).toEqual(new Array(12).fill(-1));
    expect(target[12]).not.toBe(-1);
  });
});
