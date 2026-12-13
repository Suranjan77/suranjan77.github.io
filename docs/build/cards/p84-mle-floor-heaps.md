# Card P84: the yard floor — ruled axis, stippled heaps, and the stray sack that waits

Owner: qwen. Depends on: P83.

## Goal

Draw the floor against P83's frozen LAYOUT: the ruled axis band with a tick at every integer
μ, eighteen stippled mounds standing on it at the seeded sample's values, and the stray sack
(the outlier at 4.6) that waits off-axis until the lever calls it in — when called, ten more
honest heaps rise and the sack stands on the axis at x = 1490. This card creates
`draw-floor.ts` (the pure cuts) and makes five exact changes to P83's `Scene.tsx`. No rack
(P85), no stems (P86), no scale (P87), no map (P88), no bellows picture (P89), no lever plate
(P90).

## Read

- `docs/lessons/probability.md` lines 387–390 — the floor: "a ruled floor axis
  (200, 900)–(1700, 930) engraved −4…6. Data heaps are stippled mounds on the axis at the
  seeded sample's values; the optional stray sack (the outlier at 4.6) waits at (1770, 880)
  off the axis until called in." And line 439: the lever's second option "also adds ten honest
  heaps" — makeData(28, 3) shares makeData(18, 3)'s first eighteen values (same seed stream).
- `docs/build/cards/p64-entropy-granary-picture.md` — the picture-card pattern this card
  copies: pure draw module (strokes into a `B.Ink`, no canvas, no DOM), static architecture in
  `cut()`, keyed dynamic recut called from `feed()`, drawn whole never grown.
- `src/viz/plate/engine/burin.js` — `outline`/`stroke` (**`stroke`'s default taper is 16: a
  12 px tick vanishes under it unless `{ taper: 3 }`**), `stipple(ink, polys, { density, r,
  seed, thr })` — candidates = bbox area × density, kept when inside and `R() < (tone − thr) ×
  1.4`, so with the default tone 0.5 about 0.35–0.42 of interior candidates become dots;
  `ellipsePts(cx, cy, rx, ry)` (n = 64, k = 0 is `[cx + rx, cy]`). `count()` never builds
  Path2D — pure node-env tests are safe.
- `docs/build/cards/p83-mle-scene-frame.md` — the Scene as it stands: LAYOUT (axis band, map
  inset [1540, 590, 1870, 870], border right 1850), `dataFor`, `ctrl`, `feed`, `cut`, `draw`.

## Files

- Create: `src/viz/probability/maximum-likelihood/draw-floor.ts`
- Create: `src/viz/probability/maximum-likelihood/draw-floor.test.ts`
- Modify: `src/viz/probability/maximum-likelihood/Scene.tsx` (five exact changes below)

LAYOUT is untouched — P85–P90 add entries, never move them. The scene never reads
`host.pull`.

## The pinned design decisions

- **One deviation, recorded.** The design's wait spot (1770, 880) lies *inside* the furrow-map
  inset — in the design's own numbers (map (1290, 700)–(1880, 990)) and inside P83's moved map
  ([1540, 590, 1870, 870], bottom 870). There is no room for a sack at y 880 above the axis
  end. The wait spot moves to **(1770, 1024)** — the same right-hand corner of the yard, under
  the map's bottom edge (mouth line 909 vs map bottom 870: 39 px clear), grounded on a stipple
  patch at the border's foot (patch reaches y 1029, inside the border's 1036). The design's x
  is kept exactly.
- **The mounds.** `{ hw: 15, sh: 7, shy: 14, h: 28 }` — ground-left (x−15, 900), shoulder
  (x−7, 886), crown (x, 872), shoulder (x+7, 886), ground-right (x+15, 900); an open outline,
  the band's top line being its base. Stipple at density 0.05, r 0.7, seed 3 + i, thr 0.25 —
  about seven dots a mound, ~130 across the day's eighteen: grain texture, not confetti. The
  crowns (y 872) are what P86 hangs stems from; `MOUND` and `moundPoly` are exported for it.
