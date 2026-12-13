# Card P64: the granary picture — floor, gallery, sacks, and grain that follows the drags

Owner: qwen. Depends on: P63.

## Goal

Draw the granary against P63's frozen LAYOUT: the swept-earth floor, the plank gallery, ten
sack bodies with mouth ellipses, crop names engraved on the floor, and a straw-colour Wash
under it all. The grain inside each sack is stipple whose height *is* the handle's share —
recut on every emit (drag, spring frame, arrival), memoised so identical feeds skip the
rebuild. This card creates `draw-granary.ts` (the pure cuts) and makes six exact changes to
P63's `Scene.tsx`. No walls (p65), no slats (p66), no wheel (p67).

## Read

- `docs/lessons/probability.md` lines 290–335 — the composition: floor (160,460)–(1240,940)
  swept earth, sacks at x = 300…1100 with fill level = share of p, names engraved in front,
  "sack fill is stipple height (`Wash`), the sack mouth an ellipse in `B` outline"; gallery
  (200,120)–(1240,330) carrying the q sacks at the same xs; honesty line 359–363 (the floor
  share reads empty — never a fake sliver of grain).
- `docs/build/cards/c6-gradient-slice-strips.md` — the recut pattern this card copies: pure
  module (strokes into a `B.Ink`, no canvas, no DOM), recut outside `cut()`, whole-never-grown
  draws, and why exact pins beat fitted ones.
- `src/viz/plate/engine/burin.js` — `outline`/`stroke` (`run: 0` kills the run-pinch for
  hairline frames), `stipple(ink, polys, { density, r, seed, thr })` (RNG-seeded dots —
  deterministic per call), `ellipsePts(cx, cy, rx, ry)` (k=0 is `[cx+rx, cy]`, k=16 is
  `[cx, cy+ry]`, n=64), `Ink.dot`. `src/viz/plate/engine/wash.js` — `Wash.add({ path, polys,
  color, alpha })`, drawn between paper and ink with multiply; items paint once and cache.
- `docs/build/cards/p63-entropy-scene-frame.md` — the Scene as it stands: XS, PBAND/QBAND,
  `shareFromY`, the handle array order (truth row then belief), `feed`, `cut`, `draw`.

## Files

- Create: `src/viz/probability/entropy-cross-entropy-kl/draw-granary.ts`
- Create: `src/viz/probability/entropy-cross-entropy-kl/draw-granary.test.ts`
- Modify: `src/viz/probability/entropy-cross-entropy-kl/Scene.tsx` (six exact changes below)

## The pinned design decisions

Every number below is a pin. The split follows the design's own words — "stipple height"
carries the number, `Wash` carries the colour:

- **The sacks' picture.** Two literal shapes, bottom → mouth line on the left, mirrored on
  the right (a closed outline joins the bottom): truth `{ bottom: 898, mouth: 536 }`, belief
  `{ bottom: 312, mouth: 152 }`. The band bottoms (900 / 310) sit a hair *below* the body
  lines, so the floor share reads as an empty sack — honest, never a fake sliver. The brims
  (560 / 160) sit below the mouth lines, so "filled to the brim" stops just under the rim.
  Mouth ellipses: centre 6 above the mouth line (`rx 54, ry 14` truth; `rx 52, ry 12` belief)
  so the rim straddles it. The two rows differ in height because the gallery is only 210
  deep — "same scale" between rows means the same xs and spacing, which holds exactly.
- **The grain.** Per sack: stipple (density 0.015, r 0.7, seed 13, thr 0.25) inside a rect
  of half-width `hw` (56 truth — inside the walls at every height, tightest at the shoulder
  ±60; 52 belief — tightest at the brim wall ±54.4) from `ib = bottom − 6` up to the
  surface, plus one tapered surface line of width 1.2 across `hw`. **The skip rule:** when
  the surface is at or below `ib` (share at the floor), nothing is drawn — the sack reads
  empty. The initial beans (surface 890.09 < ib 892) still draw a honest 2 px sliver.
- **The surfaces come off the handles' own y** through no new maths — the stipple top *is*
  the proxy's y, the same coordinate `shareFromY` turns into the aria text. Picture and
  speech cannot disagree by construction.
- **The recut memo.** `recutGrain()` keys on the ten ys at two decimals; identical keys skip
  the rebuild. The registration feed (ten calls, one key) rebuilds once; every real move —
  drag emit, spring frame, arrival set — carries a new key and recuts. C6's lesson: cuts are
  rebuilt when a value arrives, so an abandoned gesture leaves the last completed cut.
