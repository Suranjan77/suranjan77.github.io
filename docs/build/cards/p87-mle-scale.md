# Card P87: the balance — the beam tips with the day's shortfall in nats

Owner: qwen. Depends on: P83, P84, P85, P86.

## Goal

Hang the balance below the rack's board: a stone plinth, a post, and a beam with two hanging
pans that is level at the day's best setting and tips with every nat of shortfall from it, to a
hard stop. The face engraves the exact log-sum in nats. This card creates `draw-scale.ts` (the
pure cuts) and makes five exact changes to `Scene.tsx`. No map (P88), no bellows picture (P89),
no lever plate (P90).

## Read

- `docs/lessons/probability.md` lines 399–402 — "Scale, right of the rack foot: a balance… its
  beam tilts with the log-likelihood (engraved as the sum of log stems, since a physical product
  would overflow — the beam says *more likely* / *less likely* and the number in nats is engraved
  on its face)". And line 450–451: "The scale weighs log-sums, not the raw product, which no
  balance could hold; the beam direction is exact."
- `docs/build/cards/p82-mle-lesson-text.md` — the copy this picture must not contradict: step 1's
  "the whole scale tips down: one bad heap can sink the day", step 3's "The balance weighs the sum
  of every stem's log, so on a heavier day each wrong setting costs more nats". Both are true of
  this instrument: tipping is downward from level, and shortfalls grow with the heap count.
- `docs/build/cards/p81-mle-checks.md` lines 58–60 and 115–116 — the stub crossings at
  μ = 0.54 / 1.48 carry "3.1 nats… a beam tip no reader can miss"; the drop is the exact
  quadratic `n(μ−μ̂)²/(2σ²)` with σ hung. The printer confirms: the beam's shortfall at those
  crossings is 3.1493 and 5.0868 nats — P81's own drops are 3.1464 / 5.0840, the 0.003-nat
  difference being the detent's cost (σ̂ = 0.691 hung at 0.7).
