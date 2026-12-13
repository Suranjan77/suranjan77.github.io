# Card P90: the lever — the day's heaps, or the heaps and the stray sack too

Owner: qwen. Depends on: P83, P84, P85, P86, P87, P88, P89.

## Goal

Draw the lever at the bottom left: a plate frame trimmed inside the border, a rail running
between two stations, small circles at each station, and a ring-and-dot pick around the chosen
one. The pick lands where the reader points — no spring, no glide — and the flip is what P83's
`watchLever` already counts: the stray sack joins or leaves the day, ten more honest heaps rise
with it, and the floor recuts through P84's keyed bucket before any report leaves. This card
creates `draw-lever.ts` (the pure cuts) and `draw-lever.test.ts`, and makes four exact changes to
`Scene.tsx`. P83's `watchLever` is untouched — the plate's picture rides its own listener beside
it.

## Read

- `docs/lessons/probability.md` lines 409–410 — "Data choice, bottom left: a lever plate
  (240, 980)–(620, 1040), `createChoice`, options *the day's heaps* / *the heaps and the stray
  sack*." The design gives place and behaviour; the machine's look is this card's.
- `docs/lessons/probability.md` lines 417–418 — "work the lever to add or remove the outlier";
  line 419 names the lever last in the Tab order; lines 421–423: the screen reader hears the lever
  as a radiogroup ("which data to weigh"); line 439: step 3's second option "also adds ten honest
  heaps"; line 441 step 4: "Weigh the day's heaps and the stray sack."
- `docs/build/cards/p83-mle-scene-frame.md` — `LAYOUT.lever` [240, 980, 620, 1040] ("the lever
  plate (P90)"); the choice wiring: options at [330, 1010] and [530, 1010], the design's own
  labels, `label: "which data to weigh"`, `init: START.outlier ? "sack" : "heaps"`, `draw: false`
  — "P90 draws the lever plate and the pick". And the contract this card must not touch:
  `watchLever` flips `ctrl.outlier` and calls `feed()`.
- `docs/build/cards/p84-mle-floor-heaps.md` — `feed` recuts first, keyed on `ctrl.outlier`: on the
  sack day ten honest heaps rise at their fixture values and the stray sack stands at x 1490; the
  clean day leaves it waiting off-axis. So the lever's day-flip is already answered by the floor —
  this card draws only which station the reader has chosen.
- `src/viz/plate/controls/choice.js` — the value is the option id; there is no spring (`select`
  sets cur and target at once, so a pick lands where the reader points); `onChange(fn)` adds to a
  Set and fires once per listener at registration with the current id; a press within `grab`
  (40 world units) selects the nearest station — a click mid-rail selects nothing; keys are
  arrows/Home/End on the hidden radiogroup; `draw: false` suppresses the control's own ring.
- Printer `print-mle11.mjs` (run, output recorded below) — every pin: the border hairlines
  [79, 53, 1841, 1027] and the design's bottom 1040 crossing BOTH border lines (outer by 4 px,
  hairline by 13); the trimmed plate's margins 161/927/1221/1; stations and pick ring inside the
  plate at both stations; labels fitting at size 10 under both width estimates (right margin
  ≥ 6 px, gap between them ≥ 71 px) while size 11 overflows by ~2 px; six ink entries whatever the
  choice, deterministic across rebuilds; clearances — axis band 50 px above, caption box 80 px
  right, hairline 161 px left.
- `docs/build/cards/p89-mle-bellows.md` — the draw-tail slot this card appends after
  (`pInk?.draw(ctx, Infinity)`), and the trim-to-one-pixel-inside-the-hairline precedent it and
  P88's map share (P88's right edge 1840 sits one pixel inside hairline 1841).
- `src/viz/plate/engine/burin.js` — `outline` seeds its grain from the seed argument, so rebuilds
  agree by construction; `ellipsePts(cx, cy, rx, ry)` gives the station and pick circles; `dot`
  adds exactly one entry; a 200 px rail survives the default taper of 16 (P84's lesson in
  reverse: the taper must fit the stroke — its 12 px tick needed taper 3).

## Files

