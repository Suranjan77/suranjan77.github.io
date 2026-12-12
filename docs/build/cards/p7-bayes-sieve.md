# Card P7: the sieve — a shaken riddle, and what each shake lets fall

Owner: qwen. Depends on: P6.

## Goal

The test becomes an object and an engine: a tilted iron riddle spanning (1400, 470) to
(1790, 620), its mesh woven as two crossing hatch families — all ink, no wash anywhere
in this lesson — rocking side to side while the hold is down. Alongside it, the shake
engine: what each arrival has already landed, what a shake of a given depth reveals at
each step, and the counts written into `seen` that every gate reads. Four new files —
the drawing, the engine, and their tests — plus six small changes to the scene.

## Read

- `docs/lessons/probability.md` — under "bayes-rule": the sieve bullet (tilted riddle,
  mesh, lower lip, hold at (1595, 545) r = 130, a full shake ≈ 4 s), steps 2, 5 and 6
  (the ill-only telling, the commoner illness refill, the second test's ~8 of ~11), and
  the Honesty paragraph (seeded expected counts, rounded to whole households).
- `docs/build/cards/p2-bayes-checks.md` lines 56–92 (`START`, `checkMet`, the six gates)
  and lines 95–107 (what each gate demands of `seen` and `settled`).
- `docs/build/cards/p1-bayes-model.md` lines 54–79 (`sift`'s fields: `inCart`, `ill`,
  `missed`, `well`, `quiet`; defaults sensitivity 0.9, specificity 0.95).
- `src/viz/plate/controls/hold.js` lines 47–65 and 67–80: `setHeld` invalidates but does
  not emit; the value grows only on frames while held and never decays (decay 0); blur
  stops the hold; `dragging` is the held flag.
- `src/viz/plate/sheet.js` line 143 (`onFrame(fn)` — the fn gets `dt`, returns true to
  keep the loop painting) and lines 176–190 (the frame loop rests only when idle).
- `src/viz/plate/engine/burin.js` lines 159–244 (`B.Ink`: `group`, `add`, `build`,
  `count`, `groups`), lines 272–303 (`B.hatch` — it takes an **array of point rings**,
  not shapes), lines 336–354 (`B.outline`) — the mesh is cut with these, as ink.

## Files

- Create: `src/viz/probability/bayes-rule/draw-sieve.ts`
- Create: `src/viz/probability/bayes-rule/draw-sieve.test.ts`
- Create: `src/viz/probability/bayes-rule/shake.ts`
- Create: `src/viz/probability/bayes-rule/shake.test.ts`
- Modify: `src/viz/probability/bayes-rule/Scene.tsx`
- Modify: `src/viz/probability/bayes-rule/Scene.test.tsx`

## Interface

Five points the design leaves open, pinned here:

- **The mesh is all ink.** The design says "woven lattice by `Wash` stipple"; this lesson
  carries no wash anywhere — the mesh is two crossing `B.hatch` families over the panel
  between the rails, cut once at the mount like any static drawing, testable with
  `ink.count()`.
- **The sieve is its own ink, wobbled on ctx.** It never changes shape, so it is cut once
  inside the mount — not rebuilt with the town. The shake is a ctx translate of ≤ 3 world
  units at three shakes a second over that one ink while the hold is down, exactly as the
  wheel's live mark rides every frame; the town's cut strokes never move with it. The
  wobble is diegetic motion the design asks for ("shakes it while the hold is down"), not
  a transition effect.
- **The fall lives in the cart, not in mid-air.** "Households that pass fall from its lower
  lip" is geometry — the lower lip sits above the cart's mouth. A revealed household is
  drawn where it lands: P8's stack inside the cart, grown from `seen` as the hold fills.
  At rate 0.25 the full pool lands over ~4 s, roughly one household every 70 ms of a full
  shake — a stream falling in, with nothing popping or fading.
- **Reveal arithmetic.** `r = Math.round(hold.value × pool)` (halves up, as everywhere).
  Steps at index ≤ 1 run the design's ill-only telling: passengers are the sift's `ill`
  through-count alone (9 at 1 in 100), so no well figure can join before step three.
  Steps at index 2–4 run the full default sift, passengers ordered **ill first**, pool =
  `s.ill + s.well` (59 at 1 in 100; 220 at 20 in 100 — the refill is the same rule at the
  wheel's rate). Writes never go backwards: they are `max` against the arrival base, so a
  partial shake, a wheel turn mid-shake or a navigation back can only add.
- **The second test is its own sift.** At step six (index 5) the wheel stands at 1 in 100
  — P4's onStep writes it there — and the passengers are not the first shake's cart but
  the canonical fifty-nine run through the sieve **again**: `sift(survivors)` lets 8 ill
  and 3 well through (9 × 0.9 = 8.1, 50 × 0.05 = 2.5 — both halves go up), so the pool is
  those eleven twice-positive households, ill first. A full shake writes `secondIll === 8`
  and `secondWell === 3`; the cart counts stay where the arrival left them (zero — the
  fifty-nine live on the inset plan, which P10 draws by recomputing the same seeded sifts
  from `./model`).
- **The arrival base and the settled flag.** Each arrival writes `seen`'s cart counts from
  `START[step].town` — "fresh" and "cart" have landed nothing, "ill-done" holds the nine
  ill, "sifted" holds the full fifty-nine — so a deep link to step three stands with nine
  in the cart before any shake. And because hold.js keeps its value after release (decay
  0), P4's provisional `hold.value === 0` can never open a gate after a shake: settled
  becomes **`!hold.dragging && dial.value === dial.target`** — the shake is over when it
  is not held. The release itself emits nothing from hold.js, so the scene's own frame fn
  watches the dragging flag flip and feeds on both news moments: the shake's start and end.

`draw-sieve.ts`, in full:

```ts
// draw-sieve.ts — the shaking riddle: two parallel rails cut with the burin, the mesh
// between them as two crossing hatch families. All ink — this lesson carries no wash.
// Pure: strokes into a B.Ink under groups "sieve" and "mesh", cut once at the mount;
// the scene rocks it on ctx while the hold is down, and nothing here moves or listens.
import { B } from "@/viz/plate/engine/index.js";

/** Cut the riddle spanning [x0, y0, x1, y1] — the frozen LAYOUT.sieve rectangle. */
export function drawSieve(ink: B.Ink, span: readonly [number, number, number, number]): void {
  const [x0, y0, x1, y1] = span;
  // The rails tilt up to the right — the top edge rises 60 units over the span's width —
  // and the lower lip (the households' side) sits above the cart's mouth below it.
  const outer: [number, number][] = [[x0, y0 + 60], [x1, y0], [x1, y0 + 90], [x0, y1]];
  const inner: [number, number][] = [[x0 + 12, y0 + 64], [x1 - 12, y0 + 8], [x1 - 12, y0 + 82], [x0 + 12, y1 - 12]];
  const panel: [number, number][] = [[x0 + 20, y0 + 68], [x1 - 20, y0 + 14], [x1 - 20, y0 + 76], [x0 + 20, y1 - 22]];
  ink.group("sieve");
  B.outline(ink, outer, { w: 2.2 }); // the outer rail
  B.outline(ink, inner, { w: 1.2 }); // the inner rail — the band between them is the frame
  ink.group("mesh");
  const tilt = Math.atan2(-60, x1 - x0); // the rails' long axis
  B.hatch(ink, [panel], { angle: tilt, spacing: 10, wMax: 0.7, seed: 3 });         // along the band
  B.hatch(ink, [panel], { angle: tilt + Math.PI / 2, spacing: 10, wMax: 0.7, seed: 4 }); // across it
}
```

The engine — `src/viz/probability/bayes-rule/shake.ts`, in full. Five pure functions, no
canvas and no DOM: the scene calls them from `feed()` and `host.onStep`. They work on
counts, not on which lots carry the sickness — the cart's stack (P8) is drawn from what
`seen` says, and the fall order is ill-first by construction, so identity never matters
downstream. The seeded model keeps every number below exact: 9 through at 1 in 100, 59
through the full sift, 220 at 20 in 100, and 8 + 3 on the second test.

```ts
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
```

The engine's tests — `src/viz/probability/bayes-rule/shake.test.ts`, in full. Pure model
arithmetic, so these run in the default node environment — no jsdom docblock, no canvas.
Every number here is the design's: nine through at 1 in 100, fifty-nine whole, two hundred
and twenty at 20 in 100, eight and three on the second test.

```ts
import { describe, expect, it } from "vitest";
import { arrivalBase, land, passengers, rateFor, reveal } from "./shake";

describe("rateFor", () => {
  it("fresh steps read the wheel; fixed states stand at 1 in 100", () => {
    expect(rateFor(0, 0.2)).toBe(0.2);
    expect(rateFor(1, 0.35)).toBe(0.35);
    expect(rateFor(4, 0.2)).toBe(0.2);
    expect(rateFor(2, 0.4)).toBe(0.01);
    expect(rateFor(3, 0.005)).toBe(0.01);
    expect(rateFor(5, 0.2)).toBe(0.01);
  });
});

describe("passengers", () => {
  it("steps one and two carry the ill alone — nine at 1 in 100", () => {
    const a = passengers(1, 0.01);
    expect(a.length).toBe(9);
    expect(a.every((ill) => ill)).toBe(true);
    expect(passengers(0, 0.01)).toHaveLength(9);
  });

  it("later steps carry the full sift, ill first — fifty-nine at 1 in 100", () => {
    const a = passengers(2, 0.01);
    expect(a.length).toBe(59); // 9 true positives + 50 false alarms
    expect(a.filter((ill) => ill)).toHaveLength(9);
    for (let i = 9; i < a.length; i++) expect(a[i]).toBe(false); // the well join only after all nine
  });

  it("a commoner illness re-lays by the same rule — 220 at 20 in 100", () => {
    const a = passengers(4, 0.2);
    expect(a.length).toBe(220); // 180 ill through + 40 well through
    expect(a.filter((ill) => ill)).toHaveLength(180);
  });

  it("step six tests the cart's survivors again — eight ill, three well", () => {
    const a = passengers(5, 0.01);
    expect(a.length).toBe(11); // 9 × 0.9 → 8, 50 × 0.05 → 3, halves up
    expect(a.filter((ill) => ill)).toHaveLength(8);
    for (let i = 8; i < a.length; i++) expect(a[i]).toBe(false);
  });

  it("the seeded model never moves", () => {
    expect(passengers(2, 0.01)).toEqual(passengers(2, 0.01));
  });
});

describe("reveal", () => {
  it("a full hold lands the whole list", () => {
    expect(reveal(1, 0.01, 1)).toEqual({ ill: 9, well: 0 });
    expect(reveal(2, 0.01, 1)).toEqual({ ill: 9, well: 50 });
    expect(reveal(4, 0.2, 1)).toEqual({ ill: 180, well: 40 });
    expect(reveal(5, 0.01, 1)).toEqual({ ill: 8, well: 3 });
  });

  it("nothing held, nothing fallen", () => {
    expect(reveal(2, 0.01, 0)).toEqual({ ill: 0, well: 0 });
  });

  it("halves go up, and the ill fall before any well", () => {
    expect(reveal(1, 0.01, 0.5)).toEqual({ ill: 5, well: 0 }); // round(4.5) = 5
    expect(reveal(2, 0.01, 0.5)).toEqual({ ill: 9, well: 21 }); // round(29.5) = 30: nine ill, 21 well
  });

  it("a hold past the list still lands only the list", () => {
    expect(reveal(5, 0.01, 1.4)).toEqual({ ill: 8, well: 3 });
  });
});

describe("arrivalBase", () => {
  it("fresh and cart towns land nothing", () => {
    const zero = { cartIll: 0, cartWell: 0, secondIll: 0, secondWell: 0 };
    expect(arrivalBase(0)).toEqual(zero);
    expect(arrivalBase(1)).toEqual(zero);
    expect(arrivalBase(4)).toEqual(zero);
    expect(arrivalBase(5)).toEqual(zero);
  });

  it("the ill-done town holds nine; the sifted town holds all fifty-nine", () => {
    expect(arrivalBase(2)).toEqual({ cartIll: 9, cartWell: 0, secondIll: 0, secondWell: 0 });
    expect(arrivalBase(3)).toEqual({ cartIll: 9, cartWell: 50, secondIll: 0, secondWell: 0 });
  });
});

describe("land", () => {
  it("writes the cart's counts on every step but six, idempotently", () => {
    const seen = { cartIll: 0, cartWell: 0, secondIll: 0, secondWell: 0 };
    land(seen, 2, { ill: 9, well: 50 });
    expect(seen).toEqual({ cartIll: 9, cartWell: 50, secondIll: 0, secondWell: 0 });
    land(seen, 3, { ill: 9, well: 50 }); // the same shake again
    expect(seen.cartIll).toBe(9);
    expect(seen.cartWell).toBe(50);
  });

  it("never goes backwards", () => {
    const seen = { cartIll: 9, cartWell: 50, secondIll: 0, secondWell: 0 };
    land(seen, 1, { ill: 5, well: 0 }); // a partial shake after a full one
    expect(seen.cartIll).toBe(9);
    expect(seen.cartWell).toBe(50);
  });

  it("step six writes the second test and leaves the cart where the arrival put it", () => {
    const seen = { cartIll: 0, cartWell: 0, secondIll: 0, secondWell: 0 };
    land(seen, 5, { ill: 8, well: 3 });
    expect(seen).toEqual({ cartIll: 0, cartWell: 0, secondIll: 8, secondWell: 3 });
  });
});
```

## The scene — six exact changes to P5's `Scene.tsx`, nothing else touched

**1.** The imports gain the riddle and the engine:

```tsx
import { START, checkMet, type CheckInputs } from "./checks";
import { drawTown } from "./draw-town";
import { drawSieve } from "./draw-sieve";
import { arrivalBase, land, rateFor, reveal } from "./shake";
```

**2.** After P5's mount-time `rebuild();`, the riddle is cut once into **its own ink**:

```tsx
    rebuild();
    // The riddle is frozen: cut once at the mount into its own ink. Ink.draw carries no
    // group filter, so a second ink is what lets the wobble move the sieve alone — the
    // town's strokes never ride along. It survives orientation flips untouched.
    const sieveInk = new B.Ink();
    drawSieve(sieveInk, LAYOUT.sieve);
    sieveInk.build();
```

**3.** P4's `feed()` — comment, body and all — is replaced. The provisional
`hold.value === 0` can never be true after the first shake (the hold keeps its value
until the next step resets it), so settled now means both controls truly at rest, and
every feed lands the shake's revealed counts before reporting:

```tsx
    // What the lesson is told about the step. Every feed lands this step's shake first —
    // max against what the town shows, so the counts never go backwards — then reports.
    // Settled means both controls at rest: the hold released, and the wheel's spring
    // landed on its target (its snap frame emits nothing; the frame fn below watches).
    const feed = () => {
      const step = host.step;
      land(seen, step, reveal(step, rateFor(step, dial.value), hold.value));
      host.report({
        met: checkMet({
          step,
          controls: { wheel: dial.value },
          settled: !hold.dragging && dial.value === dial.target,
          seen,
        }),
        notes: [],
      });
    };
```

**4.** Inside `host.onStep`, right after `hold.set(0); // a step change resets the shake`,
the town's own counts land with the reset:

```tsx
      Object.assign(seen, arrivalBase(step)); // fresh and cart show an empty cart, the
                                              // ill-done town its nine, the sifted all 59
```

(`hold.set` emits once mid-arrival — against the previous step's counts — and the `feed()`
at the end of the fn is the authoritative report; reports are idempotent, so the transient
is harmless.)

**5.** After `hold.onChange(feed);`, the rock and the rest-watch. `frameFns` is a Set, so
this fn — registered after both controls — runs after their own frame fns have grown the
hold and sprung the wheel for this frame:

```tsx
    // The rock and the rest-watch. While the hold is down the riddle shakes about three
    // times a second by up to three world units, and returning true keeps the sheet's
    // loop painting; when it lifts, the release's own invalidate draws it still. Neither
    // control emits on release, and the dial's snap frame emits nothing, so this fn feeds
    // once whenever rest arrives or leaves — exactly when a gate can open or close.
    let rock = 0;        // shakes completed, fractional; advances only while held
    let wasRest = true;  // both controls start at rest
    host.sheet.onFrame((dt) => {
      const atRest = !hold.dragging && dial.value === dial.target;
      if (atRest !== wasRest) { wasRest = atRest; feed(); }
      if (hold.dragging) { rock += dt * 3; return true; }
      return false;
    });
```

**6.** In `draw`, the town ink stands still and the riddle rocks alone:

```tsx
      draw(ctx: CanvasRenderingContext2D) {
        if (!ink) return false;
        ink.draw(ctx, Infinity); // border and town — the world stands still
        const wob = hold.dragging ? Math.sin(rock * Math.PI * 2) * 3 : 0;
        sieveInk.draw(ctx, Infinity, { dx: wob }); // the riddle rocks while the hold is down
        engraveText(ctx, "Bayes' rule", LAYOUT.head[0], LAYOUT.head[1], { font: FONTS.roman, size: 30, track: 0.14 });
        engraveText(ctx, "A THOUSAND HOUSEHOLDS", LAYOUT.planTitle[0], LAYOUT.planTitle[1], { font: FONTS.roman, size: 20, track: 0.14 });
        return false;
      },
```

(The last line is P5's plan title — unchanged, shown here so the block is the whole fn.)

Behaviour checklist:

- **Refit (window resize):** nothing screen-pixel; the sheet runs `build()` on a flip and
  `rebuild()` re-lays border and town. The sieve ink and its counts survive untouched.
- **Focus leaving mid-gesture:** unchanged from P4 — `hold.js` stops the hold on blur, the
  Enter listeners ride the same path; the release frame's rest-watch feeds once.
- **Every `sheet.invalidate()` trigger:** P5's rebuilds and the controls' own; plus the
  frame fn returning `true` for every held frame, which is what paints the rock.

## Tests (copy exactly)

The sieve's drawing tests — `src/viz/probability/bayes-rule/draw-sieve.test.ts`, in full.
`ink.count()` never builds Path2D, so these run in the default node environment. The
counts are measured, not guessed: seeds 3 and 4 at spacing 10 weave exactly forty-two
lines over the frozen panel, and both rails clear the burin's minimum width.

```ts
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { drawSieve } from "./draw-sieve";

const SIEVE = [1400, 470, 1790, 620] as const; // the frozen LAYOUT.sieve span

describe("drawSieve", () => {
  it("cuts under exactly two groups — the frame and the mesh", () => {
    const ink = new B.Ink();
    drawSieve(ink, SIEVE);
    expect(ink.groups()).toEqual(["sieve", "mesh"]);
  });

  it("the frame is two rails, both above the burin's minimum width", () => {
    const ink = new B.Ink();
    drawSieve(ink, SIEVE);
    // 2.2 and 1.2 are well over minW 0.16 — neither line breaks, so both survive.
    expect(ink.count("sieve")).toBe(2);
  });

  it("the mesh is two seeded hatch families — forty-two lines at this spacing", () => {
    const ink = new B.Ink();
    drawSieve(ink, SIEVE);
    expect(ink.count("mesh")).toBe(42); // seeds 3 and 4, spacing 10, fixed forever
  });

  it("the same span always cuts the same sieve", () => {
    const a = new B.Ink();
    const b = new B.Ink();
    drawSieve(a, SIEVE);
    drawSieve(b, SIEVE);
    expect(a.groups()).toEqual(b.groups());
    expect(a.count("mesh")).toBe(b.count("mesh"));
  });
});
```

The scene's tests — two blocks appended inside the existing `describe` of
`Scene.test.tsx`, after P4's last test. Both are synchronous under the reduced-motion
mock: arrivals report through the real gates, and the wheel's keys land instantly. The
rock and the release-feed ride the sheet's frame loop, which jsdom runs on real-time
rAF — neither pixels nor timing are pinned here; the shake's arithmetic is `shake.test.ts`'s
job, the sieve's shape this file's, and the motion itself is verified visually against
the design in Part D, as with every other drawn figure.

```tsx
  it("a step's arrival lands its town's own counts — the sifted cart opens at once", async () => {
    // Step three (index 2): the ill-done town holds nine in the cart and nothing more —
    // the well figures only join when the reader shakes, so the gate stays closed.
    await render({ step: 2 });
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] });
    // Step four (index 3): the sifted town holds all fifty-nine — settled and full on
    // arrival, so a deep link lands with the gate already open.
    await render({ step: 3 });
    expect(report).toHaveBeenLastCalledWith({ met: true, notes: [] });
    // Step six (index 5): the cart's counts stay where the arrival left them — empty —
    // until the second test is shaken through.
    await render({ step: 5 });
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] });
  });

  it("turning the wheel to a commoner illness opens step five", async () => {
    await render({ step: 4 });
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] }); // 1 in 100 is not common
    const wheel = sliders()[0];
    // Thirteen turns of one step each carry the wheel from 0.01 past 0.2 — the gate.
    for (let i = 0; i < 13; i++) turn(wheel, "ArrowRight");
    expect(report).toHaveBeenLastCalledWith({ met: true, notes: [] });
  });
```

## Steps

1. Create `draw-sieve.ts` and `shake.ts` exactly as above, then their tests. Run the
   check — both are pure against P1's model and P2's checks, so they go green without
   the scene being touched.
2. Make the six changes to `Scene.tsx`, then append the two blocks inside the existing
   `describe` of `Scene.test.tsx`.
3. Run the check until everything passes — the arrival reports through the real gates,
   the wheel opening step five, and the sieve's fixed counts. Then write the report.

CHECK: npx vitest run src/viz/probability/bayes-rule && npx tsc --noEmit -p . && npx eslint src/viz/probability/bayes-rule
COMMIT: feat(bayes): the shaking sieve — ink mesh, rock and rest-watch, and the counts every gate reads