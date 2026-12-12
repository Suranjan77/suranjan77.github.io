# Card P5: the town plan — a thousand households

Owner: qwen. Depends on: P4.

## Goal

The town plan comes alive: a thousand households on a stone-cut slab, forty lots by
twenty-five, the ill lots shuttered by cross-hatch, two lane lines cutting the grid into
blocks. This card creates `draw-town.ts` — the pure drawing of the four arrival states —
and wires `Scene.tsx` to rebuild the plan on every step arrival and on every wheel turn
at a fresh rate. The sieve figures, the cart and the tally board stay the business of the
cards after this one.

## Read

- `docs/lessons/probability.md` lines 32–59 (the composition: plan slab, grid,
  cross-hatch, lane lines, title; find it by heading — P3 may have moved it).
- `docs/build/cards/p4-bayes-scene-frame.md` lines 80–214 (`Scene.tsx`: LAYOUT, the
  onStep order, build and draw) and lines 216–355 (the jsdom test this card extends).
- `docs/build/cards/p2-bayes-checks.md` lines 42–63 (`START` and the four town states).
- `docs/build/cards/p1-bayes-model.md` lines 40–79 (`town` and `sift` — the deterministic
  1% states this card draws, and the rounding that lands their counts).
- `src/viz/plate/engine/burin.js` lines 159–244 (`B.Ink`: `group`, `add`, `count`,
  `groups`; strokes default to fully cut, `s0 = s1 = 0`; a width ≤ minW breaks the line).
- `src/viz/plate/engine/plate.js` lines 66–70 (`borderInk` — a heavy line and a
  hairline, into the current group) and lines 80–96 (`engraveText`, centred by default).
- `src/viz/plate/sheet.js` lines 176–190 (the frame loop: `frameFns` tick every frame;
  a frame paints when dirty, so `sheet.invalidate()` wakes the sleeping loop).

## Files

- Create: `src/viz/probability/bayes-rule/draw-town.ts`
- Create: `src/viz/probability/bayes-rule/draw-town.test.ts`
- Modify: `src/viz/probability/bayes-rule/Scene.tsx`
- Modify: `src/viz/probability/bayes-rule/Scene.test.tsx`

## Interface

`draw-town.ts` is the town's drawing, pure: strokes into a `B.Ink` under named groups —
no canvas, no DOM, no clock. The four arrival states come from `START[step].town`;
"fresh" re-lays at the wheel's current value, the other three rebuild the model's own
deterministic 1% states whatever the wheel shows. Four points the design leaves open,
pinned here:

- **"cart" leaves the main plan empty** — border, lanes and title only. The 59 re-laid
  households live on the small inset plan (probability.md 55–56, 58–59), which P10
  draws. Step six's main plan carries no lots.
- **ill-done is the sieve with every healthy householder kept home**:
  `sift(town(0.01).lots, 0.9, 1)` — 9 ill through, 1 missed, 0 healthy — so the plan
  keeps 991 lots: the one unshaken shutter and 990 healthy. **sifted is the full default
  sift** `sift(town(0.01).lots)`: 9 ill + 50 well through (59), the plan keeps 941 lots
  (1 ill missed, 940 quiet).
- **One stroke per lot**: a thin square outline for every drawn lot (group `lots`), two
  crossing diagonals inside an ill lot (group `ill` — the shuttered door), one shallow
  diagonal inside a healthy lot (group `healthy`). Lanes are two fine strokes (group
  `lanes`); the slab is bordered by `borderInk` into group `plan`. Draw order is plan,
  lanes, all outlines, all ill fills, all healthy fills — so `ink.groups()` is
  `["plan", "lanes", "lots", "ill", "healthy"]`, or just `["plan", "lanes"]` for the
  cart state that lays no lots. Every width stays above the burin's lift (0.16), and
  strokes default to fully cut (`s0 = s1 = 0`), so the scene's `draw(ctx, Infinity)`
  shows the whole plan at once — no schedule, no `instant`.
- **The plan title is canvas lettering, not a stroke**: `Scene.draw` engraves
  "A THOUSAND HOUSEHOLDS" at `LAYOUT.planTitle` (680, 140) with `engraveText` (size 20,
  track 3) — roman capitals standing for the design's small caps (FONTS has no
  small-caps variant), centred on the slab's middle line.

