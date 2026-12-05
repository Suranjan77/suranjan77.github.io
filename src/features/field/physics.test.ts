import { describe, expect, it } from "vitest";
import { createNoiseLayout, NEBULA, writeNoise } from "./noise";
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
    writeNoise(layout, 0, n, 1000, 800, 0, 0, target, new Float32Array(n), new Float32Array(n));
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

  it("gathers some particles into tinted clouds", () => {
    const layout = createNoiseLayout(3000);
    const tinted = layout.tint.filter((t) => t > 0).length;
    expect(tinted).toBeGreaterThan(300);
    expect(tinted).toBeLessThan(2000);
  });

  it("holds still when drift is off", () => {
    const n = 20;
    const layout = createNoiseLayout(n);
    const a = new Float32Array(n * 3);
    const b = new Float32Array(n * 3);
    writeNoise(layout, 0, n, 800, 600, 0, 0, a, new Float32Array(n), new Float32Array(n));
    writeNoise(layout, 0, n, 800, 600, 9, 0, b, new Float32Array(n), new Float32Array(n));
    expect(Array.from(b)).toEqual(Array.from(a));
  });

  it("writes only the particles a form leaves free", () => {
    const n = 10;
    const target = new Float32Array(n * 3).fill(-1);
    writeNoise(createNoiseLayout(n), 4, n, 800, 600, 0, 1, target, new Float32Array(n), new Float32Array(n));
    expect(Array.from(target.slice(0, 12))).toEqual(new Array(12).fill(-1));
    expect(target[12]).not.toBe(-1);
  });
});
