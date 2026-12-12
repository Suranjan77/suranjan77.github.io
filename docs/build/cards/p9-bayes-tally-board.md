# Card P9: the tally board — counted words on a plank, spoken as they grow

Owner: qwen. Depends on: P8.

## Goal

The board becomes a plank on two legs right of the cart's foot, engraved with the running
count: *ill 9 · well 0 · in the cart 9* as the first shake lands, climbing to *ill 9 · well
50 · in the cart 59*, then the ratio *9 of 59 — about 1 in 7*, and at the second test *8 of
11 — the first answer became the second question*. This card creates `draw-tally.ts` — the
pure derivation of the board's words plus the plank's four strokes — and five small changes
to the scene that engrave the words every frame and announce them as they grow, because the
lesson asks for a live count (probability.md 71). The plank is cut once at mount; letters on
canvas are not cuts, so nothing here is ever recut.

## Read

- `docs/lessons/probability.md` lines 52–54 — the board bullet: a planked board
  (1395, 930)–(1800, 1005) engraved with the running count *ill 9 · well 50 · in the cart
  59*; it replaces the old prior/posterior bars, and nothing here is a bar chart.
- `docs/lessons/probability.md` lines 69–71 — the screen-reader contract: "the tally board
  text is live so the count is announced as it grows."
- `docs/lessons/probability.md` lines 81–104 — the steps and their board phrases: the board
  climbs to *ill 9 · well 50* (step 3, quoting the count portion of the full line), engraves
  *9 of 59 — about 1 in 7*, "Counted, not computed" (step 4), *about 4 in 5* (step 5 — the
  recorded deviation below), and *8 of 11 — the first answer became the second question*
  (step 6, checked as "legible on the board").
- `docs/build/cards/p8-bayes-cart.md` — the cart's body and wheels sit directly above the
  board; its scene-change pattern (a block before `feed`, one line in `draw`) is what P9
  mirrors.
- `docs/build/cards/p7-bayes-sieve.md` lines 336–398 — `feed`, the onStep arrival assign,
  the rest-watch and `draw`: the exact bodies P9 edits.
- `src/viz/plate/engine/plate.js` lines 67–70 (`borderInk`: a heavy line and a hairline,
  default gap 9), 80–96 (`engraveText`: `track` is an em fraction of the size, each glyph
  wipes in as `p` goes 0→1), 97–112 (`writeScript`: one continuous stroke, centred by
  default).
- `src/viz/plate/PlateStage.tsx` lines 340–411 — `overlay.replaceChildren()` runs only in
  the mount-cleanup function (line 352), so an overlay child survives the mount and dies
  with the overlay; and the figure's own figcaption is `sr-only` **and** `aria-live`
  (line 409), so the board's voice needs its own hook class to be findable.

## Files

- Create `src/viz/probability/bayes-rule/draw-tally.ts` — the board's words and its plank, pure.
- Create `src/viz/probability/bayes-rule/draw-tally.test.ts` — every string, the plank's four strokes.
- Edit `src/viz/probability/bayes-rule/Scene.tsx` — five exact changes.
- Edit `src/viz/probability/bayes-rule/Scene.test.tsx` — one block appended inside the existing `describe`.

## Interface — `draw-tally.ts`

Everything below is pinned so the tests can hold exact numbers; the lettering parameters are
pinned as design, not pixel-tested (fitting text needs a real canvas, and jsdom's stub
reports every glyph ten wide — Part D verifies the board against the design by eye, as with
every other lettering).

- **Exports**: `tallyLines(step: number, seen: Seen): string[]` — at most two lines, blank
  when there is nothing to say — and `drawPlank(ink: B.Ink, tally: readonly [number,
  number, number, number], floor: number): void`. `Seen` is not exported by `shake.ts`, so
  the module derives it exactly as shake does: `type Seen = CheckInputs["seen"]`. No new
  dependencies; no canvas, no DOM, no clock.
- **The words — exact per step**, with the lesson's own strings pinned by the tests:

  | lesson step | index | what the board says |
  | --- | --- | --- |
  | 1–3 | 0–2 | blank while `cartIll + cartWell === 0`; else one line `ill {i} · well {w} · in the cart {t}` (middle dot U+00B7, spaces around it as probability.md 53 writes it) |
  | 4–5 | 3–4 | one line `{i} of {t}`, plus ` — about 1 in {Math.round(t / i)}` **only when** `i > 0` and `t ≥ 2·i` |
  | 6 | 5 | blank until `secondIll + secondWell > 0`; then two lines: `{secondIll} of {t}` and `the first answer became the second question` |

  Pinned by the tests: index 1 and 2 land *ill 9 · well 0 · in the cart 9* and climb to
  *ill 9 · well 50 · in the cart 59* (probability.md 84, 89); index 3 with the sifted
  {9, 50} gives *9 of 59 — about 1 in 7* (`Math.round(59 / 9)` = `Math.round(6.56)` = 7;
  probability.md 93); index 5 with the second test's {8, 3} gives both lines (probability.md
  103–104). The counts come straight from `seen` — "counted, not computed" — so the board
  can never drift from the shake's arithmetic.
