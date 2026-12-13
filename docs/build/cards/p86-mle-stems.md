# Card P86: the stems — one rod per heap, its chance under the hung sieve

Owner: qwen. Depends on: P83, P84, P85.

## Goal

Hang a stem off every heap: a slender rod rising from each crown, its length the heap's
chance under the sieve that hangs above — absolute density at K px per unit density, never
peak-normalised, so the mesh trade-off performs visibly at both ends. This card creates
`draw-stems.ts` (the pure cuts) and makes four exact changes to `Scene.tsx`. No scale picture
(P87), no map (P88), no bellows picture (P89), no lever plate (P90).

## Read

- `docs/lessons/probability.md` lines 377–380 — "Under the hanging sieve, a stem rises from
  every heap to the sieve's belly — its length is that heap's chance under the sieve". And
  lines 396–398: "from each heap's crown a slender rod rises to the sieve's belly; rod length
  ∝ the density at that point. A heap in the sieve's tail gets a stub of a stem; the product
  of stems is what the scale weighs." Steps 1–2 (lines 429–436) pin what must be visible:
  tails keep readable stubs at the default setting, a coarse mesh thins every stem, a fine
  mesh vanishes the outer ones. The anti-generic check (lines 453–458): "the fit is never
  drawn as a smooth curve laid over dots — the stems are the fit."
- `docs/build/cards/p84-mle-floor-heaps.md` — the anchors: `MOUND` (h 28), `AXIS_TOP` (900),
  `SACK` (ry 7; the mouth ellipse centres 121 above the band line), `CALLED_X` (1490 =
  xForMu(4.6)). Its crowns (y 872) are what P86 hangs stems from — its own comment says so.
- `docs/build/cards/p85-mle-sieve-rack.md` — `nearestMeshIndex` (the detent rule this card
  reuses for the hung σ), the bowl's clearance numbers (belly bottom 372, shallowest
  clearance under the footprint 500), and the keyed-bucket pattern `recutStems` follows.
- `docs/build/cards/p81-mle-checks.md` — `MESHES = [0.4, 0.7, 1.0, 1.4, 2.0]`, finest first.
- `docs/build/cards/p80-mle-model.md` — the fixture `makeData(18, 3)` and `logDensity`
  (−Infinity for σ ≤ 0), both node-safe; the test imports them directly.
- Printer `print-mle6.mjs` / `print-mle6b.mjs` — every length pin below is printed, not guessed:
  at μ = 1 the day's tallest rod is 283.54 px (the heap at 1.07), the tail stubs are 59.34 and
  57.86 px, the finest mesh lifts the tall rod to 491.10 px against a clearance of 500.45, and
  exactly two rods fall under 5 px at the finest mesh (4.08 and 3.78).

## Files

- Create: `src/viz/probability/maximum-likelihood/draw-stems.ts`
- Create: `src/viz/probability/maximum-likelihood/draw-stems.test.ts`
- Modify: `src/viz/probability/maximum-likelihood/Scene.tsx` (four exact changes below)

LAYOUT is untouched. The scene never reads `host.pull`.

## The pinned design decisions

1. **Absolute chance, K = 500 px per unit density.** A rod's length is
   `STEM_K · N(v | μ, σ²)` — the heap's own chance under the sieve, not its share of the
   peak. Peak-normalising would make all five meshes look alike at the carriage's centre and
   step 2's trade-off would never perform; absolute density makes a coarse mesh visibly thin
   every stem (82–100 px, a flat forest, spread under 18 px) and a fine mesh vanish the outer
   ones (two rods under 5 px). The fixture is kind: its densities span only ~4.9× at the
   default setting, so one linear constant shows the tails *and* the tall rods together —
   the printer's numbers, not a hope.
2. **No rod pierces the sieve — proven, not hoped.** The densest rod any setting can draw is
   `K · peak(σmin) = 500 / (0.4·√2π) = 498.68 px`, under the belly's shallowest clearance of
   500 px (at the carriage's centre; 540 at the rim's ends). At the finest mesh the tall rod
   rises to within ~9 px of the belly's bottom (491.10 vs clearance 500.45 at its px) — the
   design's "rises to the belly" reads as a near-reach without contact, and the test pins the
   bound against the fixture's worst heap (496.19 at the extra heap 1.04).
