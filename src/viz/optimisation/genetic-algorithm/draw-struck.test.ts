import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import {
  STRUCK_BOX,
  collectStruckGhosts,
  drawStruckLedger,
  toStruckX,
  toStruckY,
} from "./draw-struck";

describe("draw-struck", () => {
  it("keeps two struck ghosts per completed season and maps them inside STRUCK_BOX", () => {
    expect(STRUCK_BOX).toEqual([1460, 160, 1820, 520]);
    expect(collectStruckGhosts(0, 0.25)).toHaveLength(0);
    const g12 = collectStruckGhosts(12, 0.25);
    expect(g12).toHaveLength(24);
    for (const ghost of g12) {
      const wx = toStruckX(ghost.x);
      const wy = toStruckY(ghost.y);
      expect(wx).toBeGreaterThanOrEqual(STRUCK_BOX[0]);
      expect(wx).toBeLessThanOrEqual(STRUCK_BOX[2]);
      expect(wy).toBeGreaterThanOrEqual(STRUCK_BOX[1]);
      expect(wy).toBeLessThanOrEqual(STRUCK_BOX[3]);
    }
  });

  it("thickens the margin ledger with more strokes as seasons accumulate", () => {
    const empty = new B.Ink();
    const grown = new B.Ink();
    drawStruckLedger(empty, []);
    drawStruckLedger(grown, collectStruckGhosts(12, 0.25));
    expect(grown.count()).toBeGreaterThan(empty.count());
  });
});