`Scene.tsx` gains `export` on `LAYOUT` (P4 declared it without one) and stays under 250
lines. `rebuild()` re-lays the whole ink — border, plan — and is called from four
places: once inside the mount itself (the first lay; nothing waits for `build()`, since
`createSheet` runs its build before the mount lands), every step arrival (all six
states), every wheel change while the state is "fresh", and `build()` (which the sheet
also runs on an orientation flip).

`draw-town.ts`, in full:

```ts
// draw-town.ts — the town plan: a stone-cut slab of household lots, ill lots shuttered
// by cross-hatch, healthy lots carrying one shallow stroke. Pure: strokes into a B.Ink
// under named groups; no canvas, no DOM, no clock. The scene rebuilds the whole ink on
// every step arrival and every wheel turn at a fresh rate.
import { B, borderInk } from "@/viz/plate/engine/index.js";
import { town, sift } from "./model";

/** Which town the plan lays — the arrival state from checks.ts's START. */
export type TownState = "fresh" | "ill-done" | "sifted" | "cart";

export interface TownDraw {
  /** Slab corners [x0, y0, x1, y1]. */
  plan: readonly [number, number, number, number];
  grid: { cols: number; rows: number; lot: number };
  /** Lane-line x positions, running from the slab's top to its bottom. */
  lanes: readonly number[];
}

/** The lots the plan lays for one state: grid index and ill-or-healthy. "cart" lays none. */
function laid(state: TownState, prevalence: number): { i: number; ill: boolean }[] {
  if (state === "cart") return [];
  // "fresh" re-lays at the wheel; the other states are the model's own deterministic 1%
  // sifts — ill-done keeps every healthy householder home (specificity 1), sifted is the
  // full default sift. Either way the lots that tumbled through are off the plan.
  const t = town(state === "fresh" ? prevalence : 0.01);
  const s = state === "ill-done" ? sift(t.lots, 0.9, 1) : state === "sifted" ? sift(t.lots) : null;
  const out: { i: number; ill: boolean }[] = [];
  for (let i = 0; i < t.n; i++) if (!s || !s.inCart[i]) out.push({ i, ill: t.lots[i] });
  return out;
}

const cellOf = (i: number, o: TownDraw): [number, number] => [
  o.plan[0] + (i % o.grid.cols) * o.grid.lot,
  o.plan[1] + Math.floor(i / o.grid.cols) * o.grid.lot,
];

export function drawTown(ink: B.Ink, state: TownState, prevalence: number, o: TownDraw): void {
  ink.group("plan");
  borderInk(ink, o.plan);
  ink.group("lanes");
  for (const x of o.lanes) ink.add([[x, o.plan[1]], [x, o.plan[3]]], 0.6);
  const lots = laid(state, prevalence);
  const s = o.grid.lot;
  ink.group("lots");
  for (const { i } of lots) {
    const [x, y] = cellOf(i, o);
    ink.add([[x, y], [x + s, y], [x + s, y + s], [x, y + s], [x, y]], 0.5);
  }
  ink.group("ill");
  for (const { i, ill } of lots) if (ill) {
    const [x, y] = cellOf(i, o);
    ink.add([[x, y], [x + s, y + s]], 1.0);
    ink.add([[x + s, y], [x, y + s]], 1.0);
  }
  ink.group("healthy");
  for (const { i, ill } of lots) if (!ill) {
    const [x, y] = cellOf(i, o);
    ink.add([[x, y + s], [x + s, y]], 0.7);
  }
}
```

`Scene.tsx` — six exact changes to P4's file, nothing else touched:

1. The import line gains the town:

```tsx
import { START, checkMet, type CheckInputs } from "./checks";
import { drawTown } from "./draw-town";
```

2. `LAYOUT` gains `export` — the figure cards draw against it:

```tsx
export const LAYOUT = {
```

3. P4's cut block — the comment, `const cut = () => {…}` and its `cut();` call — is
   replaced by `rebuild()`, which lays border and town in one go and runs once at the
   mount (the first lay; `createSheet` runs its build before the mount lands, so
   nothing waits for `build()`):