- **The stray sack.** Body offsets relative to the base centre — `[−36, 0], [−48, −52], [−34,
  −96], [−30, −115]`, mirrored on the right; mouth ellipse centred 6 above the mouth line at
  `by − 121`, rx 22 ry 7. The half-width is pinned at **48** by two clearances: called in at
  x 1490 (xForMu(4.6), integer-exact) its right shoulder reaches 1538 — inside the map inset's
  left edge 1540 by 2 px, and its stem column clears by 50 (P83's verified pin); waiting at
  (1770, 1024) it spans x 1722…1818 — inside the border's 1850. Grain is stipple inside the
  body (density 0.016, seed 29, thr 0.25, ~45 dots); no Wash anywhere on this card — the
  design calls for colour only on the sieve's mesh (P85), and the yard stays monochrome.
- **What the lever answers.** Clean day: eighteen mounds stand (static, in `cut()`), the sack
  waits off-axis. Sack day: ten more mounds rise at makeData(28, 3)'s values 18…27 and the
  sack stands on the band's top line at 1490. The dynamic bucket is keyed on `ctrl.outlier`,
  so it rebuilds once per lever flip — the registration feed and repeated arrivals skip it,
  like P64's grain memo.
- **The axis.** Hairline frame (`run: 0` — no pinch), a tick at every integer μ from −4 to 6
  (x = 200 + (μ+4)·150 → 200, 350, …, 1700), each a 12 px stroke with `taper: 3` (the default
  taper of 16 would swallow it). Labels are canvas lettering engraved every frame — −4, −2, 0,
  2, 4, 6 at x 200, 500, 800, 1100, 1400, 1700, centred by `engraveText`'s default alignment,
  baseline y 926 inside the band, size 15.

### `draw-floor.ts`, in full

```ts
// draw-floor.ts — the yard's floor picture: the ruled axis band and its integer ticks, the
// stippled mounds at each sample value, and the stray sack that waits off-axis until the
// lever calls it in. Pure: strokes into a B.Ink, no canvas, no DOM, no clock.

import { B } from "@/viz/plate/engine/index.js";

export type Pt = [number, number];

/** One data heap — a rounded stippled mound standing on the axis band's top line (y 900).
 *  hw is the half-width at the ground, sh/shy the shoulder, h rises to the crown. P86 hangs
 *  stems off the crowns; these numbers are its input. The outline closes by default, so each
 *  mound's base chord lies exactly along the band's top line. */
export const MOUND = { hw: 15, sh: 7, shy: 14, h: 28 } as const;
export const AXIS_TOP = 900;

/** The ruled axis band: hairline frame (run 0) plus a tick at every integer μ, x = 200 +
 *  (μ + 4)·150. The labels are canvas lettering — the scene engraves them (see AXIS_LABELS). */
export function drawAxis(ink: B.Ink, band: readonly number[]): void {
  const pts: Pt[] = [[band[0], band[1]], [band[2], band[1]], [band[2], band[3]], [band[0], band[3]]];
  B.outline(ink, pts, { w: 1.1, run: 0 });
  for (let mu = -4; mu <= 6; mu++) {
    const x = 200 + (mu + 4) * 150;
    // taper must fit the tick — a 12 px stroke under the default taper of 16 vanishes.
    B.stroke(ink, [[x, band[1]], [x, band[1] + 12]], 1.0, { taper: 3 });
  }
}

/** The tick xs — every integer μ from −4 to 6. Pinned exactly; the scene's labels sit on the
 *  even ones. */
export function tickXs(): readonly number[] {
  return Array.from({ length: 11 }, (_, k) => 200 + k * 150);
}

/** One mound — ground-left, shoulder, crown, shoulder, ground-right; `outline` closes it, and
 *  the base chord lies exactly along the band's top line. */
export function moundPoly(x: number): Pt[] {
  return [
    [x - MOUND.hw, AXIS_TOP], [x - MOUND.sh, AXIS_TOP - MOUND.shy],
    [x, AXIS_TOP - MOUND.h],
    [x + MOUND.sh, AXIS_TOP - MOUND.shy], [x + MOUND.hw, AXIS_TOP],
  ];
}

export function drawMounds(ink: B.Ink, xs: readonly number[]): void {
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i];
    B.outline(ink, moundPoly(x), { w: 1.2 });
    B.stipple(ink, [moundPoly(x)], { density: 0.05, r: 0.7, seed: 3 + i, thr: 0.25 });
  }
}

/** The stray sack — the outlier at 4.6 given a body of its own. Offsets are relative to the
 *  base centre (cx, by); the mouth ellipse straddles the mouth line 6 above it. Half-width 48
 *  is pinned by clearances: called in at 1490 the right shoulder reaches 1538 (map inset's
 *  left edge is 1540); waiting at (1770, 1024) the body spans 1722…1818 (border right 1850). */
export const SACK = {
  off: [[-36, 0], [-48, -52], [-34, -96], [-30, -115]] as readonly (readonly [number, number])[],
  rx: 22, ry: 7,
} as const;

export function sackBody(cx: number, by: number): Pt[] {
  const left = SACK.off.map(([dx, dy]) => [cx + dx, by + dy] as Pt);
  const right = [...SACK.off].reverse().map(([dx, dy]) => [cx - dx, by + dy] as Pt);
  return [...left, ...right];
}

export function sackMouth(cx: number, by: number): [number, number][] {
  return B.ellipsePts(cx, by - 121, SACK.rx, SACK.ry); // centre 6 above the mouth line (by − 115)
}

/** Where the sack waits until called in — the design's (1770, 880) has no room (it lies inside
 *  the map inset); the same right-hand corner under the map's foot, grounded on a patch. */
export const WAIT_AT: readonly [number, number] = [1770, 1024];
/** Where it stands when called in — xForMu(4.6), integer-exact, on the band's top line. */
export const CALLED_X = 1490;

export function drawWaitingSack(ink: B.Ink): void {
  const [cx, by] = WAIT_AT;
  // the ground patch — a stipple ellipsis at the border's foot, no outline
  B.stipple(ink, [B.ellipsePts(cx, by, 52, 5)], { density: 0.04, r: 0.6, seed: 31, thr: 0.2 });
  B.outline(ink, sackBody(cx, by), { w: 1.5 });
  B.stipple(ink, [sackBody(cx, by)], { density: 0.016, r: 0.7, seed: 29, thr: 0.25 });
  B.outline(ink, sackMouth(cx, by), { w: 1.2, run: 0 });
}

/** The called-in sack — stood on the band's top line at the outlier's value, grain within. */
export function drawCalledSack(ink: B.Ink): void {
  const cx = CALLED_X, by = AXIS_TOP;
  B.outline(ink, sackBody(cx, by), { w: 1.5 });
  B.stipple(ink, [sackBody(cx, by)], { density: 0.016, r: 0.7, seed: 29, thr: 0.25 });
  B.outline(ink, sackMouth(cx, by), { w: 1.2, run: 0 });
}
```

## The scene — five exact changes to P83's `Scene.tsx`, nothing else touched

**1.** The imports gain the floor picture and the label pins (after the model import):

```tsx
import { drawAxis, drawCalledSack, drawMounds, drawWaitingSack } from "./draw-floor";
```

**2.** One constant after `freshSeen`'s line — the engraved labels on the even ticks:

```tsx
/** The axis's engraved labels, on every second tick (−4 … 6), centred by engraveText's
 *  default alignment; baseline 926 sits inside the band [900, 930]. */
const AXIS_LABELS: readonly (readonly [number, string])[] =
  [[200, "−4"], [500, "−2"], [800, "0"], [1100, "2"], [1400, "4"], [1700, "6"]];
```

**3.** The yard's keyed recut — inserted immediately before `const feed = ...`:

```tsx
    // The yard's dynamic picture — only the lever changes what stands on the floor: the clean
    // day's eighteen mounds are static (cut below); on the sack day ten more heaps rise and
    // the stray sack is called in to stand at 4.6, while the clean day leaves it waiting off-
    // axis. Keyed on ctrl.outlier, so it rebuilds once per flip and never shimmers.
    let oInk: B.Ink | null = null;
    let yardKey = "";
    const recutYard = () => {
      const key = ctrl.outlier ? "1" : "0";
      if (key === yardKey) return;
      yardKey = key;
      oInk = new B.Ink();
      if (ctrl.outlier) {
        drawMounds(oInk, dataFor(true).slice(18, 28)); // the ten honest heaps the lever adds
        drawCalledSack(oInk);                          // stood at xForMu(4.6) = 1490
      } else {
        drawWaitingSack(oInk);                         // waits off-axis until called in
      }
      oInk.build();
    };
```

**4.** `feed` recuts first — the floor answers the lever before the report leaves:

```tsx
    const feed = () => {
      recutYard();
      host.report({
        met: checkMet({ step: host.step, controls: ctrl, settled, seen }),
        notes: [],
      });
    };
```

**5.** `cut` gains the static floor between `borderInk` and the instant, and `draw` gains the
bucket over the ink plus the engraved labels:

```tsx
    const cut = () => {
      ink = new B.Ink();
      borderInk(ink, LAYOUT.border);
      // The yard's static floor — world units, cut once, refit-safe.
      drawAxis(ink, LAYOUT.axis);          // the ruled band [200, 900]–[1700, 930], its ticks
      drawMounds(ink, dataFor(false));     // the day's eighteen heaps at their values
      ink.instant("main");
      ink.build();
    };
```

```tsx
      draw(ctx: CanvasRenderingContext2D) {
        if (!ink) return false;
        ink.draw(ctx, Infinity);
        oInk?.draw(ctx, Infinity); // the lever's answer — drawn whole, never grown
        for (const [x, label] of AXIS_LABELS) {
          engraveText(ctx, label, x, 926, { font: FONTS.roman, size: 15 });
        }
        engraveText(ctx, "Likelihood", LAYOUT.head[0], LAYOUT.head[1], { font: FONTS.roman, size: 30, track: 0.14 });
        return false;
      },
```
## Tests (copy exactly)

Create `draw-floor.test.ts` â€” no jsdom pragma: the module is pure (outline, stroke and stipple
are maths; nothing calls `build()`), so it runs in the default node environment exactly as
P64's and the engine's own draw tests do. The geometry pins are integer-exact arithmetic on the
specs above; the stipple bounds carry the design's density with room for the RNG's spread â€”
determinism across rebuilds is the pin that matters, not exact counts (a count would pin the
RNG's internals, not the design). The stipple batches below draw several mounds so the bounds
sit far from the RNG's tail.

```ts
// draw-floor.test.ts â€” the floor picture's geometry, pinned against the design and the
// clearances: mound outlines are exact integer arithmetic, ticks land on every integer Î¼, the
// sack clears the map inset called in and the border while waiting, stipple is deterministic.
// The scene's wiring stays pinned by Scene.test.tsx; the composition on the sheet is Part D's eye.
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import {
  AXIS_TOP, CALLED_X, MOUND, SACK, WAIT_AT,
  drawAxis, drawCalledSack, drawMounds, drawWaitingSack, moundPoly, sackBody, sackMouth, tickXs,
} from "./draw-floor";

describe("the yard floor", () => {
  it("ticks land on every integer Î¼ â€” 200 to 1700 in steps of 150", () => {
    expect(tickXs()).toEqual([200, 350, 500, 650, 800, 950, 1100, 1250, 1400, 1550, 1700]);
    const ink = new B.Ink();
    drawAxis(ink, [200, 900, 1700, 930]);
    expect(ink.count()).toBe(12); // one frame outline + eleven ticks â€” stroke entries are exact
    expect(ink.groups()).toEqual(["main"]);
  });

  it("the mound is exact integer arithmetic on the spec â€” crown at 872", () => {
    expect(MOUND).toEqual({ hw: 15, sh: 7, shy: 14, h: 28 });
    expect(AXIS_TOP).toBe(900);
    expect(moundPoly(800)).toEqual([[785, 900], [793, 886], [800, 872], [807, 886], [815, 900]]);
  });

  it("the sack body mirrors its offsets â€” called in at 1490 it clears the map's left edge", () => {
    expect(sackBody(1490, 900)).toEqual([
      [1454, 900], [1442, 848], [1456, 804], [1460, 785],
      [1520, 785], [1524, 804], [1538, 848], [1526, 900],
    ]);
    expect(Math.max(...sackBody(1490, 900).map((p) => p[0]))).toBe(1538); // < 1540, the map inset
    expect(CALLED_X).toBe(1490); // xForMu(4.6), integer-exact
  });

  it("the waiting sack stays inside the border and clears the map's foot", () => {
    expect(WAIT_AT).toEqual([1770, 1024]);
    const w = sackBody(1770, 1024);
    expect(Math.max(...w.map((p) => p[0]))).toBe(1818); // border right is 1850
    expect(Math.min(...w.map((p) => p[0]))).toBe(1722);
    expect(Math.min(...w.map((p) => p[1]))).toBe(909);  // mouth line; the map's foot is 870
    expect(Math.max(...w.map((p) => p[1]))).toBe(1024); // base â€” the patch reaches 1029, inside 1036
  });

  it("the mouth straddles the mouth line â€” ellipse centre 6 above it", () => {
    const m = sackMouth(1490, 900); // ellipsePts(1490, 779, 22, 7), n = 64
    expect(m).toHaveLength(64);
    expect(m[0]).toEqual([1512, 779]);   // k=0: [cx + rx, cy]
    expect(m[16]).toEqual([1490, 786]);  // k=16 (a = Ï€/2): [cx, cy + ry]
    expect(SACK.rx).toBe(22);
    expect(SACK.ry).toBe(7);
  });

  it("mound stipple draws grain â€” deterministic across rebuilds", () => {
    const xs = [500, 537, 574, 611, 648, 685]; // six mounds â€” the bounds sit far from the tail
    const a = new B.Ink(), b = new B.Ink();
    drawMounds(a, xs);
    drawMounds(b, xs);
    expect(a.count()).toBe(b.count()); // RNG-seeded â€” same input, same dots
    expect(a.count()).toBeGreaterThan(20); // six outlines + ~7 grains each
    expect(a.count()).toBeLessThan(200);
    const day = new B.Ink();
    drawMounds(day, Array.from({ length: 18 }, (_, k) => 500 + k * 37));
    expect(day.count()).toBeGreaterThan(80); // eighteen outlines + their grain
    expect(day.groups()).toEqual(["main"]);
  });

  it("both sacks draw bodies, grain and mouths in the main group", () => {
    const w = new B.Ink();
    drawWaitingSack(w);
    expect(w.count()).toBeGreaterThan(30); // patch + body + grain + mouth
    expect(w.count()).toBeLessThan(200);
    expect(w.groups()).toEqual(["main"]);
    const c = new B.Ink();
    drawCalledSack(c);
    expect(c.count()).toBeGreaterThan(30);
    expect(c.count()).toBeLessThan(200);
    expect(c.groups()).toEqual(["main"]);
  });
});
```

`Scene.test.tsx` gains no test: P84 adds no DOM surface â€” the sliders, the report and the
caption are P83's and stay pinned by its four tests. The scene suite *is* the wiring proof:
`recutYard` runs synchronously inside the registration feed (its `build()` needs the harness's
Path2D stub), so if the recut or the static cut threw, all four P83 tests would fail loudly.
One honest caveat: the jsdom harness never paints a frame, so the bucket draw and the engraved
labels run only in the browser â€” Part D's screenshots are their eye.

Why these numbers: the mound spec is integer-exact (crown 872 = 900 âˆ’ 28), so the outline pins
are arithmetic, not fits. The sack's half-width 48 is the clearance made geometry: called in at
1490 its widest shoulder reaches 1538, two pixels inside the map inset's left edge (and its
stem column clears by 50 â€” P83's verified pin); waiting at (1770, 1024) it spans 1722â€¦1818,
inside the border's 1850, with its mouth line at 909 clearing the map's foot (870) by 39 and
the ground patch's reach (1029) inside the border's bottom (1036). The tick taper is the
engine's own trap: `stroke`'s default taper of 16 swallows a 12 px stroke, so every tick carries
`taper: 3`. The stipple bounds carry the design's densities (~7 dots a mound, ~45 in the sack)
with several times room for the RNG's spread; determinism across rebuilds is what keeps the
grain from shimmering while the reader holds still.

## Behaviour checklist

- **Refit (window resize):** everything is world units â€” the sheet's fit carries it; `cut()`
  recuts only on build, and `recutYard` reads the lever's flag, never screen pixels.
- **The lever flip:** one keyed rebuild per flip (`"0"`/`"1"`), inside `feed` before the report â€”
  the registration feed and repeated arrivals skip identical keys; abandoned states leave the
  last completed cut standing (P64's lesson).
- **Redraws:** the bucket is drawn whole every frame, never grown; the axis labels are
  engraveText lettering every frame â€” both cheap, neither reads `host.pull`.
- **No Wash on this card** â€” the design calls for colour only on the sieve's mesh (P85); the
  yard stays monochrome ink and stipple, per the plan's "colour only as Wash" constraint.
- The crowns (y 872) and the called-in sack's mouth line are P86's stem anchors â€” `MOUND`,
  `moundPoly`, `SACK`, `sackBody`, `sackMouth` are exported for it; nothing here draws stems.
- No rack (P85), no scale (P87), no map picture (P88), no bellows picture (P89), no lever plate
  (P90); LAYOUT is untouched â€” those cards add entries, never move them.

## Steps

1. Create `draw-floor.test.ts` exactly as above. Run it: the suite is red â€” `./draw-floor`
   does not exist yet.
2. Create `draw-floor.ts` with the source above. Run
   `npx vitest run src/viz/probability/maximum-likelihood/draw-floor.test.ts` until green.
3. Apply the five scene edits to `Scene.tsx`. Run
   `npx vitest run src/viz/probability/maximum-likelihood/Scene.test.tsx` â€” P83's four tests
   are still green untouched: no DOM surface changed, and the recut runs inside the
   registration feed the harness already exercises.
4. Run the folder check below â€” every suite green (P80's model, P81's checks, P83's frame).
5. Then write the report.

CHECK: npx vitest run src/viz/probability/maximum-likelihood && npx tsc --noEmit -p . && npx eslint src/viz/probability/maximum-likelihood

COMMIT: feat(viz): the yard floor â€” ruled axis, stippled heaps, the stray sack that waits and answers the lever
