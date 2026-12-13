import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { drawFurnace } from "./draw-furnace";

describe("draw-furnace", () => {
  it("cuts the furnace masonry, hearth, chimney, crucible and raised ladle into B.Ink", () => {
    const ink = new B.Ink();
    drawFurnace(ink, { cx: 1540, cy: 690 });
    expect(ink.S.length).toBeGreaterThan(40);
  });
});
