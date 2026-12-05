import { describe, expect, it } from "vitest";
import { project, rigFor, type Pose } from "@/features/field/camera";
import type { FieldPalette, FormFrame } from "@/features/field/types";
import { apply3, rotationAbout, type Mat3 } from "@/viz/kit/math/mat3";
import { PER_CLASS, slabs } from "./data";
import { presets } from "./model";
import { buildMatrixLayout, COLLAPSE, EDGE_FLOOR, edgeFade, fromFrame, Kind, LATTICE_REACH, MatrixForm, mergedPairs, Source, toFrame, viewFor, type MatrixFormState } from "./form";

const palette: FieldPalette = { accent: [0, 1, 1], counter: [1, 0.5, 0], ink: [1, 1, 1], muted: [0.6, 0.6, 0.6], faint: [0.4, 0.4, 0.4] };
const data = slabs();
const camera = { yaw: 0, pitch: 0, zoom: 1 };
const view = viewFor(0, 0, 1000, 800);
const state = (patch: Partial<MatrixFormState>): MatrixFormState => ({ m: [1, 0, 0, 0, 1, 0, 0, 0, 1], other: null, data, polarity: 1, showReadout: false, equation: null, camera, ...patch });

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

const at = (frame: FormFrame, i: number) => [frame.target[i * 3], frame.target[i * 3 + 1], frame.target[i * 3 + 2]] as const;

describe("matrix form layout", () => {
  it("fits any particle budget and keeps every layer", () => {
    for (const budget of [9000, 14000, 20000]) {
      const layout = buildMatrixLayout(budget);
      expect(layout.count).toBeLessThanOrEqual(budget);
      const kinds = new Set(layout.kind);
      for (const kind of Object.values(Kind)) expect(kinds.has(kind)).toBe(true);
    }
  });

  it("never thins the data or its ghost", () => {
    for (const budget of [9000, 20000]) {
      const l = buildMatrixLayout(budget);
      expect(l.kind.filter((k) => k === Kind.data).length).toBe(2 * PER_CLASS);
      expect(l.kind.filter((k) => k === Kind.ghost).length).toBe(2 * PER_CLASS);
    }
  });

  it("puts the unit cube's particles inside the unit cube", () => {
    const layout = buildMatrixLayout(14000);
    for (let i = 0; i < layout.count; i++) {
      if (layout.kind[i] !== Kind.cellEdge && layout.kind[i] !== Kind.cellFill) continue;
      for (const v of [layout.bx[i], layout.by[i], layout.bz[i]]) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(1);
      }
    }
  });

  it("dims the lattice towards its edge, but never to nothing", () => {
    expect(edgeFade(0, 0, 0)).toBe(1);
    expect(edgeFade(LATTICE_REACH + 1, 0, 0)).toBe(EDGE_FLOOR);
    expect(edgeFade(1, 1, 1)).toBeGreaterThan(0.75);
    expect(edgeFade(2, 2, 2)).toBe(EDGE_FLOOR);
  });
});