- Create: `src/viz/probability/maximum-likelihood/draw-lever.ts`
- Create: `src/viz/probability/maximum-likelihood/draw-lever.test.ts`
- Modify: `src/viz/probability/maximum-likelihood/Scene.tsx` (four exact changes below)

P83's `watchLever` and its registration line are untouched — P90 adds one listener beside them.
The scene never reads `host.pull`. No new dependencies.

## Pinned decisions (all from the printer, none guessed)

1. **The plate trims inside the border.** The design's bottom 1040 crosses BOTH of the plate's
   border lines — outer 1036 by 4 px, hairline 1027 by 13 (printer). The frame becomes
   [240, 980, 620, 1026]: one pixel inside the hairline, the same convention as P88's map trim.
   Margins: left 161, top 927, right 1221, bottom 1. Nothing the design draws at this corner is
   allowed to lie on a border line; the trim is recorded below.
2. **The stations are the wiring's pins.** Two small circles (r 4) at P83's `at` literals —
   (330, 1010) and (530, 1010) — joined by a rail stroke 200 px long. The grab zones cover
   x 290–370 and 490–570; mid-rail (x 430) sits 100 px from either station, so a click there
   selects nothing — P83's nearest-within-grab rule, not this card's doing.
3. **The pick is a ring and a dot on the chosen station.** Ring r 9, dot r 3; because the choice
   lands instantly, the pick appears where the reader pointed — no spring, exactly matching
   `choice.js`'s semantics. Both stations are always drawn; only the pick moves.
4. **Six ink entries whatever the choice.** Plate frame, rail, two station circles, pick ring,
   pick dot — the same six on both days, identical across rebuilds (seeded grain, printer-verified).
   No hatch, no stipple: line work like P87's balance and P88's map.
5. **Labels are engraved, size 10.** The two option labels engraved centred on their stations,
   baseline 994: at ≤ 0.6 em per character both fit inside the plate (right margin ≥ 6 px, gap
   between them ≥ 71 px); glyph tops at 986.5 sit 6.5 px below the plate top, descenders at 996.5
   clear the pick ring's top edge (1001) by 4.5 px. Size 11 fails — under the wider estimate the
   sack label overflows the plate's right edge by ~2 px (printer ruled it out). The size follows
   P88's footnote precedent.
6. **The corner is clear on both days.** Axis band bottom 930 → plate top 980: 50 px (the engraved
   axis labels sit inside the band, baseline 926); caption box left 700 → plate right 620: 80 px;
   every rod and mound stands on or above the band — their x starts at 764 even on the sack day —
   so nothing is drawn at the plate's height anywhere near this corner. The suite pins the module's
   arithmetic and cites its neighbours (rod x is scene-owned — a third copy of `xForMu` would
   drift, as P89 recorded).

## The source — `src/viz/probability/maximum-likelihood/draw-lever.ts` (full file)

