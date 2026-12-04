/**
 * A one-neuron computational graph, L = (act(w·x + b) − y)², written out
 * node by node so the forward and backward passes can be stepped through.
 */
export type Activation = "tanh" | "relu" | "none";
export type NodeId = "x" | "w" | "b" | "y" | "u" | "z" | "p" | "e" | "L";

export interface Params {
  x: number;
  w: number;
  b: number;
  y: number;
}

export interface GraphNode {
  id: NodeId;
  /** Symbol shown inside the node: a name for inputs, an operation otherwise. */
  symbol: string;
  /** What the node holds, for the caption. */
  meaning: string;
  input: boolean;
}

export interface GraphEdge {
  from: NodeId;
  to: NodeId;
}

export const nodes: readonly GraphNode[] = [
  { id: "x", symbol: "x", meaning: "input", input: true },
  { id: "w", symbol: "w", meaning: "weight", input: true },
  { id: "b", symbol: "b", meaning: "bias", input: true },
  { id: "y", symbol: "y", meaning: "target", input: true },
  { id: "u", symbol: "×", meaning: "u = w·x", input: false },
  { id: "z", symbol: "+", meaning: "z = u + b", input: false },
  { id: "p", symbol: "act", meaning: "p = act(z)", input: false },
  { id: "e", symbol: "−", meaning: "e = p − y", input: false },
  { id: "L", symbol: "²", meaning: "L = e²", input: false },
];

export const edges: readonly GraphEdge[] = [
  { from: "w", to: "u" },
  { from: "x", to: "u" },
  { from: "u", to: "z" },
  { from: "b", to: "z" },
  { from: "z", to: "p" },
  { from: "p", to: "e" },
  { from: "y", to: "e" },
  { from: "e", to: "L" },
];

/** Operations in forward order; the backward pass visits them in reverse. */
export const forwardOrder: readonly NodeId[] = ["u", "z", "p", "e", "L"];
export const backwardOrder: readonly NodeId[] = ["L", "e", "p", "z", "u"];

export function activate(act: Activation, z: number): number {
  return act === "tanh" ? Math.tanh(z) : act === "relu" ? Math.max(0, z) : z;
}

export function activationSlope(act: Activation, z: number): number {
  if (act === "tanh") {
    const t = Math.tanh(z);
    return 1 - t * t;
  }
  return act === "relu" ? (z > 0 ? 1 : 0) : 1;
}

export interface Evaluation {
  value: Record<NodeId, number>;
  grad: Record<NodeId, number>;
  /** ∂to/∂from for every edge, keyed "from>to". */
  local: Record<string, number>;
}

export function loss(params: Params, act: Activation): number {
  return (activate(act, params.w * params.x + params.b) - params.y) ** 2;
}

/** Forward values, local derivatives and gradients by the chain rule. */
export function evaluate(params: Params, act: Activation): Evaluation {
  const { x, w, b, y } = params;
  const u = w * x;
  const z = u + b;
  const p = activate(act, z);
  const e = p - y;
  const L = e * e;
  const local: Record<string, number> = {
    "w>u": x,
    "x>u": w,
    "u>z": 1,
    "b>z": 1,
    "z>p": activationSlope(act, z),
    "p>e": 1,
    "y>e": -1,
    "e>L": 2 * e,
  };
  const grad = { L: 1 } as Record<NodeId, number>;
  grad.e = local["e>L"] * grad.L;
  grad.p = local["p>e"] * grad.e;
  grad.y = local["y>e"] * grad.e;
  grad.z = local["z>p"] * grad.p;
  grad.u = local["u>z"] * grad.z;
  grad.b = local["b>z"] * grad.z;
  grad.w = local["w>u"] * grad.u;
  grad.x = local["x>u"] * grad.u;
  return { value: { x, w, b, y, u, z, p, e, L }, grad, local };
}

/** Number of phases: 0 is inputs only, then one per forward op, the seed, then one per backward op. */
export const PHASES = forwardOrder.length + 1 + backwardOrder.length;

export interface PhaseView {
  /** Nodes whose forward value is known. */
  valued: Set<NodeId>;
  /** Nodes whose gradient is known. */
  graded: Set<NodeId>;
  /** Edges lit in this phase (forward into the new node, or backward out of it). */
  active: Set<string>;
  direction: "forward" | "backward" | "idle";
}

/** What is known after `phase` steps (0 … PHASES). */
export function phaseView(phase: number): PhaseView {
  const k = Math.max(0, Math.min(PHASES, Math.round(phase)));
  const valued = new Set<NodeId>(["x", "w", "b", "y"]);
  const graded = new Set<NodeId>();
  const active = new Set<string>();
  const nf = forwardOrder.length;
  for (let i = 0; i < Math.min(k, nf); i++) valued.add(forwardOrder[i]);
  if (k >= 1 && k <= nf) for (const e of edges) if (e.to === forwardOrder[k - 1]) active.add(`${e.from}>${e.to}`);
  if (k >= nf + 1) graded.add("L");
  for (let i = 0; i < k - nf - 1; i++) {
    const node = backwardOrder[i];
    for (const e of edges) if (e.to === node) graded.add(e.from);
  }
  if (k > nf + 1) {
    const node = backwardOrder[k - nf - 2];
    for (const e of edges) if (e.to === node) active.add(`${e.from}>${e.to}`);
  }
  return { valued, graded, active, direction: k === 0 ? "idle" : k <= nf ? "forward" : "backward" };
}

/** Central finite difference of the loss with respect to one input. */
export function numericGrad(params: Params, act: Activation, key: keyof Params, h = 1e-5): number {
  const up = { ...params, [key]: params[key] + h };
  const down = { ...params, [key]: params[key] - h };
  return (loss(up, act) - loss(down, act)) / (2 * h);
}
