import { expect, it } from "vitest";
import { compareRows, lookup, project } from "./experiment";
it("exposes a two-unit depth difference, with exact cancellation in the dot product", () => {
  const [a,b] = lookup(1);
  expect(compareRows(a,b,0)).toMatchObject({terms:[1,0,-1], dot:0, cosine:0, screen:0, distance:2});
  expect(compareRows(a,b,90).screen).toBe(2);
  const doubled = lookup(2)[1];
  expect(compareRows(a,doubled,0)).toMatchObject({dot:0, cosine:0, screen:1});
});
it("retains length through projection plus depth and leaves zero cosine undefined", () => {
  for (const a of lookup(2)) expect(Math.hypot(...project(a,37))).toBeCloseTo(Math.hypot(...a));
  expect(compareRows([0,0,0],[1,0,0],45).cosine).toBeNull();
});