```ts
// draw-lever.ts — the data lever at bottom left: a plate frame trimmed inside the border, a rail
// between two stations, small circles at each station, and a ring-and-dot pick around the chosen
// one. Line work like P87's balance and P88's map: six entries whatever the choice, no wash, no
// hatch. The day-flip itself is P83's watchLever and P84's keyed bucket — this file only draws
// where the reader's pick stands.

import { B } from "@/viz/plate/engine/index.js";

/** Frozen picture pins (printer: print-mle11.mjs). `frame` is the design's (240, 980)–(620, 1040)
 *  with the bottom trimmed to 1026 — one pixel inside the border hairline, P88's convention; the
 *  design's 1040 crossed BOTH border lines. `heaps`/`sack` are P83's createChoice wiring pins. */
export const LEVER = {
  frame: [240, 980, 620, 1026] as readonly [number, number, number, number],
  heaps: [330, 1010] as readonly [number, number],
  sack: [530, 1010] as readonly [number, number],
  stationR: 4,     // the small circles at each station
  ringR: 9,        // the pick ring around the chosen station
  dotR: 3,         // the dot inside the ring
  labelY: 994,     // engraved label baseline — the scene engraves (size below)
  labelSize: 10,
};

/** The option labels — mirrors P83's createChoice `label:` strings exactly; the wiring keeps its
 *  options internal, so the picture pins them and the suite pins the literals (P90 deviation). */
export const LEVER_LABELS: Record<string, string> = {
  heaps: "the day's heaps",
  sack: "the heaps and the stray sack",
};

/** The station for a chosen id — throws on an unknown id; the wiring only ever passes the two. */
export function stationFor(id: string): readonly [number, number] {
  if (id === "heaps") return LEVER.heaps;
  if (id === "sack") return LEVER.sack;
  throw new TypeError(`draw-lever: unknown lever "${id}"`);
}

/** The plate at rest — both stations drawn always, the pick standing on the chosen one. Six ink
 *  entries whatever `chosen`: frame, rail, two stations, ring, dot. Deterministic: the engine's
 *  grain is seeded, so rebuilds agree by construction (printer-verified). */
export function drawLever(ink: B.Ink, chosen: string): void {
  const [x0, y0, x1, y1] = LEVER.frame;
  B.outline(ink, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], { w: 1.2 }); // the plate (1 entry)
  B.stroke(ink, [LEVER.heaps, LEVER.sack], 0.8);                        // the rail (1 entry)
  for (const s of [LEVER.heaps, LEVER.sack]) {                          // the stations (2 entries)
    B.outline(ink, B.ellipsePts(s[0], s[1], LEVER.stationR, LEVER.stationR), { w: 0.9 });
  }
  const [px, py] = stationFor(chosen);
  B.outline(ink, B.ellipsePts(px, py, LEVER.ringR, LEVER.ringR), { w: 1.4 }); // the pick ring (1)
  ink.dot(px, py, LEVER.dotR);                                                 // ... and its dot (1)
}
```

## The scene — four exact changes to P89's `Scene.tsx` (as it stands after P89), nothing else touched

(`lever`, `LAYOUT`, `B`, `engraveText` and `FONTS` are already in the scene from P83/P84.
P83's `watchLever` and its registration line are untouched — this card adds one listener beside
them.)

**1.** The lever joins the imports, immediately after P89's draw-bellows import:

```tsx
import { drawLever, LEVER, LEVER_LABELS } from "./draw-lever";
```

**2.** The plate's listener — inserted immediately after `watchLever`'s closing `};`, before the
Tab-order comment:

```tsx
    // The lever's picture — plate, rail, stations and the pick, keyed on the chosen id. A pick
    // lands instantly (choice.js has no spring), so this rebuilds only when the reader changes the
    // day — never per frame — and the day-flip itself rides watchLever above, whose feed() recuts
    // the yard first (P84). onChange fires once at registration with the initial id, so the plate
    // exists before the first draw. This listener adds no report and no step.
    let lInk: B.Ink | null = null;
    let leverKey: string | null = null;
    const watchLeverInk = (id: string) => {
      if (id === leverKey) return;
      leverKey = id;
      lInk = new B.Ink();
      drawLever(lInk, id);
      lInk.build();
    };

```

**3.** The registration — one line added immediately after P83's lever registration (the Set runs
both; `watchLever` is registered first, so the day-flip and the yard's recut land before the plate
redraws in the same frame):

```tsx
    host.controls.add(lever); lever.onChange(watchLever);
    lever.onChange(watchLeverInk); // the plate's picture rides its own listener — watchLever untouched
```

**4.** `draw` gains the lever's lettering and plate — after P89's pump line, at the draw tail's end:

```tsx
        pInk?.draw(ctx, Infinity); // the pump stands in its clearing — no rod, rack or map reaches it
        engraveText(ctx, LEVER_LABELS.heaps, LEVER.heaps[0], LEVER.labelY, { font: FONTS.roman, size: LEVER.labelSize });
        engraveText(ctx, LEVER_LABELS.sack, LEVER.sack[0], LEVER.labelY, { font: FONTS.roman, size: LEVER.labelSize });
        lInk?.draw(ctx, Infinity); // the plate stands in its empty corner — axis 50 px above, caption 80 px right
```

