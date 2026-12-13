import { describe, expect, it } from "vitest";
import { B, Wash } from "@/viz/plate/engine/index.js";
import { pairCounts, SAMPLE_TEXTS, trainBpe } from "./model";
import { drawLedger, layoutLedgerRows, statusAnnouncement, type LedgerRect } from "./draw-ledger";

const RECT: LedgerRect = [140, 560, 900, 950];

describe("draw-ledger", () => {
  it("stains only the top row when its count is >= 2 and leaves the rest unstained", () => {
    const trace = trainBpe(SAMPLE_TEXTS.observatory, 16);
    const pairs = pairCounts(trace.tokensAt(0));
    const rows = layoutLedgerRows(pairs, RECT);

    expect(rows.length).toBeGreaterThan(4);
    expect(rows[0].stained).toBe(true);
    expect(rows[0].pair).toEqual(["w", "e"]);
    expect(rows[0].count).toBe(4);
    for (let i = 1; i < rows.length; i++) {
      expect(rows[i].stained).toBe(false);
    }
  });

  it("stains no row once all merges with count >= 2 are exhausted", () => {
    const trace = trainBpe(SAMPLE_TEXTS.observatory, 16);
    const pairs = pairCounts(trace.tokensAt(trace.merges.length));
    const rows = layoutLedgerRows(pairs, RECT);
    expect(rows.every((r) => !r.stained)).toBe(true);
  });

  it("cuts ledger border, column divider and tally strokes into B.Ink", () => {
    const trace = trainBpe(SAMPLE_TEXTS.observatory, 16);
    const rows = layoutLedgerRows(pairCounts(trace.tokensAt(0)), RECT);
    const ink = new B.Ink();
    const wash = new Wash();
    drawLedger(ink, wash, rows, RECT);
    expect(ink.S.length).toBeGreaterThan(20);
  });

  it("formats the plain screen-reader announcement without forbidden vocabulary", () => {
    const msg = statusAnnouncement(7, 24, { pair: ["w", "i"], count: 2 });
    expect(msg).toBe("7 merges cast; 24 sorts; the next pair is 'wi' with 2 counts; the ledger's top line is stained");
    expect(msg).not.toMatch(/plate|engrav|ink|wash|roundel|station|ruler|mark|burnish|observation/i);

    const done = statusAnnouncement(9, 20, { pair: ["l", "o"], count: 1 });
    expect(done).toBe("9 merges cast; 20 sorts; no pair appears twice");
  });
});
