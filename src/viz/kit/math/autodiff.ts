/**
 * Scalar reverse-mode automatic differentiation: the idea behind every
 * deep-learning framework, small enough to read. Build an expression from
 * `Value`s, call `backward()` on the output, and every input's `grad` holds
 * ∂output/∂input.
 */
export class Value {
  grad = 0;
  /** Propagates this node's grad to its parents (set by the operation that made it). */
  private propagate: () => void = () => {};

  constructor(
    public data: number,
    public readonly parents: readonly Value[] = [],
    public readonly op = "",
    public label = "",
  ) {}

  static of(x: number | Value): Value {
    return x instanceof Value ? x : new Value(x);
  }

  add(other: number | Value): Value {
    const o = Value.of(other);
    const out = new Value(this.data + o.data, [this, o], "+");
    out.propagate = () => {
      this.grad += out.grad;
      o.grad += out.grad;
    };
    return out;
  }

  sub(other: number | Value): Value {
    return this.add(Value.of(other).neg());
  }

  neg(): Value {
    return this.mul(-1);
  }

  mul(other: number | Value): Value {
    const o = Value.of(other);
    const out = new Value(this.data * o.data, [this, o], "×");
    out.propagate = () => {
      this.grad += o.data * out.grad;
      o.grad += this.data * out.grad;
    };
    return out;
  }

  pow(k: number): Value {
    const out = new Value(Math.pow(this.data, k), [this], `^${k}`);
    out.propagate = () => {
      this.grad += k * Math.pow(this.data, k - 1) * out.grad;
    };
    return out;
  }

  tanh(): Value {
    const t = Math.tanh(this.data);
    const out = new Value(t, [this], "tanh");
    out.propagate = () => {
      this.grad += (1 - t * t) * out.grad;
    };
    return out;
  }

  relu(): Value {
    const out = new Value(Math.max(0, this.data), [this], "ReLU");
    out.propagate = () => {
      this.grad += (this.data > 0 ? 1 : 0) * out.grad;
    };
    return out;
  }

  exp(): Value {
    const e = Math.exp(this.data);
    const out = new Value(e, [this], "exp");
    out.propagate = () => {
      this.grad += e * out.grad;
    };
    return out;
  }

  sigmoid(): Value {
    const s = 1 / (1 + Math.exp(-this.data));
    const out = new Value(s, [this], "σ");
    out.propagate = () => {
      this.grad += s * (1 - s) * out.grad;
    };
    return out;
  }

  /** Every node this one depends on, inputs first (a topological order). */
  topological(): Value[] {
    const order: Value[] = [];
    const seen = new Set<Value>();
    const visit = (v: Value) => {
      if (seen.has(v)) return;
      seen.add(v);
      for (const p of v.parents) visit(p);
      order.push(v);
    };
    visit(this);
    return order;
  }

  /** Sets every grad in the graph by the chain rule, from this output back. */
  backward(): Value[] {
    const order = this.topological();
    for (const v of order) v.grad = 0;
    this.grad = 1;
    for (let i = order.length - 1; i >= 0; i--) order[i].propagate();
    return order;
  }
}

/** Central finite difference of f at x: the check every autodiff answer should pass. */
export function finiteDifference(f: (x: number) => number, x: number, h = 1e-5): number {
  return (f(x + h) - f(x - h)) / (2 * h);
}