3. **The taper is the vanishing act.** `stroke`'s default taper of 16 fades any rod shorter
   than ~16 px to nothing on its own — the fine mesh's vanished tails are the engraver's
   hand, not a clip: those heaps' chances are under 2%, and an engraved stub that short would
   read as noise anyway. Long rods carry the plate's chisel fade at both ends; no explicit
   taper anywhere in this module.
4. **The anchors are exact integers off P84.** Mound rods rise from the crowns,
   `CROWN_Y = AXIS_TOP − MOUND.h = 872`; the called-in sack's rod rises from its mouth
   ellipse's top, `SACK_BASE_Y = AXIS_TOP − 121 − SACK.ry = 772`. The scene takes the
   outlier's value from `xs[28]` — no 4.6 literal duplicated (xForMu(4.6) is P84's
   `CALLED_X`, integer-exact at 1490).
5. **The rods follow the hung detent.** `hungSigma(ctrl.sigma)` applies P85's nearest-detent
   rule (ties keep the finer mesh), so the weave and the rods coarsen together at the same
   four midpoints — one physical story: five meshes hang, one at a time.
6. **The stems are the fit.** The row of rod tops samples the density at the heaps' places —
   discrete, never a smoothed curve laid over dots. Slide the carriage and the rods grow and
   shrink around the belly exponentially; change the mesh and the whole forest thickens or
   thins. The scale (P87) weighs their log-sum; this card only raises them.
7. **The stray sack is honest at zero.** At the default setting the sack's chance is
   1.03 × 10⁻⁶ — its rod is 0.0005 px, invisible: the stray sack has no chance under an
   honest sieve, and that silence *is* step 4's point. Its rod grows only when the carriage
   slides near it (97.8 px at μ = 5, σ = 2.0) — the pull itself is carried by the star, the
   map and the balance, not by this rod at rest.

### `draw-stems.ts`, in full

```ts
// draw-stems.ts — the stems' picture: one rod per heap, rising from its crown, its length the
// heap's chance under the hung sieve. Pure: strokes into a B.Ink, no canvas, no DOM, no clock.
// The scene maps values to pixels (its xForMu) and hands each rod over; this module owns the
// anchors, the scale and the detent rule.

import { B } from "@/viz/plate/engine/index.js";
import { MESHES } from "./checks";
import { nearestMeshIndex } from "./draw-rack";
import { AXIS_TOP, MOUND, SACK } from "./draw-floor";
import { logDensity } from "./model";

/** Pixels per unit density. Pinned so the densest rod any setting can draw — K · peak(σmin) =
 *  498.68 px — stays under the belly's shallowest clearance (500): no rod pierces the sieve,
 *  at any carriage place, at any mesh. */
export const STEM_K = 500;

/** A slender rod — between the lattice strands (0.8) and the axis ticks (1.0). */
export const STEM_W = 0.9;

/** The anchors — P84's crowns, and the called sack's mouth top. Exact integers off its exports:
 *  the mound rises h 28 above the band line; the sack's mouth ellipse centres 121 above it
 *  with ry 7, so its top is 900 − 121 − 7. */
export const CROWN_Y = AXIS_TOP - MOUND.h;            // 872
export const SACK_BASE_Y = AXIS_TOP - 121 - SACK.ry;  // 772

/** The hung mesh's σ — the same nearest-detent rule the lattice follows (P85), so the rods and
 *  the weave coarsen together. Ties keep the finer mesh. */
export function hungSigma(sigma: number): number {
  return MESHES[nearestMeshIndex(sigma)];
}

/** The rod's length — its heap's chance under the sieve, K px per unit density. Absolute, not
 *  peak-normalised: a coarse mesh must visibly thin every stem (step 2), and normalising would
 *  make all five meshes look alike at the carriage's centre. σ ≤ 0 prices as −Infinity, so the
 *  length is 0 — the guard in drawStem keeps it from ever drawing. */
export function stemLength(v: number, mu: number, sigma: number): number {
  return STEM_K * Math.exp(logDensity(v, mu, sigma));
}

/** One rod — from (x, baseY) straight up. A zero chance draws nothing; and stroke's default
 *  taper of 16 fades rods shorter than ~16 px to nothing on their own — the fine mesh's
 *  vanishing tails are the engraver's hand, not a clip. */
export function drawStem(ink: B.Ink, x: number, baseY: number, len: number): void {
  if (!(len > 0)) return;
  B.stroke(ink, [[x, baseY], [x, baseY - len]], STEM_W);
}
```

