import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { drawInset } from "./draw-inset";

const INSET = [150, 890, 700, 985] as const; // the frozen LAYOUT.inset span — bottom raised clear of the caption band

describe("drawInset", () => {
  it("lays the cart's fifty-nine — nine shuttered first, fifty plain after", () => {
    const ink = new B.Ink();
    drawInset(ink, INSET);
    expect(ink.groups()).toEqual(["inset", "inset-lots", "inset-ill", "inset-well"]);
    expect(ink.count("inset")).toBe(2); // borderInk: a heavy line and a hairline
    expect(ink.count("inset-lots")).toBe(59); // one outline per household
    expect(ink.count("inset-ill")).toBe(18); // nine ill × two shutter strokes
    expect(ink.count("inset-well")).toBe(50); // fifty healthy × one shallow stroke
  });

  it("recomputes the same seeded sifts — the same span always cuts the same row", () => {
    const a = new B.Ink();
    const b = new B.Ink();
    drawInset(a, INSET);
    drawInset(b, INSET);
    expect(a.groups()).toEqual(b.groups());
    expect(a.count("inset-lots")).toBe(b.count("inset-lots"));
    expect(a.count("inset-ill")).toBe(b.count("inset-ill"));
    expect(a.count("inset-well")).toBe(b.count("inset-well"));
  });
});
