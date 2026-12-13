# Card P24: the u-rule — graduated vertical staff and evenly spaced grain supply

Owner: qwen. Depends on: P23.

## Goal

Draw the vertical u-rule on the left of the plate: a graduated staff from `(215, 150)`
to `(215, 760)` with notches at every `0.1`, engraved `0` at the bottom, `1` at the top,
and `u` above, carrying evenly spaced stipple grain dots that thin as grains pour through
the gate (`n` climbing from `0` to `2,000`). The grains on the rule are state decoration,
not controls. Create `draw-u-rule.ts` and `draw-u-rule.test.ts`, and wire it into
`Scene.tsx`.

## Read

- `docs/lessons/probability.md` lines 136–139, 167 — u-rule specification: `(215, 150)` to
  `(215, 760)`, `0` at bottom, `1` at top, notches every `0.1`, evenly spaced grain dots,
  not controls.
- `docs/build/cards/p23-dist-scene-frame.md` — `LAYOUT.rule`, `watchGate`, `host.onStep`,
  `draw`.
- `src/viz/plate/engine/burin.js` lines 336–360 — `B.stroke`, `ink.dot`.

## Files

- Create: `src/viz/probability/distributions-and-sampling/draw-u-rule.ts`
- Create: `src/viz/probability/distributions-and-sampling/draw-u-rule.test.ts`
- Modify: `src/viz/probability/distributions-and-sampling/Scene.tsx`

## Interface — `draw-u-rule.ts`

```ts
// draw-u-rule.ts — vertical u-rule from (215, 150) to (215, 760) with 0.1 notches and
// evenly spaced supply grains. Pure: strokes into a B.Ink, no DOM, no canvas.
import { B, engraveText, FONTS } from "@/viz/plate/engine/index.js";
import { PILE_N } from "./model";

export const RULE = {
  x: 215,
  yTop: 150,
  yBot: 760,
  majorTick: 12,
  minorTick: 8,
  supplyGrains: 50,
  grainR: 2.0,
} as const;

/** Maps u in [0, 1] to vertical world coordinate (0 at bottom 760, 1 at top 150). */
export const yForU = (u: number): number => RULE.yBot - u * (RULE.yBot - RULE.yTop);

/** Remaining evenly spaced supply grains on the rule as n climbs 0 → PILE_N. */
export const supplyCount = (n: number): number =>
  Math.max(0, Math.min(RULE.supplyGrains, Math.round(RULE.supplyGrains * (1 - n / PILE_N))));

/** Cuts the staff (1), 11 notches at 0.0..1.0 (11), and supplyCount(n) evenly spaced grain dots. */
export function drawURule(ink: B.Ink, n: number): void {
  B.stroke(ink, [[RULE.x, RULE.yTop], [RULE.x, RULE.yBot]], 1.6, { taper: 4 });
  for (let i = 0; i <= 10; i++) {
    const u = i / 10;
    const y = yForU(u);
    const len = i === 0 || i === 5 || i === 10 ? RULE.majorTick : RULE.minorTick;
    B.stroke(ink, [[RULE.x - len, y], [RULE.x, y]], 1.1, { taper: 2 });
  }
  const count = supplyCount(n);
  for (let i = 0; i < count; i++) {
    const u = (i + 0.5) / RULE.supplyGrains;
    ink.dot(RULE.x + 8, yForU(u), RULE.grainR);
  }
}

/** Engraves the 0, 1 and u labels beside the rule. */
export function labelURule(ctx: CanvasRenderingContext2D): void {
  engraveText(ctx, "1", RULE.x - 29, RULE.yTop + 4, { font: FONTS.roman, size: 18 });
  engraveText(ctx, "0", RULE.x - 29, RULE.yBot + 4, { font: FONTS.roman, size: 18 });
  engraveText(ctx, "u", RULE.x, RULE.yTop - 20, { font: FONTS.roman, size: 20, italic: true });
}
```

## Scene.tsx edits (4 exact changes)

1. Add import after `./model`:
   ```tsx
   import { drawURule, labelURule } from "./draw-u-rule";
   ```
2. Inside `mount`, add a cached `ruleInk` rebuilt whenever `n` changes (keyed on
   `supplyCount`, or simply `ruleKey` = `Math.round((n / PILE_N) * 50)`):
   ```tsx
   let ruleInk: B.Ink | null = null;
   let ruleKey = -1;
   const cutRule = () => {
     const k = Math.round((n / PILE_N) * 50);
     if (k === ruleKey && ruleInk) return;
     ruleKey = k;
     ruleInk = new B.Ink();
     drawURule(ruleInk, n);
     ruleInk.instant("main");
     ruleInk.build();
   };
   ```
3. Call `cutRule()` inside `watchGate` (after `n = ...`), inside `host.onStep` (after
   `gate.set(st.hold)`), and inside `build()` (resetting `ruleKey = -1` first).
4. Inside `draw(ctx)`, after `engraveText(ctx, "Sampling", ...)`, add:
   ```tsx
   ruleInk?.draw(ctx, Infinity);
   labelURule(ctx);
   ```

## Behaviour checklist

- **Refit on resize:** `build()` resets `ruleKey = -1` and calls `cutRule()`; canvas
  lettering runs in world coordinates inside `draw(ctx)`.
- **Focus-leave mid-gesture:** inherited from P23 (`createHold`'s `blur` handler stops
  pouring, so `n` and `ruleInk` stop changing immediately).
- **`sheet.invalidate()` triggers:** same as P23 (`watchGate` runs inside `hold.js`'s
  frame loop / `set()`, which already invalidates; `host.onStep` invalidates).

## Tests (copy exactly)

Create `src/viz/probability/distributions-and-sampling/draw-u-rule.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { PILE_N } from "./model";
import { RULE, drawURule, supplyCount, yForU } from "./draw-u-rule";

describe("draw-u-rule", () => {
  it("maps u in [0, 1] onto the vertical staff (215, 760) to (215, 150)", () => {
    expect(RULE.x).toBe(215);
    expect(yForU(0)).toBe(760);
    expect(yForU(0.5)).toBe(455);
    expect(yForU(1)).toBe(150);
  });

  it("thins the supply grains from 50 at n = 0 to 25 at n = 1,000 and 0 at n = 2,000", () => {
    expect(supplyCount(0)).toBe(50);
    expect(supplyCount(1000)).toBe(25);
    expect(supplyCount(PILE_N)).toBe(0);
    expect(supplyCount(PILE_N + 500)).toBe(0);
  });

  it("cuts 1 staff + 11 notches + supplyCount(n) grain dots deterministically", () => {
    const emptyFloor = new B.Ink();
    drawURule(emptyFloor, 0);
    expect(emptyFloor.count()).toBe(1 + 11 + 50);

    const halfPoured = new B.Ink();
    drawURule(halfPoured, 1000);
    expect(halfPoured.count()).toBe(1 + 11 + 25);

    const fullPoured = new B.Ink();
    drawURule(fullPoured, PILE_N);
    expect(fullPoured.count()).toBe(1 + 11);
  });
});
```

## Steps

1. Create `draw-u-rule.test.ts` exactly as above. Run it — red.
2. Create `draw-u-rule.ts` with the source in Interface. Run `draw-u-rule.test.ts` — green.
3. Apply the four `Scene.tsx` edits and run the CHECK below.

CHECK: npx vitest run src/viz/probability/distributions-and-sampling && npx tsc --noEmit -p . && npx eslint src/viz/probability/distributions-and-sampling
COMMIT: feat(viz): draw the graduated u-rule and evenly spaced grain supply