- `docs/build/cards/p83-mle-scene-frame.md` — `LAYOUT.balance = [1690, 380, 1840, 570]` (the
  design's own box moved inside the border), and the clearances this card inherits: balance
  bottom clears the map top by 20 px, left edge clears the rack frame at 1660.
- `docs/build/cards/p86-mle-stems.md` — `hungSigma` (the detent rule the weighed log-sum follows)
  and the recut-key pattern `recutScale` copies.
- Printer `print-mle7.mjs` — every pin below is printed, not guessed: clean MLE (1.066111,
  0.691176) with ref −18.8924; dirty MLE (1.126552, 0.921967) with ref −38.7931; the arrival
  state's shortfall 0.0832 nats → 0.5° of tilt; coarse 11.21 and fine 8.27 nats both pinned at
  the stop; beam and pan reaches inside the box at every angle.

## Files

- Create: `src/viz/probability/maximum-likelihood/draw-scale.ts`
- Create: `src/viz/probability/maximum-likelihood/draw-scale.test.ts`
- Modify: `src/viz/probability/maximum-likelihood/Scene.tsx` (five exact changes below)

LAYOUT is untouched. The scene never reads `host.pull`.

## The pinned design decisions

1. **Level means the day's best.** The beam is horizontal when the setting *is* the day's
   maximum-likelihood point, and tips with the shortfall `LL_ref − LL` in nats — the reference is
   recomputed from `mle(xs)` of the day actually hung (18 heaps, or 29 with the sack), so both
   days weigh honestly. This makes P81's "scale drop" literal: at the stub crossings the beam is
   at 18.9° and the stop — "a beam tip no reader can miss" — while the arrival state's 0.08-nat
   shortfall tips half a pixel at the rim: level. Step 3's check pairs with it: the star rests on
   the carve *and* the beam lies level there.
2. **6° per nat, hard stop at 24°.** A real balance has a travel limit, and the plate's honesty
   covers it: past the stop (4 nats) the engraved face carries the exact loss — coarse mesh reads
   −30.10 nats, fine mesh −27.17, both beams pinned. The stop is physics, not a clip; the number
   is the truth. P82's "on a heavier day each wrong setting costs more nats" is exact: shortfalls
   scale with the heap count (the sack day's default tip is 18.8° from 3.14 nats over 29 heaps).
3. **The right end sinks.** P82 already committed the copy — "the whole scale tips down" — so the
   tilt has one direction: the sank end drops `half · sin θ`, the risen end lifts the same. The
   chains hang plumb whatever the beam does; the pans are empty, because what is weighed is a
   log-sum, not mass — the instrument is a scale for nats and its face says so.
4. **The level tick is the zero mark.** A short horizontal stroke through the pivot: when the
   beam lies on it, the day is at its best; when tipped, the separation reads instantly. The boss
   dot covers the tick's middle so the pivot stays a point, not a cross.
5. **The weighed log-sum follows the hung detent.** `ll = logLikelihood(xs, ctrl.mu,
   hungSigma(ctrl.sigma))` — the same σ the stems and the lattice use (P85/P86), so the balance
   weighs exactly the product the stems show. The face engraves that sum in nats, two decimals,
   ASCII minus as `toFixed` gives it; the design's "number in nats engraved on its face" is this
   string, mid-stone at size 12 — the plinth is 96.6 px wide at the baseline (printer), the label
   ~"−38.79 nats" with room to spare (glyph metrics are Part D's eye, as ever).
6. **The recut key is the engraved number.** Within a mesh detent nothing moves — the dial can
   drag freely between midpoints and the balance never recuts; near the mean the number ticks
   about once per pixel of carriage travel (dLL/dμ ≈ 2.4 nats per unit at the arrival state), so
   the beam follows stem by stem. The key carries the lever's flag: on a flip the day itself
   changes — 29 heaps re-weighed, the reference moved to (1.126552, 0.921967).
7. **Everything stays inside the box.** Printer-pinned at both extremes: level pans reach
   x 1692…1838 (2 px inside [1690, 1840]); at the stop the risen beam end is y 407.2 (27 px below
   the box top) and the sank pan's bottom is y 486.8 — 61 px clear of the plinth, which rests on
   the layout line at 570 and clears the map top (590) by the 20 px P83 recorded.

### `draw-scale.ts`, in full

```ts
// draw-scale.ts — the balance's picture: a stone plinth, a post, and a beam with two hanging
// pans that tips with the day's shortfall in nats. Pure: strokes into a B.Ink, no canvas, no
// DOM, no clock. The face number is engraved by the scene (engraveText needs a ctx); this
// module owns the geometry, the tilt rule and the label format.

import { B } from "@/viz/plate/engine/index.js";

/** The instrument's pins — every part inside LAYOUT.balance [1690, 380, 1840, 570]. */
export const BALANCE = {
  cx: 1765,        // the post and boss — the box's centre
  pivotY: 430,     // where the beam pivots
  plinthTop: 548,  // the stone's top, where the post stands
  baseY: 570,      // the layout line the stone rests on
  footHalf: 55,    // the stone's half-width at its foot
  topHalf: 34,     // the stone's half-width under the post
  half: 56,        // the beam's half-length — level pans reach x 1692…1838
  chain: 24,       // the hanging chains
  panRx: 17,       // the pans' rim radii — shallow dishes, seen edge-on
  panRy: 5,
};

/** Where the face number is engraved — mid-stone; at size 12 the glyphs sit inside the plinth,
 *  which is 96.6 px wide at this baseline (printer). */
export const FACE_X = BALANCE.cx;
export const FACE_Y = 563;

/** The tilt rule. Level at the day's best, 6° per nat of shortfall, hard stop at 24°: past the
 *  stop the engraved face carries the exact loss. 6° puts P81's stub crossings — 3.15 and 5.09
 *  nats (printer) — at 18.9° and the stop, while the arrival state's 0.08-nat shortfall tips
 *  half a pixel at the rim: level. */
export const TILT_DEG_PER_NAT = 6;
export const MAX_TILT_DEG = 24;

/** The shortfall — nats below the day's best log-likelihood. The reference is a maximum, so the
 *  difference can only go negative through float noise; clamped to zero. */
export function balanceShortfall(ll: number, llRef: number): number {
  return Math.max(llRef - ll, 0);
}

/** The beam's tilt in degrees — level at zero shortfall, pinned at the stop. */
export function tiltDeg(shortfall: number): number {
  return Math.min(Math.max(shortfall, 0) * TILT_DEG_PER_NAT, MAX_TILT_DEG);
}

/** The face label — the log-sum itself in nats, two decimals. ASCII minus, as toFixed gives it;
 *  the plate's lettering carries it (P66's footnotes did the same). */
export function faceLabel(ll: number): string {
  return `${ll.toFixed(2)} nats`;
}

/** The whole instrument. `ll` is the setting's log-sum under the hung sieve, `llRef` the day's
 *  best; the right end of the beam sinks with the shortfall ("the whole scale tips down", P82).
 *  Chains hang plumb whatever the tilt; the pans are empty — what is weighed is a log-sum. */
export function drawBalance(ink: B.Ink, ll: number, llRef: number): void {
  const theta = (tiltDeg(balanceShortfall(ll, llRef)) * Math.PI) / 180;
  const { cx, pivotY, plinthTop, baseY, footHalf, topHalf, half, chain, panRx, panRy } = BALANCE;
  B.outline(ink, [[cx - footHalf, baseY], [cx + footHalf, baseY], [cx + topHalf, plinthTop], [cx - topHalf, plinthTop]], { w: 1.4 });
  B.stroke(ink, [[cx, plinthTop], [cx, pivotY]], 3.0);                          // the post
  B.stroke(ink, [[cx - 22, pivotY], [cx + 22, pivotY]], 1.0, { taper: 4 });     // the level mark
  ink.dot(cx, pivotY, 4.5);                                                     // the boss
  const ex = half * Math.cos(theta), ey = half * Math.sin(theta);
  B.stroke(ink, [[cx - ex, pivotY - ey], [cx + ex, pivotY + ey]], 2.2);         // the beam
  for (const s of [-1, 1]) {
    const x = cx + s * ex, y = pivotY + s * ey;
    B.stroke(ink, [[x, y], [x, y + chain]], 0.8, { taper: 3 });                 // plumb chains
    B.outline(ink, B.ellipsePts(x, y + chain + panRy, panRx, panRy), { w: 1.2 });
  }
}
```

## The scene — five exact changes to P86's `Scene.tsx` (as it stands after P86), nothing else touched

**1.** The model import gains the two weighings:

```tsx
import { gradient, logLikelihood, makeData, mle } from "./model";
```

**2.** The balance joins the imports after the draw-stems line:

```tsx
import { FACE_X, FACE_Y, drawBalance, faceLabel } from "./draw-scale";
```

(`dataFor`, `ctrl` and `hungSigma` are already in the scene from P83/P86.)

**3.** The balance's keyed recut — inserted immediately before `const feed`:

```tsx
    // The balance — beam tips with the shortfall in nats from the day's best; the face engraves
    // the exact log-sum. Keyed on the lever's flag and the engraved number: within a mesh detent
    // nothing moves, so mid-range dial drag never recuts; near the mean the number ticks about
    // once per pixel of carriage travel — the beam follows the product stem by stem.
    let bInk: B.Ink | null = null;
    let scaleLabel = "";
    let scaleKey = "";
    const recutScale = () => {
      const xs = dataFor(ctrl.outlier);
      const ll = logLikelihood(xs, ctrl.mu, hungSigma(ctrl.sigma));
      const best = mle(xs);
      const label = faceLabel(ll);
      const key = `${ctrl.outlier ? "1" : "0"}|${label}`;
      if (key === scaleKey) return;
      scaleKey = key;
      scaleLabel = label;
      bInk = new B.Ink();
      drawBalance(bInk, ll, logLikelihood(xs, best.mu, best.sigma));
      bInk.build();
    };
```

**4.** `feed` recuts the balance after the stems — every picture answers before the report leaves:

```tsx
    const feed = () => {
      recutYard();
      recutRack();
      recutStems();
      recutScale();
      host.report({
        met: checkMet({ step: host.step, controls: ctrl, settled, seen }),
        notes: [],
      });
    };
```

**5.** `draw` gains the balance and its face — after the rack ink, the text over the stone:

```tsx
        rInk?.draw(ctx, Infinity); // rack and sieve stand crisp over wash and rods
        bInk?.draw(ctx, Infinity); // the balance stands clear of rack, rods and map
        if (scaleLabel) engraveText(ctx, scaleLabel, FACE_X, FACE_Y, { font: FONTS.roman, size: 12 });
```

(`engraveText` and `FONTS` are already imported from P83; the face number changes only when the
recut changes it, so engraving every frame draws the same string — no state to track.)
## Tests (copy exactly)

Create `draw-scale.test.ts` â€” no jsdom pragma: the module is pure (`outline`/`stroke`/`dot` are
maths; nothing calls `build()`), so it runs in the default node environment. The tilt pins are
the printer's decimals on the fixture and P81's crossings; the box containment is pinned at both
tilt extremes, not sampled.

```ts
// draw-scale.test.ts â€” the balance's geometry and tilt rule, pinned against P81's contract and
// the printer: level at the day's best, 6Â° per nat of shortfall to a hard stop at 24Â°, every part
// inside LAYOUT.balance [1690, 380, 1840, 570], and the fixture's own numbers.
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { logLikelihood, makeData, mle } from "./model";
import {
  BALANCE, FACE_X, FACE_Y, MAX_TILT_DEG, TILT_DEG_PER_NAT,
  balanceShortfall, drawBalance, faceLabel, tiltDeg,
} from "./draw-scale";

const clean = makeData(18, 3); // the plate's fixture: eighteen honest heaps
const refClean = logLikelihood(clean, mle(clean).mu, mle(clean).sigma); // âˆ’18.8924 â€” the day's best

describe("the balance", () => {
  it("the instrument's pins sit inside the layout box", () => {
    expect(BALANCE.cx).toBe(1765);       // the box's centre, [1690 + 1840] / 2
    expect(BALANCE.pivotY).toBe(430);
    expect(BALANCE.half).toBe(56);
    expect(BALANCE.baseY).toBe(570);     // the layout line the stone rests on
    // level pans reach x 1692â€¦1838 â€” two px inside [1690, 1840] each side (printer)
    expect(BALANCE.cx - BALANCE.half - BALANCE.panRx).toBeGreaterThanOrEqual(1690);
    expect(BALANCE.cx + BALANCE.half + BALANCE.panRx).toBeLessThanOrEqual(1840);
  });

  it("the stop holds â€” no part leaves the box at any tilt", () => {
    const s = Math.sin((MAX_TILT_DEG * Math.PI) / 180);
    const c = Math.cos((MAX_TILT_DEG * Math.PI) / 180);
    expect(BALANCE.pivotY - BALANCE.half * s).toBeGreaterThanOrEqual(380);               // risen end: 407.22
    expect(BALANCE.cx - BALANCE.half * c - BALANCE.panRx).toBeGreaterThanOrEqual(1690);  // pans: 1696.84â€¦1833.16
    expect(BALANCE.cx + BALANCE.half * c + BALANCE.panRx).toBeLessThanOrEqual(1840);
    // the sank pan's bottom clears the plinth by 61 px (printer: 486.78 vs 548)
    expect(BALANCE.pivotY + BALANCE.half * s + BALANCE.chain + 2 * BALANCE.panRy).toBeLessThanOrEqual(BALANCE.plinthTop);
  });

  it("the tilt rule â€” level at the best, 6Â° per nat, hard stop at 24Â°", () => {
    expect(TILT_DEG_PER_NAT).toBe(6);
    expect(MAX_TILT_DEG).toBe(24);
    expect(tiltDeg(0)).toBe(0);
    expect(tiltDeg(-0.001)).toBe(0);                     // noise never tips up
    expect(tiltDeg(4)).toBe(24);                         // the stop â€” exactly at 4 nats
    expect(tiltDeg(471.4)).toBe(24);                     // the rail end â€” pinned
    // the arrival state: 0.0832 nats of shortfall, half a pixel at the rim â€” level (printer)
    const arrival = balanceShortfall(logLikelihood(clean, 1, 0.7), refClean);
    expect(arrival).toBeCloseTo(0.0832, 3);
    expect(tiltDeg(arrival)).toBeCloseTo(0.5, 1);
  });

  it("P81's stub crossings tip the beam past any doubt", () => {
    // Î¼ = 1.48 and 0.54 on the hung mesh â€” the crossings where the weakest stem becomes a stub
    const near = balanceShortfall(logLikelihood(clean, 1.48, 0.7), refClean);
    const far = balanceShortfall(logLikelihood(clean, 0.54, 0.7), refClean);
    expect(near).toBeCloseTo(3.1493, 3);                 // P81's own drop: 3.1464 + the detent's 0.003
    expect(far).toBeCloseTo(5.0868, 3);                  // P81's: 5.0840
    expect(tiltDeg(near)).toBeCloseTo(18.9, 1);         // "a beam tip no reader can miss"
    expect(tiltDeg(far)).toBe(MAX_TILT_DEG);             // past the stop â€” the face carries it
  });

  it("both mesh failures pin the beam; the face keeps them apart", () => {
    const coarse = balanceShortfall(logLikelihood(clean, 1, 2.0), refClean); // 11.21 nats
    const fine = balanceShortfall(logLikelihood(clean, 1, 0.4), refClean);   // 8.27 nats
    expect(tiltDeg(coarse)).toBe(MAX_TILT_DEG);
    expect(tiltDeg(fine)).toBe(MAX_TILT_DEG);
    expect(faceLabel(logLikelihood(clean, 1, 2.0))).toBe("-30.10 nats");     // the stop hides the
    expect(faceLabel(logLikelihood(clean, 1, 0.4))).toBe("-27.17 nats");     // difference â€” the face does not
  });

  it("the heavier day re-weighs honestly", () => {
    const dirty = makeData(28, 3, true); // 29 entries: twenty-eight heaps and the sack at 4.6
    const best = mle(dirty);
    expect(best.mu).toBeCloseTo(1.126552, 5);           // the pulled carve
    expect(best.sigma).toBeCloseTo(0.921967, 5);
    const refDirty = logLikelihood(dirty, best.mu, best.sigma); // âˆ’38.7931
    expect(balanceShortfall(logLikelihood(dirty, best.mu, best.sigma), refDirty)).toBe(0);
    // at the arrival carriage (Î¼ = 1) on the hung 0.7 mesh the sack day tips 18.8Â° â€” P82's
    // "on a heavier day each wrong setting costs more nats" performed on the beam
    expect(tiltDeg(balanceShortfall(logLikelihood(dirty, 1, 0.7), refDirty))).toBeCloseTo(18.84, 2);
  });

  it("the shortfall guards against noise; the label is the log-sum itself", () => {
    expect(balanceShortfall(refClean, refClean)).toBe(0);
    expect(balanceShortfall(refClean + 0.5, refClean)).toBe(0); // impossible, guarded anyway
    expect(faceLabel(-18.8924)).toBe("-18.89 nats");   // ASCII minus, two decimals
    expect(FACE_X).toBe(1765);
    expect(FACE_Y).toBe(563);
    // the stone is 96.6 px wide at the baseline â€” the label's glyphs (Part D's eye) sit inside
    const wAtFace = 2 * (BALANCE.footHalf - ((BALANCE.baseY - FACE_Y) / (BALANCE.baseY - BALANCE.plinthTop)) * (BALANCE.footHalf - BALANCE.topHalf));
    expect(wAtFace).toBeGreaterThan(90);
  });

  it("the instrument is eight entries, all in the main group", () => {
    const ink = new B.Ink();
    drawBalance(ink, logLikelihood(clean, 1, 0.7), refClean);
    expect(ink.count()).toBe(8); // plinth, post, tick, boss, beam, two chains, two pans
    expect(ink.groups()).toEqual(["main"]);
  });
});
```

`Scene.test.tsx` gains no test: P87 adds no DOM surface â€” the carriage, the wheel, the lever and
the report are P83's and stay pinned by its four tests. The scene suite *is* the wiring proof:
`recutScale` runs synchronously inside the registration feed (its `build()` needs the harness's
Path2D stub, which covers `moveTo`/`lineTo`/`closePath`), so if the recut threw â€” the label key,
the detent lookup, the `mle` call â€” all four P83 tests would fail loudly. One honest caveat, as
in P85 and P86: the jsdom harness never paints a frame, so the beam and its face run only in the
browser â€” Part D's screenshots are their eye.

Why these numbers: the design leaves the tilt mapping open ("its beam tilts with the
log-likelihood"), and the card pins it against three contracts at once. P81's stub crossings carry
3.1â€“5.2 nats of drop and call that "a beam tip no reader can miss" â€” 6Â° per nat puts 3.15 nats at
18.9Â°, unmistakable, and the arrival state's 0.0832 nats at 0.5Â°, half a pixel at the rim: level,
which is what makes "the star rests on the carve" and "the beam lies level" the same moment. The
hard stop at 24Â° (4 nats) is the instrument's honesty â€” a real balance has a travel limit â€” and
the engraved face carries the exact loss past it, so coarse (âˆ’30.10) and fine (âˆ’27.17) stay
distinguishable even with both beams pinned: step 2's "both failures performed once each" needs
the tips *and* the numbers. The reference is the day's joint MLE recomputed per day, so the lever
flip re-weighs all twenty-nine heaps against a moved carve â€” P82's heavier-day sentence is exact,
not decoration. And the key on the engraved number means mid-range dial drag never recuts: within
a detent there is genuinely nothing to redraw.

## Behaviour checklist

- **Refit (window resize):** everything is world units â€” the sheet's fit carries it; recuts read
  `ctrl`, never screen pixels.
- **The carriage drag:** the beam follows stem by stem â€” near the mean the engraved number ticks
  about once per pixel (dLL/dÎ¼ â‰ˆ 2.4 nats per unit at arrival), so a rebuild per tick; trivial at
  60 fps. Drag far and the beam pins at the stop while the face keeps counting down.
- **The dial drag:** no recut within a detent â€” the key ignores mid-range Ïƒ; rebuilds exactly at
  the four midpoints (0.55 / 0.85 / 1.2 / 1.7), the same instants the lattice and the rods change
  (P85/P86). One physical story: the balance weighs what the sieve hangs.
- **The lever flip:** one rebuild â€” the day's reference moves to (1.126552, 0.921967) and all 29
  heaps re-weigh; at the arrival carriage the beam tips to 18.8Â° (printer). The sack is in the sum
  on both sides of the difference, so the weighing stays honest.
- **Level means best:** star on the carve â†’ beam level (0.003 nats at Î¼Ì‚ on the hung mesh); beam
  level â†’ the setting *is* the day's best. Step 1 and step 3's checks read off the same instrument.
- **Nothing is crossed:** pans reach x 1692â€¦1838 â€” the rack leg (1660) clears by 32, the stems'
  far rod (1490) by 202; the beam's risen end stays 27 px below the box top, the sank pan 61 px
  above the plinth; the stone rests on the layout line and clears the map top (590) by P83's 20.
- **The stop is honest:** past 4 nats the beam pins and the face carries the exact loss â€” pinned
  in the suite for both mesh failures.
- No map (P88 ploughs the field beside it), no bellows picture (P89), no lever plate (P90);
  LAYOUT is untouched.

## Steps

1. Create `draw-scale.test.ts` exactly as above. Run it: the suite is red â€” `./draw-scale`
   does not exist yet.
2. Create `draw-scale.ts` with the source above. Run
   `npx vitest run src/viz/probability/maximum-likelihood/draw-scale.test.ts` until green.
3. Apply the five scene edits to `Scene.tsx`. Run
   `npx vitest run src/viz/probability/maximum-likelihood/Scene.test.tsx` â€” P83's four tests are
   still green untouched: no DOM surface changed, and the recut runs inside the registration feed
   the harness already exercises.
4. Run the folder check below â€” every suite green (P80's model, P81's checks, P83's frame,
   P84's floor, P85's rack, P86's stems, P87's scale).
5. Then write the report.

CHECK: npx vitest run src/viz/probability/maximum-likelihood && npx tsc --noEmit -p . && npx eslint src/viz/probability/maximum-likelihood

COMMIT: feat(viz): the balance â€” the beam tips with the day's shortfall in nats
