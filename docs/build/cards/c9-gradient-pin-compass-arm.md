# Card C9: the brass pin and its compass — a needle that points at steepness, an arm that reads the climb

Owner: qwen. Depends on: C4, C5, C7, C8.

## Goal

The walker's pin is a kit primitive with `draw: false` (calculus.md 46–53) — this card gives it
its brass body: a compass box round the pin's head whose needle points along ∇f at capped length
(its tail the fall line), with the pin's coordinates and the local steepness engraved on the
face; and the sighting arm the reader swings round the pin, its signed climb ∇f · û engraved at
the tip. Two pure modules carry the cuts — `draw-instrument.ts` recuts on every pin move,
`draw-arm.ts` on every swing — and both sets of letters are engraved per frame from fresh cuts,
so no letter can stand stale against its ink.

## Read

- `docs/lessons/calculus.md` lines 46–53 — the pin and compass: `createPoint` over the map rect,
  centre start (430, 700), `draw: false`; the scene draws a brass pin with a small compass box
  round its head, the needle inside the box pointing along ∇f at fixed length (capped), its tail
  the fall line, and the pin's coordinates and local steepness engraved on the box's face. The
  direction handle: `createDial` centre on the pin, radius 90, `draw: false`; the scene draws a
  sighting arm the reader swings round the pin, and the climb along the arm, ∇f · û, is engraved
  at the arm's tip and signed. Lines 54–58 — the strips' rects (140, 885)–(670, 990) and
  (690, 885)–(1220, 990): the board under the map carries no ink of its own at the map's edge, so
  a box overhanging the map's south border at a south pin is never buried — strips draw later and
  stay whole (the trade-off is priced in Interface, below).
- `docs/build/cards/c4-gradient-scene-frame.md` lines 48–62 — the pin's bounds are the window's
  sheet rect: x from 141.38 to 1218.62, y **exactly 150 to 860**; `theta` is degrees from east
  growing clockwise on the sheet, and the climb reads `climb(p, [cos a, −sin a])`. Lines 131–148 —
  the frozen `LAYOUT` (`map: [140, 150, 1220, 860]`) and SHEET's convention: math y up, screen y
  down; a math direction (dx, dy) draws as [dx, −dy].
- `docs/build/cards/c7-gradient-climb-ledger.md` lines 100–188 — `draw-ledger.ts` in full, the
  module house style both new files follow: header comment, constants carrying their proofs, the
  cut interface and function, the draw function; strokes in the default group "main". Lines
  228–246 — the `watchPin` / `watchArm` heads this card adds its recuts to. Lines 248–261 — the
  per-frame letters precedent: fresh cuts recomputed in `draw`, letters never stale against ink.
- `docs/build/cards/c8-gradient-witness-inset.md` lines 235–312 — the cumulative scene state this
  card stacks onto: the import block (241–249), the witness-block insertion slot, the `watchPin`
  body (297–301), and the draw tail. Line 133 — `FLAT = 1e-9` is module-private in
  `draw-witness.ts`; this card mirrors the number with a comment, as C8 mirrored CONTOUR_W. Lines
  229–232 — the stroke-weight precedents cited below (contour 0.7, needle 2.0, square mark
  1.0 swell:false).
- `docs/build/cards/c5-gradient-map-sheet.md` lines 292–304 — the draw slot: C9 joins between
  `mapInk.draw(ctx, Infinity)` and the `"Uphill"` engraving.
- `src/viz/plate/engine/plate.js` lines 75–96 — `engraveText` semantics: y is the baseline, align
  defaults to `'center'`, and **track adds `track · size` per character** (line 93; total width =
  advances + track·size·(N−1), line 77). This is why the face and tip letters run at track 0 —
  the widths that prove the fits are raw advances, and Interface shows track 0.06 would break both.

## Files

- Create: `src/viz/calculus/gradients/draw-instrument.ts`
- Create: `src/viz/calculus/gradients/draw-arm.ts`
- Modify: `src/viz/calculus/gradients/Scene.tsx`
- Create: `src/viz/calculus/gradients/draw-instrument.test.ts`
- Create: `src/viz/calculus/gradients/draw-arm.test.ts`

(No deletions — the c1 model card's `form.ts` deletion belongs to C1 and the finish card; nothing
in this card removes a file.)

## Interface

Both modules are pure, mirroring `draw-ledger.ts` exactly: header comment, constants carrying
their proofs, a cut interface, a cut function, a draw function. No canvas, no DOM, no clock. Each
is well under the 250-line cap. The scene passes `LAYOUT.map` (an `as const` readonly tuple) into
`armCut`'s rect parameter — one source of truth, as C7 passed its tally and C6 its strip rects.

### `draw-instrument.ts`, in full

