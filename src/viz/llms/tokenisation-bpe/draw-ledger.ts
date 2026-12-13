/**
 * draw-ledger.ts — the pair ledger broadsheet at [140, 560, 900, 950].
 * Lists adjacent pairs in the galley with tally strokes; picks out the most
 * frequent pair (count >= 2) with the accent Wash stain, the rest in plain
 * hachure. Also formats the screen-reader announcement string.
 */
import { B, borderInk, engraveText, FONTS, Wash, writeScript } from "@/viz/plate/engine/index.js";
import { PIGMENT } from "@/viz/plate/sheet.js";
import type { PairCount } from "./model";

export type LedgerRect = readonly [number, number, number, number];

export interface LedgerRow {
  pair: [string, string];
  count: number;
  stained: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
}

function rectPath(x: number, y: number, w: number, h: number): Path2D {
  const p = new Path2D();
  p.moveTo(x, y);
  p.lineTo(x + w, y);
  p.lineTo(x + w, y + h);
  p.lineTo(x, y + h);
  p.closePath();
  return p;
}

/**
 * Lay out up to 16 adjacent pairs in two tidy columns inside the broadsheet.
 * The top entry is stained whenever its count is at least 2 (the exact pair
 * the casting furnace will take next).
 */
export function layoutLedgerRows(pairs: readonly PairCount[], rect: LedgerRect): LedgerRow[] {
  const [x0, y0, x1, y1] = rect;
  const maxRowsPerCol = 8;
  const shown = pairs.slice(0, maxRowsPerCol * 2);
  const innerX0 = x0 + 22;
  const innerX1 = x1 - 22;
  const colGap = 24;
  const colW = (innerX1 - innerX0 - colGap) / 2;
  const headerH = 54;
  const rowH = Math.floor((y1 - y0 - headerH - 18) / maxRowsPerCol);

  return shown.map((entry, i) => {
    const col = i < maxRowsPerCol ? 0 : 1;
    const row = i % maxRowsPerCol;
    const rx = innerX0 + col * (colW + colGap);
    const ry = y0 + headerH + row * rowH;
    return {
      pair: entry.pair,
      count: entry.count,
      stained: i === 0 && entry.count >= 2,
      x: rx,
      y: ry,
      w: colW,
      h: rowH - 4,
    };
  });
}

/** Draw tally strokes (groups of five: four uprights + one diagonal). */
function drawTallies(ink: B.Ink, x0: number, yMid: number, count: number): void {
  let x = x0;
  const h = 14;
  let left = count;
  while (left > 0) {
    const group = Math.min(5, left);
    const uprights = Math.min(4, group);
    const gx0 = x;
    for (let u = 0; u < uprights; u++) {
      B.stroke(ink, [[x, yMid - h / 2], [x, yMid + h / 2]], 1.4);
      x += 6;
    }
    if (group === 5) {
      B.stroke(ink, [[gx0 - 3, yMid + h / 2 - 2], [x - 3, yMid - h / 2 + 2]], 1.5);
    }
    x += 10;
    left -= group;
  }
}

export function drawLedger(
  ink: B.Ink,
  wash: Wash,
  rows: readonly LedgerRow[],
  rect: LedgerRect,
): void {
  const [x0, y0, x1, y1] = rect;
  ink.group("ledger-frame");
  borderInk(ink, [x0, y0, x1, y1], { gap: 7 });

  // Header rule and centre column divider
  const headerY = y0 + 46;
  B.stroke(ink, [[x0 + 18, headerY], [x1 - 18, headerY]], 1.3);
  const midX = (x0 + x1) / 2;
  B.stroke(ink, [[midX, headerY + 6], [midX, y1 - 16]], 0.9);

  ink.group("ledger-rows");
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const yMid = r.y + r.h / 2;
    const rowPoly: [number, number][] = [
      [r.x, r.y],
      [r.x + r.w, r.y],
      [r.x + r.w, r.y + r.h],
      [r.x, r.y + r.h],
    ];

    if (r.stained) {
      B.outline(ink, rowPoly, { w: 1.5, light: [-0.6, -0.7], seed: 70 + i });
      if (typeof Path2D !== "undefined") {
        wash.add({
          path: rectPath(r.x, r.y, r.w, r.h),
          polys: [rowPoly],
          color: PIGMENT.llms,
          alpha: 0.28,
          t0: 0,
          dur: 0.01,
          spill: 2.5,
          seed: 75,
        });
      }
    } else {
      // Plain light hachure rule along the foot of each unstained row
      B.stroke(ink, [[r.x + 2, r.y + r.h], [r.x + r.w - 2, r.y + r.h]], 0.55);
    }

    drawTallies(ink, r.x + 178, yMid, r.count);
  }
}

export function drawLedgerText(
  ctx: CanvasRenderingContext2D,
  rows: readonly LedgerRow[],
  rect: LedgerRect,
): void {
  const [x0, y0, x1] = rect;
  engraveText(ctx, "PAIR LEDGER — ADJACENT PAIRS", (x0 + x1) / 2, y0 + 32, {
    font: FONTS.roman,
    size: 16,
    weight: 600,
    track: 0.14,
    align: "center",
  });

  if (rows.length === 0) {
    writeScript(ctx, "no adjacent pairs remain", (x0 + x1) / 2, y0 + 120, { size: 22, align: "center" });
    return;
  }

  for (const r of rows) {
    const yText = r.y + r.h / 2 + 5;
    const pairLabel = `'${r.pair[0]}' + '${r.pair[1]}'`;
    engraveText(ctx, pairLabel, r.x + 10, yText, {
      font: FONTS.roman,
      size: 15,
      weight: r.stained ? 600 : 500,
      track: 0.03,
      align: "left",
    });
    engraveText(ctx, String(r.count), r.x + r.w - 10, yText, {
      font: FONTS.roman,
      size: 15,
      weight: r.stained ? 600 : 500,
      track: 0.04,
      align: "right",
    });
  }
}

/**
 * Screen-reader live summary matching the design spec:
 * "7 merges cast; 24 sorts; the next pair is 'wi' with 2 counts; the ledger's top line is stained"
 */
export function statusAnnouncement(
  mergesCast: number,
  sortCount: number,
  topPair: PairCount | null,
): string {
  const mergeWord = mergesCast === 1 ? "merge" : "merges";
  const sortWord = sortCount === 1 ? "sort" : "sorts";
  if (topPair && topPair.count >= 2) {
    const joined = topPair.pair[0] + topPair.pair[1];
    return `${mergesCast} ${mergeWord} cast; ${sortCount} ${sortWord}; the next pair is '${joined}' with ${topPair.count} counts; the ledger's top line is stained`;
  }
  return `${mergesCast} ${mergeWord} cast; ${sortCount} ${sortWord}; no pair appears twice`;
}