- **The recorded deviation — step five**: probability.md 98 has the board read *about 4 in
  5*, but that step's wheel spans 0.2–0.4 and every landing is ill-majority by construction
  (the passengers fall ill-first: 180 of 220 at 2 in 5, 360 of 390 at the far end), so no
  single engraved ratio stays honest across the travel — and a partial hold is ill-heavier
  still. The board shows counts only; the phrase rule (`t ≥ 2·i`) never fires at this index,
  which the tests pin. The step's own check is the wheel at 1 in 5 or more (p2's gate), so
  nothing the lesson asks of the reader is lost. Recorded here for the honesty pass.
- **The plank — group `"tally"`, four strokes at any time**: `borderInk` over the tally rect
  — a heavy line (w 2.4) and a hairline (w 0.8), two strokes, the hairline inset by the
  default gap 9 → interior [1404, 939, 1791, 996] — plus two legs: plain strokes at w 2.0
  from the board's underside at x0 + 25 and x1 − 25 (1420 and 1775) straight down to
  `floor`, the plate's inner hairline at `border[3] − 9` = 1027. `ink.count("tally")` is
  **4** at every count: the board and its legs never change; only the words do, and letters
  are not cuts. Every stroke defaults to fully cut (`s0 = s1 = 0`), so the plank stands
  finished from the first paint — no schedule, nothing slides or pops in (p8's pattern).
- **The lettering — engraved per frame, zero ink strokes**: `engraveText` fills glyphs on
  canvas and cuts nothing, so the words need no recut and no stroke arithmetic. The count
  line: `FONTS.roman`, size 16, weight 500, `track: 0.06` — the house style for mixed-case
  counts (README's 0.14 is for capitals lettering), centred on `boardX =
  (tally[0] + tally[2]) / 2` = 1597.5. One line sits at baseline y 974 — the interior's
  middle is 967.5 and a 16px line's visual centre rides about six units above its baseline.
  Two lines stack inside the hairline: counts at y 960, tail in `writeScript` (Pinyon
  Script, size 15, centred by default) at y 986 — "8 of 11" carries no descenders and the
  script tail's ascenders stop well clear of it. The longest line the cart can force is
  *ill 360 · well 30 · in the cart 390*, 35 characters at size 16 — comfortably inside the
  interior's 387 units; Part D checks the fit by eye.
- **The voice — a screen-reader line in the overlay**: the scene appends one div to
  `host.overlay` at mount, `className = "sr-only plate-tally"` (the hook class disambiguates
  it from the figcaption, which is also sr-only and live) with `aria-live="polite"`, and its
  `textContent` is `tallyLines(host.step, seen).join(", ")` — two lines read as one spoken
  sentence. Identical text is never re-set, so a screen reader hears each change once. The
  div survives the mount (`replaceChildren` runs only on cleanup) and needs no manual
  disposal; the kit's "exactly one aria-live region" test uses dummy scenes and is
  unaffected by a scene adding its own.

`draw-tally.ts`, in full:

```ts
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
  borderInk(ink, tally); // heavy line and hairline — two strokes, the hairline inset by gap 9
  for (const x of [x0 + 25, x1 - 25]) ink.add([[x, y1], [x, floor]], 2.0); // the legs
}
```

(`y0` is destructured only to keep the span legible; the frame draws from the rect itself.)

## The scene — five exact changes to P8's `Scene.tsx`, nothing else touched

**1.** The imports gain the board beside the other drawings, and the engine line gains
`writeScript` (p4's import carried only `B, borderInk, engraveText, FONTS`):

```tsx
import { drawCart } from "./draw-cart";
import { drawPlank, tallyLines } from "./draw-tally";
```

```tsx
import { B, borderInk, engraveText, writeScript, FONTS } from "@/viz/plate/engine/index.js";
```

**2.** The tally block — inserted after P8's cart block and **before** `feed`'s comment.
The order matters again: `host.onStep` fires at registration and that first feed already
announces, so nothing here may be declared later. No forward references anywhere:

```tsx
    // The tally board: a plank cut once at mount — the board itself never changes, so
    // nothing here is recut; only its engraved words do, and letters on canvas are not
    // cuts. The live line mirrors them for a screen reader: announced as the counts grow
    // (probability.md 71), and identical words are never spoken twice.
    const tallyInk = new B.Ink();
    drawPlank(tallyInk, LAYOUT.tally, LAYOUT.border[3] - 9); // legs stand on the plate's hairline
    tallyInk.build();
    const boardX = (LAYOUT.tally[0] + LAYOUT.tally[2]) / 2; // the board's centre: 1597.5
    const live = document.createElement("div");
    live.className = "sr-only plate-tally"; // the hook class; the figcaption shares sr-only alone
    live.setAttribute("aria-live", "polite");
    host.overlay.appendChild(live);
    let lastTally = "";
    const announceTally = () => {
      const text = tallyLines(host.step, seen).join(", ");
      if (text === lastTally) return; // the same words are not spoken twice
      lastTally = text;
      live.textContent = text;
    };
```

**3.** Inside P7's `feed` — one line after the report, before its closing brace:

```tsx
        notes: [],
      });
      announceTally(); // the board speaks what it shows, and only when the words change
    };