- **The Wash is static** — one straw region (`#d9a94e`, alpha 0.45) per sack body, added at
  mount, painted once and cached, drawn under the ink with multiply. The wash never rebuilds:
  colour is the sack's cloth; the stipple is the number. (A per-frame Wash rebuild would
  repaint ten blurred canvases per drag emit — the design's "stipple height" says the height
  belongs to the stipple anyway.)
- **The static architecture** goes inside `cut()`: floor hairline frame + sparse swept-earth
  stipple (density 0.0035, seed 17), gallery frame + a heavier front edge (the plank's face,
  width 2.4) + plank tooth stipple (density 0.006, seed 23), then the ten bodies (width 1.7 —
  heavier than frames; they are the subjects) and ten mouths (width 1.3, `run: 0`). All world
  units: an orientation flip refits untouched. Crop names are canvas lettering, engraved
  every frame at `(XS[i], 928)` — between the body lines and the floor's edge — centred by
  `engraveText`'s default alignment.

### `draw-granary.ts`, in full

```ts
// draw-granary.ts — the granary's picture: floor, gallery, sack bodies and mouths as static
// cuts; the grain stipple recut from the handles' own ys. Pure: strokes into a B.Ink, no
// canvas, no DOM, no clock (polyPath is the scene's Path2D helper for the Wash).

import { B } from "@/viz/plate/engine/index.js";

type Rect = readonly [number, number, number, number];
export type Pt = [number, number];

/** One row's sack shape. `off` is the left side, bottom → mouth line, relative to
 *  (sx, bottom); the right side mirrors it. `hw` is the grain's half-width — inside the
 *  walls at every height. The mouth ellipse sits 6 above the mouth line. */
export interface SackSpec {
  bottom: number;
  mouth: number;
  rx: number;
  ry: number;
  hw: number;
  off: readonly (readonly [number, number])[];
}

/** Truth sacks on the granary floor: band [560, 900], body bottom 898, mouth line 536. */
export const TRUTH_SACK: SackSpec = {
  bottom: 898, mouth: 536, rx: 54, ry: 14, hw: 56,
  off: [[-62, 0], [-84, -158], [-60, -338], [-54, -362]],
};
/** Belief sacks in the mezzanine gallery: band [160, 310], body bottom 312, mouth line 152. */
export const BELIEF_SACK: SackSpec = {
  bottom: 312, mouth: 152, rx: 52, ry: 12, hw: 52,
  off: [[-58, 0], [-74, -68], [-58, -140], [-52, -160]],
};

/** The straw cloth — the Wash colour under the ink. Colour is context; stipple is the number. */
export const CLOTH = "#d9a94e";

export function sackBody(sx: number, s: SackSpec): Pt[] {
  const left = s.off.map(([dx, dy]) => [sx + dx, s.bottom + dy] as Pt);
  const right = [...s.off].reverse().map(([dx, dy]) => [sx - dx, s.bottom + dy] as Pt);
  return [...left, ...right];
}

export function sackMouth(sx: number, s: SackSpec): [number, number][] {
  return B.ellipsePts(sx, s.mouth - 6, s.rx, s.ry);
}

/** A closed Path2D through the points — the Wash's region for one sack body. */
export function polyPath(pts: readonly (readonly [number, number])[]): Path2D {
  const p = new Path2D();
  pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  p.closePath();
  return p;
}

export function floorPts(rect: Rect): Pt[] {
  return [[rect[0], rect[1]], [rect[2], rect[1]], [rect[2], rect[3]], [rect[0], rect[3]]];
}
export function galleryPts(rect: Rect): Pt[] {
  return floorPts(rect); // the gallery is a rect too — one helper, two callers
}

/** The swept-earth floor: hairline frame (run 0 — no pinch) and a sparse stipple tooth. */
export function drawFloor(ink: B.Ink, rect: Rect): void {
  const pts = floorPts(rect);
  B.outline(ink, pts, { w: 1.1, run: 0 });
  B.stipple(ink, [pts], { density: 0.0035, r: 0.55, seed: 17 });
}

/** The plank gallery: hairline frame, the heavier front edge (the plank's face), tooth. */
export function drawGallery(ink: B.Ink, rect: Rect): void {
  const pts = galleryPts(rect);
  B.outline(ink, pts, { w: 1.1, run: 0 });
  B.stroke(ink, [[rect[0], rect[3]], [rect[2], rect[3]]], 2.4, { swell: false });
  B.stipple(ink, [pts], { density: 0.006, r: 0.5, seed: 23 });
}

/** One row's grain: stipple from ib up to each surface, plus the surface line. Surfaces are
 *  the handles' own ys. A surface at or below ib (the floor share) draws nothing — the sack
 *  reads empty, honestly. Stipple is RNG-seeded: the same input rebuilds the same dots. */
export function drawGrain(ink: B.Ink, xs: readonly number[], surfaces: readonly number[], bottom: number, hw: number): void {
  const ib = bottom - 6;
  for (let i = 0; i < xs.length; i++) {
    const sx = xs[i], yf = surfaces[i];
    if (yf >= ib) continue;
    const poly: Pt[] = [[sx - hw, ib], [sx + hw, ib], [sx + hw, yf], [sx - hw, yf]];
    B.stipple(ink, [poly], { density: 0.015, r: 0.7, seed: 13, thr: 0.25 });
    B.stroke(ink, [[sx - hw, yf], [sx + hw, yf]], 1.2);
  }
}
```

