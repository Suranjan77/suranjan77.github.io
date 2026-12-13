import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { drawTown } from "./draw-town";

// The town fields of Scene.tsx's frozen LAYOUT.
const TOWN = { plan: [140, 170, 1220, 845] as const, grid: { cols: 40, rows: 25, lot: 27 }, lanes: [560, 980] as const };

describe("drawTown", () => {
  it("lays a thousand households at 1 in 100 — ten shuttered, nine hundred ninety plain", () => {
    const ink = new B.Ink();
    drawTown(ink, "fresh", 0.01, TOWN);
    expect(ink.groups()).toEqual(["plan", "lanes", "lots", "ill", "healthy"]);
    expect(ink.count("plan")).toBe(2); // borderInk: a heavy line and a hairline
    expect(ink.count("lanes")).toBe(2);
    expect(ink.count("lots")).toBe(1000);
    expect(ink.count("ill")).toBe(20); // two crossing diagonals per ill lot
    expect(ink.count("healthy")).toBe(990);
  });

  it("re-lays at the wheel's rate, not the model's 1% — two hundred shuttered lots at 20 in 100", () => {
    const ink = new B.Ink();
    drawTown(ink, "fresh", 0.2, TOWN);
    expect(ink.count("lots")).toBe(1000);
    expect(ink.count("ill")).toBe(400); // 200 ill × two crossing diagonals
    expect(ink.count("healthy")).toBe(800);
  });

  it("ill-done keeps the town — the one unshaken shutter among nine hundred ninety healthy lots", () => {
    const ink = new B.Ink();
    drawTown(ink, "ill-done", 0.01, TOWN);
    expect(ink.count("lots")).toBe(991); // 1000 minus the 9 that tumbled through
    expect(ink.count("ill")).toBe(2); // the missed ill, still shuttered
    expect(ink.count("healthy")).toBe(990);
  });

  it("sifted keeps the quiet town — one missed ill, nine hundred forty healthy lots", () => {
    const ink = new B.Ink();
    drawTown(ink, "sifted", 0.01, TOWN);
    expect(ink.count("lots")).toBe(941); // 1000 minus the cart's 59
    expect(ink.count("ill")).toBe(2);
    expect(ink.count("healthy")).toBe(940);
  });

  it("cart leaves the main plan empty — the 59 are re-laid on the inset, which P10 draws", () => {
    const ink = new B.Ink();
    drawTown(ink, "cart", 0.01, TOWN);
    expect(ink.groups()).toEqual(["plan", "lanes"]); // border and lanes, nothing else
    expect(ink.count("lots")).toBe(0);
    expect(ink.count("ill")).toBe(0);
    expect(ink.count("healthy")).toBe(0);
  });
});
