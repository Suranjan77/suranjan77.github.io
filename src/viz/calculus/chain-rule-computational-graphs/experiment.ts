import { Value } from "@/viz/kit/math/autodiff";

export function branchTrace(x: number, h: number) {
  const input = new Value(x);
  const square = input.pow(2);
  const triple = input.mul(3);
  const sum = square.add(triple);
  sum.backward();
  const path = [2 * x, 3];
  const firstOrder = path.map((factor) => factor * h);
  return { values: [input.data, square.data, triple.data, sum.data], path, firstOrder, derivative: input.grad, remainder: h * h };
}
