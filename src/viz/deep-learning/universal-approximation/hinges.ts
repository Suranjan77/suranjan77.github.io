import type { Network } from "./model";

export const curve = (x: number) => 0.25 * x ** 2 - 0.75;

export function interpolation(knots: readonly number[]): Network {
  const slopes = knots.slice(1).map((x, i) => (curve(x) - curve(knots[i])) / (x - knots[i]));
  return {
    kinks: knots.slice(1, -1),
    weights: slopes.slice(1).map((s, i) => s - slopes[i]),
    slope: slopes[0],
    bias: curve(knots[0]) - slopes[0] * knots[0],
  };
}

export function traceHinge(net: Network, selected: number, t: number, jump: number) {
  return { ...net, kinks: net.kinks.map((v, i) => i === selected ? t : v),
    weights: net.weights.map((v, i) => i === selected ? v + jump : v) };
}

export function removeRectifiers(net: Network): Network {
  return {
    kinks: [], weights: [],
    slope: net.slope + net.weights.reduce((a, c) => a + c, 0),
    bias: net.bias - net.weights.reduce((a, c, i) => a + c * net.kinks[i], 0),
  };
}
