import { expect, it } from "vitest";
import { edgeMap, layers, photo, pixels } from "./photo";

const miss = (sum: number[][]) => Math.sqrt(pixels.flatMap((line, y) => line.map((v, x) => (v - sum[y][x]) ** 2)).reduce((a, b) => a + b));

it("draws real layers and real edges of the same eight by eight photo", () => {
  expect(photo.every(row => row.length === 8) && photo.length === 8).toBe(true);
  const one = miss(layers[0]), two = miss(layers[0].map((line, y) => line.map((v, x) => v + layers[1][y][x])));
  expect(two).toBeLessThan(one);
  // The layers do not repeat each other.
  const overlap = layers[0].flatMap((line, y) => line.map((v, x) => v * layers[1][y][x])).reduce((a, b) => a + b);
  expect(overlap).toBeCloseTo(0, 6);
  expect(edgeMap[0].slice(4).some(Boolean)).toBe(true);
  expect(edgeMap[7].some(Boolean)).toBe(false);
});