```

**4.** In `draw`, the plank joins the still world between the cart and the lettering, and
the board's words are engraved after the two standing titles:

```tsx
        if (cartInk) cartInk.draw(ctx, Infinity); // the cart stands still, world-cut
        tallyInk.draw(ctx, Infinity); // the plank stands still — cut once at mount, never recut
        engraveText(ctx, "Bayes' rule", LAYOUT.head[0], LAYOUT.head[1], { font: FONTS.roman, size: 30, track: 0.14 });
        engraveText(ctx, "A THOUSAND HOUSEHOLDS", LAYOUT.planTitle[0], LAYOUT.planTitle[1], { font: FONTS.roman, size: 20, track: 0.14 });
        const lines = tallyLines(host.step, seen); // the board's words — engraved, never cut
        if (lines.length === 1) {
          engraveText(ctx, lines[0], boardX, 974, { font: FONTS.roman, size: 16, weight: 500, track: 0.06 });
        } else if (lines.length === 2) {
          engraveText(ctx, lines[0], boardX, 960, { font: FONTS.roman, size: 16, weight: 500, track: 0.06 });
          writeScript(ctx, lines[1], boardX, 986, { size: 15 }); // the tail is written in script
        }
```

(The two titles are P7's lines, unchanged — shown so the block is the whole tail of `draw`.)

Behaviour checklist:

- **Refit (window resize):** nothing screen-pixel; the sheet runs `build()` on a flip and
  `rebuild()` re-lays border and town. The plank ink survives orientation flips untouched —
  its strokes are world coordinates, fully cut — and `boardX` and the baselines are world
  units, so the sheet's scale carries the lettering with them.
- **Focus leaving mid-gesture:** unchanged from P4/P7/P8 — the board holds no gesture of its
  own; the release frame's rest-watch feeds once, and `announceTally` rides that feed: if
  the last landing moved a count, the board speaks there too.
- **Every `sheet.invalidate()` trigger:** P5's rebuilds, the controls' own, `redrawCart`
  whenever the cart's counts move, and the frame fn returning `true` for every held frame —
  each of those repaints and re-engraves the words with it. `announceTally` triggers nothing
  itself: it writes overlay text, and the canvas repaints on the same feed's invalidates.

## Tests (copy exactly)

The board's drawing tests — `src/viz/probability/bayes-rule/draw-tally.test.ts`, in full.
Pure word and stroke arithmetic against P2's checks types, so these run in the default node
environment — no jsdom docblock, no canvas. Every string here is the lesson's own, verbatim.

```ts
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { drawPlank, tallyLines } from "./draw-tally";

const TALLY = [1395, 930, 1800, 1005] as const; // the frozen LAYOUT.tally span
const FLOOR = 1027; // the plate's inner hairline: border[3] − 9

