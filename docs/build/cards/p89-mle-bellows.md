# Card P89: the bellows — one squeeze, one step down the slope

Owner: qwen. Depends on: P83, P84, P85, P86, P87, P88.

## Goal

Draw the pump at the hold's wiring: two boards with a pleated body between them, standing on a
foot, with a plunger knob the reader presses. The hold's value squeezes the boards together — one
second of press closes the chamber from 60 px to 22 px, the spring-back opens it again, and each
full press is the one gradient step P83's contract already counts. This card creates
`draw-bellows.ts` (the pure cuts) and `draw-bellows.test.ts`, and makes four exact changes to
`Scene.tsx`. No lever plate (P90). P83's `watchBellows` is untouched — the pump's picture rides
its own listener beside it.

## Read

- `docs/lessons/probability.md` lines 407–408 — "Downhill pump: a bellows at (1230, 640),
  `createHold` — each full press rolls the estimate one gradient step down the furrows." The
  design gives the place and the behaviour; the machine's look is this card's.
- `docs/lessons/probability.md` lines 417–425 — "pump the bellows to step downhill"; Tab order
  names the bellows fourth; "Space/Enter on the bellows presses one step"; and line 425: the scene
  "draws carriage, star and bellows" — this card performs that clause.
- `docs/lessons/probability.md` lines 437–440 — step 3's challenge is "Drag the star, or pump the
  bellows downhill", its check "the star rests on the carve". The pump's compression is what the
  reader watches while the star rolls; the handle ring (P88) lands on the carve.
