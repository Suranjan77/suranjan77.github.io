import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { LEDGER, drawLedgerFrame, ledgerRows } from "./draw-ledger";

describe("draw-ledger", () => {
  it("ranks all ten words descending and swaps leader at 100° between reach and direction", () => {
    const reach = ledgerRows(100, "reach");
    const dir = ledgerRows(100, "direction");
    expect(reach).toHaveLength(10);
    expect(dir).toHaveLength(10);
    expect(reach[0].word).toBe("arch");
    expect(dir[0].word).toBe("line");
    for (let i = 1; i < 10; i++) {
      expect(reach[i - 1].score).toBeGreaterThanOrEqual(reach[i].score);
      expect(dir[i - 1].score).toBeGreaterThanOrEqual(dir[i].score);
    }
  });

  it("fits all ten rows and the foot rule inside the slate frame and border", () => {
    const lastRowY = LEDGER.firstRowY + 9 * LEDGER.rowH;
    expect(lastRowY).toBeLessThan(LEDGER.footY);
    expect(LEDGER.x1).toBeLessThan(1850); // inside outer plate border

    const ink = new B.Ink();
    drawLedgerFrame(ink, "reach");
    expect(ink.count()).toBeGreaterThanOrEqual(12);
  });
});
