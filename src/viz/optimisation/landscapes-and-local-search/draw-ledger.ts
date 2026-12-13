import { B, FONTS, engraveText } from "@/viz/plate/engine/index.js";
import { BUDGET, perExpeditionBudget, type RingHit } from "./model";

export const LEDGER_BOX = [1420, 200, 1800, 560] as const;

export interface LedgerColumn {
  index: number;
  capacity: number;
  spent: number;
  x: number;
  w: number;
}

export function ledgerColumns(
  mode: "hill" | "random",
  restarts: number,
  progress: number,
  budget = BUDGET,
): LedgerColumn[] {
  const clampedP = Math.max(0, Math.min(1, progress));
  const count = mode === "random" ? 1 : Math.max(1, restarts);
  const capacity = mode === "random" ? budget : perExpeditionBudget(count, budget);
  const spent = Math.min(capacity, Math.round(capacity * clampedP));

  const x0 = 1444;
  const x1 = 1776;
  const gutter = 6;
  const totalW = x1 - x0;
  const w = (totalW - gutter * (count - 1)) / count;

  const cols: LedgerColumn[] = [];
  for (let i = 0; i < count; i++) {
    cols.push({
      index: i + 1,
      capacity,
      spent,
      x: x0 + i * (w + gutter),
      w,
    });
  }
  return cols;
}

export function ledgerStatusLine(
  hit: RingHit | null,
  progress: number,
  budget = BUDGET,
): string {
  const clampedP = Math.max(0, Math.min(1, progress));
  if (hit !== null && Math.round(clampedP * budget) >= hit.measure) {
    return `found, expedition ${hit.expedition}, measure ${hit.measure} of ${budget}`;
  }
  if (clampedP < 0.05) {
    return `oil full — ${budget} measures ready`;
  }
  return "deepest pit not yet reached";
}

export function drawLedger(
  ink: B.Ink,
  mode: "hill" | "random",
  restarts: number,
  progress: number,
): void {
  const [x0, y0, x1, y1] = LEDGER_BOX;
  B.outline(
    ink,
    [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ],
    { w: 1.5, vary: 0.15, grain: 0.04, step: 4 },
  );

  // Header rule and bottom status rule
  B.stroke(
    ink,
    [
      [x0 + 14, y0 + 48],
      [x1 - 14, y0 + 48],
    ],
    0.9,
    { taper: 2, swell: false },
  );
  B.stroke(
    ink,
    [
      [x0 + 14, y1 - 54],
      [x1 - 14, y1 - 54],
    ],
    0.9,
    { taper: 2, swell: false },
  );

  const cols = ledgerColumns(mode, restarts, progress, BUDGET);
  const colTop = y0 + 72;
  const colBot = y1 - 86;
  const colH = colBot - colTop;

  for (const col of cols) {
    const cx0 = col.x;
    const cx1 = col.x + col.w;
    B.outline(
      ink,
      [
        [cx0, colTop],
        [cx1, colTop],
        [cx1, colBot],
        [cx0, colBot],
      ],
      { w: 1.0, vary: 0.1, grain: 0.04, step: 4 },
    );

    if (col.spent > 0 && col.capacity > 0) {
      const frac = Math.min(1, col.spent / col.capacity);
      const fillH = colH * frac;
      const fillTop = colBot - fillH;
      const spacing = 6;
      for (let y = colBot - 3; y >= fillTop + 2; y -= spacing) {
        B.stroke(
          ink,
          [
            [cx0 + 2, y],
            [cx1 - 2, y],
          ],
          1.1,
          { taper: 1, swell: false },
        );
      }
    }
  }
}

export function drawLedgerText(
  ctx: CanvasRenderingContext2D,
  mode: "hill" | "random",
  restarts: number,
  progress: number,
  hit: RingHit | null,
): void {
  const [x0, y0, x1, y1] = LEDGER_BOX;
  const midX = (x0 + x1) / 2;

  engraveText(ctx, `Oil Ledger (${BUDGET})`, midX, y0 + 34, {
    font: FONTS.roman,
    size: 19,
    weight: 600,
    track: 0.08,
  });

  const cols = ledgerColumns(mode, restarts, progress, BUDGET);
  for (const col of cols) {
    engraveText(ctx, String(col.index), col.x + col.w / 2, y1 - 66, {
      font: FONTS.roman,
      size: 13,
      weight: 500,
    });
  }

  engraveText(ctx, ledgerStatusLine(hit, progress, BUDGET), midX, y1 - 22, {
    font: FONTS.roman,
    size: 14,
    weight: 500,
    italic: true,
  });
}