describe("tallyLines", () => {
  it("steps one to three count the cart, blank until somebody lands", () => {
    const zero = { cartIll: 0, cartWell: 0, secondIll: 0, secondWell: 0 };
    expect(tallyLines(0, zero)).toEqual([]);
    expect(tallyLines(1, zero)).toEqual([]);
    expect(tallyLines(2, zero)).toEqual([]);
    expect(tallyLines(1, { ...zero, cartIll: 9 })).toEqual(["ill 9 · well 0 · in the cart 9"]);
    expect(tallyLines(2, { ...zero, cartIll: 9, cartWell: 50 })).toEqual(["ill 9 · well 50 · in the cart 59"]);
  });

  it("steps four and five state the ratio — counted, not computed", () => {
    const zero = { cartIll: 0, cartWell: 0, secondIll: 0, secondWell: 0 };
    expect(tallyLines(3, { ...zero, cartIll: 9, cartWell: 50 })).toEqual(["9 of 59 — about 1 in 7"]); // round(6.56) = 7
    expect(tallyLines(4, { ...zero, cartIll: 180, cartWell: 40 })).toEqual(["180 of 220"]); // ill-majority earns no phrase
    expect(tallyLines(3, { ...zero, cartIll: 5, cartWell: 5 })).toEqual(["5 of 10 — about 1 in 2"]); // exactly twice the ill
    expect(tallyLines(3, { ...zero, cartIll: 5, cartWell: 4 })).toEqual(["5 of 9"]); // one short of twice
    expect(tallyLines(4, { ...zero, cartWell: 20 })).toEqual(["0 of 20"]); // no ill, no ratio
  });

  it("step six swaps to the second test and adds the tail line", () => {
    const zero = { cartIll: 0, cartWell: 0, secondIll: 0, secondWell: 0 };
    expect(tallyLines(5, zero)).toEqual([]); // the board waits for the second test
    // the cart's counts are left behind — the board reads the second test only
    expect(tallyLines(5, { ...zero, cartIll: 9, cartWell: 50 })).toEqual([]);
    expect(tallyLines(5, { ...zero, secondIll: 8, secondWell: 3 })).toEqual([
      "8 of 11",
      "the first answer became the second question",
    ]);
  });
});

describe("drawPlank", () => {
  it("cuts under exactly one group — four strokes at any time", () => {
    const ink = new B.Ink();
    drawPlank(ink, TALLY, FLOOR);
    expect(ink.groups()).toEqual(["tally"]);
    expect(ink.count("tally")).toBe(4); // the double-ruled frame and its two legs
  });

  it("the same span always cuts the same plank", () => {
    const a = new B.Ink();
    const b = new B.Ink();
    drawPlank(a, TALLY, FLOOR);
    drawPlank(b, TALLY, FLOOR);
    expect(a.groups()).toEqual(b.groups());
    expect(a.count("tally")).toBe(b.count("tally"));
  });
});
```

The scene's tests — one block appended inside the existing `describe` of `Scene.test.tsx`,
after P7's last test. Synchronous under the reduced-motion mock: the announcements ride the
arrival feeds, which run to completion before `render` resolves. The climb during a shake and
the second test's landing ride the hold's frames — P7's split holds here too: the arithmetic
is `shake.test.ts`'s and `draw-tally.test.ts`'s job, and the motion is verified visually
against the design in Part D.

```tsx
  it("the tally board is announced as its counts grow", async () => {
    // Step two (index 1): a fresh town's arrival lands nobody — the board stands blank,
    // and its figures speak only as the reader shakes.
    await render({ step: 1 });
    expect(container.querySelector(".plate-tally")?.textContent).toBe("");
    // Step three (index 2): the ill-done town holds its nine — the count line speaks.
    await render({ step: 2 });
    expect(container.querySelector(".plate-tally")?.textContent).toBe("ill 9 · well 0 · in the cart 9");
    // Step four (index 3): the sifted town holds all fifty-nine — the lesson's own ratio,
    // on arrival alone.
    await render({ step: 3 });
    expect(container.querySelector(".plate-tally")?.textContent).toBe("9 of 59 — about 1 in 7");
    // Step six (index 5): the cart's counts are left behind; the board waits blank until
    // the second test is shaken through. Its strings are draw-tally.test.ts's job.
    await render({ step: 5 });
    expect(container.querySelector(".plate-tally")?.textContent).toBe("");
  });
```

## Steps

1. Create `draw-tally.ts` and `draw-tally.test.ts` exactly as above. Run
    `npx vitest run src/viz/probability/bayes-rule/draw-tally.test.ts` — both are pure
    against P2's checks types, so they go green without the scene being touched.
2. Make the five changes to `Scene.tsx`, then append the block inside the existing
    `describe` of `Scene.test.tsx`.
3. Run the check below until everything passes — the board's strings at every step, the
    plank's four strokes, and the announced counts on each arrival. Then write the report.

CHECK: npx vitest run src/viz/probability/bayes-rule && npx tsc --noEmit -p . && npx eslint src/viz/probability/bayes-rule

COMMIT: feat(bayes): the tally board — counted words on a plank, spoken as they grow