## The scene — four exact changes to P85's `Scene.tsx` (as it stands after P85), nothing else touched

**1.** The stems join the imports after the draw-rack line:

```tsx
import { CROWN_Y, SACK_BASE_Y, drawStem, hungSigma, stemLength } from "./draw-stems";
```

(`nearestMeshIndex`, `xForMu` and `dataFor` are already in the scene from P83/P85.)

**2.** The stems' keyed recut — inserted immediately after P85's `recutRack` block (still before
`const feed`). The key carries the lever's flag: on a flip the heap count itself changes
(18 → 28 + the sack), and a carriage/mesh key alone would leave the new heaps unstemmed:

```tsx
    // The stems — one rod per heap, its length the heap's chance under the hung sieve. Keyed on
    // the lever's flag, the carriage's pixel place and the hung detent: rods rebuild when any of
    // the three moves far enough to redraw them, and the detent rule keeps weave and rods in step.
    let sInk: B.Ink | null = null;
    let stemKey = "";
    const recutStems = () => {
      const cx = xForMu(ctrl.mu);
      const key = `${ctrl.outlier ? "1" : "0"}|${Math.round(cx)}|${nearestMeshIndex(ctrl.sigma)}`;
      if (key === stemKey) return;
      stemKey = key;
      const sig = hungSigma(ctrl.sigma);
      sInk = new B.Ink();
      const xs = dataFor(ctrl.outlier);
      const n = ctrl.outlier ? 28 : 18; // the day's heaps; the sack day adds ten more (P84)
      for (let i = 0; i < n; i++) {
        drawStem(sInk, xForMu(xs[i]), CROWN_Y, stemLength(xs[i], ctrl.mu, sig));
      }
      if (ctrl.outlier) {
        // the called-in sack's rod — from its mouth's top; xs[28] is the outlier at 4.6
        drawStem(sInk, xForMu(xs[28]), SACK_BASE_Y, stemLength(xs[28], ctrl.mu, sig));
      }
      sInk.build();
    };
```

**3.** `feed` recuts the stems after the rack — every picture answers before the report leaves:

```tsx
    const feed = () => {
      recutYard();
      recutRack();
      recutStems();
      host.report({
        met: checkMet({ step: host.step, controls: ctrl, settled, seen }),
        notes: [],
      });
    };
```

**4.** `draw` gains the stems between the wash and the rack ink — the rods rise from the
crowns behind the sieve's lattice (they never touch it, but the order keeps that true):

```tsx
      draw(ctx: CanvasRenderingContext2D) {
        if (!ink) return false;
        ink.draw(ctx, Infinity);
        oInk?.draw(ctx, Infinity); // the lever's answer — drawn whole, never grown
        rWash?.draw(ctx, 0);       // fully bloomed (t0 −5) — the stain sits under the bowl
        sInk?.draw(ctx, Infinity); // the stems rise from the crowns, behind the sieve's lattice
        rInk?.draw(ctx, Infinity); // rack and sieve stand crisp over wash and rods
        for (const [x, label] of AXIS_LABELS) {
          engraveText(ctx, label, x, 926, { font: FONTS.roman, size: 15 });
        }
        engraveText(ctx, "Likelihood", LAYOUT.head[0], LAYOUT.head[1], { font: FONTS.roman, size: 30, track: 0.14 });
        return false;
      },
```
## Tests (copy exactly)

Create `draw-stems.test.ts` â€” no jsdom pragma: the module is pure (`stroke` is maths; nothing
calls `build()`), so it runs in the default node environment. The length pins are the printer's
decimals on the fixture (`makeData(18, 3)`), deterministic to the last digit; the no-pierce
bound is proven arithmetically, not sampled.