(The plate overlaps nothing — the axis band ends 50 px above it, the caption box starts 80 px right,
the border hairline stays 1 px below and 161 px left, and every rod or mound stands above the band
far to the right — so the draw order is free; this slot keeps each picture's draw line beside its
region in reading order. The engraving lines precede the ink for the same reason P88's footnote
and bucket do: lettering first, then the cut.)

## Tests (copy exactly)

Create `draw-lever.test.ts` — no jsdom pragma: the module is pure (`outline`/`stroke`/`dot` are
maths; nothing calls `build()`), so it runs in the default node environment. The containment pins
are the printer's arithmetic; the border and rod facts are cited, not recomputed — the border
rectangle is P83's LAYOUT and the rods' x is scene-owned over the fixtures P80 pins, and no picture
card owns either.

```ts
// draw-lever.test.ts — the lever plate's geometry and pick rule, pinned against the printer and
// P83's wiring: the trimmed plate inside the border hairlines, stations and pick inside the
// plate, engraved labels clear of the pick ring, six ink entries whatever the choice.
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { LEVER, LEVER_LABELS, drawLever, stationFor } from "./draw-lever";

describe("the lever", () => {
  it("sits where P83 wired the lever — plate [240, 980, 620, 1026], stations [330, 1010] and [530, 1010]", () => {
    expect(LEVER.frame).toEqual([240, 980, 620, 1026]);
    expect(LEVER.heaps).toEqual([330, 1010]);
    expect(LEVER.sack).toEqual([530, 1010]);
    expect(LEVER_LABELS.heaps).toBe("the day's heaps");
    expect(LEVER_LABELS.sack).toBe("the heaps and the stray sack");
  });

  it("the trimmed plate lives inside the border hairlines", () => {
    // P83's LAYOUT.border [70, 44, 1850, 1036] with borderInk's default gap of 9 gives the
    // hairline [79, 53, 1841, 1027] (printer). The design's bottom 1040 crossed BOTH border
    // lines; 1026 sits one pixel inside the hairline — P88's map trim convention.
    const [x0, y0, x1, y1] = LEVER.frame;
    expect(x0 - 79).toBe(161);
    expect(y0 - 53).toBe(927);
    expect(1841 - x1).toBe(1221);
    expect(1027 - y1).toBe(1);
  });

  it("stations, pick and labels stay inside the plate", () => {
    const bottom = LEVER.frame[3]; // 1026
    for (const s of [LEVER.heaps, LEVER.sack]) {
      expect(s[1] - LEVER.stationR).toBe(1006);           // station circles: inside
      expect(s[1] + LEVER.stationR).toBe(1014);
      expect(s[1] - LEVER.ringR).toBe(1001);              // pick ring: inside
      expect(s[1] + LEVER.ringR).toBeLessThan(bottom);    // 1019 < 1026
    }
    // Engraved labels (printer's heuristics: cap height ~0.75 em, descender ~0.25 em) — glyph
    // tops below the plate top edge, descenders clear of the pick ring's top edge.
    expect(LEVER.labelY - 0.75 * LEVER.labelSize).toBeGreaterThan(980);  // 986.5 > 980
    expect(LEVER.labelY + 0.25 * LEVER.labelSize).toBeLessThan(1001);    // 996.5 < 1001
  });

  it("six ink entries whatever the choice — deterministic rebuilds", () => {
    const count = (id: string) => {
      const ink = new B.Ink();
      drawLever(ink, id);
      return ink.count();
    };
    expect(count("heaps")).toBe(6); // plate, rail, two stations, pick ring, pick dot
    expect(count("sack")).toBe(6);  // the same six on the other station
    const a = new B.Ink(), b = new B.Ink();
    drawLever(a, "sack");
    drawLever(b, "sack");
    expect(b.count()).toBe(a.count()); // no RNG: rebuilds agree by construction
  });

  it("an unknown id throws — the wiring only ever passes the two", () => {
    expect(() => stationFor("carriage")).toThrow(TypeError);
  });
});
```

## Why these numbers

- **Trim 1040 → 1026.** The design's bottom crosses the outer border line by 4 px and the hairline
  by 13 (printer) — a plate lying on the frame lines can't read as sitting inside the frame. One
  pixel inside the hairline gives margins 161 / 927 / 1221 / 1, all positive (printer), and is
  exactly P88's map convention, so both trimmed figures in the plate share one rule.