## The scene — six exact changes to P63's `Scene.tsx`, nothing else touched

**1.** The imports gain the granary and the Wash:

```tsx
import { CROPS, FLOOR, entropy, setProbability } from "./model";
import { BELIEF_SACK, CLOTH, TRUTH_SACK, drawFloor, drawGallery, drawGrain, polyPath, sackBody, sackMouth } from "./draw-granary";
import { B, borderInk, engraveText, FONTS, Wash } from "@/viz/plate/engine/index.js";
```

**2.** One constant after the `BRIM_ROW` line:

```tsx
/** Crop names are engraved on the floor in front of the sacks — between the body lines
 *  (898) and the floor's edge (940). Centred by engraveText's default alignment. */
const NAME_Y = 928;
```

**3.** The Wash and the grain recut — inserted between the baselines block and `feed`.
Everything here precedes its first use: `recutGrain` runs from `feed` below it, and `wash`
is read by `draw` at the end of the mount.

```tsx
    // The straw cloth: one tinted region per sack body, added once, painted once — drawn
    // under the ink with multiply. It never rebuilds; the stipple carries the height.
    const wash = new Wash({ scale: 1 });
    for (let i = 0; i < CROPS.length; i++) {
      const tBody = sackBody(XS[i], TRUTH_SACK);
      wash.add({ path: polyPath(tBody), polys: [tBody], color: CLOTH, alpha: 0.45 });
      const bBody = sackBody(XS[i], BELIEF_SACK);
      wash.add({ path: polyPath(bBody), polys: [bBody], color: CLOTH, alpha: 0.45 });
    }

    // The grain recut: stipple up to each handle's own y, memoised on the ys at two
    // decimals — the registration feed and repeated arrivals skip identical rebuilds;
    // every real move recuts, so the grain follows the spring frame by frame.
    let gInk: B.Ink | null = null;
    let grainKey = "";
    const recutGrain = () => {
      const ys = [...pHandles, ...qHandles].map((pt) => pt.value[1]);
      const key = ys.map((y) => y.toFixed(2)).join(",");
      if (key === grainKey) return;
      grainKey = key;
      gInk = new B.Ink();
      drawGrain(gInk, XS, ys.slice(0, 5), TRUTH_SACK.bottom, TRUTH_SACK.hw);
      drawGrain(gInk, XS, ys.slice(5), BELIEF_SACK.bottom, BELIEF_SACK.hw);
      gInk.build();
    };
```

**4.** `feed` recuts first — the grain follows every emit (drag, spring frame, arrival,
registration), and the memo makes the repeats free:

```tsx
    const feed = () => {
      recutGrain(); // the stipple reads the handles' own ys — picture and speech agree
      host.report({
        met: checkMet({ step: host.step, controls: { p: rowsP, q: rowsQ }, seen }),
        notes: [],
      });
    };
```

**5.** `cut` gains the static architecture between the border and the instant:

```tsx
    const cut = () => {
      ink = new B.Ink();
      borderInk(ink, LAYOUT.border);
      // The granary's static picture — world units, cut once, refit-safe.
      drawFloor(ink, LAYOUT.floor);
      drawGallery(ink, LAYOUT.gallery);
      for (let i = 0; i < CROPS.length; i++) {
        B.outline(ink, sackBody(XS[i], TRUTH_SACK), { w: 1.7 });
        B.outline(ink, sackMouth(XS[i], TRUTH_SACK), { w: 1.3, run: 0 });
        B.outline(ink, sackBody(XS[i], BELIEF_SACK), { w: 1.7 });
        B.outline(ink, sackMouth(XS[i], BELIEF_SACK), { w: 1.3, run: 0 });
      }
      ink.instant("main");
      ink.build();
    };
```

