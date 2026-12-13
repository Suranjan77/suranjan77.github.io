# Card P48: the grain shelf and four scoops

Owner: qwen. Depends on: P47.

## Goal

Draw the grain shelf at `(220, 880)–(760, 990)` holding the four grain scoops (`Exponential`, `Two kinds`, `Level`, `Spike`) positioned at `createChoice`'s four coordinates (`draw: false`). On steps 1–5 (`!shelfLive`), draw the scoops chalked-out in light strokes with no active ring; on step 6 (`shelfLive`), draw full-weight scoops with hatched grain silhouettes and a double ring around the chosen scoop. Create `draw-grain-shelf.ts` and `draw-grain-shelf.test.ts`, and wire it into `Scene.tsx`.

## Read

- `docs/lessons/probability.md` lines 235–239 — shelf `(220, 880)–(760, 990)`, four scoops (exponential, two-kinds mixed, level, spike), `createChoice` `draw: false`, live from step 6 only, earlier steps greyed / chalked-out.
- `src/viz/probability/lln-and-clt/Scene.tsx` — `LAYOUT.shelf`, `LAYOUT.scoopPos`, `grain`, `shelfLive`.
- `src/viz/probability/lln-and-clt/model.ts` — `GRAIN_IDS`, `grainSpecs`, `type GrainId`.

## Files

- Create: `src/viz/probability/lln-and-clt/draw-grain-shelf.ts`
- Create: `src/viz/probability/lln-and-clt/draw-grain-shelf.test.ts`
- Modify: `src/viz/probability/lln-and-clt/Scene.tsx`

## Interface — `draw-grain-shelf.ts`

```ts
import { B } from "@/viz/plate/engine/index.js";
import { GRAIN_IDS, grainSpecs, type GrainId } from "./model";

export const SHELF = {
  x0: 220,
  y0: 880,
  x1: 760,
  y1: 990,
  ledgeY: 962,
  labelY: 984,
  scoopHalfW: 42,
  scoopH: 34,
  positions: [
    [290, 935],
    [425, 935],
    [560, 935],
    [695, 935],
  ] as readonly (readonly [number, number])[],
} as const;

/** Miniature grain profile inside one scoop bowl, sampled across [0, 1]. */
export function scoopProfile(id: GrainId, cx: number, baseY: number): [number, number][] {
  const f = grainSpecs[id].f;
  const n = 20;
  const raw = Array.from({ length: n + 1 }, (_, i) => Math.max(0, f(i / n)));
  const peak = Math.max(1e-9, ...raw);
  const w = SHELF.scoopHalfW * 1.6;
  const x0 = cx - w / 2;
  return raw.map((v, i) => [x0 + (i / n) * w, baseY - (v / peak) * 26]);
}

/** Cut the timber shelf ledge, four grain scoops and active ring into `ink`. */
export function drawGrainShelf(
  ink: B.Ink,
  opts: { active: GrainId; live: boolean },
): void {
  const { x0, x1, ledgeY, scoopHalfW, positions } = SHELF;
  const strokeW = opts.live ? 1.6 : 0.7;

  // Timber shelf plank and end brackets.
  B.stroke(ink, [[x0, ledgeY], [x1, ledgeY]], opts.live ? 1.8 : 0.8, { taper: 2 });
  B.stroke(ink, [[x0 + 18, ledgeY], [x0 + 18, ledgeY + 14]], strokeW, { taper: 1 });
  B.stroke(ink, [[x1 - 18, ledgeY], [x1 - 18, ledgeY + 14]], strokeW, { taper: 1 });

  GRAIN_IDS.forEach((id, i) => {
    const [cx, cy] = positions[i];
    const baseY = cy + 16;

    // Scoop bowl and short handle.
    B.stroke(
      ink,
      [
        [cx - scoopHalfW, cy - 2],
        [cx - scoopHalfW + 8, baseY],
        [cx + scoopHalfW - 8, baseY],
        [cx + scoopHalfW, cy - 2],
      ],
      strokeW,
      { taper: 2 },
    );

    // Grain silhouette inside the bowl.
    const profile = scoopProfile(id, cx, baseY - 2);
    B.stroke(ink, profile, opts.live ? 1.3 : 0.6, { taper: 1 });
    if (opts.live) {
      const poly: [number, number][] = [[profile[0][0], baseY - 2], ...profile, [profile[profile.length - 1][0], baseY - 2]];
      B.hatch(ink, [poly], { angle: -0.6, spacing: 4.5, tone: () => 0.45, thr: 0.1, wMax: 0.75, wMin: 0.25, taper: 1, seed: 40 + i });
    }

    // Active double-ring highlight when the shelf is live (step 6).
    if (opts.live && id === opts.active) {
      for (const r of [48, 52]) {
        const ring: [number, number][] = Array.from({ length: 32 }, (_, k) => {
          const a = (k / 32) * Math.PI * 2;
          return [cx + Math.cos(a) * r, cy + Math.sin(a) * (r * 0.62)];
        });
        B.outline(ink, ring, { w: r === 48 ? 1.6 : 0.9 });
      }
    }
  });
}
```