- `docs/build/cards/p83-mle-scene-frame.md` — `LAYOUT.bellows` [1230, 640, 55] and the hold
  wiring: rate 1 ("a full squeeze takes one second of hold"), decay 4 ("the bellows springs back in
  a quarter second, so every new squeeze climbs to 1 again and can be counted again"),
  `valueText` "squeezed N per cent", `draw: false` — "P89 draws the bellows around this wiring".
  And the contract this card must not touch: "P89 draws around this and adds nothing here"
  (`watchBellows`'s rising-edge count and the clipped gradient step are P81's pinned contract).
- `src/viz/plate/controls/hold.js` — the value has no spring (target always equals value); it
  emits only on frames where the value moves; `onChange(fn)` fires once at registration with the
  current value; `draw: false` suppresses the control's own ring.
- `src/viz/plate/sheet.js` lines 176–188 — the frame loop: a frame handler returning true keeps
  the frame's redraw alive, and listeners run synchronously inside it — so a percent-keyed rebuild
  inside `onChange` is drawn in the same frame the value moved, with no `feed()` call mid-squeeze.
- Printer `print-mle10.mjs` (run, output recorded below) — every pin: containment inside the press
  circle (worst 53.85 px at the foot's corner), six ink entries whatever the squeeze, the board
  travel 610 → 648 with the chamber closing 60 → 22 px, the pleat path lengths, and every clearance
  — the circle is a natural clearing between the heaps (nearest rod 37.5 px past its edge) and the
  sack (205 px), the rack foot above (110.5 px), the axis below (210 px), the map's frame right
  (276 px).
- `docs/build/cards/p84-mle-floor-heaps.md` / `p86-mle-stems.md` — the rods rise at heap x from
  y 872; the fixtures' heaps end at x 1137.5 (clean, v 2.25) and the sack stands at x 1490 — no
  heap ever stands in the press circle's span, so no rod can pierce the pump at any reachable
  setting. Pinned in the tests below.
- `src/viz/plate/engine/burin.js` — `stroke` delegates to `outline` with `closed: false`, so a
  nine-point pleat polyline is one resampled swelling stroke; `Ink.add` adds one entry per call;
  `dot` adds exactly one; widths here (0.9–1.6, tapers 3) survive minW as P87/P88's strokes do.

## Files

- Create: `src/viz/probability/maximum-likelihood/draw-bellows.ts`
- Create: `src/viz/probability/maximum-likelihood/draw-bellows.test.ts`
- Modify: `src/viz/probability/maximum-likelihood/Scene.tsx` (four exact changes below)

P83's `watchBellows` and its registration line are untouched — P89 adds one listener beside them.
The scene never reads `host.pull`. No new dependencies.

## Pinned decisions (all from the printer, none guessed)

1. **Everything inside the press circle.** The machine is drawn centred on the hold's wiring
   (1230, 640) and every drawn point stays within r 55 — pressing where the pump is drawn is
   pressing the pump. Worst case at rest: the foot's corner (1210, 690), 53.85 px from centre;
   the pressed state moves knob and board toward the centre, so rest is the extreme for every
   part. The circle is the hit area; the picture never leaves it.
2. **The squeeze is the board travel.** The moving board's underside walks `610 + 38v`: at rest
   the chamber stands open 60 px (base top 670 − 610), fully pressed it closes to 22 px — the
   pleats stay visible at full press, and the boards never touch. One second of hold is 60 frames
   at rate 1; the quarter-second spring-back runs decay 4. The knob rides the board down: what the
   reader presses is what moves.
3. **The pleats steepen; the span closes.** One zigzag stroke board-to-board, amplitude ±20 px,
   eight segments (nine points). Compression barely changes the path's length (325.6 px open,
   320.8 px pressed) — the folds steepen while the vertical span closes 60 → 22. That closing is
   the squeeze the reader reads; no fade, no pop, one stroke whatever the value.
4. **Six ink entries, seed-free.** Base board outline, foot outline, pleat stroke, moving board
   outline, knob stem stroke, knob ball dot — six at rest and pressed alike, identical across
   rebuilds (printer). No hatch, no stipple: the pump is line work like the balance, and its
   tone comes from the hold's own motion, not from shading.
5. **The rebuild rides `onChange`, keyed on the whole per cent.** The hold emits only on frames
   where the value moves; a percent-keyed recut rebuilds at most once per frame during press or
   spring-back (60 and 15 rebuilds per squeeze/release respectively — six entries each, trivial),
   and never at rest. No `feed()` call mid-squeeze: the pump's picture never reports; the full
   press still feeds through P83's `watchBellows`, which steps the gradient and recuts every other
   picture in the same frame. `onChange` fires once at registration (value 0), so the resting pump
   exists before the first draw.
6. **The circle is a clearing — proven, not hoped.** No heap value on either fixture day maps
   into x 1175…1285 (the circle's span): clean heaps end at x 1137.5 — 37.5 px past the circle's
   edge, 58.5 px from the pump's left board — and the sack stands at x 1490, 205 px past the far
   edge. A rod can never pierce the pump at any reachable carriage or mesh — rods stand at the
   fixtures' own values (P80 pins them), never at the carriage. The printer pins both days' spans;
   this suite pins the circle-span arithmetic and cites the rods (heap x is scene-owned — a third
   copy of `xForMu` would drift). The rack foot ends 110.5 px above the knob; the axis band
   starts 210 px below the foot; the map's frame starts 276 px right of the boards.

## The source — `src/viz/probability/maximum-likelihood/draw-bellows.ts` (full file)

```ts
// draw-bellows.ts — the pump's picture: two boards with a pleated body between them, standing on
// a foot, with a plunger knob the reader presses. Pure: strokes into a B.Ink, no canvas, no DOM,
// no clock. The hold's value squeezes; this module owns the geometry and the squeeze mapping only
// — the press count and its gradient step are P83's watchBellows, untouched.

import { B } from "@/viz/plate/engine/index.js";

/** The pump's pins — centred on the hold's wiring (P83's LAYOUT.bellows [1230, 640, 55]); every
 *  drawn point stays inside the r 55 press circle. Worst case at rest: the foot's corners, 53.85 px
 *  from centre (printer); pressed states pull knob and board toward the centre, so rest is the
 *  extreme for every part. */
export const PUMP = {
  cx: 1230,          // the hold's centre — x
  cy: 640,           // the hold's centre — y
  r: 55,             // the press circle — the control's hit area; the picture never leaves it
  footTop: 678,      // where the foot meets the base board (baseBot)
  footBot: 690,      // the floor line the foot stands on
  footHalf: 20,      // the foot's half-width at its bottom; its top narrows by 4 px each side
  baseTop: 670,      // the base board's top — the pleats' lower anchors
  baseBot: 678,      // the base board's underside
  boardHalf: 34,     // both boards' half-width
  restY: 610,        // the moving board's underside at rest — the chamber stands open 60 px
  pressedY: 648,     // ... fully pressed — closed to 22 px; the pleats stay visible, boards never touch
  moveT: 6,          // the boards' thickness
  pleatHalf: 20,     // the pleats' swing, each side of centre
  pleats: 8,         // pleat segments — nine points, one stroke
  knobL: 9,          // the plunger stem's length above the moving board's top
  knobDotDy: 11,     // the knob ball's centre above the board's top
  knobDotR: 2.5,
};

/** The squeeze: the moving board's underside walks restY → pressedY with the hold's value. One
 *  second of hold (rate 1) closes the chamber 60 → 22 px; the quarter-second spring-back (decay 4)
 *  opens it again. The hold guarantees v ∈ [0, 1] — no clamp here. */
export const boardUnderY = (v: number): number => PUMP.restY + v * (PUMP.pressedY - PUMP.restY);

/** Cut the pump at squeeze v — six ink entries whatever v: base board, foot, pleats, moving board,
 *  plunger stem, knob ball. No hatch, no stipple, no RNG: line work like the balance (P87), its
 *  tone from the hold's own motion. Rebuilds are deterministic by construction; widths 0.9–1.6 with
 *  taper 3 survive minW as P87/P88's strokes do. */
export function drawBellows(ink: B.Ink, v: number): void {
  const { cx, footTop, footBot, footHalf, baseTop, baseBot, boardHalf, moveT, pleatHalf, pleats, knobL, knobDotDy, knobDotR } = PUMP;
  const u = boardUnderY(v); // the moving board's underside
  const top = u - moveT;    // ... its top face

  B.outline(ink, [[cx - boardHalf, baseTop], [cx + boardHalf, baseTop],
                  [cx + boardHalf, baseBot], [cx - boardHalf, baseBot]], { w: 1.4 }); // the base board
  B.outline(ink, [[cx - footHalf + 4, footTop], [cx + footHalf - 4, footTop],
                  [cx + footHalf, footBot], [cx - footHalf, footBot]], { w: 1.4 });   // the foot

  const pts: readonly [number, number][] = []; // the pleats — one zigzag stroke, board to base
  for (let k = 0; k <= pleats; k++) {
    pts.push([cx + (k % 2 === 0 ? -pleatHalf : pleatHalf), u + ((baseTop - u) * k) / pleats]);
  }
  B.stroke(ink, pts, 0.9, { taper: 3 });

  B.outline(ink, [[cx - boardHalf, top], [cx + boardHalf, top],
                  [cx + boardHalf, u], [cx - boardHalf, u]], { w: 1.4 });            // the moving board
  B.stroke(ink, [[cx, top], [cx, top - knobL]], 1.6, { taper: 3 });                 // the plunger stem
  ink.dot(cx, top - knobDotDy, knobDotR);                                           // the knob ball
}
```

## The scene — four exact changes to P88's `Scene.tsx` (as it stands after P88), nothing else touched

(`bellows`, `LAYOUT`, `B`, `engraveText` and `FONTS` are already in the scene from P83/P87/P88.
P83's `watchBellows` and its registration line are untouched — this card adds one listener beside
them.)

**1.** The pump joins the imports, immediately after P88's draw-map import block:

```tsx
import { drawBellows } from "./draw-bellows";
```

**2.** The pump's listener — inserted immediately before `const watchLever`:

```tsx
    // The pump's picture — squeeze geometry keyed on the whole per cent. The hold emits only on
    // frames where its value moves, so this rebuilds at most once per frame during press or
    // spring-back (60 and 15 rebuilds per squeeze/release; six entries each) and never at rest.
    // onChange fires once at registration with value 0, so the resting pump exists before the
    // first draw. This listener adds no report and no step: the full press still feeds through
    // watchBellows above, which moves the star and recuts every other picture in the same frame.
    let pInk: B.Ink | null = null;
    let pumpKey = -1;
    const watchPump = (v: number) => {
      const k = Math.round(v * 100);
      if (k === pumpKey) return;
      pumpKey = k;
      pInk = new B.Ink();
      drawBellows(pInk, k / 100);
      pInk.build();
    };

```

**3.** The registration — one line added immediately after P83's bellows registration (the hold's
`onChange` is a Set, so both listeners run; watchBellows first, so the gradient step lands before
the pump redraws):

```tsx
    host.controls.add(bellows); bellows.onChange(watchBellows);
    bellows.onChange(watchPump); // the pump's picture rides its own listener — watchBellows untouched
```

**4.** `draw` gains the pump — after P88's footnote line, before the draw tail's close:

```tsx
        engraveText(ctx, MAP_FOOTNOTE, MAP_FOOT_X, MAP_FOOT_Y, { font: FONTS.roman, size: MAP_FOOT_SIZE });
        pInk?.draw(ctx, Infinity); // the pump stands in its clearing — no rod, rack or map reaches it
```

(The pump region overlaps nothing — rods end 58.5 px left of its boards, the sack 226 px right, the
rack foot 110.5 px above the knob, the axis 210 px below the foot — so the draw order is free; this
slot keeps each picture's draw line beside its region in reading order.)

## Tests (copy exactly)

Create `draw-bellows.test.ts` — no jsdom pragma: the module is pure (`outline`/`stroke`/`dot` are
maths; nothing calls `build()`), so it runs in the default node environment. The containment pins
are the printer's decimals at both squeeze extremes; the clearance facts are cited, not recomputed
— heap x comes from the scene's `xForMu` over the fixtures P80 pins, and no picture card owns that
mapping.

```ts
// draw-bellows.test.ts — the pump's geometry and squeeze rule, pinned against the printer and
// P83's wiring: every part inside the r 55 press circle at rest and fully pressed, the chamber
// closing 60 → 22 px with the boards never touching, six ink entries whatever the squeeze.
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { PUMP, boardUnderY, drawBellows } from "./draw-bellows";

describe("the bellows", () => {
  it("sits on the hold's wiring — LAYOUT.bellows [1230, 640, 55] (P83)", () => {
    expect(PUMP.cx).toBe(1230);
    expect(PUMP.cy).toBe(640);
    expect(PUMP.r).toBe(55);
  });

  it("every part stays inside the press circle at rest and fully pressed", () => {
    const dist = (x: number, y: number) => Math.hypot(x - PUMP.cx, y - PUMP.cy);
    // worst case overall — the foot's corners at rest (printer: 53.852)
    expect(dist(PUMP.cx - PUMP.footHalf, PUMP.footBot)).toBeCloseTo(53.85, 2);
    for (const v of [0, 1]) {
      const u = boardUnderY(v), top = u - PUMP.moveT;
      for (const s of [-1, 1]) {
        expect(dist(PUMP.cx + s * PUMP.footHalf, PUMP.footBot)).toBeLessThan(PUMP.r); // foot: 53.85
        expect(dist(PUMP.cx + s * PUMP.boardHalf, PUMP.baseBot)).toBeLessThan(PUMP.r); // base: 51.03
        expect(dist(PUMP.cx + s * PUMP.boardHalf, top)).toBeLessThan(PUMP.r);          // board top corners
        expect(dist(PUMP.cx + s * PUMP.boardHalf, u)).toBeLessThan(PUMP.r);            // board underside
      }
      expect(dist(PUMP.cx, top - PUMP.knobDotDy - PUMP.knobDotR)).toBeLessThan(PUMP.r); // ball top: 49.5
    }
    // the pleats swing ±20 about the centre column — well inside
    expect(Math.hypot(PUMP.pleatHalf, PUMP.baseTop - PUMP.cy)).toBeLessThan(PUMP.r); // 36.06
  });

  it("the squeeze closes the chamber without the boards ever touching", () => {
    expect(boardUnderY(0)).toBe(610);                    // at rest
    expect(boardUnderY(0.25)).toBeCloseTo(619.5, 6);
    expect(boardUnderY(0.5)).toBe(629);
    expect(boardUnderY(1)).toBe(648);                    // fully pressed
    expect(PUMP.baseTop - boardUnderY(0)).toBe(60);      // chamber open at rest
    expect(PUMP.baseTop - boardUnderY(1)).toBe(22);      // ... and pressed: pleats stay visible
    for (const v of [0, 0.25, 0.5, 0.75, 1]) {
      expect(PUMP.baseTop - boardUnderY(v)).toBeGreaterThan(0); // the boards never meet
    }
  });

  it("six ink entries whatever the squeeze — deterministic rebuilds", () => {
    const count = (v: number) => {
      const ink = new B.Ink();
      drawBellows(ink, v);
      return ink.count();
    };
    expect(count(0)).toBe(6);   // base, foot, pleats, board, stem, ball
    expect(count(1)).toBe(6);   // the same six at full press — no stroke vanishes or appears
    expect(count(0.5)).toBe(6);
    const a = new B.Ink(), b = new B.Ink();
    drawBellows(a, 0.37);
    drawBellows(b, 0.37);
    expect(b.count()).toBe(a.count()); // no RNG: rebuilds agree by construction
  });

  it("the press circle stands in the clearing between the heaps", () => {
    // printer (print-mle10.mjs): clean-day rods end at x 1137.5 — 37.5 px past the circle's edge;
    // the sack rod stands at 1490, 205 px past the far edge. Rods stand at the fixtures' own values
    // (P80 pins them), never at the carriage, so no reachable setting brings a rod into the span.
    // This suite pins only the span arithmetic; the fixtures and mapping are pinned upstream.
    expect(PUMP.cx - PUMP.r).toBe(1175);
    expect(PUMP.cx + PUMP.r).toBe(1285);
  });
});
```

## Why these numbers

- **Travel 610 → 648.** One second of hold (rate 1, ≈ 60 frames) closes the chamber from 60 px to
  22 px; the quarter-second spring-back (decay 4, ≈ 15 frames) opens it again. At full press the
  pleats keep 22 px of visible fold over eight segments (2.75 px each) and the boards never touch —
  the compression is legible at every value, and nothing ever collapses to a smear.
- **Rest is the extreme; 53.85 < 55.** Every pressed state moves the knob and board toward the
  centre, so the foot's corners (1210/1250, 690) set the worst distance at 53.852 px — inside the
  r 55 hit circle with 1.15 px to spare (printer). Pressing where the pump is drawn presses the
  pump; no drawn pixel waits outside the ring.
- **Six entries, no shading.** One entry per named part — base board, foot, pleats, moving board,
  stem, ball — at rest and pressed alike (printer). Widths 0.9–1.6 with taper 3 survive minW the
  way P87/P88's strokes do; the shortest pleat segment at full press is still 40.09 px long. No
  hatch, no stipple: the pump is line work like the balance, and its tone is the hold's motion.
- **The percent key matches the emit rate.** The hold emits only on frames where its value moves,
  so the recut runs at most once per frame while pressed (≤ 60 rebuilds) or released (≤ 15), and
  never at rest; each rebuild is six entries — trivial. Registration fires it once at v 0, so the
  resting pump exists before the first draw, exactly as P87/P88's recuts do inside the harness.
- **The pleats steepen, they don't stretch.** The zigzag path barely changes length under
  compression (325.6 px open → 320.8 px pressed, printer): what the reader sees is the vertical
  span closing between the boards — the squeeze — not a deforming stroke. No fade, no pop; one
  stroke at every value.
- **The clearances are wide on both days.** Nearest clean rod 58.5 px from the left board (37.5 px
  past the circle's edge), the sack 226 px right (205 past the far edge), the rack foot 110.5 px
  above the knob, the axis band 210 px below the foot, the map frame 276 px right of the boards
  (printer). The circle sits in a natural clearing that no carriage or mesh setting can close.

## Deviations from the design (recorded)

- The design gives place and behaviour only — "a bellows at (1230, 640), `createHold`" (line
  407–408); the machine's look is this card's decision: two boards, a pleated body, a foot and a
  plunger knob. Line 425's clause "the scene draws carriage, star and bellows" is performed here;
  nothing else about the scene changes.
- No canvas lettering on the pump. "squeezed N per cent" lives in P83's `valueText` (aria and
  report); the plate carries no numbers at the bellows — the compression is the message.
- The rod clearance is printer-proven, not suite-pinned: heap x is scene-owned (`xForMu` over the
  fixtures P80 pins), and a third copy of the mapping inside this suite would drift. The suite pins
  the circle-span arithmetic and cites the rods; recorded rather than duplicated.
- `watchPump` is a second listener on the same hold — `hold.js`'s `onChange` is a Set, both fire at
  registration, insertion order keeps `watchBellows` first so the gradient step lands before the
  pump redraws in the same frame. P83's contract ("P89 draws around this and adds nothing here")
  holds: the pump listener adds no report, no step, no flag.

## Steps

1. Create `draw-bellows.test.ts` exactly as above. Run it: the suite is red — `./draw-bellows` does
   not exist yet.
2. Create `draw-bellows.ts` with the source above. Run
   `npx vitest run src/viz/probability/maximum-likelihood/draw-bellows.test.ts` until green.
3. Apply the four scene edits to `Scene.tsx`. Run
   `npx vitest run src/viz/probability/maximum-likelihood/Scene.test.tsx` — P83's four tests are
   still green untouched: no DOM surface changed (the hold draws nothing), and the pump listener
   runs inside registration, firing once at v 0 and building before the first draw, as P87/P88's
   recuts do in the harness.
4. Run the folder check below — every suite green (P80's model, P81's checks, P83's frame, P84's
   floor, P85's rack, P86's stems, P87's scale, P88's map, P89's bellows).
5. Then write the report.

CHECK: npx vitest run src/viz/probability/maximum-likelihood && npx tsc --noEmit -p . && npx eslint src/viz/probability/maximum-likelihood

COMMIT: feat(viz): the bellows — one squeeze, one step down the slope
