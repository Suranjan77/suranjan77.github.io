import { describe, expect, it } from "vitest";
import { Value } from "@/viz/kit/math/autodiff";
import { backwardOrder, edges, evaluate, forwardOrder, loss, numericGrad, PHASES, phaseView, type Activation, type Params } from "./model";

const cases: [Params, Activation][] = [
  [{ x: 1.5, w: 0.8, b: -0.3, y: 0.5 }, "tanh"],
  [{ x: -0.7, w: 1.9, b: 0.4, y: -1 }, "none"],
  [{ x: 2, w: 0.6, b: 0.2, y: 0.3 }, "relu"],
  [{ x: 1, w: 0.5, b: -1.5, y: 0.8 }, "relu"],
];

describe("chain rule graph", () => {
  it("matches finite differences for every input", () => {
    for (const [params, act] of cases) {
      const { grad } = evaluate(params, act);
      for (const key of ["x", "w", "b", "y"] as const) {
        expect(grad[key]).toBeCloseTo(numericGrad(params, act, key), 6);
      }
    }
  });

  it("agrees with the kit's reverse-mode autodiff", () => {
    for (const [params, act] of cases) {
      const x = new Value(params.x);
      const w = new Value(params.w);
      const b = new Value(params.b);
      const z = w.mul(x).add(b);
      const p = act === "tanh" ? z.tanh() : act === "relu" ? z.relu() : z;
      const L = p.sub(params.y).pow(2);
      L.backward();
      const { grad, value } = evaluate(params, act);
      expect(value.L).toBeCloseTo(L.data, 12);
      expect(grad.w).toBeCloseTo(w.grad, 12);
      expect(grad.x).toBeCloseTo(x.grad, 12);
      expect(grad.b).toBeCloseTo(b.grad, 12);
    }
  });

  it("is the product of local derivatives along the path", () => {
    const [params, act] = cases[0];
    const { grad, local } = evaluate(params, act);
    expect(grad.w).toBeCloseTo(local["e>L"] * local["p>e"] * local["z>p"] * local["u>z"] * local["w>u"], 12);
  });

  it("stops every upstream gradient when a ReLU is off", () => {
    const { grad, value } = evaluate(cases[3][0], "relu");
    expect(value.z).toBeLessThan(0);
    expect(Math.abs(grad.w)).toBe(0);
    expect(Math.abs(grad.b)).toBe(0);
    expect(Math.abs(grad.x)).toBe(0);
    expect(grad.y).not.toBe(0);
    expect(loss(cases[3][0], "relu")).toBeCloseTo(0.64, 12);
  });

  it("reveals values forwards and gradients backwards, one node at a time", () => {
    expect(PHASES).toBe(forwardOrder.length + 1 + backwardOrder.length);
    const start = phaseView(0);
    expect([...start.valued].sort()).toEqual(["b", "w", "x", "y"]);
    expect(start.graded.size).toBe(0);
    const forwardDone = phaseView(forwardOrder.length);
    expect(forwardDone.valued.size).toBe(9);
    expect(forwardDone.graded.size).toBe(0);
    const seeded = phaseView(forwardOrder.length + 1);
    expect([...seeded.graded]).toEqual(["L"]);
    const all = phaseView(PHASES);
    expect(all.graded.size).toBe(9);
    expect(all.direction).toBe("backward");
    // Each backward step lights the edges into the node it processes.
    const first = phaseView(forwardOrder.length + 2);
    expect([...first.active]).toEqual(["e>L"]);
    expect(first.graded.has("e")).toBe(true);
    // Each edge is lit exactly once going forward.
    const lit = new Set<string>();
    for (let k = 1; k <= forwardOrder.length; k++) for (const e of phaseView(k).active) lit.add(e);
    expect(lit.size).toBe(edges.length);
  });
});
