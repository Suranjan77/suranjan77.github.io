# Card P10: the inset plan — the cart's fifty-nine, re-laid for the second test

Owner: qwen. Depends on: P9.

## Goal

At the last step the cart's story moves to a small plan at the lower left: the fifty-nine
households that went through the first test, re-laid as one shallow row of lots — nine
shuttered at the left, fifty plain after — while the hold runs the second test over them and
the board counts the eleven. This card creates `draw-inset.ts`, which recomputes the model's
own seeded sifts into that row, plus four small changes to the scene: the inset's ink cut
once at mount, one gated draw line so the plan appears whole only at the last step, and one
LAYOUT value — the bottom edge, raised clear of the caption band (the recorded deviation
below).

## Read

- `docs/lessons/probability.md` lines 55–56 — the inset bullet: a second (small) plan for
  the last step at (150, 890)–(700, 1015), "the same 59 households re-laid as a shallow row
  of 59 lots, used when the positives are tested again."
- `docs/lessons/probability.md` lines 58–59 — the caption band is pinned at
  (140, 995)–(1330, 1045) under the town plan, and "the second-sieve inset appears only in
  the last step, where the cart's story moves onto the small plan." The two spans cross —
  see the recorded deviation.
- `docs/lessons/probability.md` lines 100–104 — step six: back at 1% prevalence, the 59
  re-laid on the inset; the second shake sifts them (~8 ill and ~3 well remain); the board
  reads *8 of 11 — the first answer became the second question*; the check is the board's
  legibility. Nothing in the step asks the row itself to change mid-shake.
- `docs/build/cards/p7-bayes-sieve.md` lines 68–75 — the second test is its own sift: the
  passengers are the canonical fifty-nine run through again (8 ill, 3 well), the cart counts
  stay zero at this step, and "the fifty-nine live on the inset plan, which P10 draws by
  recomputing the same seeded sifts from `./model`."
- `docs/build/cards/p8-bayes-cart.md` lines 48–52 — the cart never reads `secondIll` or
  `secondWell`: at step six the cart's story has moved onto the inset.
- `docs/build/cards/p9-bayes-tally-board.md` — the board block P10 inserts after, and the
  board's two lines carrying the second test's count (P9's step-six strings).
- `docs/build/cards/p4-bayes-scene-frame.md` lines 110–111 — the frozen LAYOUT rows:
  `inset: [150, 890, 700, 1015]` and `captionBox: [140, 995, 1190, 50]`, the caption in
  `[x, y, w, h]` form (README line 145).
- `docs/build/cards/p5-bayes-town-plan.md` lines 53–61 and 95–135 — the lot grammar this row
  mirrors at inset scale: one closed square outline per lot, two crossing strokes inside an
  ill lot, one shallow stroke inside a healthy one; draw order frame, all outlines, all ill
  marks, all healthy marks.
- `src/viz/plate/engine/plate.js` lines 67–70 — `borderInk`: a heavy line and a hairline,
  the hairline inset by the default gap 9; and the burin's lift in `burin.js` — any width
  below 0.16 breaks the line.

## Files

- Create `src/viz/probability/bayes-rule/draw-inset.ts` — the recomputation and the row, pure.
- Create `src/viz/probability/bayes-rule/draw-inset.test.ts` — every count, determinism.
- Edit `src/viz/probability/bayes-rule/Scene.tsx` — four exact changes.

`Scene.test.tsx` is untouched by this card: jsdom's stub context cannot observe pixels (P7
established that), the row's arithmetic is pinned in the drawing test, and the gated line and
the composition are verified visually against the design in Part D — as with P8's cart.

## Interface — `draw-inset.ts`

- **Export**: `drawInset(ink: B.Ink, inset: readonly [number, number, number, number]): void`.
  Pure — no canvas, no DOM, no clock, and no `seen`, no wheel: the row is *recomputed*, never
  carried. `town(0.01)` (seed 7) run through the default `sift` (seed 1) lets exactly the
  cart's households through — 9 ill, 50 well — so the row can never drift from the sieve's
  arithmetic, whatever the wheel shows or what any shake has landed.