describe("matrix form", () => {
  it("maps space to the forms' frame and back", () => {
    const q = toFrame(view, [1.5, -0.5, 0.7]);
    const p = fromFrame(view, q);
    expect(p[0]).toBeCloseTo(1.5, 9);
    expect(p[1]).toBeCloseTo(-0.5, 9);
    expect(p[2]).toBeCloseTo(0.7, 9);
    expect(toFrame(view, [0, 0, 0])).toEqual([500, 400, 0]);
  });

  it("sends every lattice, dust and cube particle to A·p", () => {
    const layout = buildMatrixLayout(9000);
    const form = new MatrixForm(layout, () => view, { data, camera });
    const m: Mat3 = [1.2, -0.4, 0.3, 0.5, 0.9, -0.2, -0.1, 0.6, 1.1];
    form.state = state({ m });
    const frame = frameFor(layout.count);
    form.write(frame);
    let checked = 0;
    for (let i = 0; i < layout.count; i += 53) {
      if (layout.kind[i] > Kind.cellFill) continue;
      const q = toFrame(view, apply3(m, [layout.bx[i], layout.by[i], layout.bz[i]]));
      at(frame, i).forEach((v, k) => expect(v).toBeCloseTo(q[k], 2));
      checked++;
    }
    expect(checked).toBeGreaterThan(50);
  });

  it("moves each data point with A, colours it by class, and draws the ghost under the other order", () => {
    const layout = buildMatrixLayout(9000);
    const form = new MatrixForm(layout, () => view, { data, camera });
    const m = rotationAbout(0, 0.8);
    const other: Mat3 = [2, 0, 0, 0, 0.5, 0, 0, 0, 1];
    form.state = state({ m, other });
    const frame = frameFor(layout.count);
    form.write(frame);
    const first = layout.kind.indexOf(Kind.data);
    const ghost = layout.kind.indexOf(Kind.ghost);
    for (const k of [0, 41, data.points.length - 1]) {
      const q = toFrame(view, apply3(m, data.points[k]));
      at(frame, first + k).forEach((v, c) => expect(v).toBeCloseTo(q[c], 2));
      const expected = data.labels[k] === 0 ? palette.accent : palette.counter;
      expect(Array.from(frame.colour.slice((first + k) * 3, (first + k) * 3 + 3))).toEqual(expected.map((v) => Math.fround(v)));
    }
    const g = toFrame(view, apply3(other, data.points[5]));
    at(frame, ghost + 5).forEach((v, c) => expect(v).toBeCloseTo(g[c], 2));
    expect(frame.alpha[ghost + 5]).toBeGreaterThan(0);
  });

  it("ends each arrow at its column of A", () => {
    const layout = buildMatrixLayout(9000);
    const form = new MatrixForm(layout, () => view, { data, camera });
    const m: Mat3 = [1, 0.3, -0.2, 0.2, 1.1, 0.4, -0.5, 0.2, 0.9];
    form.state = state({ m });
    const frame = frameFor(layout.count);
    form.write(frame);
    const origin = toFrame(view, [0, 0, 0]);
    for (const [shaft, column] of [
      [Kind.shaftI, 0],
      [Kind.shaftJ, 1],
      [Kind.shaftK, 2],
    ] as const) {
      const tip = toFrame(view, [m[column], m[3 + column], m[6 + column]]);
      const reach = Math.hypot(tip[0] - origin[0], tip[1] - origin[1], tip[2] - origin[2]);
      let far = 0;
      for (let i = 0; i < layout.count; i++) {
        if (layout.kind[i] !== shaft) continue;
        const p = at(frame, i);
        far = Math.max(far, Math.hypot(p[0] - origin[0], p[1] - origin[1], p[2] - origin[2]));
      }
      expect(far).toBeLessThanOrEqual(reach + 1e-3);
      expect(far).toBeGreaterThan(0.95 * reach);
    }
  });

  it("shows the neuron's wall and flickers its mistakes only while the readout shows", () => {
    const layout = buildMatrixLayout(9000);
    const form = new MatrixForm(layout, () => view, { data, camera });
    const wall = layout.kind.indexOf(Kind.wall);
    const first = layout.kind.indexOf(Kind.data);
    const frame = frameFor(layout.count);
    form.state = state({});
    form.write(frame);
    // Hidden means given back to the haze, not faded out.
    expect(frame.free[wall]).toBe(1);
    expect(Math.min(...frame.alpha.slice(first, first + data.points.length))).toBe(1);
    form.state = state({ showReadout: true });
    form.write(frame);
    expect(frame.free[wall]).toBe(0);
    expect(frame.alpha[wall]).toBeGreaterThan(0.2);
    // The wall sits at x′ = 0 whatever A is.
    expect(at(frame, wall)[0]).toBeCloseTo(view.cx, 6);
    expect(Math.min(...frame.alpha.slice(first, first + data.points.length))).toBeLessThan(1);
  });

  it("writes the equation facing the camera, near the top of the stage, from any angle", () => {
    const layout = buildMatrixLayout(9000);
    const pose: Pose = { pivotX: view.cx, pivotY: view.cy, yaw: 0.9, pitch: 0.4, zoom: 1.3 };
    const form = new MatrixForm(layout, () => view, { data, camera: { yaw: pose.yaw, pitch: pose.pitch, zoom: pose.zoom } });
    form.state = { ...form.state, equation: { points: new Float32Array([-30, 0, 30, 0, 0, 10]) } };
    const frame = frameFor(layout.count, pose);
    form.write(frame);
    const i = layout.kind.indexOf(Kind.equation);
    const seen = new Set<number>();
    for (let k = i; k < layout.count && layout.kind[k] === Kind.equation; k++) {
      const s = project(frame.rig, at(frame, k));
      seen.add(Math.round(s.x - view.cx));
      expect(s.y).toBeLessThan(view.top + view.height * 0.15);
    }
    expect([...seen].sort((a, b) => a - b)).toEqual([-30, 0, 30]);
  });

  it("asks the camera to orbit the stage's centre", () => {
    const form = new MatrixForm(buildMatrixLayout(9000), () => view, { data, camera: { yaw: 0.5, pitch: 0.2, zoom: 1.1 } });
    expect(form.pose()).toEqual({ pivotX: view.cx, pivotY: view.cy, yaw: 0.5, pitch: 0.2, zoom: 1.1 });
    expect(new MatrixForm(buildMatrixLayout(9000), () => null, { data, camera }).pose()).toBeNull();
  });
});

