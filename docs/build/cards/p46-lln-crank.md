# Card P46: the geared crank handle

Owner: qwen. Depends on: P45.

## Goal

Draw the geared crank at the `createDial` wiring (`(1330, 700)`, radius `85`, `draw: false`): a 16-tooth iron gear wheel, four detent notches at `1 · 2 · 5 · 30` scoops along the dial arc, a turning crank arm with wooden grip knob following the dial's live sprung value, and the engraved legend *1 · 2 · 5 · 30 scoops* beneath. Create `draw-crank.ts` and `draw-crank.test.ts`, and wire it into `Scene.tsx`.

## Read

- `docs/lessons/probability.md` lines 227–230 — `createDial` centre `(1330, 700)`, radius `85`, crank handle on a gear, values `1, 2, 5, 30` as detent notches, engraved *1 · 2 · 5 · 30 scoops*, `draw: false`.
- `src/viz/probability/lln-and-clt/Scene.tsx` — `LAYOUT.crank`, `crank` dial (`min: 0`, `max: 3`, `from: -3π/4`, `to: 3π/4`), `watchCrank`.

## Files

- Create: `src/viz/probability/lln-and-clt/draw-crank.ts`
- Create: `src/viz/probability/lln-and-clt/draw-crank.test.ts`
- Modify: `src/viz/probability/lln-and-clt/Scene.tsx`

## Interface — `draw-crank.ts`

```ts
import { B } from "@/viz/plate/engine/index.js";
import { SCOOP_COUNTS } from "./model";

export const CRANK = {
  cx: 1330,
  cy: 700,
  r: 85,
  gearInnerR: 54,
  gearOuterR: 64,
  hubR: 15,
  teeth: 16,
  from: (-3 * Math.PI) / 4,
  to: (3 * Math.PI) / 4,
  captionY: 814,
} as const;

export const CRANK_CAPTION = "1 · 2 · 5 · 30 scoops";

/** Canvas angle in radians for a continuous crank dial value in [0, 3]. */
export function crankAngle(value: number): number {
  const clamped = Math.max(0, Math.min(3, value));
  return CRANK.from + (clamped / 3) * (CRANK.to - CRANK.from);
}

/** World coordinates of the four detent label positions around the gear rim. */
export function detentLabels(): { text: string; x: number; y: number }[] {
  const labelR = CRANK.r - 4;
  return SCOOP_COUNTS.map((n, i) => {
    const a = crankAngle(i);
    return { text: String(n), x: CRANK.cx + Math.cos(a) * labelR, y: CRANK.cy + Math.sin(a) * labelR };
  });
}

/** Cut the toothed gear wheel, detent ticks, crank arm and handle grip into `ink`. */
export function drawCrank(ink: B.Ink, value: number): void {
  const { cx, cy, gearInnerR, gearOuterR, hubR, teeth } = CRANK;

  // 16-tooth gear wheel outline.
  const gear: [number, number][] = [];
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.48;
    const a3 = a0 + step * 0.7;
    gear.push([cx + Math.cos(a0) * gearInnerR, cy + Math.sin(a0) * gearInnerR]);
    gear.push([cx + Math.cos(a1) * gearOuterR, cy + Math.sin(a1) * gearOuterR]);
    gear.push([cx + Math.cos(a2) * gearOuterR, cy + Math.sin(a2) * gearOuterR]);
    gear.push([cx + Math.cos(a3) * gearInnerR, cy + Math.sin(a3) * gearInnerR]);
  }
  B.outline(ink, gear, { w: 1.5 });

  // Inner hub circle.
  const hub: [number, number][] = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    return [cx + Math.cos(a) * hubR, cy + Math.sin(a) * hubR];
  });
  B.outline(ink, hub, { w: 1.5 });

  // Four detent notch ticks outside the gear.
  for (let i = 0; i < SCOOP_COUNTS.length; i++) {
    const a = crankAngle(i);
    B.stroke(
      ink,
      [
        [cx + Math.cos(a) * (gearOuterR + 4), cy + Math.sin(a) * (gearOuterR + 4)],
        [cx + Math.cos(a) * (gearOuterR + 13), cy + Math.sin(a) * (gearOuterR + 13)],
      ],
      1.6,
      { taper: 2 },
    );
  }

  // Crank arm and grip knob at the live dial angle.
  const a = crankAngle(value);
  const hx = cx + Math.cos(a) * (CRANK.r - 16);
  const hy = cy + Math.sin(a) * (CRANK.r - 16);
  const nx = -Math.sin(a) * 5;
  const ny = Math.cos(a) * 5;
  B.outline(
    ink,
    [
      [cx + nx, cy + ny],
      [hx + nx * 0.7, hy + ny * 0.7],
      [hx - nx * 0.7, hy - ny * 0.7],
      [cx - nx, cy - ny],
    ],
    { w: 1.8 },
  );
  const knob: [number, number][] = Array.from({ length: 20 }, (_, i) => {
    const ka = (i / 20) * Math.PI * 2;
    return [hx + Math.cos(ka) * 10, hy + Math.sin(ka) * 10];
  });
  B.outline(ink, knob, { w: 1.8 });
  ink.dot(hx, hy, 2.8);
}
```