```ts
// draw-instrument.ts — the brass pin's compass: a box round the pin's head, a rose with four
// cardinal ticks, and a needle pointing along ∇f at capped length whose tail is the fall line.
// Pure: maths in, strokes into a B.Ink; no canvas, no DOM, no clock. The scene recuts this on
// every pin move (the arm never touches it — the needle is ∇f and not the arm) and engraves the
// face's two lines on canvas every frame from a fresh cut, the C7 ledger-letters precedent.

import { B } from "@/viz/plate/engine/index.js";
import { CAP, grad, type Pt } from "./model";
import { toSheet } from "./sheet";

/** The box is 112 px wide because the face's worst lines fit it: "-0.00 E · -0.00 N" measures
 *  100.61 px of raw advance at size 12 and "steepness 11.99" 92.3 — every reachable string is
 *  shorter (coordinates are at most "-2.20"/"2.20" east-north, steepness under 12). The width is
 *  also load-bearing across modules: the arm's tip label stands LABEL_R = 130 px from the pin
 *  (draw-arm.ts), and at HW = 56 every legal label position clears the box by a measured 3.51 px
 *  worst case; at HW = 60 that collapses to 1.24 px and was rejected by the sweep. */
const HW = 56;
/** The box's skirt: BOX_TOP above the pin, BOX_BOTTOM below. The extra 84 px below carries the
 *  face's two baselines at +52 and +74 (size-12 roman, descender ≈ 2 → +76 inside 84). */
const BOX_TOP = 48, BOX_BOTTOM = 84;
/** The rose stands at RING_R with cardinal ticks reaching TICK_REACH — six pixels of tick. */
const RING_R = 32, TICK_REACH = 38;
/** The needle's half-length is min(m, CAP)·13: at the cap it is 52 px long overall, its head at
 *  r 26 — six pixels inside the rose's ring at 32, so the needle never crosses it. */
const NEEDLE_PX_PER_STEEP = 13;
/** Flat ground has no uphill to point at — C8's FLAT (draw-witness.ts), module-private there and
 *  mirrored here with this comment, as C8 mirrored CONTOUR_W from draw-map.ts. */
const FLAT = 1e-9;

export interface InstrumentCut {
  /** The steepness |∇f| at p — what the face's second line reads. */
  m: number;
  /** The pin itself on the sheet — box, rose and needle all stand on it. */
  center: [number, number];
  /** The compass box clockwise from its top-left corner: TL, TR, BR, BL — one closed outline. */
  box: [[number, number], [number, number], [number, number], [number, number]];
  /** Four cardinal ticks, each from the ring outward: E, S, W, N on the sheet (y runs down). */
  ticks: [[number, number], [number, number]][];
  /** The needle tail→head through the pin's centre, or null where m < FLAT — a dot stands there. */
  needle: [[number, number], [number, number]] | null;
  /** The face's two lines and their baselines, size 12, centred on the pin's x: coordinates,
   *  then steepness. Track is 0 — engraveText adds track·size per character (plate.js:93), and
   *  0.06 would push the worst coords line to ≈ 112.1 px, past the box. */
  face: { coords: string; steepness: string; baselineYs: [number, number] };
}

/** One instrument's geometry for a pin at p. All doubles; the box corners and baselines are the
 *  pin's sheet position offset by exact integers. */
export function instrumentCut(p: Pt): InstrumentCut {
  const g = grad(p.x, p.y);
  const m = Math.hypot(g[0], g[1]);
  const [px, py] = toSheet(p);
  const ticks: [[number, number], [number, number]][] = [];
  ticks.push([[px + RING_R, py], [px + TICK_REACH, py]]);   // E
  ticks.push([[px, py + RING_R], [px, py + TICK_REACH]]);   // S — y runs down
  ticks.push([[px - RING_R, py], [px - TICK_REACH, py]]);   // W
  ticks.push([[px, py - RING_R], [px, py - TICK_REACH]]);   // N
  let needle: InstrumentCut["needle"] = null;
  if (m >= FLAT) {
    // The screen direction of ∇f: the math direction with y flipped for the sheet.
    const ux = g[0] / m, uy = -g[1] / m;
    const h = Math.min(m, CAP) * NEEDLE_PX_PER_STEEP;
    needle = [[px - h * ux, py - h * uy], [px + h * ux, py + h * uy]];
  }
  return {
    m,
    center: [px, py],
    box: [[px - HW, py - BOX_TOP], [px + HW, py - BOX_TOP], [px + HW, py + BOX_BOTTOM], [px - HW, py + BOX_BOTTOM]],
    ticks,
    needle,
    face: {
      coords: `${p.x.toFixed(2)} E · ${p.y.toFixed(2)} N`,
      steepness: `steepness ${m.toFixed(2)}`,
      baselineYs: [py + 52, py + 74],
    },
  };
}

/** The whole instrument into one ink — seven strokes in the order the eye reads them: the box, the
 *  rose, four cardinal ticks, and the needle (or a dot where the ground is flat). All in the
 *  default group "main". Weights cite the house precedents: the box and rose are closed outlines
 *  with run: 0 so the run-pinch (burin.js:347) leaves no gap where the burin would lift — one
 *  continuous cut each, light-side swell kept as the house character; ticks at 0.8 swell:false
 *  are C7's tick weight verbatim; the needle at 2.0 with default taper is C8's needle line
 *  verbatim; the flat-ground dot at r 3 is C7's pivot dot. */
export function drawInstrument(ink: B.Ink, p: Pt): void {
  const c = instrumentCut(p);
  const [cx, cy] = c.center;
  B.outline(ink, c.box, { closed: true, w: 1.3, run: 0 });
  B.outline(ink, B.ellipsePts(cx, cy, RING_R, RING_R), { closed: true, w: 1.0, run: 0 });
  for (const t of c.ticks) B.stroke(ink, t, 0.8, { swell: false });
  if (c.needle) B.stroke(ink, c.needle, 2.0);
  else ink.dot(cx, cy, 3);
}
```

### `draw-arm.ts`, in full

