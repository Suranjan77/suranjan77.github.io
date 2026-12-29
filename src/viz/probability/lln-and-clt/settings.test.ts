import { expect, it } from "vitest";
import { readSettings, readView, sizes } from "./settings";

it("opens on a four-reading worked example while preserving old shared states", () => {
  const size = (query: string) => sizes[readSettings(new URLSearchParams(query)).size];
  expect(size("")).toBe(4);
  expect(size("embed=1")).toBe(4);
  expect(size("step=2")).toBe(16);
  expect(size("v.row=22")).toBe(16);
  expect(size("step=4&v.size=3")).toBe(32);
});

it("writes the reading count explicitly so a new repeat reopens at the same size", () => {
  const view = { ...readView(new URLSearchParams()), "v.rows": 80 };
  const saved = new URLSearchParams(Object.entries(view).map(([key, value]) => [key, String(value)]));
  expect(readSettings(saved)).toMatchObject({ size: 1, rows: 80 });
});
