// draw-cart.ts — the iron cart: body, wheels, and the households that have fallen in.
// Pure: strokes into a B.Ink under named groups; no canvas, no DOM, no clock. The scene
// recuts it whenever `seen`'s cart counts move; every stroke defaults to fully cut.
import { B, borderInk } from "@/viz/plate/engine/index.js";

/** The two counts the cart shows — the fields of checks.ts's seen it draws from. */
export interface CartCounts { cartIll: number; cartWell: number }

const PAD = 10; // the breathing room between the body walls and the figures

// The pitch tiers: the figure size steps down as the cart fills, so every landing fits —
// twelve to a row at pitch 24, twenty-five at 12, thirty-eight at 8; the heaviest cart the
// shake can land (360 ill + 30 well) stays eleven rows deep inside the body.
const pitchOf = (n: number): number => (n <= 60 ? 24 : n <= 240 ? 12 : 8);

/** One household — a town lot at cart scale: a square outline, shuttered with two crossing
 *  strokes when ill, one shallow stroke when healthy. Three strokes or two, by design. */
function figure(ink: B.Ink, x: number, y: number, s: number, ill: boolean): void {
  ink.add([[x, y], [x + s, y], [x + s, y + s], [x, y + s], [x, y]], 0.7);
  if (ill) {
    ink.add([[x, y], [x + s, y + s]], 0.9);
    ink.add([[x + s, y], [x, y + s]], 0.9);
  } else {
    ink.add([[x, y + s], [x + s, y]], 0.7);
  }
}

export function drawCart(ink: B.Ink, seen: CartCounts, cart: readonly [number, number, number, number]): void {
  const [x0, y0, x1, y1] = cart;
  const box: [number, number, number, number] = [x0, y0, x1, y1 - 45]; // the wheels ride below the body's bottom edge
  ink.group("cart");
  borderInk(ink, box);
  for (const cx of [x0 + 80, x1 - 80]) {
    B.outline(ink, B.ellipsePts(cx, y1 - 24, 24, 24, 0, 32), { w: 2.2, seed: 5 });
  }
  const ill = Math.max(0, seen.cartIll);
  const well = Math.max(0, seen.cartWell);
  if (ill + well === 0) return; // the empty cart stands alone — body and wheels only
  const p = pitchOf(ill + well);
  const cols = Math.max(1, Math.floor((x1 - x0 - 2 * PAD) / p));
  const floor = box[3] - PAD; // the figures stack up from here
  ink.group("figures-ill");
  for (let k = 0; k < ill; k++) {
    figure(ink, box[0] + PAD + (k % cols) * p, floor - (Math.floor(k / cols) + 1) * p, p, true);
  }
  ink.group("figures-well");
  for (let k = 0; k < well; k++) {
    const j = ill + k; // the healthy continue above the ill, in the same order
    figure(ink, box[0] + PAD + (j % cols) * p, floor - (Math.floor(j / cols) + 1) * p, p, false);
  }
}