## Scene wiring (`Scene.tsx` edits)

1. Import `{ SHELF, drawGrainShelf }` from `./draw-grain-shelf`.
2. Maintain `let shelfInk: B.Ink | null = null;`.
3. Helper `rebuildShelf()` creates `shelfInk = new B.Ink()`, calls `drawGrainShelf(shelfInk, { active: grain, live: shelfLive })`, `shelfInk.instant("main")`, `shelfInk.build()`.
4. Call `rebuildShelf()` inside `cut()`, `host.onStep`, and `watchShelf` (when `grain` changes).
5. In `draw(ctx)`: draw `shelfInk?.draw(ctx, Infinity);`, and engrave each grain's label (`grainSpecs[id].label`) at `(SHELF.positions[i][0], SHELF.labelY)` with `{ font: FONTS.roman, size: 15, italic: !shelfLive, weight: shelfLive && id === grain ? 600 : 400, alpha: shelfLive ? 1 : 0.5 }`.

## Behaviour checklist

- **Refit on resize:** `shelfInk` is world-space and rebuilt inside `build()`.
- **Focus-leave stops gestures:** unchanged from P43 (`window` `blur` calls `shelf.release()`).
- **`sheet.invalidate()` triggers:** `watchShelf`, `host.onStep`.

## Tests (copy exactly)

Create `src/viz/probability/lln-and-clt/draw-grain-shelf.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { SHELF, drawGrainShelf, scoopProfile } from "./draw-grain-shelf";
import { GRAIN_IDS } from "./model";

describe("draw-grain-shelf", () => {
  it("pins shelf bounds and four scoop positions inside the shelf", () => {
    expect([SHELF.x0, SHELF.y0, SHELF.x1, SHELF.y1]).toEqual([220, 880, 760, 990]);
    expect(SHELF.positions).toHaveLength(GRAIN_IDS.length);
    for (const [x, y] of SHELF.positions) {
      expect(x).toBeGreaterThan(SHELF.x0);
      expect(x).toBeLessThan(SHELF.x1);
      expect(y).toBeGreaterThan(SHELF.y0);
      expect(y).toBeLessThan(SHELF.y1);
    }
  });

  it("samples distinct miniature profiles for all four grains", () => {
    const exp = scoopProfile("skewed", 290, 949);
    const uni = scoopProfile("uniform", 560, 949);
    expect(exp).toHaveLength(21);
    expect(exp[0][1]).toBeLessThan(exp[20][1]); // exponential tallest on the left
    expect(uni[0][1]).toBeCloseTo(uni[20][1], 6); // level grain flat across top
  });

  it("draws chalked-out on steps 1–5 and adds hatching plus active ring on step 6", () => {
    const locked = new B.Ink();
    const live = new B.Ink();
    drawGrainShelf(locked, { active: "skewed", live: false });
    drawGrainShelf(live, { active: "skewed", live: true });
    expect(locked.count()).toBe(11); // shelf + 2 brackets + 4 bowls + 4 profiles
    expect(live.count()).toBeGreaterThan(locked.count() + 2);
  });
});
```

## Steps

1. Create `draw-grain-shelf.test.ts` and run it — red.
2. Create `draw-grain-shelf.ts` and run `npx vitest run src/viz/probability/lln-and-clt/draw-grain-shelf.test.ts` — green.
3. Wire `drawGrainShelf` and scoop labels into `Scene.tsx`.
4. Run the CHECK below.

CHECK: npx vitest run src/viz/probability/lln-and-clt && npx tsc --noEmit -p . && npx eslint src/viz/probability/lln-and-clt
COMMIT: feat(viz): draw grain shelf and four scoops for lln-and-clt
