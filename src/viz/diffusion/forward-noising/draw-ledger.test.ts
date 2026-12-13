import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { drawLedgerDynamic, drawLedgerFrame, formatSnr, statusLine } from "./draw-ledger";

function recorder() {
  let strokes = 0;
  let fills = 0;
  const ctx = {
    save() {},
    restore() {},
    setLineDash() {},
    beginPath() {},
    moveTo() {},
    lineTo() {},
    arc() {},
    stroke() {
      strokes++;
    },
    fill() {
      fills++;
    },
  } as unknown as CanvasRenderingContext2D;
  return { ctx, counts: () => ({ strokes, fills }) };
}

const LEDGER = {
  frame: [1120, 145, 1790, 945] as const,
  chart: [1190, 215, 1735, 515] as const,
  lever: {
    pivot: [1335, 720] as const,
    linear: [1255, 650] as const,
    cosine: [1415, 650] as const,
  },
  snr: {
    centre: [1625, 700] as const,
    radius: 78,
  },
};

describe("draw-ledger", () => {
  it("cuts the static ledger frame, chart axes and halfway rule", () => {
    const ink = new B.Ink();
    drawLedgerFrame(ink, LEDGER);
    expect(ink.groups()).toEqual(["ledgerFrame", "chartAxes"]);
    expect(ink.count("ledgerFrame")).toBe(2);
    expect(ink.count("chartAxes")).toBeGreaterThan(20);
  });

  it("draws both schedule curves, cursor, lever and SNR dial", () => {
    const r = recorder();
    drawLedgerDynamic(r.ctx, 0.42, "cosine", LEDGER);
    expect(r.counts().strokes).toBeGreaterThanOrEqual(16);
    expect(r.counts().fills).toBe(2);
  });

  it("formats SNR and plain-English screen-reader status lines", () => {
    expect(formatSnr("cosine", 0)).toBe("high");
    expect(formatSnr("linear", 1)).toBe("< 0.01");
    const line = statusLine(0.42, "cosine");
    expect(line).toContain("t = 0.42, cosine");
    expect(line).toContain("signal-to-noise");
    expect(line).toContain("three soft shapes");
    expect(line).not.toMatch(/plate|engrav|ink|wash|roundel|station|ruler|mark|burnish|observation/i);
  });
});