```ts
// draw-stems.test.ts â€” the stems' geometry, pinned against the fixture and the clearances:
// absolute chance at K = 500 px per unit density, exact anchors off P84's exports, the mesh
// trade-off performed at both ends, and the no-pierce bound proved against the belly.
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { MESHES } from "./checks";
import { makeData } from "./model";
import { CROWN_Y, SACK_BASE_Y, STEM_K, STEM_W, drawStem, hungSigma, stemLength } from "./draw-stems";

const xs = makeData(18, 3); // the plate's fixture: eighteen honest heaps

describe("the stems", () => {
  it("the anchors are exact integers off P84's exports", () => {
    expect(CROWN_Y).toBe(872);         // AXIS_TOP âˆ’ MOUND.h â€” every crown
    expect(SACK_BASE_Y).toBe(772);     // the called sack's mouth-ellipse top (900 âˆ’ 121 âˆ’ 7)
    expect(STEM_K).toBe(500);
    expect(STEM_W).toBe(0.9);
  });

  it("a rod's length is its heap's chance under the sieve â€” K px per unit density", () => {
    expect(stemLength(1, 1, 0.7)).toBeCloseTo(284.96, 2);      // the peak itself at Î¼ = 1
    expect(stemLength(xs[5], 1, 0.7)).toBeCloseTo(283.54, 2);  // the heap at 1.07 â€” tallest of the day
    expect(stemLength(xs[8], 1, 0.7)).toBeCloseTo(59.34, 2);   // the tail stub at âˆ’0.24 â€” readable
    expect(stemLength(xs[10], 1, 0.7)).toBeCloseTo(57.86, 2);  // and at 2.25 â€” step 1's check stands
    expect(stemLength(4.6, 1, 0.7)).toBeLessThan(0.01);        // the stray sack: no chance, no rod
  });

  it("the mesh trade-off performs â€” fine shrinks the tails to nothing, coarse flattens all", () => {
    expect(stemLength(xs[5], 1, 0.4)).toBeCloseTo(491.1, 1);   // near-reach of the belly (clearance 500.45)
    const fine = xs.map((v) => stemLength(v, 1, 0.4));
    expect(fine.filter((l) => l < 5)).toHaveLength(2);         // âˆ’0.24 â†’ 4.08, 2.25 â†’ 3.78: they vanish
    expect(stemLength(-0.12, 1, 0.4)).toBeCloseTo(9.89, 2);    // the third tail â€” a hair, still drawn
    const coarse = xs.map((v) => stemLength(v, 1, 2.0));
    expect(Math.min(...coarse)).toBeCloseTo(82.04, 2);         // every stub at least this tallâ€¦
    expect(Math.max(...coarse)).toBeCloseTo(99.67, 2);         // â€¦and nothing taller â€” a flat forest
    expect(Math.max(...coarse) - Math.min(...coarse)).toBeLessThan(18);       // the spread collapses
    expect(Math.max(...coarse)).toBeLessThan(stemLength(xs[5], 1, 0.7));      // thinner than the day's tall rod
  });

  it("no rod can pierce the sieve â€” the bound beats the belly's shallowest clearance", () => {
    // the densest rod any setting can draw: K Â· peak(Ïƒmin) = 500 / (0.4Â·âˆš2Ï€)
    const bound = STEM_K / (MESHES[0] * Math.sqrt(2 * Math.PI));
    expect(bound).toBeCloseTo(498.68, 2);
    expect(bound).toBeLessThan(500); // the belly's shallowest clearance under its footprint
    const extra = makeData(28, 3, true).slice(18, 28); // the ten heaps the lever adds (P84)
    let worst = 0;
    for (const v of [...xs, ...extra, 4.6]) {
      for (const s of MESHES) worst = Math.max(worst, stemLength(v, 1, s));
    }
    expect(worst).toBeCloseTo(496.19, 2); // the extra heap at 1.04, under the bowl at the finest mesh
    expect(worst).toBeLessThan(500);
  });

  it("hungSigma takes the nearest detent â€” ties keep the finer mesh, like the lattice", () => {
    expect(hungSigma(0.4)).toBe(0.4);
    expect(hungSigma(0.55)).toBe(0.4); // tie between 0.4 and 0.7
    expect(hungSigma(0.6)).toBe(0.7);
    expect(hungSigma(1.2)).toBe(1.0);  // tie between 1.0 and 1.4
    expect(hungSigma(2.0)).toBe(2.0);
    expect(MESHES.map(hungSigma)).toEqual(MESHES); // each detent hangs itself
  });

  it("a rod is one stroke from its anchor upward; a zero chance draws nothing", () => {
    const ink = new B.Ink();
    drawStem(ink, 960.5, CROWN_Y, 283.5);
    expect(ink.count()).toBe(1); // stroke â€” exactly one entry, drawn whole never grown
    expect(ink.groups()).toEqual(["main"]);
    drawStem(ink, 960.5, CROWN_Y, 0);  // no chance â€” no rod
    drawStem(ink, 960.5, CROWN_Y, -3); // and nothing negative
    expect(ink.count()).toBe(1);
  });
});
```