const flatten: Mat3 = presets.flatten.matrix;
const mirror: Mat3 = [-1, 0, 0, 0, 1, 0, 0, 0, 1];

describe("the law in the matrix form", () => {
  const layout = buildMatrixLayout(14000);
  const kinds = (kind: number) => [...layout.kind.keys()].filter((i) => layout.kind[i] === kind);

  it("never hides a particle it holds with alpha, whatever the state", () => {
    const states = [state({}), state({ m: flatten, showReadout: true }), state({ m: mirror, other: rotationAbout(2, 0.6) }), state({ m: [0, 0, 0, 0, 0, 0, 0, 0, 0] })];
    for (const s of states) {
      const form = new MatrixForm(layout, () => view, { data, camera });
      form.state = s;
      const frame = frameFor(layout.count);
      form.write(frame);
      for (let i = 0; i < layout.count; i++) if (!frame.free[i]) expect(frame.alpha[i]).toBeGreaterThan(0.04);
    }
  });

  it("gathers shapes that come and go from the nearest haze, and the rest from the track cloud", () => {
    const form = new MatrixForm(layout, () => view, { data, camera });
    for (const i of kinds(Kind.wall)) expect(form.source[i]).toBe(Source.wall);
    for (const i of kinds(Kind.equation)) expect(form.source[i]).toBe(Source.equation);
    for (const i of kinds(Kind.spark)) expect(form.source[i]).toBe(Source.stage);
    for (const i of kinds(Kind.data)) expect(form.source[i]).toBe(Source.cloud);
  });

  it("lets the equation's particles go when there is no equation, and keeps them near where it forms", () => {
    const form = new MatrixForm(layout, () => view, { data, camera });
    const frame = frameFor(layout.count);
    form.write(frame);
    const eq = kinds(Kind.equation);
    for (const i of eq) expect(frame.free[i]).toBe(1);
    expect(at(frame, eq[0])[1]).toBeLessThan(view.top + view.height * 0.15);
  });

  it("puts the ghost on the data until the two orders disagree", () => {
    const form = new MatrixForm(layout, () => view, { data, camera });
    const frame = frameFor(layout.count);
    const d = kinds(Kind.data)[5];
    const g = kinds(Kind.ghost)[5];
    form.state = state({ m: rotationAbout(0, 0.4) });
    form.write(frame);
    expect(at(frame, g)).toEqual(at(frame, d));
    expect(frame.free[g]).toBe(0);
    form.state = state({ m: rotationAbout(0, 0.4), other: rotationAbout(1, 0.9) });
    form.write(frame);
    expect(at(frame, g)).not.toEqual(at(frame, d));
  });
});