## Scene wiring (`Scene.tsx` edits)

1. Import `{ CRANK, CRANK_CAPTION, detentLabels, drawCrank }` from `./draw-crank`.
2. Maintain `let crankInk: B.Ink | null = null;` and `let crankKey = -1;`.
3. Helper `rebuildCrank(v: number)` keys on `Math.round(v * 100)`: if unchanged, returns; otherwise rebuilds `crankInk = new B.Ink()`, calls `drawCrank(crankInk, v)`, `crankInk.instant("main")`, `crankInk.build()`.
4. Call `rebuildCrank(crank.value)` inside `cut()` (resetting `crankKey = -1` first) and inside `watchCrank(v)`.
5. In `draw(ctx)`: draw `crankInk?.draw(ctx, Infinity);`, engrave each detent numeral from `detentLabels()` (`{ font: FONTS.roman, size: 15, weight: 600 }`), and engrave `CRANK_CAPTION` at `(CRANK.cx, CRANK.captionY)` (`{ font: FONTS.roman, size: 16, italic: true }`).

## Behaviour checklist

- **Refit on resize:** `crankInk` is world-space and rebuilt inside `build()`.
- **Focus-leave stops gestures:** unchanged from P43 (`window` `blur` calls `crank.release()`).
- **`sheet.invalidate()` triggers:** `watchCrank` (every spring tick while turning) and `host.onStep`.

## Tests (copy exactly)

Create `src/viz/probability/lln-and-clt/draw-crank.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { CRANK, CRANK_CAPTION, crankAngle, detentLabels, drawCrank } from "./draw-crank";

describe("draw-crank", () => {
  it("matches the dial centre, radius and arc", () => {
    expect([CRANK.cx, CRANK.cy, CRANK.r]).toEqual([1330, 700, 85]);
    expect(CRANK_CAPTION).toBe("1 · 2 · 5 · 30 scoops");
    expect(crankAngle(0)).toBeCloseTo((-3 * Math.PI) / 4, 6);
    expect(crankAngle(1)).toBeCloseTo(-Math.PI / 4, 6);
    expect(crankAngle(2)).toBeCloseTo(Math.PI / 4, 6);
    expect(crankAngle(3)).toBeCloseTo((3 * Math.PI) / 4, 6);
  });

  it("places four detent labels inside the dial radius", () => {
    const labels = detentLabels();
    expect(labels.map((l) => l.text)).toEqual(["1", "2", "5", "30"]);
    for (const l of labels) {
      expect(Math.hypot(l.x - CRANK.cx, l.y - CRANK.cy)).toBeLessThanOrEqual(CRANK.r);
    }
  });

  it("cuts a fixed number of entries at every crank angle", () => {
    const count = (v: number) => {
      const ink = new B.Ink();
      drawCrank(ink, v);
      return ink.count();
    };
    const c0 = count(0);
    expect(c0).toBe(9); // gear + hub + 4 detent ticks + arm + knob + dot
    expect(count(1.5)).toBe(c0);
    expect(count(3)).toBe(c0);
  });
});
```

## Steps

1. Create `draw-crank.test.ts` and run it — red.
2. Create `draw-crank.ts` and run `npx vitest run src/viz/probability/lln-and-clt/draw-crank.test.ts` — green.
3. Wire `drawCrank`, `detentLabels` and `CRANK_CAPTION` into `Scene.tsx`.
4. Run the CHECK below.

CHECK: npx vitest run src/viz/probability/lln-and-clt && npx tsc --noEmit -p . && npx eslint src/viz/probability/lln-and-clt
COMMIT: feat(viz): draw geared crank handle for lln-and-clt
