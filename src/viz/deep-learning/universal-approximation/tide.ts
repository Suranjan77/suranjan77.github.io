import { evaluate, sampleXs } from "./model";
import { curve, interpolation, removeRectifiers, traceHinge } from "./hinges";

const place = [0, -3, 3, .01] as const;
export const spec = { pieces: [2, 1, 6, 1], own: [0, 0, 5, 1], k1: place, k2: place, k3: place, k4: place, k5: place, hinge: [0, 0, 4, 1], offset: [0, -1, 1, .25], jump: [0, -6, 4, .25], probe: [-.5, -3, 3, .25], linear: [0, 0, 1, 1], error: [0, 0, 2, 1] } as const;

export type State = Record<keyof typeof spec, number>;
const xs = sampleXs();

export function survey(state: State) {
  const { offset, jump, probe, linear } = state;
  const knots = state.own ? [state.k1, state.k2, state.k3, state.k4, state.k5].slice(0, state.own).sort((a, b) => a - b)
    : Array.from({ length: state.pieces - 1 }, (_, i) => -3 + 6 * (i + 1) / state.pieces);
  const inner = knots.filter((x, i) => x > -3 && x < 3 && x !== knots[i - 1]);
  const fitted = interpolation([-3, ...inner, 3]);
  const hinge = Math.min(state.hinge, inner.length - 1), any = hinge >= 0;
  const t = any ? fitted.kinks[hinge] + offset : 0;
  const bent = any ? traceHinge(fitted, hinge, t, jump) : fitted;
  const net = linear ? removeRectifiers(bent) : bent;
  const changed = any && Boolean(offset || jump || linear);
  const ramp = (x: number) => any ? bent.weights[hinge] * (linear ? x - t : Math.max(0, x - t)) : 0;
  const wire = (x: number) => evaluate(net, x), first = (x: number) => evaluate(fitted, x);
  const worst = xs.reduce((best, x) => Math.abs(wire(x) - curve(x)) > Math.abs(wire(best) - curve(best)) + 1e-9 ? x : best, xs[0]);
  const gap = wire(worst) - curve(worst);
  return { inner, hinge, any, t, bent, net, changed, ramp, wire, first, worst, gap };
}

export function valley(state: State, replay: number, released: boolean) {
  const { wire, inner } = survey(state);
  const socket = [0, -1.5, 1.5][replay % 3], drop = [10, 15, 5, 20][replay % 4];
  const fixed = [0, 1, -1][replay % 3];
  const spans = fixed ? { pieces: 3, own: 2, k1: fixed > 0 ? -2 : -1, k2: fixed > 0 ? 1 : 2, hinge: +(fixed < 0) }
    : { pieces: 2, own: 1, k1: replay % 2 ? 2 : -2 };
  const start = { own: 0, hinge: 0, jump: 0, offset: 0, linear: 0, error: 0, probe: -.5 };
  return [
    { start: { ...start, pieces: socket ? 2 : 1 }, target: socket, won: Math.abs(wire(socket) - curve(socket)) < 1e-7 },
    { start: { ...start, ...spans }, target: -fixed, won: inner.length === spans.own && inner.every((x, i) => x === -3 + 6 * (i + 1) / spans.pieces) },
    { start: { ...start, pieces: 3, hinge: 1 }, target: 1.5 - drop / 10, won: released && Math.abs(wire(3) - 1.5 + drop / 10) < 1e-7 },
  ];
}