```tsx
    // The town plan: rebuilt whole on every step arrival, every wheel turn at a fresh
    // rate, and every orientation flip. "fresh" lays town(wheel value); the other
    // states are the model's own deterministic 1% states; "cart" leaves the plan empty
    // — the 59 are re-laid on the small inset plan, which P10 draws. Every stroke
    // defaults to fully cut (s0 = s1 = 0), and draw runs at Infinity: no schedule.
    const rebuild = () => {
      ink = new B.Ink();
      borderInk(ink, LAYOUT.border);
      const state = START[host.step].town;
      drawTown(ink, state, state === "fresh" ? dial.value : 0.01, {
        plan: LAYOUT.plan, grid: LAYOUT.grid, lanes: LAYOUT.lanes,
      });
      ink.build();
      host.sheet.invalidate(); // the loop paints the new town on its next frame
    };
    rebuild();
```

4. P4's `build()` becomes one line — the sheet runs it on every orientation flip, so the
   town is re-laid there too, at the current step and the wheel's value:

```tsx
      build() { rebuild(); },
```

5. Inside `host.onStep`, P4's comment line

```tsx
      // The town is rebuilt from START[step].town here; its drawing lands in P5.
```

is replaced by:

```tsx
      rebuild();
```

The onStep order P4 pinned is kept: `hold.set(0)`, the wheel written from
`START[step].wheel` only on the first call and at index 5, then `rebuild()`, then
`feed()` — `dial.set` jumps instantly, so the rebuild sees the wheel's fresh value.

6. `dial.onChange(feed)` becomes a rebuild-then-feed, and `draw` engraves the plan title
   under the running head:

```tsx
    dial.onChange(() => {
      // The wheel re-lays the town wherever the state is fresh; the deterministic
      // states keep their 1% layout whatever the wheel shows.
      if (START[host.step].town === "fresh") rebuild();
      feed();
    }); // fires once now, then on every turn
```

and in `draw`, after the running head:

```tsx
        engraveText(ctx, "A THOUSAND HOUSEHOLDS", LAYOUT.planTitle[0], LAYOUT.planTitle[1], { font: FONTS.roman, size: 20, track: 0.14 });
```

Behaviour checklist:

- **Refit (window resize):** the plan is world-fixed; on an orientation flip the sheet
  runs `build()`, and `rebuild()` re-lays at the current step and wheel value. The frame
  places nothing in screen pixels.
- **Focus leaving mid-gesture:** unchanged from P4 — `hold.js` stops the hold on blur,
  the Enter listeners ride the same path; the town never depends on focus.
- **Redraws (`sheet.invalidate()`):** `rebuild()` ends with `host.sheet.invalidate()`,
  so a rebuild paints on the loop's next frame; the controls still invalidate through
  themselves (`dial.setTarget`, `hold.setHeld`, `hold.set`). Every rebuild trigger: the
  mount call, the six step arrivals, every wheel change while the state is "fresh" (once
  per spring tick — the town re-lays as the wheel travels), and `build()`/orientation
  flips.

## Tests (copy exactly)

`draw-town.test.ts`, in full — node environment (no jsdom pragma), a real `B.Ink`, exact
stroke counts. `count` and `groups` read the stroke list only, so nothing here builds a
`Path2D` and no shim is needed:

