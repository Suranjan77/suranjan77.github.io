# Card P66: the chalk slats — the lesson's moment, in plaster and live numbers

Owner: qwen. Depends on: P65.

## Goal

Cut the three chalk slats on the right wall — *unavoidable* H(p), the KL gap slat between
them, *paid* H(p, q) — with their live numbers beside each board, the perplexity line step
four asks for on the paid slat, and the honesty foot lines below the column. Plus five small
slates leaning against the belief sacks in the gallery, each reading −log₂q. The middle
slat's Wash fill *is* the gap in bits: it opens when the rows disagree and shutters to
nothing when they match. This card creates `draw-slats.ts` (pure cuts and strings) and makes
six exact changes to the Scene. No wheel — p67 adds it.

## Read

- `docs/lessons/probability.md` lines 299–300 — the Moment: "the gap between the two chalk
  slats … and the gap shutters to zero only when the two rows match." Lines 313–318 — each
  q sack's −log₂q engraved on a small slate leaning against it (*1 bit*, *2 bits*, *10 bits*…);
  three plaster slats (1380,160)–(1840,560): *unavoidable* H(p), *paid* H(p, q), and between
  them the KL gap slat shaded with `Wash`, its height the gap in bits; numbers live beside
  each slat. Lines 353–357 — step four: perplexity engraved as 2 to that power on the *paid*
  slat. Lines 359–363 — the honesty foot: log base 2, natural logs only rescale by ln 2,
  "said on the slat's foot, not hidden"; the 0.001 floor keeps every surprise finite.
- `docs/build/cards/p64-entropy-granary-picture.md` — the memoised-recut pattern and the
  `polyPath` helper (this card reuses it for the gap fill); why static Wash items are safe.
- `src/viz/plate/engine/wash.js` — items are immutable once added (each paints its own canvas
  once and caches), so a fill whose *height* changes needs a new item: this card swaps in a
  dedicated `Wash` instance per gap change, memoised. `draw(ctx, Infinity)` paints p = 1 at
  once — no bloom, no fade; the plan's "nothing fades, slides or pops" holds.
- `src/viz/plate/engine/plate.js` lines 80–96 — `engraveText`: align defaults to `'center'`
  (pass `'left'` / `'right'` explicitly), italic and track supported; lettering is canvas,
  never ink.

## Files

- Create: `src/viz/probability/entropy-cross-entropy-kl/draw-slats.ts`
- Create: `src/viz/probability/entropy-cross-entropy-kl/draw-slats.test.ts`
- Modify: `src/viz/probability/entropy-cross-entropy-kl/Scene.tsx` (six exact changes below)

## The pinned design decisions

- **Three boards, even and exact.** The chalk column (1380,160)–(1840,560) holds three
  120-high slats with 12 px gutters and 8 px margins top and bottom: unavoidable
  [1392,168,1828,288], gap [1392,300,1828,420], paid [1392,432,1828,552]. 8+120+12+120+12+
  120+8 = 400 exactly — the column fills its region with no scrap left over.
- **Labels left, live numbers right.** *unavoidable H(p)*, *KL gap*, *paid H(p, q)* engraved
  at x 1406 (align left); the numbers H(p), the gap, and H(p,q) engraved at x 1814 (align
  right), size 24. Under the paid slat's number a third line: `perplexity · 2^…` — step
  four's "engraved as 2 to that power on the *paid* slat", live always; when the truth is
  wheat-full it *is* 1/q(wheat), so the collapse becomes visible arithmetic.
- **The gap fill.** 24 px per bit inside the middle slat, inset 6 px from its frame: capacity
  4.5 bits; above the cap the fill stands at the zone's brim and the number beside the slat
  carries the truth — the design's own rule (illustration is illustration, numbers are the
  content) applied to pigment. A fill under 2 px draws **nothing**: at the opening state the
  gap is ~0.037 bits — the slat starts shut and opens on disagreement; when the rows match
  it shuts again, honestly (the Moment, made arithmetic).
