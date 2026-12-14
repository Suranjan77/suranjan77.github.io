import { apply, type Mat2 } from "@/viz/kit/math/mat2";
import type { Vec2 } from "@/viz/kit/math/vec";

export function stampPoint(p: Vec2, offset: Vec2, fold: boolean) {
  const [x, y] = p;
  const [dx, dy] = offset;
  const jacobian: Mat2 = fold ? [1, 0, 0, 2 * y] : [1, 0, 2 * x, 1];
  const anchor: Vec2 = fold ? [x, y * y] : [x, y + x * x];
  const predicted = apply(jacobian, offset);
  const error = fold ? dy * dy : dx * dx;
  const actual: Vec2 = [predicted[0], predicted[1] + error];
  return { jacobian, anchor, predicted, actual, error };
}
