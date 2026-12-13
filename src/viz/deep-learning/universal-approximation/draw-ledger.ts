/**
 * draw-ledger.ts — the left-margin hinge ledger:
 * ruled ledger frame + pure row formatting for each hinge's position cₖ and
 * slope bend aₖ.
 */
import { B, borderInk } from "@/viz/plate/engine/index.js";
import { LAYOUT } from "./coords";
import type { Network } from "./model";

export interface LedgerRow {
  index: number;
  kinkText: string;
  bendText: string;
  y: number;
}

const SIGNED = (n: number) => `${n >= 0 ? "+" : "−"}${Math.abs(n).toFixed(2)}`;

/** Formats the sorted hinges into ledger rows with world y positions. */
export function ledgerRows(net: Network): LedgerRow[] {
  const [ , y0] = LAYOUT.ledger;
  const pairs = net.kinks
    .map((c, i) => ({ c, w: net.weights[i] ?? 0 }))
    .sort((a, b) => a.c - b.c);

  return pairs.slice(0, 12).map((p, i) => ({
    index: i + 1,
    kinkText: SIGNED(p.c),
    bendText: SIGNED(p.w),
    y: y0 + 114 + i * 46,
  }));
}

export function drawLedgerFrame(ink: B.Ink): void {
  const [x0, y0, x1, y1] = LAYOUT.ledger;
  ink.group("ledger-frame");
  borderInk(ink, [x0, y0, x1, y1]);
  // Header horizontal rules
  ink.add([[x0 + 18, y0 + 52], [x1 - 18, y0 + 52]], 0.8);
  ink.add([[x0 + 18, y0 + 84], [x1 - 18, y0 + 84]], 1.0);
  // Column dividers
  ink.add([[x0 + 68, y0 + 60], [x0 + 68, y1 - 70]], 0.55);
  ink.add([[x0 + 178, y0 + 60], [x0 + 178, y1 - 70]], 0.55);
  // Footer divider
  ink.add([[x0 + 18, y1 - 68], [x1 - 18, y1 - 68]], 0.8);
}
