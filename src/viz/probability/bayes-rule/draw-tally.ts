// draw-tally.ts — the tally board: what it says at each step, and the plank it stands on.
// Pure: words out, strokes into a B.Ink under one group; no canvas, no DOM, no clock. The
// scene engraves the words on canvas every frame — letters are not cuts — so the plank is
// cut once at mount and never recut.
import { B, borderInk } from "@/viz/plate/engine/index.js";
import { type CheckInputs } from "./checks";

type Seen = CheckInputs["seen"];

/** The board's words for a step, derived from what `seen` counts — at most two lines, and
 *  never more than the plank can hold. Steps one to three count the cart; steps four and
 *  five state the ratio of what passed, counted not computed; step six swaps to the second
 *  test and adds the lesson's tail line. An empty array means the board stands blank. */
export function tallyLines(step: number, seen: Seen): string[] {
  if (step === 5) {
    const t = seen.secondIll + seen.secondWell;
    if (t === 0) return []; // the second test has not run — the board waits
    return [`${seen.secondIll} of ${t}`, "the first answer became the second question"];
  }
  if (step <= 2) {
    const t = seen.cartIll + seen.cartWell;
    if (t === 0) return []; // a fresh town counts nobody yet
    return [`ill ${seen.cartIll} · well ${seen.cartWell} · in the cart ${t}`];
  }
  const i = seen.cartIll, t = i + seen.cartWell;
  if (t === 0) return [];
  // The ratio phrase only when the ill are at most half the cart: "about 1 in N" is
  // round(t / i), and an ill-majority cart earns no phrase — its count tells the story.
  const phrase = i > 0 && t >= 2 * i ? ` — about 1 in ${Math.round(t / i)}` : "";
  return [`${i} of ${t}${phrase}`];
}

/** The plank: a double-ruled board on two legs, standing on the plate's inner hairline.
 *  Four strokes at any time — the frame and its legs never change; only the words do, and
 *  those are engraved on canvas, not cut. */
export function drawPlank(ink: B.Ink, tally: readonly [number, number, number, number], floor: number): void {
  const [x0, y0, x1, y1] = tally;
  ink.group("tally");
  borderInk(ink, [x0, y0, x1, y1]); // heavy line and hairline — two strokes, the hairline inset by gap 9
  for (const x of [x0 + 25, x1 - 25]) ink.add([[x, y1], [x, floor]], 2.0); // the legs
}