```ts
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { drawTown } from "./draw-town";

// The town fields of Scene.tsx's frozen LAYOUT.
const TOWN = { plan: [140, 170, 1220, 845] as const, grid: { cols: 40, rows: 25, lot: 27 }, lanes: [560, 980] as const };

/** The top-left corner of grid cell i — where lot i's strokes must sit. */
const cell = (i: number): [number, number] => [140 + (i % 40) * 27, 170 + Math.floor(i / 40) * 27];

describe("drawTown", () => {
  it("lays a thousand households at 1 in 100 — ten shuttered, nine hundred ninety plain", () => {
    const ink = new B.Ink();
    drawTown(ink, "fresh", 0.01, TOWN);
    expect(ink.groups()).toEqual(["plan", "lanes", "lots", "ill", "healthy"]);
    expect(ink.count("plan")).toBe(2); // borderInk: a heavy line and a hairline
    expect(ink.count("lanes")).toBe(2);
    expect(ink.count("lots")).toBe(1000);
    expect(ink.count("ill")).toBe(20); // two crossing diagonals per ill lot
    expect(ink.count("healthy")).toBe(990);
  });

  it("re-lays at the wheel's rate, not the model's 1% — two hundred shuttered lots at 20 in 100", () => {
    const ink = new B.Ink();
    drawTown(ink, "fresh", 0.2, TOWN);
    expect(ink.count("lots")).toBe(1000);
    expect(ink.count("ill")).toBe(400); // 200 ill × two crossing diagonals
    expect(ink.count("healthy")).toBe(800);
  });

  it("ill-done keeps the town — the one unshaken shutter among nine hundred ninety healthy lots", () => {
    const ink = new B.Ink();
    drawTown(ink, "ill-done", 0.01, TOWN);
    expect(ink.count("lots")).toBe(991); // 1000 minus the 9 that tumbled through
    expect(ink.count("ill")).toBe(2); // the missed ill, still shuttered
    expect(ink.count("healthy")).toBe(990);
  });

  it("sifted keeps the quiet town — one missed ill, nine hundred forty healthy lots", () => {
    const ink = new B.Ink();
    drawTown(ink, "sifted", 0.01, TOWN);
    expect(ink.count("lots")).toBe(941); // 1000 minus the cart's 59
    expect(ink.count("ill")).toBe(2);
    expect(ink.count("healthy")).toBe(940);
  });

  it("cart leaves the main plan empty — the 59 are re-laid on the inset, which P10 draws", () => {
    const ink = new B.Ink();
    drawTown(ink, "cart", 0.01, TOWN);
    expect(ink.groups()).toEqual(["plan", "lanes"]); // border and lanes, nothing else
    expect(ink.count("lots")).toBe(0);
    expect(ink.count("ill")).toBe(0);
    expect(ink.count("healthy")).toBe(0);
  });
});
```

`Scene.test.tsx` — one addition to P4's file; the harness needs nothing new. P4's
`beforeEach` already stubs `Path2D` (its `ink.build()` buckets every stroke into Path2D
chunks and jsdom ships none), so `rebuild()` runs under the stub as it stands. Append
the two tests after P4's last test ("the scene reports the step's check to the lesson"):

```tsx
  it("every step arrival rebuilds the town and reports the step's gate", async () => {
    await render(); // step one: the wheel stands at 1 in 100 — its gate is met
    expect(report).toHaveBeenLastCalledWith({ met: true, notes: [] });
    for (let step = 1; step <= 5; step++) await render({ step });
    // Steps two to six lay the model's own deterministic towns and the empty cart
    // plan; with nothing seen yet, each of their gates is closed. Every arrival
    // rebuilt the whole ink on the way — the walk itself is the assertion.
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] });
  });

  it("turning the wheel at a fresh step re-lays the town and reports the new reading", async () => {
    await render();
    const wheel = sliders()[0];
    turn(wheel, "ArrowRight"); // 0.01 → 0.0258: the town re-lays at the fresh rate…
    expect(report).toHaveBeenLastCalledWith({ met: false, notes: [] }); // …and step one's gate closes
    turn(wheel, "ArrowLeft"); // back to 0.01 — the gate opens again
    expect(report).toHaveBeenLastCalledWith({ met: true, notes: [] });
  });
```

Both tests ride P4's harness untouched: reduced motion makes the wheel's value follow
the keys at once (its `setTarget` emits synchronously), so `report` sees the fresh
reading in the same tick, and `render` with a new step fires the step listeners exactly
as a reader's walk does (PlateStage tells them directly when there is no ruler).

## Steps

1. Create `draw-town.test.ts` exactly as above. Run the check: it fails —
   `draw-town.ts` does not exist yet.
2. Create `draw-town.ts` exactly as above. Run the check until the geometry tests pass.
3. Append the two tests to `Scene.test.tsx`. Run the check: all green — P4's stub keeps
   the frame's `ink.build()` honest under jsdom, and the two new tests pin what P4's
   frame already reports. That is the point: they are the regression net the rebuild
   must not tear.
4. Make the six changes to `Scene.tsx`. Run the check until everything still passes —
   the town now lays at the mount, rebuilds on every arrival, every fresh-rate turn and
   every flip, and what the lesson is told is unchanged. Then write the report.

CHECK: npx vitest run src/viz/probability/bayes-rule && npx tsc --noEmit -p . && npx eslint src/viz/probability/bayes-rule
COMMIT: feat(bayes): the town plan — a thousand households, forty by twenty-five