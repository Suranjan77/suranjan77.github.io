// shake.ts — the arithmetic of the shake: which households a step's sieve carries, how
// many have fallen by a given hold value, what each town's arrival already shows, and
// how the revealed counts land into `seen`. Pure numbers; the scene owns the calling.
import { town, sift } from "./model";
import { START, type CheckInputs } from "./checks";

type Seen = CheckInputs["seen"];

/** The rate this step's sieve runs at. Fresh steps read the wheel; the model's own
 *  states — and the cart's second test — stand at the design's 1 in 100 whatever the
 *  wheel shows, so a deep link to any step lands on the story's numbers. */
export function rateFor(step: number, wheel: number): number {
  return START[step].town === "fresh" ? wheel : 0.01;
}

/** The households this step's shake carries, in fall order — the ill first. Steps one
 *  and two (indices 0–1) run the design's ill-only telling: only the sift's true
 *  positives tumble through, so no well figure can join before step three. Later steps
 *  run the full default sift; step six re-runs it over the first cart's survivors,
 *  where 9 × 0.9 → 8 and 50 × 0.05 → 3 (halves up, as everywhere). */
export function passengers(step: number, prevalence: number): readonly boolean[] {
  const t = town(prevalence); // seed 7 — the same thousand households every time
  const first = sift(t.lots); // the test as it was run at 1 in 100 in step one's town
  const s = step === 5 ? sift(t.lots.filter((_, i) => first.inCart[i])) : first;
  const out: boolean[] = [];
  for (let k = 0; k < s.ill; k++) out.push(true); // the ill tumble through first
  if (step > 1) for (let k = 0; k < s.well; k++) out.push(false); // false alarms join from step three on
  return out;
}

/** How many households a hold of `value` has let fall so far — `value` of the step's
 *  passenger list, halves up. Ill-first by construction, so `ill` counts the trues among
 *  the first r and `well` the rest; the hold never exceeds 1, but the clamp keeps a
 *  stray call honest. */
export function reveal(step: number, prevalence: number, value: number): { ill: number; well: number } {
  const list = passengers(step, prevalence);
  const r = Math.min(list.length, Math.round(value * list.length));
  let ill = 0;
  for (let i = 0; i < r; i++) if (list[i]) ill++;
  return { ill, well: r - ill };
}

/** What a step's arrival already shows — the counts written to `seen` on every step
 *  change. "fresh" and "cart" land nothing; the ill-done town holds the nine ill of the
 *  first test; the sifted town holds the full fifty-nine. The model computes them, so
 *  these can never drift from the sieve's own arithmetic. */
export function arrivalBase(step: number): Seen {
  const seen: Seen = { cartIll: 0, cartWell: 0, secondIll: 0, secondWell: 0 };
  const state = START[step].town;
  if (state === "ill-done" || state === "sifted") {
    const s = sift(town(0.01).lots); // the design's first test at 1 in 100
    seen.cartIll = s.ill; // 9
    if (state === "sifted") seen.cartWell = s.well; // +50 only on the sifted plan
  }
  return seen;
}

/** Land a shake's revealed counts into `seen`: max against what is there, so a partial
 *  shake, a wheel turn mid-shake or a navigation back can only add. Step six writes the
 *  second test's counts and leaves the cart's where the arrival put them; every other
 *  step writes the cart's. */
export function land(seen: Seen, step: number, revealed: { ill: number; well: number }): void {
  if (step === 5) {
    seen.secondIll = Math.max(seen.secondIll, revealed.ill);
    seen.secondWell = Math.max(seen.secondWell, revealed.well);
  } else {
    seen.cartIll = Math.max(seen.cartIll, revealed.ill);
    seen.cartWell = Math.max(seen.cartWell, revealed.well);
  }
}
