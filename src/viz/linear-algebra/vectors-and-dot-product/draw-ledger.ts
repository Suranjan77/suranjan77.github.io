import { B, FONTS, engraveText } from "@/viz/plate/engine/index.js";
import { queryAtAngle, rankByDot, rankBySimilarity } from "./model";
import { formatDot } from "./draw-strip";

export const LEDGER = {
  x0: 1240,
  y0: 620,
  x1: 1840,
  y1: 950,
  headerY: 646,
  firstRowY: 676,
  rowH: 25,
  footY: 940,
};

export const TOGGLE = {
  reach: [1370, 982] as const,
  direction: [1550, 982] as const,
  halfW: 78,
  halfH: 15,
};

export function ledgerRows(
  queryDeg: number,
  mode: "reach" | "direction",
): { word: string; score: number }[] {
  const q = queryAtAngle(queryDeg);
  const ranked = mode === "reach" ? rankByDot(q) : rankBySimilarity(q);
  return ranked.map((r) => ({
    word: r.word,
    score: mode === "reach" ? r.dot : r.cosine,
  }));
}

export function drawLedgerFrame(ink: B.Ink, mode: "reach" | "direction"): void {
  // Outer slate frame
  B.outline(
    ink,
    [
      [LEDGER.x0, LEDGER.y0],
      [LEDGER.x1, LEDGER.y0],
      [LEDGER.x1, LEDGER.y1],
      [LEDGER.x0, LEDGER.y1],
    ],
    { w: 1.4 },
  );

  // Header rule
  B.stroke(ink, [[LEDGER.x0 + 12, 656], [LEDGER.x1 - 12, 656]], 1.1);

  // Row rules: heavy rule under leader (row 0), fine rules under rows 1–9
  for (let i = 0; i < 10; i++) {
    const ry = LEDGER.firstRowY + i * LEDGER.rowH + 7;
    B.stroke(ink, [[LEDGER.x0 + 16, ry], [LEDGER.x1 - 16, ry]], i === 0 ? 2.0 : 0.5);
  }

  // Toggle box around active choice
  const [tx, ty] = mode === "reach" ? TOGGLE.reach : TOGGLE.direction;
  B.outline(
    ink,
    [
      [tx - TOGGLE.halfW, ty - TOGGLE.halfH],
      [tx + TOGGLE.halfW, ty - TOGGLE.halfH],
      [tx + TOGGLE.halfW, ty + TOGGLE.halfH],
      [tx - TOGGLE.halfW, ty + TOGGLE.halfH],
    ],
    { w: 1.4 },
  );
}

export function drawLedgerText(
  ctx: CanvasRenderingContext2D,
  rows: readonly { word: string; score: number }[],
  mode: "reach" | "direction",
): void {
  const header = mode === "reach" ? "BY REACH" : "BY DIRECTION";
  engraveText(ctx, header, 1540, 644, {
    font: FONTS.roman,
    size: 14,
    track: 0.16,
    weight: 600,
    align: "center",
  });

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const y = LEDGER.firstRowY + i * LEDGER.rowH;
    const weight = i === 0 ? 700 : 400;
    engraveText(ctx, row.word, 1264, y, {
      font: FONTS.roman,
      size: 16,
      weight,
      align: "left",
    });
    engraveText(ctx, formatDot(row.score), 1816, y, {
      font: FONTS.roman,
      size: 16,
      weight,
      align: "right",
    });
  }

  engraveText(ctx, "toy words", 1816, LEDGER.footY, {
    font: FONTS.roman,
    size: 13,
    italic: true,
    align: "right",
  });

  engraveText(ctx, "by reach", TOGGLE.reach[0], TOGGLE.reach[1] + 5, {
    font: FONTS.roman,
    size: 15,
    weight: mode === "reach" ? 700 : 400,
    align: "center",
  });
  engraveText(ctx, "by direction", TOGGLE.direction[0], TOGGLE.direction[1] + 5, {
    font: FONTS.roman,
    size: 15,
    weight: mode === "direction" ? 700 : 400,
    align: "center",
  });
}
