import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { drawLedgerFrame, ledgerRows } from "./draw-ledger";
import { fitOutputLayer, targets } from "./model";

describe("drawLedger", () => {
  it("formats sorted kink positions and bend weights for every hinge", () => {
    const net = fitOutputLayer([1.2, -0.8], targets.wave.f);
    const rows = ledgerRows(net);
    expect(rows).toHaveLength(2);
    expect(rows[0].index).toBe(1);
    expect(rows[0].kinkText).toBe("−0.80");
    expect(rows[1].index).toBe(2);
    expect(rows[1].kinkText).toBe("+1.20");
  });

  it("engraves the ledger frame and column rules", () => {
    const ink = new B.Ink();
    drawLedgerFrame(ink);
    expect(ink.groups()).toEqual(["ledger-frame"]);
    expect(ink.count("ledger-frame")).toBeGreaterThan(5);
  });
});