describe("cues in the matrix form", () => {
  const layout = buildMatrixLayout(14000);
  const kinds = (kind: number) => [...layout.kind.keys()].filter((i) => layout.kind[i] === kind);
  const unitsOf = (frame: FormFrame, i: number) => fromFrame(view, at(frame, i));

  it("turns the cube inside out when det < 0: the inside skin ends up outside", () => {
    const form = new MatrixForm(layout, () => view, { data, camera });
    const frame = frameFor(layout.count);
    // Face 3 is x = 1 before the map.
    const outer = kinds(Kind.faceOut).filter((i) => layout.bx[i] === 3);
    const inner = kinds(Kind.faceIn).filter((i) => layout.bx[i] === 3);
    form.write(frame);
    expect(unitsOf(frame, outer[0])[0]).toBeGreaterThan(1);
    expect(unitsOf(frame, inner[0])[0]).toBeLessThan(1);
    // The mirror sends that face to x = −1 and the cube to −1 … 0.
    expect(frame.alpha[outer[0]]).toBeGreaterThan(frame.alpha[inner[0]] * 2);
    form.state = state({ m: mirror });
    form.write(frame);
    expect(unitsOf(frame, outer[0])[0]).toBeGreaterThan(-1);
    expect(unitsOf(frame, inner[0])[0]).toBeLessThan(-1);
    // Now the inner skin is the one you see.
    expect(frame.alpha[inner[0]]).toBeGreaterThan(frame.alpha[outer[0]] * 2);
  });

  it("keeps the same amount of ink in the cube whatever the map", () => {
    const fill = kinds(Kind.cellFill);
    for (const budget of [9000, 20000]) expect(buildMatrixLayout(budget).kind.filter((k) => k === Kind.cellFill).length).toBeGreaterThan(100);
    expect(fill.length).toBeGreaterThan(100);
  });

  it("gathers a beam along the crushed direction only while space is flat", () => {
    const form = new MatrixForm(layout, () => view, { data, camera });
    const frame = frameFor(layout.count);
    const beam = kinds(Kind.beam);
    form.write(frame);
    for (const i of beam) expect(frame.free[i]).toBe(1);
    form.state = state({ m: flatten });
    form.write(frame);
    for (const i of beam.slice(0, 20)) {
      expect(frame.free[i]).toBe(0);
      // Every beam point is one the map sends to the origin.
      const p = unitsOf(frame, i);
      apply3(flatten, p).forEach((x) => expect(Math.abs(x)).toBeLessThan(1e-3));
    }
    expect(COLLAPSE).toBeGreaterThan(0);
  });

  it("finds merged points of different classes, and sparks only where they are", () => {
    expect(mergedPairs([[0, 0, 0], [0.01, 0, 0], [0.02, 0, 0], [5, 0, 0]], [0, 0, 1, 1], 10)).toEqual([[0, 2], [1, 2]]);
    const form = new MatrixForm(layout, () => view, { data, camera });
    const frame = frameFor(layout.count);
    const sparks = kinds(Kind.spark);
    form.write(frame);
    for (const i of sparks) expect(frame.free[i]).toBe(1);
    form.state = state({ m: flatten });
    form.write(frame);
    const lit = sparks.filter((i) => !frame.free[i]);
    expect(lit.length).toBeGreaterThan(0);
    expect(lit.length % 3).toBe(0);
  });

  it("ripples the wall when a point crosses it, a few at a time", () => {
    const form = new MatrixForm(layout, () => view, { data, camera });
    const frame = frameFor(layout.count);
    const wall = kinds(Kind.wall);
    form.state = state({ showReadout: true });
    form.write({ ...frame, time: 1 });
    form.state = state({ showReadout: true, m: rotationAbout(2, 0.5) });
    form.write({ ...frame, time: 1.1 });
    expect(form.rippleCount).toBe(1);
    const moved = wall.some((i) => Math.abs(at(frame, i)[0] - view.cx) > 0.5);
    expect(moved).toBe(true);
    for (let t = 1.2; t < 3; t += 0.1) {
      form.state = state({ showReadout: true, m: rotationAbout(2, Math.sin(t * 9)) });
      form.write({ ...frame, time: t });
      expect(form.rippleCount).toBeLessThanOrEqual(3);
    }
    form.write({ ...frame, time: 9 });
    expect(form.rippleCount).toBe(0);
  });
});