```ts
// draw-arm.ts — the sighting arm: a rule the reader swings round the pin, with the signed climb
// along it engraved at the tip. Pure: maths in, strokes into a B.Ink; no canvas, no DOM, no
// clock. The scene recuts this on every arm swing and every pin move (the pin carries the arm's
// centre) and engraves the tip's figure on canvas every frame from a fresh cut.

import { B } from "@/viz/plate/engine/index.js";
import { climb, type Pt } from "./model";
import { toSheet } from "./sheet";

/** The rule reaches RULE_R px — the dial's own interaction radius (dial.js position()), so the
 *  drawn arm and the ring the hand grabs are the same length. */
const RULE_R = 90;
/** The tip's figure stands LABEL_R px from the pin along the arm. Proof of the box clearance:
 *  every letter point is then at least 130 − hypot(24.05, 13) = 102.6 px from the pin, and every
 *  box point is at most hypot(56, 84) = 100.96 px — radially disjoint; the sweep measured the
 *  worst legal gap at 3.51 px (and rejected HW = 60, whose gap is 1.24 px). */
const LABEL_R = 130;
/** Engravings keep MARGIN px inside the map rect. The map has no drawn frame — the margin guards
 *  the region, not ink: a figure may not hang off the hill country's sheet. */
const MARGIN = 2;
/** A rule clipped shorter than MIN_RULE px is skipped — a stub reads as a speck, not a line. */
const MIN_RULE = 2;
/** The label's box at size 16: half-width TW from the widest reachable figure "+11.98" (48.1 px
 *  of raw advance — every reachable label is ≤ 6 characters, and |climb| ≤ |∇f| < 12), with
 *  TTOP/TBOT measured from the baseline. Track is 0: engraveText adds track·size per character
 *  (plate.js:93), and 0.06 would push the half-width past TW and break the clearance proof. */
const TW = 24.05, TTOP = 13, TBOT = 2;

type Rect = readonly [number, number, number, number];

export interface ArmCut {
  /** The rule from the pin along the arm, clipped to rect — or null where the clip leaves less
   *  than MIN_RULE px (a boundary pin pointing off the map). Endpoints on the boundary are kept:
   *  a rule lying exactly along a map edge is still a rule. */
  rule: [[number, number], [number, number]] | null;
  /** The tip's signed climb and where its baseline stands — or null where neither side of the pin
   *  has room for the whole figure inside rect with MARGIN to spare. The spoken figure rides
   *  C4's arm voice either way; only the engraving is skipped. No slide fallback exists: the
   *  sweep proved sliding the label elsewhere breaks the box clearance. */
  label: { text: string; x: number; y: number } | null;
}

/** One arm's geometry: the same climb formula C4's arm voice and C7's ledgerCut use — a =
 *  degrees·π/180, math direction [cos a, −sin a] — so the engraved figure, the spoken figure and
 *  the rule can never disagree. On the sheet the direction is [cos a, sin a]: y runs down, so
 *  theta grows clockwise from east, exactly as the dial turns. The quarter-turns stay exact: at
 *  90°, cos π/2 ≈ 6.1e-17, and 3·that rounds below half an ULP of 3 — the figures read +3.00,
 *  not +2.99 (C7's test precedent). */
export function armCut(rect: Rect, p: Pt, thetaDeg: number): ArmCut {
  const [px, py] = toSheet(p);
  const a = (thetaDeg * Math.PI) / 180;
  const sx = Math.cos(a), sy = Math.sin(a); // the sheet direction
  const up = climb(p.x, p.y, [Math.cos(a), -Math.sin(a)]);
  // The signed figure: "+" only when positive — toFixed's ASCII minus is the house convention
  // (C5's "-4" benchmark). Track-free at size 16, w500, on canvas.
  const text = `${up >= 0 ? "+" : ""}${up.toFixed(2)}`;
  // The rule: RULE_R px along (sx, sy), clipped to rect. The pin's bounds are the map's own sheet
  // rect, so only the exit end can leave — one slab test per axis; a negative t means the arm
  // points off the map from a boundary pin and there is nothing to draw.
  const dx = RULE_R * sx, dy = RULE_R * sy;
  let t = 1;
  if (dx > 0) t = Math.min(t, (rect[2] - px) / dx);
  else if (dx < 0) t = Math.min(t, (rect[0] - px) / dx);
  if (dy > 0) t = Math.min(t, (rect[3] - py) / dy);
  else if (dy < 0) t = Math.min(t, (rect[1] - py) / dy);
  const rule: ArmCut["rule"] = RULE_R * t >= MIN_RULE ? [[px, py], [px + dx * t, py + dy * t]] : null;
  // The tip's figure: the tip side first, then the fall side. Legal means the whole box —
  // anchor ± (TW, −TTOP/+TBOT) — sits inside rect with MARGIN to spare. Neither legal → no
  // engraving; C4's arm voice and C7's chalk ledger already carry the figure.
  const fits = (x: number, y: number) =>
    x - TW >= rect[0] + MARGIN && x + TW <= rect[2] - MARGIN &&
    y - TTOP >= rect[1] + MARGIN && y + TBOT <= rect[3] - MARGIN;
  let label: ArmCut["label"] = null;
  const tx = px + LABEL_R * sx, ty = py + LABEL_R * sy;
  if (fits(tx, ty)) label = { text, x: tx, y: ty };
  else if (fits(px - LABEL_R * sx, py - LABEL_R * sy)) label = { text, x: px - LABEL_R * sx, y: py - LABEL_R * sy };
  return { rule, label };
}

/** The arm into one ink — the rule alone, at 1.2 with swell:false: C7's staff weight (0.9) is the
 *  construction-line precedent, raised because the arm is the interactive drawing. The tip's
 *  figure is engraved on canvas every frame from a fresh cut, never part of this ink — and the
 *  instrument draws after the arm (Scene's draw order), so its box overdraws any rule graze at
 *  the pin, Ink being stroke-only. */
export function drawArm(ink: B.Ink, cut: ArmCut): void {
  if (cut.rule) B.stroke(ink, cut.rule, 1.2, { swell: false });
}
```