- **The stations are the wiring's pins; the rail is 200 px.** The grab zones cover x 290–370 and
  490–570, so every drawn station carries a hit region around it; mid-rail (x 430) sits 100 px from
  either station, and a click there selects nothing — P83's nearest-within-grab rule, which the
  picture never over-promises. The rail survives the default taper of 16 at its length: the taper
  fits the stroke, the inverse of P84's 12 px-tick lesson.
- **Labels size 10, baseline 994.** At both width estimates (0.5 and 0.6 em per character) both
  labels fit inside the plate — right margin ≥ 6 px, gap between them ≥ 71 px; glyph tops 986.5 sit
  6.5 px below the plate top and descenders 996.5 clear the pick ring's top (1001) by 4.5 px
  (printer). Size 11 overflows by ~2 px under the wider estimate — ruled out; size 10 follows P88's
  footnote precedent.
- **Six entries, whatever the day.** Frame, rail, two stations, ring, dot — counted equal on both
  days and across rebuilds (printer's determinism check); the seeded grain makes the ink a pure
  function of the choice, so no redraw ever shimmers.
- **The pick is instant, matching the control.** `choice.js` has no spring: `select` sets cur and
  target at once, so ring-and-dot appears exactly where the reader pointed — the picture never lags
  a keypress. One flip is one six-entry rebuild; there is no per-frame work at all.
- **The corner is clear.** Axis band bottom 930 → plate top 980 (50 px); caption left 700 → plate
  right 620 (80 px); rods and mounds stand on or above the band with their x starting at 764 even
  on the sack day — nothing sits at the plate's height near this corner on either day (printer, with
  P84's bucket and P89's rod spans as the cited facts).

## Deviations from the design (recorded)

- The design gives place and behaviour only — "a lever plate (240, 980)–(620, 1040),
  `createChoice`, options …" (lines 409–410), "work the lever to add or remove the outlier" (line
  418). The machine's look — frame, rail, station circles, ring-and-dot pick — is this card's
  decision, the same division P89 made. P83's `draw: false` comment ("P90 draws the lever plate and
  the pick") is performed here; nothing else about the scene changes.
- The bottom trims 1040 → 1026: the design coordinate crosses BOTH border lines (printer numbers).
  Recorded rather than silently fixed — the same kind of record as P88's map trim.
- The label and station literals mirror P83's wiring (`label:` strings, `at:` positions): choice.js
  keeps its options internal and exposes no positions, so the picture module pins them
  (`LEVER.heaps`/`sack`, `LEVER_LABELS`). P83's tests pin aria behaviour, not these literals —
  recorded; a future wiring change forces a conscious update here, the suite pinning the same
  literals in the meantime.
- No numeric lettering on the plate. "which data to weigh" is the overlay's label (P83); the
  engraved words are only the two option labels. The pick ring is the message — compare P89, where
  the value text lives in the wiring.

## Steps

1. Create `draw-lever.test.ts` exactly as above. Run it: the suite is red — `./draw-lever` does
   not exist yet.
2. Create `draw-lever.ts` with the source above. Run
   `npx vitest run src/viz/probability/maximum-likelihood/draw-lever.test.ts` until green.
3. Apply the four scene edits to `Scene.tsx`. Run
   `npx vitest run src/viz/probability/maximum-likelihood/Scene.test.tsx` — P83's four tests are
   still green untouched: no DOM surface changed (the choice's proxy is unchanged), and the plate
   listener runs inside registration, firing once with the initial id and building before the first
   draw, as P87/P88/P89's recuts do in the harness.
4. Run the folder check below — every suite green (P80's model, P81's checks, P83's frame, P84's
   floor, P85's rack, P86's stems, P87's scale, P88's map, P89's bellows, P90's lever).
5. Then write the report.

CHECK: npx vitest run src/viz/probability/maximum-likelihood && npx tsc --noEmit -p . && npx eslint src/viz/probability/maximum-likelihood

COMMIT: feat(viz): the lever — the day's heaps, or the heaps and the stray sack too
