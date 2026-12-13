import { B } from "@/viz/plate/engine/index.js";

export interface LedgerRow {
  readonly flight: number;
  readonly loss: number;
  readonly y: number;
  readonly barRightX: number;
  readonly settledWeight: number; // 0.8 (new drop) .. 2.0 (flat/settled)
}

/** Computes up to (flight + 1) row entries inside rect [x0, y0, x1, y1], mapping loss in [0.35, 1.65]
 *  to horizontal bar length so lower loss (deeper hollow) produces a shorter bar. */
export function ledgerRows(
  history: readonly number[],
  flight: number,
  rect: readonly [number, number, number, number],
): LedgerRow[] {
  const [x0, y0, x1, y1] = rect;
  const innerX0 = x0 + 30;
  const innerX1 = x1 - 16;
  const innerY0 = y0 + 36;
  const innerY1 = y1 - 16;
  const maxIndex = Math.min(Math.max(0, Math.round(flight)), history.length - 1);
  const totalSlots = Math.max(1, history.length - 1);
  const rows: LedgerRow[] = [];

  for (let k = 0; k <= maxIndex; k++) {
    const loss = history[k];
    const tLoss = Math.max(0, Math.min(1, (loss - 0.35) / 1.3));
    const barRightX = innerX0 + tLoss * (innerX1 - innerX0);
    const y = innerY0 + (k / totalSlots) * (innerY1 - innerY0);
    const settledWeight = k > 0 && Math.abs(loss - history[k - 1]) < 1e-4 ? 1.9 : 0.9;
    rows.push({
      flight: k,
      loss,
      y,
      barRightX,
      settledWeight,
    });
  }

  return rows;
}

/** Builds B.Ink for the ledger frame, column rule, and flight-by-flight horizontal rows. */
export function buildLedgerInk(
  history: readonly number[],
  flight: number,
  rect: readonly [number, number, number, number],
): B.Ink {
  const ink = new B.Ink();
  const [x0, y0, x1, y1] = rect;
  const innerX0 = x0 + 30;

  // Outer ledger frame
  B.outline(
    ink,
    [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ],
    { w: 1.45, vary: 0.12, grain: 0.03, step: 4 },
  );

  // Header rule and vertical column rule
  B.stroke(
    ink,
    [
      [x0 + 6, y0 + 28],
      [x1 - 6, y0 + 28],
    ],
    0.9,
    { taper: 0, swell: false },
  );
  B.stroke(
    ink,
    [
      [innerX0, y0 + 28],
      [innerX0, y1 - 8],
    ],
    0.9,
    { taper: 0, swell: false },
  );

  // Flight-by-flight horizontal bars
  const rows = ledgerRows(history, flight, rect);
  for (const row of rows) {
    if (row.barRightX > innerX0 + 0.5) {
      B.stroke(
        ink,
        [
          [innerX0, row.y],
          [row.barRightX, row.y],
        ],
        row.settledWeight,
        { taper: 0.6, swell: false },
      );
    }
  }

  ink.instant("main");
  return ink;
}