## The scene — five exact changes to C8's `Scene.tsx`, nothing else touched

**1.** The imports gain the two new modules — one pair of lines between `./model` and
`./draw-ledger`, keeping C8's draw-module run alphabetical (arm → instrument → ledger → map →
strips → witness):

```tsx
import { REACH, START, checkMet, type Seen } from "./checks";
import { WINDOW, climb, contourLevels, f, grad, type Pt } from "./model";
import { armCut, drawArm } from "./draw-arm";
import { drawInstrument, instrumentCut } from "./draw-instrument";
import { drawLedger, ledgerCut } from "./draw-ledger";
import { CONTOUR_STEP, drawBenchmarks, drawContours, drawHachures, PIT, SUMMIT } from "./draw-map";
import { drawStrips } from "./draw-strips";
import { drawWitness } from "./draw-witness";
import { SHEET, fromSheet, toSheet } from "./sheet";
import { B, borderInk, engraveText, FONTS, writeScript } from "@/viz/plate/engine/index.js";
```

(Every other name stands as C8 left it. All four new names are used: the draws in the recuts
below, the cuts in `draw`'s letters.)

**2.** The two inks and their recuts — inserted directly after C8's witness block (its last line
is the closing `};` of `recutWitness`) and before the watching's comment block. Everything here
precedes its first use: `watchPin` and `watchArm` run these recuts below it. Both read the live
pin and arm values through the closure, exactly as `recutWitness` reads `pin.value`:

```tsx
    // The brass pin's compass and its sighting arm. Only the pin recuts the instrument — the arm
    // swings change nothing there, for the needle is ∇f and not the arm — while the arm recuts on
    // both movers, since a pin move carries its centre. No voice div: C4's two valuetexts already
    // speak the pin's coordinates, steepness and the arm's climb aloud (calculus.md 76).
    let pinInk = new B.Ink();
    const recutInstrument = () => {
      pinInk = new B.Ink();
      drawInstrument(pinInk, fromSheet(pin.value));
      pinInk.build();
    };
    let armInk = new B.Ink();
    const recutArm = () => {
      armInk = new B.Ink();
      drawArm(armInk, armCut(LAYOUT.map, fromSheet(pin.value), arm.value));
      armInk.build();
    };
```

**3.** Two lines into `watchPin`, right after C8's `recutWitness();` — both inks follow the pin:

```tsx
      const p = fromSheet(w);
      recutStrips(p); // the strips are the pin's own cross-sections — every move redraws them
      recutLedger();  // the plumb and the mark ride the pin too — the arm holds its angle
      recutWitness(); // the magnifier centres on the pin — the crossing it stands on comes to glass
      recutInstrument(); // the compass rides the pin — its needle is ∇f, which a move changes
      recutArm();        // the arm's centre rides too; watchArm re-fires with the same values — a harmless double recut, as C7 established
```

**4.** One line into `watchArm`, right after C7's `recutLedger();` and before the flat-ground gate
— the rule and its figure track the swing everywhere, even where nothing visibly moves:

```tsx
    const watchArm = () => {
      recutLedger(); // the mark rides the swing even on flat ground — before the gate below
      recutArm();    // the rule and its tip figure ride the swing everywhere — before the gate
      const p = fromSheet(pin.value);
      const g = grad(p.x, p.y);
      if (Math.hypot(g[0], g[1]) < 1e-9) return; // flat ground: nothing to swing toward
```

**5.** In `draw`, the arm and the instrument join between C5's still country and the running head
— arm first so the box overdraws any rule graze at the pin — with the face's two lines and the
tip's figure engraved from one fresh cut of each module per frame, the C7 ledger-letters
precedent:

```tsx
        ink.draw(ctx, Infinity);
        mapInk.draw(ctx, Infinity); // the hill country stands still — cut once at mount
        armInk.draw(ctx, Infinity);  // recut with every swing and pin move — whole, never grown
        pinInk.draw(ctx, Infinity);  // recut with every pin move — the compass rides the pin
        // The face's two lines on the box and the arm's tip figure: one fresh cut of each per
        // frame — recomputed like C7's ledger letters, never stale against the ink. Both modules
        // prove track 0 (engraveText adds track·size per character; 0.06 breaks both fits).
        const ic = instrumentCut(fromSheet(pin.value));
        engraveText(ctx, ic.face.coords, ic.center[0], ic.face.baselineYs[0], { font: FONTS.roman, size: 12, weight: 500 });
        engraveText(ctx, ic.face.steepness, ic.center[0], ic.face.baselineYs[1], { font: FONTS.roman, size: 12, weight: 500 });
        const ac = armCut(LAYOUT.map, fromSheet(pin.value), arm.value);
        if (ac.label) engraveText(ctx, ac.label.text, ac.label.x, ac.label.y, { font: FONTS.roman, size: 16, weight: 500 });
        engraveText(ctx, "Uphill", LAYOUT.head[0], LAYOUT.head[1], { font: FONTS.roman, size: 30, track: 0.14 });
```

Behaviour checklist:

- **Refit (window resize):** everything above is world units — both inks are rebuilt on every
  recut from `toSheet` coordinates the sheet's own fit carries, so an orientation flip leaves the
  compass and arm untouched, like the map, strips, ledger and witness. C4's caption arithmetic is
  untouched.
