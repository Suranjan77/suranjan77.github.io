# Card A36: the brass settings strip and determinant readout

Owner: qwen. Depends on: A35.

## Goal

Draw the brass strip along the bench's front rail `(240, 985)–(1140, 1030)` carrying the six
settings (*rigid · shear · stretch · flatten · turn-then-shear · shear-then-turn*) with the
active setting's word ruled under, and the live `det A` readout beside it at `(1180, 1005)`
(*det A = 1.00*, *2.00*, *0.02*, *−2.00*) with an oxide-red wash bar when `det A < 0` and a
small live-region update for screen readers. Wire into `Scene.tsx`.

## Read

- `docs/lessons/linear-algebra.md` lines 226–230, 246–247 — brass strip `(240, 985)–(1140, 1030)`, six words, `det A` at `(1180, 1005)`, live text for screen readers.
- `docs/build/cards/a30-matrices-model.md` — `STRIP_SETTINGS`, `SettingId`, `det3`, `settingForStep`, `matrixForStep`.
- `docs/build/cards/a33-matrices-scene-frame.md` — `LAYOUT.strip`, `LAYOUT.detAt`.

## Files

- Create: `src/viz/linear-algebra/matrices-as-transformations/draw-strip.ts`
- Create: `src/viz/linear-algebra/matrices-as-transformations/draw-strip.test.ts`
- Modify: `src/viz/linear-algebra/matrices-as-transformations/Scene.tsx` (import `drawStrip`, recut strip ink on step/order change, draw strip + lettering in `draw()`, update `host.describe` with `det A`)

## Interface

`draw-strip.ts` — pure drawing module (imports `B`, `Wash`, `engraveText`, `FONTS` from `@/viz/plate/engine/index.js`, `PIGMENT` from `@/viz/plate/sheet.js`, and `STRIP_SETTINGS`, `type SettingId` from `./model`):

- `export const STRIP = { x0: 240, y0: 985, x1: 1140, y1: 1030, detX: 1180, detY: 1005 } as const;`
- `export function slotCentreX(index: number): number` — `STRIP.x0 + (index + 0.5) * ((STRIP.x1 - STRIP.x0) / STRIP_SETTINGS.length)` (`315, 465, 615, 765, 915, 1065` for `0..5`).
- `export function formatDet(det: number): string` — returns `(det < -1e-9 ? "−" : "") + Math.abs(det).toFixed(2)` (e.g. `"1.00"`, `"2.00"`, `"0.02"`, `"−2.00"`).
- `export function drawStripFrame(ink: B.Ink, active: SettingId, det: number): void` — draws the brass strip border `[240, 985, 1140, 1030]`, tiny corner rivets, divider dots between the six slots, a double rule under the active setting (if `active !== "inside-out"`), and a density gauge swatch beside `det A` whose hatch spacing scales with `Math.max(0.25, Math.min(4, Math.abs(det)))` (crowding when `det` falls, spreading when it rises).
- `export function drawStripText(ctx: CanvasRenderingContext2D, active: SettingId, det: number): void` — draws each setting's label at `(slotCentreX(i), 1007)` via `engraveText` (`FONTS.roman`, size `15`, weight `700` when active else `400`), draws `det A = ${formatDet(det)}` at `(1180, 1005)` (`align: "left"`, `FONTS.roman`, size `22`), and when `det < 0` draws an oxide-red `Wash` accent bar beneath `det A` and italic *"inside out"* at `(1180, 1026)`.

Exact `Scene.tsx` edits:
1. Import `{ drawStripFrame, drawStripText, formatDet } from "./draw-strip";` and `{ det3, settingForStep } from "./model";`.
2. Add `stripInk: B.Ink | null = null` and `recutStrip()` that builds `drawStripFrame(stripInk, settingForStep(host.step, ctrl.order), det3(matrixForStep(host.step, ctrl.order)))` and calls `host.describe(\`det A equals \${formatDet(d)}\`)`.
3. Call `recutStrip()` on mount, in `watchOrder`, and in `host.onStep`.
4. In `draw(ctx)`, call `stripInk?.draw(ctx, Infinity)` and `drawStripText(ctx, active, d)`.

## Behaviour checklist

- **Refit on resize**: world coordinates only; `stripInk` and `engraveText` scale with `sheet.layout`.
- **Focus-leave stops gestures**: no gesture handlers; purely driven by `host.step` and `ctrl.order`.
- **`sheet.invalidate()` triggers**: `host.onStep` and `orderToggle.onChange` (both already invalidate in A33).

## Tests (copy exactly)

`src/viz/linear-algebra/matrices-as-transformations/draw-strip.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { STRIP, drawStripFrame, formatDet, slotCentreX } from "./draw-strip";

describe("draw-strip", () => {
  it("spaces the six setting slots evenly across [240, 1140] and formats det A cleanly", () => {
    expect([STRIP.x0, STRIP.y0, STRIP.x1, STRIP.y1]).toEqual([240, 985, 1140, 1030]);
    expect(slotCentreX(0)).toBe(315);
    expect(slotCentreX(5)).toBe(1065);
    expect(formatDet(1)).toBe("1.00");
    expect(formatDet(2)).toBe("2.00");
    expect(formatDet(0.02)).toBe("0.02");
    expect(formatDet(-2)).toBe("−2.00");
    expect(formatDet(-0)).toBe("0.00");
  });

  it("cuts the brass strip frame and active underline deterministically", () => {
    const rigid = new B.Ink();
    const inside = new B.Ink();
    drawStripFrame(rigid, "rigid", 1);
    drawStripFrame(inside, "inside-out", -2);
    expect(rigid.count()).toBeGreaterThan(10);
    // Rigid has the two-line underline under its word; inside-out does not underline the 6 slots.
    expect(rigid.count()).toBeGreaterThan(inside.count());
  });
});
```

## Steps

1. Create `draw-strip.test.ts` verbatim; run vitest — red.
2. Create `draw-strip.ts`; rerun — green.
3. Wire `drawStripFrame`, `drawStripText`, and `host.describe` into `Scene.tsx`.
4. Run the CHECK below.

CHECK: npx vitest run src/viz/linear-algebra/matrices-as-transformations && npx tsc --noEmit -p . && npx eslint src/viz/linear-algebra/matrices-as-transformations
COMMIT: feat(viz): draw the brass settings strip and live det A readout