- **The order**: ill first — the nine shuttered lots at the left of the row, the fifty plain
  after them — mirroring the cart's stack and the shake's fall order (p7: "ill-first by
  construction"). The order lives in the loop's construction; the tests pin what the row
  holds.
- **Groups and counts — 129 strokes, invariant**: `["inset", "inset-lots", "inset-ill",
  "inset-well"]` — `borderInk`'s heavy line and hairline (2), one outline per lot (59), two
  shutter strokes per ill lot (18), one shallow stroke per healthy lot (50). The row never
  changes between visits; only its appearing does.
- **The geometry, at the frozen span** — derived in code, pinned here:

  | quantity | value | how |
  | --- | --- | --- |
  | interior | [159, 899, 691, 976] | the frame inset by `borderInk`'s default gap 9 |
  | pitch p | 9 | `Math.floor(532 / 59)` — the row's step across the interior's width |
  | lot side sz | 7 | `p − 2` — two units of air between lots |
  | first lot | (160, 934) | the row centred: x `159 + floor((532 − 529) / 2)`, y `899 + floor((77 − 7) / 2)` |
  | row extent | x 160–689, y 934–941 | 58·9 + 7 = 529 wide, one lot deep — the shallow band, centred in the frame |

- **The widths**: outline 0.6, shutter strokes 0.8, healthy stroke 0.6 — every one above the
  burin's lift (0.16), and strokes default to fully cut (`s0 = s1 = 0`): the plan appears
  whole, with no schedule and nothing sliding, popping or fading.
- **The appearing**: the scene gates the draw on `host.step === 5` — the plan appears whole
  on arrival (an instant re-lay, like the town's rebuild) and is gone at every other step; a
  deep link to the last step lands with it already laid. Its ink is cut once at mount and
  never recut: the row depends on neither the step, the wheel nor `seen`.
- **The recorded deviation — the bottom edge**: probability.md pins the inset at
  (150, 890)–(700, 1015), but the caption band is pinned at (140, 995)–(1330, 1045)
  (probability.md 58; p4's `host.captionBox` call), and the two spans cross at x 150–700,
  y 995–1015 — the frame's heavy bottom line would run through the caption text. P10 raises
  only the bottom edge, to **985**: the top edge, the width and the place all honour the
  lesson, and ten units stand between the frame and the caption band's top. Recorded here for
  the honesty pass; p4's LAYOUT row is the one value this card edits.

`draw-inset.ts`, in full:

```ts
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
  borderInk(ink, inset); // heavy line and hairline — two strokes, the hairline inset by gap 9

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
```

## The scene — four exact changes to P9's `Scene.tsx`, nothing else touched

**1.** The imports gain the inset, beside the other drawings:

```tsx
import { drawPlank, tallyLines } from "./draw-tally";
import { drawInset } from "./draw-inset";
```

**2.** The LAYOUT row — p4 pinned it; this is the card's one value edit, the recorded
deviation's implementation (the lesson's 1015 ran into the caption band):

```tsx
  inset: [150, 890, 700, 985], // the last step's small plan (P10) — bottom raised clear of the caption band
```

**3.** The inset block — inserted after P9's tally block and **before** `feed`'s comment.
The order matters as always: `host.onStep` fires at registration, and nothing here may be
declared later. No forward references anywhere:

```tsx
    // The inset plan: the cart's fifty-nine re-laid for the second test — recomputed from
    // the model's own seeded sifts, never read from `seen`, and the same at every visit.
    // Cut once at mount; drawn only at the last step, so it is never recut. Fully cut,
    // world coordinates: orientation flips leave it be (rebuild() re-lays border and town).
    const insetInk = new B.Ink();
    drawInset(insetInk, LAYOUT.inset);
    insetInk.build();
```

**4.** In `draw`, the inset joins the still world after P9's plank line — one gated line:

```tsx
        tallyInk.draw(ctx, Infinity); // the plank stands still — cut once at mount, never recut
        if (host.step === 5) insetInk.draw(ctx, Infinity); // the last step's small plan, whole on arrival
```

Behaviour checklist:

- **Refit (window resize):** nothing screen-pixel; the sheet runs `build()` on a flip and
  `rebuild()` re-lays border and town. The inset ink survives orientation flips untouched —
  its strokes are world coordinates, fully cut — and the draw gate reads `host.step`, which
  no flip changes.
- **Focus leaving mid-gesture:** unchanged from P4–P9 — the inset holds no gesture of its
  own; the release frame's rest-watch feeds once, and if the second test's counts moved, the
  board speaks there (P9). The row never depends on focus or on the hold.
- **Every `sheet.invalidate()` trigger:** arrivals rebuild (P5) and invalidate — arriving at
  step six repaints with the gate open and the plan appears whole; leaving any step repaints
  with it closed, so a deep link lands with the plan already laid. Wheel turns at this step
  do not rebuild (the state is "cart", not "fresh") and need not — the row reads neither the
  wheel nor `seen`. P5–P9's triggers are unchanged.

## Tests (copy exactly)

`src/viz/probability/bayes-rule/draw-inset.test.ts`, in full. Pure ink arithmetic against the
model's own numbers, so these run in the default node environment — no jsdom docblock, no
canvas. Every count is the design's: the row holds the model's fifty-nine, counted not typed.

```ts
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { drawInset } from "./draw-inset";

const INSET = [150, 890, 700, 985] as const; // the frozen LAYOUT.inset span — bottom raised clear of the caption band

describe("drawInset", () => {
  it("lays the cart's fifty-nine — nine shuttered first, fifty plain after", () => {
    const ink = new B.Ink();
    drawInset(ink, INSET);
    expect(ink.groups()).toEqual(["inset", "inset-lots", "inset-ill", "inset-well"]);
    expect(ink.count("inset")).toBe(2); // borderInk: a heavy line and a hairline
    expect(ink.count("inset-lots")).toBe(59); // one outline per household
    expect(ink.count("inset-ill")).toBe(18); // nine ill × two shutter strokes
    expect(ink.count("inset-well")).toBe(50); // fifty healthy × one shallow stroke
  });

  it("recomputes the same seeded sifts — the same span always cuts the same row", () => {
    const a = new B.Ink();
    const b = new B.Ink();
    drawInset(a, INSET);
    drawInset(b, INSET);
    expect(a.groups()).toEqual(b.groups());
    expect(a.count("inset-lots")).toBe(b.count("inset-lots"));
    expect(a.count("inset-ill")).toBe(b.count("inset-ill"));
    expect(a.count("inset-well")).toBe(b.count("inset-well"));
  });
});
```

The scene's tests are untouched by this card (the Files section says why): the gate is one
line in `draw`, the stub context cannot observe pixels, and Part D verifies the plan against
the design by eye — its appearance at the last step, the row's place under the town, and the
ten units of air between the frame and the caption band.

## Steps

1. Create `draw-inset.test.ts` exactly as above. Run
    `npx vitest run src/viz/probability/bayes-rule/draw-inset.test.ts` — red: the module does
    not exist yet.
2. Create `draw-inset.ts` exactly as above. The same command — green: the row is the model's
    own fifty-nine, and the counts can never drift from the sieve's arithmetic.
3. Make the four changes to `Scene.tsx`, including the LAYOUT bottom edge. Run the check
    below until everything passes — the plan stands at the last step only, whole on arrival,
    and nothing else moved. Then write the report.

CHECK: npx vitest run src/viz/probability/bayes-rule && npx tsc --noEmit -p . && npx eslint src/viz/probability/bayes-rule

COMMIT: feat(bayes): the inset plan — the cart's fifty-nine, re-laid for the second test