- **Focus leaving mid-gesture:** no gesture is added — the scene's controls remain C4's pin and
  arm. A cut is rebuilt when a value arrives, so a gesture abandoned mid-flight leaves the last
  completed instrument standing; nothing stays held or running.
- **Redraws (`sheet.invalidate()`):** none new from the scene — a pin or arm key-press already
  asks for one inside the control (point.js's `setTarget` emits and invalidates) and the spring's
  frame loop re-emits while it moves, so `watchPin` — and with it both recuts — hears every
  position, and `watchArm` hears every swing before its flat-ground gate: on flat ground C7's mark
  stands still but the rule and its figure stay true.
- The scene never reads `host.pull`, so the stage carries no ruler — unchanged from C4.
- **The south-pin overhang — accepted, priced.** The pin may rest exactly on the map's south edge
  (sheet y 860), where the box's skirt reaches y 944 — into the strips' band at 885–990
  (calculus.md 54–58). Nothing is buried: the map carries no ink of its own at its edge, the
  strips draw after this slot and stay whole over the box's skirt, and only the engraved face
  letters at such a pin (baselines ≈ 912/934) can be crossed by later strip strokes. That is
  inherent to a compass riding a pin the design lets reach the map's edge; clamping the pin would
  rewrite C4's frozen bounds, which this card does not touch.

C4's five tests, C6's two and C7's guard stay green untouched: no new slider, no new overlay
node, the report keeps its `{ met, notes: [] }` shape, and nothing here moves the pin or the arm.
`Scene.test.tsx` gains no test — C9 adds no node and no control, and C7's guard already pins that
the overlay carries exactly C4's live region and C6's strips div. The instruments' own shapes are
pinned by the two test files below; their composition on the sheet — the box against the strips at
a south pin, the tip figure against the contours — is Part D's eye.

## Tests (copy exactly)

Two test files, no jsdom pragma in either: both cut functions are pure maths and `count()`/
`groups()` read the ink store without building it, so the suites run in the default node
environment exactly as C6's, C7's and C8's do. Every literal below is the double the card's own
code produces — computed by replicating the cut functions verbatim, not by hand — and every
number traces to a design point where the arithmetic is exact or near-exact.

### `draw-instrument.test.ts`

```ts
// draw-instrument.test.ts — the brass pin's compass geometry, pinned against the frozen sheet and
// the model itself: the box stands 56 px each side of the pin with its face baselines below, the
// needle runs at min(|∇f|, CAP)·13 with the cap firing exactly at the origin, flat ground draws no
// needle, the four cardinal ticks run six pixels each, and the ink carries seven strokes in one
// group. The scene's wiring stays pinned by Scene.test.tsx; the composition on the sheet — the box
// against the contours at a south pin, the face against the strips — is Part D's eye.
import { describe, expect, it } from "vitest";

import { B } from "@/viz/plate/engine/index.js";
import { drawInstrument, instrumentCut } from "./draw-instrument";

describe("the brass pin's compass", () => {
  it("the box stands dead around the pin — the face reads coordinates and steepness", () => {
    const c = instrumentCut({ x: -1, y: -0.8 }); // idx0, the design's first pin
    expect(c.center[0]).toBeCloseTo(435.172414, 6);
    expect(c.center[1]).toBeCloseTo(700.862069, 6);
    const [tl, , br] = c.box;
    expect(tl[0]).toBeCloseTo(379.172414, 6); // centre − 56 east, centre − 48 above
    expect(tl[1]).toBeCloseTo(652.862069, 6);
    expect(br[0]).toBeCloseTo(491.172414, 6); // centre + 56 east, centre + 84 below — the skirt runs deep
    expect(br[1]).toBeCloseTo(784.862069, 6);
    expect(c.face.coords).toBe("-1.00 E · -0.80 N");
    expect(c.face.steepness).toBe("steepness 1.08"); // m = 1.07999…; toFixed(2) hides the noise
    expect(c.face.baselineYs[0]).toBeCloseTo(752.862069, 6);
    expect(c.face.baselineYs[1]).toBeCloseTo(774.862069, 6);
  });

  it("the needle points along ∇f — at idx0 due south, its x exactly the pin's", () => {
    const c = instrumentCut({ x: -1, y: -0.8 }); // ∇f = [0, −1.07999…]: straight down the sheet
    expect(c.m).toBeCloseTo(1.08, 9);
    const [tail, head] = c.needle!;
    // û's components are 0/m and −g₁/m — the same double over its own absolute value, sign-flipped —
    // exactly 0 and 1, so both ends stand on the pin's x as true equalities, not closeness.
    expect(tail[0]).toBe(c.center[0]);
    expect(head[0]).toBe(c.center[0]);
    expect(tail[1]).toBeCloseTo(686.822069, 6); // centre − 14.04 — m·13
    expect(head[1]).toBeCloseTo(714.902069, 6); // centre + 14.04 — the head runs south, downhill in math-y
    expect(Math.hypot(head[0] - tail[0], head[1] - tail[1])).toBeCloseTo(28.08, 9); // 2·14.04 to subtraction noise
  });

  it("at the origin the cap fires — the needle is exactly 52 long, dead on its diagonal", () => {
    const c = instrumentCut({ x: 0, y: 0 }); // ∇f = [3, −3] exact; m = √18 ≈ 4.24 over CAP = 2
    expect(c.face.steepness).toBe("steepness 4.24");
    const h = Math.min(c.m, 2) * 13;
    expect(h).toBe(26); // the cap: min(4.24…, 2)·13 is 2·13 exactly
    const [tail, head] = c.needle!;
    // û's two components are the same division 3/m — the same double — so the head's and tail's
    // offsets from the centre are equal to within the float noise of the centre subtraction.
    expect((head[0] - c.center[0]) - (head[1] - c.center[1])).toBeCloseTo(0, 9);
    expect(Math.hypot(head[0] - tail[0], head[1] - tail[1])).toBeCloseTo(52, 9);
    // The literals: 26/√2 = 18.3847763… each side of the centre (680, 505).
    expect(head[0]).toBeCloseTo(698.384776, 6);
    expect(head[1]).toBeCloseTo(523.384776, 6);
    expect(tail[0]).toBeCloseTo(661.615224, 6);
    expect(tail[1]).toBeCloseTo(486.615224, 6);
  });

  it("flat ground has no needle — the summit and the pit both stand m = 0 exactly", () => {
    for (const p of [{ x: 1, y: -1 }, { x: -1, y: 1 }]) { // ∇f = [−3+3, 3−3] = [0, 0] in exact doubles
      const c = instrumentCut(p);
      expect(c.m).toBe(0);
      expect(c.needle).toBeNull(); // the dot stands where the needle would
      expect(c.face.steepness).toBe("steepness 0.00");
    }
  });

  it("the rose carries four cardinal ticks, six pixels each — E, S, W, N on the sheet", () => {
    const c = instrumentCut({ x: -1, y: -0.8 });
    expect(c.ticks).toHaveLength(4);
    for (const t of c.ticks) {
      expect(Math.hypot(t[1][0] - t[0][0], t[1][1] - t[0][1])).toBeCloseTo(6, 9); // r 32 → r 38
    }
    const [e, s, w, n] = c.ticks;
    expect(e[0][0]).toBeGreaterThan(c.center[0]); // E — right of the pin
    expect(s[0][1]).toBeGreaterThan(c.center[1]); // S — below: y runs down on the sheet
    expect(w[0][0]).toBeLessThan(c.center[0]);    // W — left
    expect(n[0][1]).toBeLessThan(c.center[1]);    // N — above
  });

  it("the ink carries box, rose, four ticks and needle-or-dot — seven strokes, one group", () => {
    const standing = new B.Ink();
    drawInstrument(standing, { x: -1, y: -0.8 });
    expect(standing.groups()).toEqual(["main"]); // the module never switches groups
    expect(standing.count()).toBe(7);            // box 1 + rose 1 + ticks 4 + needle 1
    const flat = new B.Ink();
    drawInstrument(flat, { x: 1, y: -1 });       // the summit — the dot stands where the needle would
    expect(flat.count()).toBe(7);                // box 1 + rose 1 + ticks 4 + dot 1 (width 6 > minW)
  });
});
```

Why these numbers: at idx0, ∇f = [−3·(−1)² + 3, 3·(−0.8)² − 3] — the x-component is exactly zero
(−3 + 3), but (−0.8)² is not an exact double (≈ 0.6400000000000001), so the y-component is
−1.0799999999999996 and m carries it: `toFixed(2)` hides the noise and the face reads "1.08"
exactly — which is why the strings pin as equalities while the coordinates carry six decimals of
710/2.9's irrational sheet scale. û at idx0 is 0/m = 0 and −g₁/m, the same double over its own
absolute value sign-flipped, so it is exactly [0, 1] and both needle ends stand on the pin's x as
true equalities; the tail and head are the centre ∓ 14.039999999999996, and the full length 28.08
carries only subtraction noise (~7e-14), hence nine decimals. At the origin ∇f = [3, −3] exact and
m = √18 ≈ 4.2426 over CAP = 2, so the cap fires: the half-length is min(m, 2)·13 = 2·13 = exactly
26, û's components are both the division 3/m — the same double, true equality — and the head and
tail sit ±18.3847763… from (680, 505), the literals to six decimals; the full length 52 carries
~6e-14 of subtraction noise, hence nine decimals. The symmetry check is C8's own pattern: both
offsets measured from the centre, equal to within the rounding of subtracting the centre back off.
At the summit (1, −1) and the pit (−1, 1) both gradient components are exact doubles — [−3 + 3,
3 − 3] = [0, 0] — so m is exactly 0 (`toBe`), the flat gate fires with room to spare, and the dot
stands. The ticks' six pixels is (px + 38) − (px + 32), a subtraction of near doubles carrying
~1e-14 noise, hence nine decimals; E, S, W, N is the sheet's own order — y runs down, so S is
below. The ink count is deterministic: one stroke per closed outline (C8's square precedent, and
run: 0 lifts no pinch at burin.js:347), four tick strokes, and the needle or the dot — `ink.dot`
is itself a stroke of width r·2 = 6 (burin.js:174), above minW so it counts; seven strokes at both
pins, group "main" alone because this module never calls `group()`.

### `draw-arm.test.ts`

```ts
// draw-arm.test.ts — the sighting arm's geometry, pinned against C4's frozen map rect and the model
// itself: from an interior pin the rule runs its full 90 px and rides y exactly where sin is zero;
// the tip's figure flips to the fall side when the tip side has no room; a clip under 2 px skips the
// rule while a legal far chord still carries the figure; quarter-turns read exact; and the ink holds
// the rule alone — nothing at all when there is no rule. The scene's wiring stays pinned by
// Scene.test.tsx; the composition on the sheet — the figure against the contours, the rule over the
// box at the pin — is Part D's eye.
import { describe, expect, it } from "vitest";

import { B } from "@/viz/plate/engine/index.js";
import { armCut, drawArm } from "./draw-arm";

const MAP: [number, number, number, number] = [140, 150, 1220, 860]; // C4's frozen LAYOUT.map

describe("the sighting arm", () => {
  it("from idx0 due east the rule runs its full 90 px, dead level, figure at the tip", () => {
    const c = armCut(MAP, { x: -1, y: -0.8 }, 0); // ∇f·[1, 0] = 0 exactly — the pin stands level east
    const [a, b] = c.rule!;
    expect(a[0]).toBeCloseTo(435.172414, 6); // the pin's own sheet x — the rule starts on the pin
    expect(b[0]).toBeCloseTo(525.172414, 6); // pin + 90 — t is 1; nothing clips an interior arm
    expect(a[1]).toBeCloseTo(700.862069, 6);
    expect(b[1]).toBe(a[1]);                 // sin 0 = 0 exactly — dead level, as a true equality
    expect(c.label!.text).toBe("+0.00");
    expect(c.label!.x).toBeCloseTo(565.172414, 6); // pin + 130 along the arm
    expect(c.label!.y).toBeCloseTo(700.862069, 6);
  });

  it("the swing turns rule and figure together — quarter-turns read exact", () => {
    const south = armCut(MAP, { x: -1, y: -0.8 }, 90); // ∇f is due south at idx0: the climb +1.08
    expect(south.label!.text).toBe("+1.08");
    expect(south.rule![1][1]).toBeCloseTo(790.862069, 6); // pin + 90 down the sheet
    expect(south.label!.y).toBeCloseTo(830.862069, 6);    // pin + 130 — the figure rides the tip
    const north = armCut(MAP, { x: -1, y: -0.8 }, -90);
    expect(north.label!.text).toBe("-1.08");
    const west = armCut(MAP, { x: -1, y: -0.8 }, 180); // ∇f due south: the west chord reads level too
    expect(west.label!.text).toBe("+0.00");
    expect(west.rule![1][0]).toBeCloseTo(345.172414, 6); // pin − 90 west — inside, full length
    // At the origin ∇f = [3, −3]: cos π/2 ≈ 6.1e-17, and 3·that rounds back into 3 — the figure never
    // shows the float noise (C7's precedent); due west gives −2.9999…, which still reads "-3.00".
    const o = { x: 0, y: 0 };
    expect(armCut(MAP, o, 0).label!.text).toBe("+3.00");
    const r90 = armCut(MAP, o, 90);
    expect(r90.label!.text).toBe("+3.00");
    expect(r90.rule![1][0]).toBe(680); // 90·cos π/2 rounds back into nothing — the rule is dead true
    expect(r90.rule![1][1]).toBe(595); // 505 + 90, exact in doubles
    expect(armCut(MAP, o, 180).label!.text).toBe("-3.00");
  });

  it("when the tip side has no room the figure flips to the fall side — idx2 due south", () => {
    const c = armCut(MAP, { x: 0, y: -1 }, 90); // rule south to y 839.8; the tip would stand at 879.8
    expect(c.rule![1][1]).toBeCloseTo(839.827586, 6); // full length — the map's edge is past it
    expect(c.label!.x).toBe(680);               // vertical chord: 130·cos π/2 rounds into nothing
    expect(c.label!.y).toBeCloseTo(619.827586, 6); // pin − 130 — the fall side; A₁ is 23.8 px past the limit
    expect(c.label!.text).toBe("+0.00");        // ∇f = [3, 0] points east; the arm asks south — level,
    // up to cos π/2's 1.8e-16, which reads +0.00 rather than −0.00 because the climb stays ≥ 0.
  });

  it("at the edges the rule clips or skips as a stub, and the figure keeps what room it can", () => {
    // South edge (0, −1.45): the pin stands on sheet y = 860 — 505 + 1.45·(710/2.9) rounds to
    // exactly that double. Due east the chord is horizontal: flipping moves x only, and both chords
    // stand at y = 860 where the box's bottom would reach 862 against a limit of 858 — no figure.
    const s0 = armCut(MAP, { x: 0, y: -1.45 }, 0);
    expect(s0.rule![0][1]).toBe(860); // the rule rides the map's south edge exactly — boundary kept
    expect(s0.rule![1][0]).toBe(770); // pin + 90 east — t is 1; the interior carries it
    expect(s0.label).toBeNull();      // both chords spill in y — the engraving is skipped, not slid
    // Due north the arm lifts off the edge and the tip chord has room: figure at [680, 730].
    const sn = armCut(MAP, { x: 0, y: -1.45 }, -90);
    expect(sn.label!.text).toBe("+3.31"); // ∇f·[0, 1] = 3.3075 — the south wall's own steepness
    expect(sn.label!.x).toBe(680);        // vertical chord at the pin's x, exactly
    expect(sn.label!.y).toBe(730);        // 860 − 130, exact in doubles
    // West edge (−2.2, 0): the pin stands 1.379 px inside the left border. Due west the rule clips
    // to 1.379 < MIN_RULE — a stub, skipped — yet the east chord holds the whole box and the figure
    // stands: the number does not depend on whether the rule can be drawn.
    const w0 = armCut(MAP, { x: -2.2, y: 0 }, 0);
    expect(w0.rule![1][0]).toBeCloseTo(231.379310, 6); // pin + 90 east — inside
    expect(w0.label!.text).toBe("-11.52"); // ∇f·[1, 0] = −11.52 — the steepest ground on the plate
    const w180 = armCut(MAP, { x: -2.2, y: 0 }, 180);
    expect(w180.rule).toBeNull();          // the west clip leaves 1.379 px — no rule at all
    expect(w180.label!.text).toBe("+11.52"); // the same ground read from the other side
    expect(w180.label!.x).toBeCloseTo(271.379310, 6); // pin + 130 — the east chord
    // Vertical arms at that pin can never fit: both chords stand at x − TW = 117.3, a further
    // 24.7 px inside the west margin — skipped (the sweep found them illegal at every pin).
    expect(armCut(MAP, { x: -2.2, y: 0 }, 90).label).toBeNull();
    expect(armCut(MAP, { x: -2.2, y: 0 }, -90).label).toBeNull();
    // SW corner (−2.2, −1.45) at −135°: the clip leaves 1.95 px — under MIN_RULE by a hair; the tip
    // chord spills west to x 49.5 and the fall chord south to y 951.9 — no rule, no figure.
    const k = armCut(MAP, { x: -2.2, y: -1.45 }, -135);
    expect(k.rule).toBeNull();
    expect(k.label).toBeNull();
  });

  it("the ink carries the rule alone — and nothing at all when there is no rule", () => {
    const ink = new B.Ink();
    drawArm(ink, armCut(MAP, { x: -1, y: -0.8 }, 0));
    expect(ink.groups()).toEqual(["main"]); // the module never switches groups
    expect(ink.count()).toBe(1);            // the rule only — the figure is engraved on canvas, never inked
    const stub = new B.Ink();
    drawArm(stub, armCut(MAP, { x: -2.2, y: -1.45 }, -135)); // corner pin: no rule, no figure
    expect(stub.count()).toBe(0);
    expect(stub.groups()).toEqual([]);
  });
});
```

Why these numbers: sheet coordinates come from 710/2.9 — irrational in binary — so coordinate
literals carry six decimals, but the structural equalities are true ones and they are what the
clipping actually turns on. At idx0 due east, sin 0 = 0 exactly, so the rule's far end is its start's
y to the bit; and the climb is g₀·1 + g₁·(−0) over n = hypot(1, 0) = 1 — zero exactly, because −3 + 3
kills the x-component before the noise in −1.0799… can enter, reading "+0.00". The west chord at idx0
reads level for a subtler reason: g₀ = 0 exactly kills the east–west term, and what enters is the
southward pull times sin π's 1.2e-16 — +1.3e-16, still "+0.00". The quarter-turns are C7's precedent
made visible: cos π/2 ≈ 6.1e-17, and at the origin 3·that is 1.8e-16 added to 3 — below half an ULP
of 3 (4.4e-16) — so it rounds back into exactly 3; due west gives −2.9999999999999996, whose
`toFixed(2)` still reads "-3.00". At the origin's south rule both endpoints are exact doubles:
90·cos π/2 rounds back into nothing, so x stands at 680 and y at 595 — true equalities. At idx2 the
south chord ends at 839.83 with the map's edge 20 px beyond, so t stays 1 and the full 90 px runs;
only the tip's box is illegal — it would stand at y 879.83, bottom 881.83 against a limit of 858 —
while the fall chord at 619.83 clears every margin with room, its x the pin's 680 exactly because
130·cos π/2 rounds into nothing. At the south edge the pin's own sheet y rounds to exactly 860, so a
due-east rule rides the border as a true equality — a boundary rule is still a rule — while both
label chords stand at y = 860 and spill 4 px past the margin whichever side they take; lifting the
arm north clears it in integers: 860 − 130 = 730. The west pin stands at x = 141.379310…, 1.379 px
inside the border: a due-west rule clips to 1.379 < MIN_RULE and is skipped, yet the east chord holds
the whole box — 271.38 − 24.05 = 247.3 clears the west margin by 105 px — so the figure stands while
the rule does not; vertical arms there fail on both chords (x − TW = 117.3, a further 24.7 px inside),
which is why the sweep found west-edge vertical labels illegal at every pin. At the SW corner the
−135° clip leaves 1.9506 px — under MIN_RULE by a hair — and both chords spill (tip west to x 49.46,
fall south to y 951.92): nothing drawn, nothing spoken wrong — C4's arm voice carries the climb
aloud either way. The ink holds the rule alone at width 1.2, above minW so it counts — one stroke,
group "main"; with no rule `add` is never called and the store stays empty: zero strokes, zero
groups.

## Steps

1. Create `draw-instrument.test.ts` and `draw-arm.test.ts` exactly as above. Run them: the suites
   are red — `./draw-instrument` and `./draw-arm` do not exist yet.
2. Create `draw-instrument.ts` with the source above. Run
   `npx vitest run src/viz/calculus/gradients/draw-instrument.test.ts` until green.
3. Create `draw-arm.ts` with the source above. Run
   `npx vitest run src/viz/calculus/gradients/draw-arm.test.ts` until green.
4. Apply the five scene edits to `Scene.tsx` — the import pair, the two inks and their recuts after
   C8's witness block, `watchPin`'s two lines, `watchArm`'s one line, and the draw slot with its
   arm and pin inks and its three engravings. Run
   `npx vitest run src/viz/calculus/gradients/Scene.test.tsx` — C4's five tests, C6's two and C7's
   guard are still green untouched: no new node, no new control, and the report keeps its shape.
5. Run the folder check below — every suite green.
6. Then write the report.

CHECK: npx vitest run src/viz/calculus/gradients && npx tsc --noEmit -p . && npx eslint src/viz/calculus/gradients

COMMIT: feat(gradients): the brass pin and its compass — a needle that points at steepness, an arm that reads the climb