- **A dedicated Wash instance.** Wash items paint once and cache forever; a height-changing
  fill cannot update an item, so each gap change — memoised at two decimals — swaps in a
  fresh `new Wash({ scale: 1 })` with one item, oxide `#a8552e`, alpha 0.5. A held-still
  plate skips the repaint entirely; a shut gap leaves `gapWash` null and draws nothing.
- **Gallery slates lean on level bases.** A 68 × 44 board whose top edge leans 8 px toward
  the sack it rests against; the base edge stays level on the plank (y 316, a hair below the
  sacks' body line 312), so its lettering stays upright — no rotation, no tilted text.
  Centred at XS[i]+96: clear of the next column's belly (XS+126) and inside the gallery's
  right edge (1240).
- **Bits are said plainly.** Whole numbers take their word — "1 bit", "2 bits" (the design's
  own examples); everything else two decimals — "2.32 bits". The model's `surprisal` supplies
  the log base 2, so slates and gates can never disagree about logs. At the floor, 0.996
  reads "0.01 bits" — finite, never "∞".
- **Slats are not step-gated.** Unlike the walls (p65, from step three), the slates and their
  numbers belong to the composition from the start: step one's challenge is to read them, so
  they must already be there.

### `draw-slats.ts`, in full

```ts
// draw-slats.ts — the lesson's moment, in plaster and strings: three chalk slats on the
// right wall carry the live bit counts and the gap's wash fill; five small slates lean
// against the belief sacks, each reading its share's surprise. Pure: strokes into a B.Ink
// and plain strings — no canvas, no DOM, no clock.

import { B } from "@/viz/plate/engine/index.js";
import { surprisal } from "./model";

export type Pt = [number, number];

/** The three boards inside the chalk column (1380,160)–(1840,560): 120 high each, 12 px
 *  gutters, 8 px margins top and bottom — the column fills its region exactly. */
export const SLAT_UNAVOIDABLE: readonly [number, number, number, number] = [1392, 168, 1828, 288];
export const SLAT_GAP: readonly [number, number, number, number] = [1392, 300, 1828, 420];
export const SLAT_PAID: readonly [number, number, number, number] = [1392, 432, 1828, 552];

/** The gap fill: 24 px per bit inside the middle slat, inset 6 px from its frame — capacity
 *  4.5 bits; above the cap the fill stands at the zone's brim and the number beside the
 *  slat carries the truth. A fill under 2 px draws nothing: the gap shutters, honestly. */
export const GAP_PX_PER_BIT = 24;
const GAP_INSET = 6;

/** The oxide colour of the gap's wash — the price of being wrong, in pigment. */
export const GAP_CLOTH = "#a8552e";

/** Bits, said plainly: whole numbers take their word ("1 bit", "2 bits"), the rest two
 *  decimals ("2.32 bits"). The floor keeps every value finite — no slate reads infinity. */
export function formatBits(v: number): string {
  const r = Math.round(v);
  if (Math.abs(v - r) < 0.005) return `${r} ${r === 1 ? "bit" : "bits"}`;
  return `${v.toFixed(2)} bits`;
}

/** What a slate leaning against a sack reads: its share's surprise, through the model's own
 *  log base 2 — picture and gates cannot take different logs. */
export const slateBits = (q: number): string => formatBits(surprisal([q])[0]);

/** One leaning slate: a 68 × 44 board whose top edge leans 8 px toward the sack it rests
 *  against; the base edge stays level on the plank, so its lettering stays upright. */
export function slateQuad(cx: number, baseY: number): Pt[] {
  return [[cx - 34, baseY], [cx + 34, baseY], [cx + 26, baseY - 44], [cx - 42, baseY - 44]];
}

/** The gap fill's rect: from the slat's floor up by the gap in bits, capped at the brim;
 *  null when the gap is shut (a fill under 2 px) — no wash item, no pigment. */
export function gapFill(rect: readonly [number, number, number, number], gap: number): Pt[] | null {
  const yBottom = rect[3] - GAP_INSET;
  const usable = rect[3] - rect[1] - 2 * GAP_INSET;
  const h = Math.min(gap * GAP_PX_PER_BIT, usable);
  if (h < 2) return null;
  return [[rect[0] + GAP_INSET, yBottom - h], [rect[2] - GAP_INSET, yBottom - h],
          [rect[2] - GAP_INSET, yBottom], [rect[0] + GAP_INSET, yBottom]];
}

/** The three plaster boards: hairline frames (run 0 — no pinch) and a sparse tooth. */
export function drawSlatFrames(ink: B.Ink): void {
  const slats = [SLAT_UNAVOIDABLE, SLAT_GAP, SLAT_PAID];
  for (let i = 0; i < slats.length; i++) {
    const s = slats[i];
    const pts: Pt[] = [[s[0], s[1]], [s[2], s[1]], [s[2], s[3]], [s[0], s[3]]];
    B.outline(ink, pts, { w: 1.1, run: 0 });
    B.stipple(ink, [pts], { density: 0.004, r: 0.5, seed: 31 + i });
  }
}

/** The five leaning slates in the gallery: one board per belief sack at its column's right
 *  shoulder, bases level a hair below the sacks' body line (312). */
export function drawGallerySlates(ink: B.Ink, xs: readonly number[], baseY: number): void {
  for (let i = 0; i < xs.length; i++) {
    const pts = slateQuad(xs[i] + 96, baseY);
    B.outline(ink, pts, { w: 1.2 });
    B.stipple(ink, [pts], { density: 0.01, r: 0.5, seed: 41 + i });
  }
}
```

## The scene — six exact changes to the Scene, nothing else touched

**1.** The imports gain the slats and the model's extra reads:

```tsx
import { CROPS, FLOOR, crossEntropy, entropy, kl, perplexity, setProbability } from "./model";
import { BELIEF_SACK, CLOTH, TRUTH_SACK, drawFloor, drawGallery, drawGrain, polyPath, sackBody, sackMouth } from "./draw-granary";
import { drawWalls } from "./draw-walls";
import { GAP_CLOTH, SLAT_GAP, SLAT_PAID, SLAT_UNAVOIDABLE, drawGallerySlates, drawSlatFrames, formatBits, gapFill, slateBits } from "./draw-slats";
import { B, borderInk, engraveText, FONTS, Wash } from "@/viz/plate/engine/index.js";
```

(`perplexity` is imported for the paid slat's third line — change 6.)

**2.** One constant after the `NAME_Y` line:

```tsx
/** The leaning slates stand a hair below the sacks' body lines (312) — in front of them on
 *  the plank, their bases level so their lettering stays upright. */
const SLATE_BASE_Y = 316;
```

**3.** The gap wash and the live numbers — inserted after the `recutWalls` block, before
`feed`. Everything here precedes its first use: `recutGap` runs from `feed` below it, and
`nums` is read by `draw` at the end of the mount.

```tsx
    // The chalk slats' live numbers and the gap's wash. The fill is its own Wash instance —
    // items paint once and cache, so a changed height means a new item; memoised on the gap
    // at two decimals, a held-still plate skips the repaint. A shut gap (a fill under 2 px)
    // draws no item at all: the slat closes, honestly. The numbers read the handles' own ys,
    // like every other number on the plate — picture and speech cannot take different logs.
    let gapWash: Wash | null = null;
    let gapKey = "";
    const nums = { hp: 0, hq: 0, gap: 0 };
    const recutGap = () => {
      const ps = pHandles.map((pt) => shareFromY(pt.value[1], PBAND));
      const qs = qHandles.map((pt) => shareFromY(pt.value[1], QBAND));
      nums.hp = entropy(ps);
      nums.hq = crossEntropy(ps, qs);
      nums.gap = kl(ps, qs);
      const key = nums.gap.toFixed(2);
      if (key === gapKey) return;
      gapKey = key;
      gapWash = null;
      const poly = gapFill(SLAT_GAP, nums.gap);
      if (poly) {
        gapWash = new Wash({ scale: 1 });
        gapWash.add({ path: polyPath(poly), polys: [poly], color: GAP_CLOTH, alpha: 0.5, spill: 2.5, seed: 3 });
      }
    };
```

**4.** `feed` recuts the gap after the walls — every emit (drag, spring frame, arrival,
registration) re-keys it; held-still moves skip for free:

```tsx
    const feed = () => {
      recutGrain(); // the stipple reads the handles' own ys — picture and speech agree
      recutWalls(); // the walls read the q handles' ys and the step gate
      recutGap();   // the slats' numbers and the gap's fill read both rows' ys
      host.report({
        met: checkMet({ step: host.step, controls: { p: rowsP, q: rowsQ }, seen }),
        notes: [],
      });
    };
```

**5.** `cut` gains the static slats after the sack mouths loop — world units, cut once,
refit-safe:

```tsx
      drawSlatFrames(ink);               // the three plaster boards on the right wall
      drawGallerySlates(ink, XS, SLATE_BASE_Y); // five leaning slates in the gallery
      ink.instant("main");
      ink.build();
```

**6.** `draw` gains the gap's pigment over the walls and the slats' lettering after the crop
names — labels on the left (align left, not the default centre), live numbers on the right:

```tsx
        wInk?.draw(ctx, Infinity); // the walls stand over the grain, under the letters
        gapWash?.draw(ctx, Infinity); // the gap's pigment on the middle slat — multiply, painted whole
```

and in the lettering block, after the crop names:

```tsx
        // The chalk slats: labels left, live numbers right — both on the board.
        engraveText(ctx, "unavoidable H(p)", 1406, 234, { font: FONTS.roman, size: 16, track: 0.06 });
        engraveText(ctx, formatBits(nums.hp), 1814, 237, { font: FONTS.roman, size: 24, align: "right" });
        engraveText(ctx, "KL gap", 1406, 366, { font: FONTS.roman, size: 16, track: 0.06 });
        engraveText(ctx, formatBits(nums.gap), 1814, 369, { font: FONTS.roman, size: 24, align: "right" });
        engraveText(ctx, "paid H(p, q)", 1406, 498, { font: FONTS.roman, size: 16, track: 0.06 });
        engraveText(ctx, formatBits(nums.hq), 1814, 501, { font: FONTS.roman, size: 24, align: "right" });
        // Step four's line, live always: perplexity as 2 to the paid power — with wheat-full
        // truth it is 1/q(wheat), so the collapse reads as arithmetic (probability.md 353–357).
        engraveText(ctx, `perplexity · 2^${nums.hq.toFixed(2)}`, 1814, 524, { font: FONTS.roman, size: 12, align: "right" });
        // The slats' foot: the honesty line said on the picture, not hidden (probability.md 359–363).
        engraveText(ctx, "measured in bits — log base 2; natural logs only rescale by ln 2", 1610, 582, { font: FONTS.roman, size: 12, italic: true, track: 0.03 });
        engraveText(ctx, "the 0.001 floor keeps every surprise finite", 1610, 600, { font: FONTS.roman, size: 12, italic: true, track: 0.03 });
        // A slate under each belief sack: its share's surprise, live with the drag.
        for (let i = 0; i < CROPS.length; i++) {
          const q = shareFromY(qHandles[i].value[1], QBAND);
          engraveText(ctx, slateBits(q), XS[i] + 96, 298, { font: FONTS.roman, size: 13, track: 0.02 });
        }
```

## Tests (copy exactly)

Create `draw-slats.test.ts` — no jsdom pragma, as P64's and P65's: pure maths, node
environment. The quad, board and fill pins are integer-exact arithmetic on the constants
above; `slateBits` reads through the model's own `surprisal`, so the log-base-2 pin lives in
one place.

```ts
// draw-slats.test.ts — the slats' arithmetic: the boards sit exactly inside the design's
// chalk region, the leaning quads are exact, the bit strings say whole numbers plainly and
// keep every value finite at the floor, and the gap fill shuts under 2 px and caps at the
// brim. Pure maths — node environment, as P64's and P65's suites. The scene's wiring stays
// pinned by Scene.test.tsx; the composition on the sheet is Part D's eye.
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { GAP_PX_PER_BIT, SLAT_GAP, SLAT_PAID, SLAT_UNAVOIDABLE, drawGallerySlates, drawSlatFrames, formatBits, gapFill, slateBits, slateQuad } from "./draw-slats";

describe("the slats", () => {
  it("the three boards sit inside the chalk region (1380,160)–(1840,560) — even, exact", () => {
    const slats = [SLAT_UNAVOIDABLE, SLAT_GAP, SLAT_PAID];
    for (const s of slats) {
      expect(s[0]).toBeGreaterThanOrEqual(1380);
      expect(s[1]).toBeGreaterThanOrEqual(160);
      expect(s[2]).toBeLessThanOrEqual(1840);
      expect(s[3]).toBeLessThanOrEqual(560);
      expect(s[3] - s[1]).toBe(120); // three even boards
    }
    expect(SLAT_UNAVOIDABLE[3] + 12).toBe(SLAT_GAP[1]); // 12 px gutters
    expect(SLAT_GAP[3] + 12).toBe(SLAT_PAID[1]);
    expect(SLAT_UNAVOIDABLE[1] - 160).toBe(8);          // 8 px margins
    expect(560 - SLAT_PAID[3]).toBe(8);
  });

  it("the leaning slate is a level-based, left-leaning board — exact corners", () => {
    expect(slateQuad(396, 316)).toEqual([[362, 316], [430, 316], [422, 272], [354, 272]]);
  });

  it("bits are said plainly — whole numbers take their word", () => {
    expect(formatBits(0)).toBe("0 bits");
    expect(formatBits(1)).toBe("1 bit");
    expect(formatBits(2)).toBe("2 bits");
    expect(formatBits(2.321928)).toBe("2.32 bits");
    expect(formatBits(0.0058)).toBe("0.01 bits");
  });

  it("a slate reads its share's surprise through the model's log — finite at every floor", () => {
    expect(slateBits(0.5)).toBe("1 bit");       // Q50's wheat
    expect(slateBits(0.25)).toBe("2 bits");
    expect(slateBits(0.2)).toBe("2.32 bits");   // Q_START's barley
    expect(slateBits(0.1)).toBe("3.32 bits");
    expect(slateBits(0.996)).toBe("0.01 bits"); // near-certain: small, never "∞"
  });

  it("the gap fill shuts under 2 px and caps at the brim — exact rects", () => {
    expect(gapFill(SLAT_GAP, 0)).toBeNull();
    expect(gapFill(SLAT_GAP, 0.037)).toBeNull(); // the opening state: shut
    expect(gapFill(SLAT_GAP, 2 / GAP_PX_PER_BIT)).toEqual([[1398, 412], [1822, 412], [1822, 414], [1398, 414]]);
    expect(gapFill(SLAT_GAP, 1)).toEqual([[1398, 390], [1822, 390], [1822, 414], [1398, 414]]);
    const capped = gapFill(SLAT_GAP, 10)!;       // above capacity: the brim of the zone
    expect(capped).toHaveLength(4);
    expect(capped[0][1]).toBe(306);              // 414 − 108 — and the number carries the truth
  });

  it("the boards and the leaning slates cut into the main group — deterministic", () => {
    const a = new B.Ink(), b = new B.Ink();
    drawSlatFrames(a);
    drawGallerySlates(b, [300, 500, 700, 900, 1100], 316);
    expect(a.count()).toBeGreaterThan(100); // three frames + tooth stipple
    expect(b.count()).toBeGreaterThan(100); // five quads + stipple
    const a2 = new B.Ink();
    drawSlatFrames(a2);
    expect(a2.count()).toBe(a.count()); // seeded stipple — same input, same dots
    expect(a.groups()).toEqual(["main"]);
    expect(b.groups()).toEqual(["main"]);
  });
});
```

`Scene.test.tsx` gains no test, as in P64 and P65: the slats add no DOM surface. The suite
is the wiring proof — `recutGap` runs inside every `feed`, including the registration feed
the harness already exercises, so a throw would fail P63's four tests loudly. Its Wash work
is jsdom-safe by construction: `new Wash` and `add` are pure maths (a bbox and a few fields);
`_paint` touches `document` only on `draw`, which the harness never calls — Part D's
screenshots are the wash's eye, as P64's cloth was.

Why these numbers: 8+120+12+120+12+120+8 = 400 is the chalk region's exact height, so three
even boards fill it with no scrap — and every pin above (gutters, margins, quad corners, fill
rects) is integer arithmetic on those constants. The gap scale is 24 px/bit: the opening
state's ~0.037-bit gap draws nothing (shut), a step-three brim-full-over-Q50 gap of ~0.96
bits draws a visible ~23 px band, and the 108 px zone caps at 4.5 bits — beyond that the
number beside the slat carries the truth, the design's own division of labour between
picture and content. The 2 px shut threshold pins both ends of the Moment: rows matching
close the slat, disagreement opens it. The slate's lean is 8 px over 44 — visible against
the sack's flank, clear of the next column's belly (base right edge XS+130 vs XS+142), and
level-based so its lettering needs no rotation. `formatBits`' whole-number rule gives the
design's own examples exactly: q ½ reads "1 bit", q ¼ "2 bits".

## Behaviour checklist

- **Refit:** world units throughout; `cut()` recuts only on build; `recutGap` reads handles,
  never screen pixels.
- **Repaint cost is bounded:** the wash rebuild is memoised on the gap at two decimals — a
  held-still plate does no canvas work per frame; a drag repaints one small region per real
  gap change, and a shut gap leaves nothing to paint at all.
- **Nothing fades or pops:** `gapWash.draw(ctx, Infinity)` paints p = 1 at once with multiply;
  the fill appears and disappears whole, never animated.
- **Slats are ungated** — step one's challenge is to read them; the walls stay gated from
  step three (p65). The wheel is absent: `poured` stays false until p67.
- **LAYOUT is untouched** — p66 adds no entries; the slat rects live in `draw-slats.ts`,
  pinned to the design's chalk region by the test above.
- The scene never reads `host.pull`; no new listeners.

## Steps

1. Create `draw-slats.test.ts` exactly as above. Run it: the suite is red — `./draw-slats`
   does not exist yet.
2. Create `draw-slats.ts` with the source above. Run
   `npx vitest run src/viz/probability/entropy-cross-entropy-kl/draw-slats.test.ts` until green.
3. Apply the six scene edits to `Scene.tsx`. Run
   `npx vitest run src/viz/probability/entropy-cross-entropy-kl/Scene.test.tsx` — P63's four
   tests are still green untouched: no DOM surface changed, and the gap recut runs inside the
   feeds the harness already exercises.
4. Run the folder check below — every suite green (P60's model, P61's checks, P63's frame,
   P64's granary, P65's walls, P66's slats).
5. Then write the report.

CHECK: npx vitest run src/viz/probability/entropy-cross-entropy-kl && npx tsc --noEmit -p . && npx eslint src/viz/probability/entropy-cross-entropy-kl

COMMIT: feat(entropy): the chalk slats — live H(p), KL gap and H(p,q), gallery slates reading −log₂q