**6.** `draw` gains the wash under the ink, the grain recut over it, and the crop names:

```tsx
      draw(ctx: CanvasRenderingContext2D) {
        if (!ink) return false;
        wash.draw(ctx, Infinity); // the cloth tints under the ink — multiply
        ink.draw(ctx, Infinity);
        gInk?.draw(ctx, Infinity); // recut with every move — drawn whole, never grown
        engraveText(ctx, "Bits", LAYOUT.head[0], LAYOUT.head[1], { font: FONTS.roman, size: 30, track: 0.14 });
        for (let i = 0; i < CROPS.length; i++) {
          engraveText(ctx, CROPS[i], XS[i], NAME_Y, { font: FONTS.roman, size: 17, track: 0.12 });
        }
        return false;
      },
```

## Tests (copy exactly)

Create `draw-granary.test.ts` — no jsdom pragma: the module is pure (stipple and ellipse are
maths; nothing calls `build()` or `polyPath`), so it runs in the default node environment
exactly as C6's and the engine's own draw tests do. The body and mouth pins are integer-exact
arithmetic on the specs above; the stipple is pinned by bounds and determinism, not exact
counts — a count would pin the RNG's internals, not the design.

```ts
// draw-granary.test.ts — the granary picture's geometry, pinned against the specs and the
// bands: bodies and mouths sit exactly where the design places them around P63's bands, the
// floor-share rule draws nothing, and the stipple is deterministic. The scene's wiring stays
// pinned by Scene.test.tsx; the composition on the sheet is Part D's eye.
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { BELIEF_SACK, TRUTH_SACK, drawFloor, drawGallery, drawGrain, floorPts, galleryPts, sackBody, sackMouth } from "./draw-granary";

describe("the granary picture", () => {
  it("the truth body wraps the band — bottom 898, mouth line 536, belly ±84 at 740", () => {
    expect(sackBody(300, TRUTH_SACK)).toEqual([
      [238, 898], [216, 740], [240, 560], [246, 536],
      [354, 536], [360, 560], [384, 740], [362, 898],
    ]);
  });

  it("the belief body fits the gallery — bottom 312, mouth line 152, inside (200,120)–(1240,330)", () => {
    expect(sackBody(300, BELIEF_SACK)).toEqual([
      [242, 312], [226, 244], [242, 172], [248, 152],
      [352, 152], [358, 172], [374, 244], [358, 312],
    ]);
  });

  it("the mouths straddle their mouth lines — ellipse centres 6 above", () => {
    const t = sackMouth(300, TRUTH_SACK); // ellipsePts(300, 530, 54, 14), n = 64
    expect(t).toHaveLength(64);
    expect(t[0]).toEqual([354, 530]);   // k=0: [cx + rx, cy]
    expect(t[16]).toEqual([300, 544]);  // k=16 (a = π/2): [cx, cy + ry]
    const b = sackMouth(300, BELIEF_SACK); // ellipsePts(300, 146, 52, 12)
    expect(b[0]).toEqual([352, 146]);
    expect(b[16]).toEqual([300, 158]);
  });

  it("the floor and gallery frames are the rects' corners — exact", () => {
    expect(floorPts([160, 460, 1240, 940])).toEqual([[160, 460], [1240, 460], [1240, 940], [160, 940]]);
    expect(galleryPts([200, 120, 1240, 330])).toEqual([[200, 120], [1240, 120], [1240, 330], [200, 330]]);
  });

  it("the floor share draws nothing — the sack reads empty, honestly", () => {
    const ink = new B.Ink();
    drawGrain(ink, [300, 500], [900, 900], TRUTH_SACK.bottom, TRUTH_SACK.hw); // band bottom = floor share
    expect(ink.count()).toBe(0);
    const at = new B.Ink();
    drawGrain(at, [300], [892], TRUTH_SACK.bottom, TRUTH_SACK.hw); // exactly ib — still nothing
    expect(at.count()).toBe(0);
  });

  it("grain below the lip draws — dots and a surface line, deterministic across rebuilds", () => {
    const a = new B.Ink(), b = new B.Ink();
    drawGrain(a, [300], [746.57], TRUTH_SACK.bottom, TRUTH_SACK.hw); // wheat's init share
    drawGrain(b, [300], [746.57], TRUTH_SACK.bottom, TRUTH_SACK.hw);
    expect(a.count()).toBe(b.count()); // the stipple is RNG-seeded — same input, same dots
    expect(a.count()).toBeGreaterThan(100); // ~195 expected: 112 × 145.4 px² × 0.015 × 0.35 pass
    expect(a.count()).toBeLessThan(400);
    expect(a.groups()).toEqual(["main"]);
    const sliver = new B.Ink();
    drawGrain(sliver, [1100], [890.09], TRUTH_SACK.bottom, TRUTH_SACK.hw); // beans' init: a 2 px sliver
    expect(sliver.count()).toBeGreaterThan(0);
  });

  it("the floor and gallery cuts add strokes in the main group", () => {
    const ink = new B.Ink();
    drawFloor(ink, [160, 460, 1240, 940]);
    drawGallery(ink, [200, 120, 1240, 330]);
    expect(ink.count()).toBeGreaterThan(100); // frames + edges + tooth stipple
    expect(ink.groups()).toEqual(["main"]);
  });
});
```

