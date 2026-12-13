// draw-inset.ts — the inset plan: the cart's fifty-nine households re-laid as one shallow
// row for the second test. Pure: strokes into a B.Ink under named groups; no canvas, no DOM,
// no clock. The row is recomputed from the model's own seeded sifts — never read from `seen`
// or the wheel — so it is the same at every visit and cut once at mount.
import { B, borderInk } from "@/viz/plate/engine/index.js";
import { town, sift } from "./model";

/** Lay the cart's fifty-nine inside [x0, y0, x1, y1] — nine shuttered at the left of the
 *  row, fifty plain after, the band centred in the frame. The households are recomputed,
 *  not carried: the town at 1 in 100 run through the default sift lets exactly these
 *  through, so the row can never drift from the sieve's arithmetic. */
export function drawInset(ink: B.Ink, inset: readonly [number, number, number, number]): void {
  const [x0, y0, x1, y1] = inset;
  ink.group("inset");
  borderInk(ink, [x0, y0, x1, y1]); // heavy line and hairline — two strokes, the hairline inset by gap 9

  // The cart's households: ill first, as the cart stacked them and the shake fell them.
  const t = town(0.01);
  const s = sift(t.lots);
  const laid: boolean[] = [];
  for (let i = 0; i < t.n; i++) if (s.inCart[i] && t.lots[i]) laid.push(true);
  for (let i = 0; i < t.n; i++) if (s.inCart[i] && !t.lots[i]) laid.push(false);

  const gap = 9; // borderInk's default gap — the hairline sits this far inside the frame
  const ix = x0 + gap, iy = y0 + gap;
  const iw = x1 - x0 - 2 * gap, ih = y1 - y0 - 2 * gap;
  const n = laid.length; // 59 — counted from the model, never typed
  const p = Math.floor(iw / n); // the row's pitch: 9 at the frozen span
  const sz = p - 2; // the lot's side: 7 — two units of air between lots
  const sx = ix + Math.floor((iw - ((n - 1) * p + sz)) / 2); // centre the row: 160
  const sy = iy + Math.floor((ih - sz) / 2); // centre the band in the frame: 934

  ink.group("inset-lots");
  for (let k = 0; k < n; k++) {
    const x = sx + k * p;
    ink.add([[x, sy], [x + sz, sy], [x + sz, sy + sz], [x, sy + sz], [x, sy]], 0.6);
  }
  ink.group("inset-ill");
  for (let k = 0; k < n; k++) if (laid[k]) {
    const x = sx + k * p;
    ink.add([[x, sy], [x + sz, sy + sz]], 0.8);
    ink.add([[x + sz, sy], [x, sy + sz]], 0.8);
  }
  ink.group("inset-well");
  for (let k = 0; k < n; k++) if (!laid[k]) {
    const x = sx + k * p;
    ink.add([[x, sy + sz], [x + sz, sy]], 0.6);
  }
}
