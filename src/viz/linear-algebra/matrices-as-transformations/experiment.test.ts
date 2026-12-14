import { expect, it } from "vitest";
import { apply, det, fromColumns } from "@/viz/kit/math/mat2";
import { orderExample } from "./experiment";

it("maps coordinates by copies of the basis images", () => {
  const map = fromColumns([1, 1], [0, 1]);
  expect(apply(map, [2, 1])).toEqual([2, 3]);
  expect(apply(map, [0, 2])).toEqual([0, 2]);
  expect(det(map)).toBe(1);
});

it("distinguishes composition order at equal determinant", () => {
  expect(apply(orderExample(1), [1, 0])).toEqual([1, 1]);
  expect(apply(orderExample(2), [1, 0])).toEqual([0, 1]);
  expect(det(orderExample(1))).toBe(det(orderExample(2)));
});

it("shows a fresh point where the two compositions coincide", () => {
  expect(apply(orderExample(1), [0, 0])).toEqual(apply(orderExample(2), [0, 0]));
  expect(apply(orderExample(1), [0, 2])).toEqual([-2, 0]);
  expect(apply(orderExample(2), [0, 2])).toEqual([-2, 2]);
});
