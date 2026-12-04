import { describe, expect, it } from "vitest";
import { finiteDifference, Value } from "./autodiff";

describe("scalar autodiff", () => {
  it("differentiates sums, products and powers", () => {
    const x = new Value(3);
    const y = new Value(-2);
    const out = x.mul(y).add(x.pow(2)).sub(y);
    out.backward();
    // ∂/∂x (xy + x² − y) = y + 2x; ∂/∂y = x − 1
    expect(x.grad).toBeCloseTo(-2 + 6, 12);
    expect(y.grad).toBeCloseTo(3 - 1, 12);
  });

  it("accumulates gradients when a value is used twice", () => {
    const x = new Value(1.7);
    const out = x.mul(x).mul(x);
    out.backward();
    expect(x.grad).toBeCloseTo(3 * 1.7 * 1.7, 12);
  });

  it("matches finite differences through nonlinearities", () => {
    const f = (v: number, op: "tanh" | "sigmoid" | "exp" | "relu") => {
      const x = new Value(v);
      const out = x.mul(1.3).add(-0.2)[op]().pow(2).mul(0.5);
      out.backward();
      return { value: out.data, grad: x.grad };
    };
    for (const op of ["tanh", "sigmoid", "exp", "relu"] as const) {
      for (const v of [-1.2, 0.4, 2.1]) {
        expect(f(v, op).grad).toBeCloseTo(finiteDifference((t) => f(t, op).value, v), 6);
      }
    }
  });

  it("orders the graph inputs first", () => {
    const a = new Value(1, [], "", "a");
    const b = new Value(2, [], "", "b");
    const c = a.mul(b);
    const d = c.add(a);
    const order = d.topological();
    expect(order.indexOf(a)).toBeLessThan(order.indexOf(c));
    expect(order.indexOf(c)).toBeLessThan(order.indexOf(d));
    expect(order[order.length - 1]).toBe(d);
  });

  it("resets grads between backward passes", () => {
    const x = new Value(2);
    const out = x.pow(3);
    out.backward();
    out.backward();
    expect(x.grad).toBeCloseTo(12, 12);
  });
});