`Scene.test.tsx` gains no test: P64 adds no DOM surface — the sliders, the report and the
caption are P63's and stay pinned by its four tests. The scene suite *is* the wiring proof:
`recutGrain` runs synchronously inside the registration feed (its `build()` needs the harness's
Path2D stub), so if the recut or the wash construction threw, all four P63 tests would fail
loudly. One honest caveat: the jsdom harness never paints a frame, so `Wash._paint` runs only
in the browser — Part D's screenshots and the budget run are its eye.

Why these numbers: the body pins are integer arithmetic on the specs — bottom 898 with offsets
0/−158/−338/−362 lands the shoulder exactly on the brim's 560, so "filled to the brim" stops
at the shoulder and the mouth stays clear of the grain. The half-widths are the walls' own
tightest points (±60 at the truth shoulder; ±54.4 on the belief's brim-wall slope), so the
grain rect never pokes through a wall at any share. The skip rule is the honesty line made
geometry: at the floor share the surface sits below `ib`, and an empty sack draws nothing —
the 0.001 floor keeps the *number* honest, the skip rule keeps the *picture* honest. The
stipple bounds carry the design's density (~195 dots at wheat's init height) with room for
the RNG's spread; determinism across rebuilds is the pin that matters — a recut of unchanged
shares redraws identical dots, so grain never shimmers while the reader holds still.

## Behaviour checklist

- **Refit (window resize):** everything is world units — the sheet's fit carries it; `cut()`
  recuts only on build, and the grain recut reads handles, never screen pixels.
- **Focus leaving mid-gesture:** no gesture is added; a cut is rebuilt when a value arrives,
  so an abandoned drag leaves the last completed grain standing.
- **Redraws:** point.js's `setTarget` emits and invalidates, and the spring's frame loop
  re-emits while moving — `feed` (and with it `recutGrain`) hears every position; the memo
  skips identical keys, so a held-still plate does no stipple work per frame.
- **The Wash never rebuilds** — ten static items, painted once, drawn with multiply under the
  ink. Colour stays `Wash`-only, per the plan's global constraint.
- No walls (p65), no slats or numbers (p66), no wheel (p67): `poured` stays false, and the
  LAYOUT is untouched — p65–p67 extend it only by adding entries, never moving them.
- The scene never reads `host.pull` — unchanged from P63.

## Steps

1. Create `draw-granary.test.ts` exactly as above. Run it: the suite is red — `./draw-granary`
   does not exist yet.
2. Create `draw-granary.ts` with the source above. Run
   `npx vitest run src/viz/probability/entropy-cross-entropy-kl/draw-granary.test.ts` until green.
3. Apply the six scene edits to `Scene.tsx`. Run
   `npx vitest run src/viz/probability/entropy-cross-entropy-kl/Scene.test.tsx` — P63's four
   tests are still green untouched: no DOM surface changed, and the recut runs inside the
   registration feed the harness already exercises.
4. Run the folder check below — every suite green (P60's model, P61's checks, P63's frame).
5. Then write the report.

CHECK: npx vitest run src/viz/probability/entropy-cross-entropy-kl && npx tsc --noEmit -p . && npx eslint src/viz/probability/entropy-cross-entropy-kl

COMMIT: feat(entropy): the granary picture — floor, gallery, sacks, stipple grain that follows the drags