import { describe, expect, it } from "vitest";
import { rigFor, type Pose } from "@/features/field/camera";
import { maxLessonBudget, type OpticsDraw } from "@/features/field/optics/types";
import type { FieldPalette, FormFrame } from "@/features/field/types";
import { apply, rotation, type Mat2 } from "@/viz/kit/math/mat2";
import { bands, PER_CLASS } from "./data";
import { buildMatrixLayout, fromFrame, Kind, MatrixForm, toFrame, viewFor, type MatrixLightState } from "./form";
import { presets } from "./model";

const palette: FieldPalette = { accent: [0.07, 0.71, 0.77], counter: [0.95, 0.25, 0.26], ink: [1, 1, 1], muted: [0.6, 0.6, 0.6], faint: [0.4, 0.4, 0.4] };
const data = bands();
const camera = { yaw: 0, pitch: 0.08, zoom: 1 };
const view = viewFor(0, 0, 1000, 800);

function frameFor(count: number, pose: Pose = { pivotX: view.cx, pivotY: view.cy, ...camera }): FormFrame {
  return {
    time: 0,
    dt: 1 / 60,
    width: 1000,
    height: 800,
    palette,
    rig: rigFor(pose, 800, 30),
    target: new Float32Array(count * 3),
    colour: new Float32Array(count * 3),
    size: new Float32Array(count),
    alpha: new Float32Array(count),
    free: new Uint8Array(count),
  };
}

function state(patch: Partial<MatrixLightState> = {}): MatrixLightState {
  return {
    a: [1, 0, 0, 1],
    b: presets.turn.matrix,
    order: "off",
    swapT: 0,
    m: [1, 0, 0, 1],
    data,
    showStrip: false,
    showUnitSquare: false,
    showRail: false,
    pins: [],
    tension: null,
    camera,
    ...patch,
  };
}

function spyOptics() {
  let ribbons = 0;
  let lines = 0;
  let quads = 0;
  let addQuads = 0;
  const draw: OpticsDraw = {
    ribbon: () => { ribbons++; },
    line: () => { lines++; },
    quad: (_p0, _p1, _p2, _p3, _c, _a, additive) => {
      if (additive) addQuads++;
      else quads++;
    },
  };
  return { draw, counts: () => ({ ribbons, lines, quads, addQuads }) };
}

describe("matrix light form", () => {
  it("stays strictly inside the 65% photon borrow cap on every device tier", () => {
    for (const cap of [9000, 14000, 20000]) {
      const layout = buildMatrixLayout(cap);
      expect(layout.count).toBeLessThanOrEqual(maxLessonBudget(cap));
      expect(layout.kind.filter((k) => k === Kind.star).length).toBe(2 * PER_CLASS);
    }
  });

  it("maps 2D constellation stars to A·p on the flat screen (z = 0) with constant per-photon alpha", () => {
    const layout = buildMatrixLayout(9000);
    const form = new MatrixForm(layout, () => view, { data, camera });
    const m: Mat2 = [1.3, -0.4, 0.5, 0.85];
    form.state = state({ a: m, m });
    const frame = frameFor(layout.count);
    form.write(frame);

    for (const k of [0, 37, data.points.length - 1]) {
      const [wx, wy] = apply(m, data.points[k]);
      const expected = toFrame(view, [wx, wy, 0]);
      expect(frame.target[k * 3]).toBeCloseTo(expected[0], 3);
      expect(frame.target[k * 3 + 1]).toBeCloseTo(expected[1], 3);
      expect(frame.target[k * 3 + 2]).toBeCloseTo(0, 5);
      expect(frame.free[k]).toBe(0);
      expect(frame.alpha[k]).toBeGreaterThan(0.1);
    }
  });

  it("releases source-plate photons back to the nebula when the 3D rail is not active", () => {
    const layout = buildMatrixLayout(9000);
    const form = new MatrixForm(layout, () => view, { data, camera });
    const firstSource = layout.kind.indexOf(Kind.source);
    expect(firstSource).toBeGreaterThan(0);

    const frame = frameFor(layout.count);
    form.state = state({ showRail: false });
    form.write(frame);
    expect(frame.free[firstSource]).toBe(1);

    form.state = state({ showRail: true, order: "AB" });
    form.write(frame);
    expect(frame.free[firstSource]).toBe(0);
  });

  it("emits additive shadow strip cells when showStrip is on, and 3D rail lenses when showRail is on", () => {
    const layout = buildMatrixLayout(9000);
    const form = new MatrixForm(layout, () => view, { data, camera });
    const frame = frameFor(layout.count);

    const s1 = spyOptics();
    form.state = state({ showStrip: false, showRail: false });
    form.writeOptics(s1.draw, frame);
    expect(s1.counts().addQuads).toBe(0);

    const s2 = spyOptics();
    form.state = state({ showStrip: true, showRail: true, order: "AB", m: rotation(0.5) });
    form.writeOptics(s2.draw, frame);
    expect(s2.counts().addQuads).toBeGreaterThan(10);
    expect(s2.counts().ribbons).toBeGreaterThan(20);
    expect(s2.counts().lines).toBeGreaterThan(50);
  });

  it("round-trips world and frame coordinates cleanly", () => {
    const q = toFrame(view, [1.2, -0.7, -1.1]);
    const p = fromFrame(view, q);
    expect(p[0]).toBeCloseTo(1.2, 9);
    expect(p[1]).toBeCloseTo(-0.7, 9);
    expect(p[2]).toBeCloseTo(-1.1, 9);
  });
});
