import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { BUDGET, SCENE_SEED, firstRingHit } from "./model";
import {
  LEDGER_BOX,
  drawLedger,
  ledgerColumns,
  ledgerStatusLine,
} from "./draw-ledger";

describe("draw-ledger", () => {
  it("splits 180 measures into 1 column of 180 or 8 columns of 22 without overdraw", () => {
    const c1 = ledgerColumns("hill", 1, 1, BUDGET);
    expect(c1).toHaveLength(1);
    expect(c1[0].capacity).toBe(180);
    expect(c1[0].spent).toBe(180);

    const c8 = ledgerColumns("hill", 8, 1, BUDGET);
    expect(c8).toHaveLength(8);
    for (const col of c8) {
      expect(col.capacity).toBe(22);
      expect(col.spent).toBeLessThanOrEqual(col.capacity);
      expect(col.x).toBeGreaterThanOrEqual(LEDGER_BOX[0]);
      expect(col.x + col.w).toBeLessThanOrEqual(LEDGER_BOX[2]);
    }
  });

  it("reports the exact expedition and measure only once the ring is entered", () => {
    const hit1 = firstRingHit("hill", 1, BUDGET, SCENE_SEED);
    expect(hit1).toBeNull();
    expect(ledgerStatusLine(hit1, 0)).toBe("oil full — 180 measures ready");
    expect(ledgerStatusLine(hit1, 1)).toBe("deepest pit not yet reached");

    const hit8 = firstRingHit("hill", 8, BUDGET, SCENE_SEED);
    expect(hit8).not.toBeNull();
    expect(ledgerStatusLine(hit8, 0.2)).toBe("deepest pit not yet reached");
    expect(ledgerStatusLine(hit8, 1)).toBe("found, expedition 6, measure 112 of 180");
  });

  it("darkens columns with more strokes as progress rises from 0 to 1", () => {
    const empty = new B.Ink();
    const full = new B.Ink();
    drawLedger(empty, "hill", 8, 0);
    drawLedger(full, "hill", 8, 1);
    expect(full.count()).toBeGreaterThan(empty.count());
  });
});