`Scene.test.tsx` gains no test: P86 adds no DOM surface â€” the carriage, the wheel, the lever
and the report are P83's and stay pinned by its four tests. The scene suite *is* the wiring
proof: `recutStems` runs synchronously inside the registration feed (its `build()` needs the
harness's Path2D stub, which covers `moveTo`/`lineTo`/`closePath`), so if the recut threw â€”
the key interpolation, the detent lookup, the xs indexing â€” all four P83 tests would fail
loudly. One honest caveat, as in P85: the jsdom harness never paints a frame, so the rods run
only in the browser â€” Part D's screenshots are their eye.

Why these numbers: the design says "rod length âˆ the density at that point" and leaves the
scale open; K = 500 px per unit density is the pin that makes both step-1 and step-2 checks
true at once â€” the fixture's densities span only ~4.9Ã— at the default setting, so one linear
constant leaves readable tail stubs (59.3 and 57.9 px) *and* a tall rod (283.5 px), while the
finest mesh lifts the tall rod to 491.1 px against a 500.45 px clearance and drops exactly two
rods under 5 px where stroke's default taper fades them to nothing. The no-pierce bound is the
card's load-bearing arithmetic: `K Â· peak(Ïƒmin) = 498.68 < 500 â‰¤` every clearance under the
bowl's footprint, so no carriage place and no mesh can drive a rod through the sieve â€” the
invariant the test proves, not the composition hopes. And the key carries the lever's flag
because the heap count itself changes on a flip: without it, the ten new heaps would stand
unstemmed until the next carriage pixel.

## Behaviour checklist

- **Refit (window resize):** everything is world units â€” the sheet's fit carries it; recuts read
  `ctrl`, never screen pixels.
- **The carriage drag:** one keyed rebuild per pixel of travel; 18â€“29 strokes each â€” trivial at
  60 fps. The rods grow and shrink around the belly exponentially (step 1: "stems lengthen and
  shorten with the sieve's belly").
- **The dial drag:** rebuilds only where `nearestMeshIndex` flips (midpoints 0.55 / 0.85 / 1.2 /
  1.7) â€” the same instants the lattice changes (P85), so weave and rods coarsen in step.
- **The lever flip:** one rebuild â€” the key carries `ctrl.outlier`; ten new rods rise off the
  extra heaps' crowns and the called sack's rod joins them. The *waiting* sack (off-axis at
  (1770, 1024)) never wears a rod: it is not part of the day's data until called in.
- **The stray sack's silence:** at rest its rod is 0.0005 px â€” invisible, honest; it grows only
  as the carriage slides near it (97.8 px at Î¼ = 5, Ïƒ = 2.0). The pull is the star's and the
  balance's story (P87, P88), not this rod's.
- **Nothing is crossed:** rods stand at px 764â€“1490 â€” the map inset's left edge (1540) clears
  by 50, the balance (1690) by 200, the legs (240 / 1660) by construction; rod tops stay at
  y â‰¥ 373, clearing the rail (300) by 73, the board's foot (290) and the wheel's bottom (285).
- **No pierce, proven:** bound 498.68 < 500 â‰¤ clearance â€” pinned in the suite.
- No scale picture (P87 weighs the log-sum of these stems), no map (P88), no bellows picture
  (P89), no lever plate (P90); LAYOUT is untouched.

## Steps

1. Create `draw-stems.test.ts` exactly as above. Run it: the suite is red â€” `./draw-stems`
   does not exist yet.
2. Create `draw-stems.ts` with the source above. Run
   `npx vitest run src/viz/probability/maximum-likelihood/draw-stems.test.ts` until green.
3. Apply the four scene edits to `Scene.tsx`. Run
   `npx vitest run src/viz/probability/maximum-likelihood/Scene.test.tsx` â€” P83's four tests
   are still green untouched: no DOM surface changed, and the recut runs inside the
   registration feed the harness already exercises.
4. Run the folder check below â€” every suite green (P80's model, P81's checks, P83's frame,
   P84's floor, P85's rack, P86's stems).
5. Then write the report.

CHECK: npx vitest run src/viz/probability/maximum-likelihood && npx tsc --noEmit -p . && npx eslint src/viz/probability/maximum-likelihood

COMMIT: feat(viz): the stems â€” a rod per heap, its chance under the hung sieve
