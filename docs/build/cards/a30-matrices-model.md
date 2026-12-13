# Card A30: the matrices-as-transformations model — 3×3 bench rules, determinant and footprint

Owner: qwen. Depends on: K6.

## Goal

Replace the old 2×2 optical-bench model (`src/viz/linear-algebra/matrices-as-transformations/model.ts`
and `model.test.ts`) wholesale with the cutter's bench 3×3 matrix arithmetic: the six settings
(`rigid`, `shear`, `stretch`, `flatten`, `turn-then-shear`, `shear-then-turn`, plus `inside-out`),
exact `det3`, `mul3`, `mv3`, `rotY`, `lerpMat3`, conserved-count stroke density (`1 / |det A|`),
and the 2D base footprint with signed area so orientation reversal is counted, not just coloured.
Stub `Scene.tsx` (preserving its default export `MatricesScene`) and `checks.ts` / `checks.test.ts`
so the folder compiles cleanly while rebuilt. Delete `form.ts` and `form.test.ts`, which import
the removed 2×2 `presets` and `Order` types from `./model` and have no importers outside this folder;
leave `data.ts` and `data.test.ts` (which compile standalone) to the finish card A39.

## Read

- `docs/lessons/linear-algebra.md` lines 206–289 — the cutter's bench design (Honesty lines 276–280).
- `docs/build/CARD-TEMPLATE.md` (whole) — card shape and limits.
- `src/viz/linear-algebra/matrices-as-transformations/model.ts` (whole, 45 lines) — old 2×2 model replaced wholesale.
- `src/viz/linear-algebra/matrices-as-transformations/Scene.tsx` lines 36–140, 281 — existing 3×3 matrix constants and default export `MatricesScene`.
- `src/viz/registry.tsx` line 22 — dynamic import of `./linear-algebra/matrices-as-transformations/Scene`.

## Files

- Modify: `src/viz/linear-algebra/matrices-as-transformations/model.ts` (replace wholesale)
- Modify: `src/viz/linear-algebra/matrices-as-transformations/model.test.ts` (replace wholesale)
- Modify: `src/viz/linear-algebra/matrices-as-transformations/Scene.tsx` (stub; A33 replaces it; default export stays `MatricesScene`)
- Modify: `src/viz/linear-algebra/matrices-as-transformations/checks.ts` (stub; A31 replaces it)
- Modify: `src/viz/linear-algebra/matrices-as-transformations/checks.test.ts` (stub; A31 replaces it)
- Delete: `src/viz/linear-algebra/matrices-as-transformations/form.ts` (broken importer of removed 2×2 `Order`/`FLAT`; zero external importers)
- Delete: `src/viz/linear-algebra/matrices-as-transformations/form.test.ts` (broken importer of removed 2×2 `presets`)

Do NOT touch `data.ts`, `data.test.ts` (A39 deletes both), `src/content/curriculum/lessons/linear-algebra.ts` (A32), or `src/viz/plate-lessons.ts` (already registered).

## Interface

`model.ts` — pure TypeScript, zero DOM/Three.js imports:

- `export type Mat3 = readonly [number, number, number, number, number, number, number, number, number];` (row-major 3×3)
- `export type Vec3 = readonly [number, number, number];`
- `export type OrderId = "AB" | "BA";`
- `export type SettingId = "rigid" | "shear" | "stretch" | "flatten" | "turn-then-shear" | "shear-then-turn" | "inside-out";`
- `export const MAX_TURN_DEG = 50;` and `export const MAX_TURN_RAD = (MAX_TURN_DEG * Math.PI) / 180;`
- `export const FLAT_THRESHOLD = 0.05;`
- `det3(m: Mat3): number`, `mul3(a: Mat3, b: Mat3): Mat3`, `mv3(m: Mat3, v: Vec3): Vec3`, `rotY(rad: number): Mat3`, `lerpMat3(a: Mat3, b: Mat3, t: number): Mat3`.
- Matrices:
  - `I3: Mat3 = [1, 0, 0, 0, 1, 0, 0, 0, 1]` (`det = 1`)
  - `SHEAR3: Mat3 = [1, 0.8, 0, 0, 1, 0, 0, 0, 1]` (`det = 1`)
  - `STRETCH3: Mat3 = [1.6, 0.4, 0, 0, 1.25, 0, 0, 0, 1]` (`det = 2`)
  - `FLATTENED3: Mat3 = [1, 0.5, 1.5, 0, 1, 1, 0, 0, 0.02]` (`det = 0.02`)
  - `TURN3: Mat3 = rotY((35 * Math.PI) / 180)` (`det = 1`)
  - `AB: Mat3 = mul3(SHEAR3, TURN3)` (turn then shear, `det = 1`)
  - `BA: Mat3 = mul3(TURN3, SHEAR3)` (shear then turn, `det = 1`)
  - `INSIDE_OUT3: Mat3 = mul3([1, 0, 0, 0, 1, 0, 0, 0, -1], STRETCH3)` (`det = -2`)
- `STRIP_SETTINGS: readonly { id: Exclude<SettingId, "inside-out">; label: string }[]` — the six labels engraved on the front brass strip in order: `"rigid"`, `"shear"`, `"stretch"`, `"flatten"`, `"turn-then-shear"`, `"shear-then-turn"`.
- `settingForStep(step: number, order: OrderId = "AB"): SettingId` — `0 → "rigid"`, `1 → "shear"`, `2 → "stretch"`, `3 → "flatten"`, `4 → order === "BA" ? "shear-then-turn" : "turn-then-shear"`, `5 → "inside-out"` (default `"rigid"`).
- `matrixForStep(step: number, order: OrderId = "AB"): Mat3` — returns the matrix for `settingForStep(step, order)`.
- `strokeDensity(m: Mat3): number` — `1 / Math.abs(det3(m))` (`Infinity` if `Math.abs(det3(m)) < 1e-12`).
- `baseFootprint(m: Mat3): { points: readonly [number, number][]; signedArea: number; reversed: boolean }` — maps the four base corners `(0,0,0), (1,0,0), (1,0,1), (0,0,1)` through `m`, projects to `(x, z)`, computes the 2D shoelace signed area, and sets `reversed = signedArea < 0`.

Stub `Scene.tsx` (preserves `export default function MatricesScene()`, imports nothing from `./model` or `./checks`):

```tsx
"use client";

/* Placeholder while the cutter's bench is rebuilt — A33 replaces this file. */
import { useMemo } from "react";
import { findLesson } from "@/content/curriculum";
import PlateStage, { type PlateMount } from "@/viz/plate/PlateStage";
import { B, borderInk, engraveText, FONTS } from "@/viz/plate/engine/index.js";

export default function MatricesScene() {
  const lesson = useMemo(() => findLesson("matrices-as-transformations"), []);
  const steps = lesson?.steps ?? [];
  const mount: PlateMount = (host) => {
    let ink: B.Ink | null = null;
    host.ready();
    return {
      build() {
        ink = new B.Ink();
        borderInk(ink, [70, 44, 1850, 1036]);
        ink.instant("main");
        ink.build();
      },
      draw(ctx: CanvasRenderingContext2D) {
        if (!ink) return false;
        ink.draw(ctx, Infinity);
        engraveText(ctx, "Space", 120, 88, { font: FONTS.roman, size: 22, track: 0.14, align: "left" });
        return false;
      },
    };
  };
  return <PlateStage mount={mount} label="Matrices as transformations" steps={steps} />;
}
```

Stub `checks.ts` and `checks.test.ts` (A31 replaces both):

```ts
/* Placeholder — A31 replaces this file. */
export interface CheckInputs {
  step: number;
  controls: { turnDeg: number; order: "AB" | "BA" };
  settled: boolean;
  seen: Record<string, boolean>;
}

export function checkMet(i: CheckInputs): boolean {
  return i.settled;
}
```

```ts
import { describe, expect, it } from "vitest";
import { checkMet, type CheckInputs } from "./checks";

describe("matrices checkMet placeholder", () => {
  it("reports only what has settled", () => {
    const i: CheckInputs = { step: 0, controls: { turnDeg: 0, order: "AB" }, settled: false, seen: {} };
    expect(checkMet(i)).toBe(false);
    expect(checkMet({ ...i, settled: true })).toBe(true);
  });
});
```

## Tests (copy exactly)

`src/viz/linear-algebra/matrices-as-transformations/model.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import {
  AB,
  BA,
  FLATTENED3,
  FLAT_THRESHOLD,
  I3,
  INSIDE_OUT3,
  MAX_TURN_DEG,
  MAX_TURN_RAD,
  SHEAR3,
  STRETCH3,
  STRIP_SETTINGS,
  TURN3,
  baseFootprint,
  det3,
  lerpMat3,
  matrixForStep,
  mul3,
  mv3,
  settingForStep,
  strokeDensity,
} from "./model";

describe("matrices-as-transformations 3×3 model", () => {
  it("pins exact determinants and stroke densities (∝ 1/|det A|)", () => {
    expect(det3(I3)).toBeCloseTo(1, 12);
    expect(det3(SHEAR3)).toBeCloseTo(1, 12);
    expect(det3(STRETCH3)).toBeCloseTo(2, 12);
    expect(det3(FLATTENED3)).toBeCloseTo(0.02, 12);
    expect(det3(TURN3)).toBeCloseTo(1, 12);
    expect(det3(AB)).toBeCloseTo(1, 12);
    expect(det3(BA)).toBeCloseTo(1, 12);
    expect(det3(INSIDE_OUT3)).toBeCloseTo(-2, 12);

    expect(strokeDensity(I3)).toBeCloseTo(1, 12);
    expect(strokeDensity(SHEAR3)).toBeCloseTo(1, 12);
    expect(strokeDensity(STRETCH3)).toBeCloseTo(0.5, 12);
    expect(strokeDensity(FLATTENED3)).toBeCloseTo(50, 10);
    expect(strokeDensity(INSIDE_OUT3)).toBeCloseTo(0.5, 12);
    expect(Math.abs(det3(FLATTENED3))).toBeLessThan(FLAT_THRESHOLD);
  });

  it("AB and BA land the block in different places with the same determinant", () => {
    const abCorner = mv3(AB, [1, 1, 1]);
    const baCorner = mv3(BA, [1, 1, 1]);
    expect(abCorner[0]).toBeCloseTo(2.1927, 4);
    expect(abCorner[1]).toBeCloseTo(1, 12);
    expect(abCorner[2]).toBeCloseTo(0.2456, 4);
    expect(baCorner[0]).toBeCloseTo(2.0481, 4);
    expect(baCorner[1]).toBeCloseTo(1, 12);
    expect(baCorner[2]).toBeCloseTo(-0.2133, 4);
    expect(det3(mul3(SHEAR3, TURN3))).toBeCloseTo(det3(SHEAR3) * det3(TURN3), 12);
  });

  it("counts orientation reversal in the 2D base footprint", () => {
    const rigid = baseFootprint(I3);
    const stretch = baseFootprint(STRETCH3);
    const inside = baseFootprint(INSIDE_OUT3);
    expect(rigid.signedArea).toBeCloseTo(1, 12);
    expect(rigid.reversed).toBe(false);
    expect(stretch.signedArea).toBeCloseTo(1.6, 12);
    expect(stretch.reversed).toBe(false);
    expect(inside.signedArea).toBeCloseTo(-1.6, 12);
    expect(inside.reversed).toBe(true);
    expect(inside.points).toHaveLength(4);
  });

  it("maps the six steps and order toggle to the right setting and matrix", () => {
    expect(STRIP_SETTINGS.map((s) => s.id)).toEqual([
      "rigid",
      "shear",
      "stretch",
      "flatten",
      "turn-then-shear",
      "shear-then-turn",
    ]);
    expect(settingForStep(0)).toBe("rigid");
    expect(settingForStep(1)).toBe("shear");
    expect(settingForStep(2)).toBe("stretch");
    expect(settingForStep(3)).toBe("flatten");
    expect(settingForStep(4, "AB")).toBe("turn-then-shear");
    expect(settingForStep(4, "BA")).toBe("shear-then-turn");
    expect(settingForStep(5)).toBe("inside-out");
    expect(matrixForStep(2)).toBe(STRETCH3);
    expect(matrixForStep(4, "AB")).toBe(AB);
    expect(matrixForStep(4, "BA")).toBe(BA);
    expect(matrixForStep(5)).toBe(INSIDE_OUT3);
  });

  it("interpolates matrices and pins the ±50° turn clamp", () => {
    const mid = lerpMat3(I3, STRETCH3, 0.5);
    expect(mid[0]).toBeCloseTo(1.3, 12);
    expect(mid[4]).toBeCloseTo(1.125, 12);
    expect(MAX_TURN_DEG).toBe(50);
    expect(MAX_TURN_RAD).toBeCloseTo((50 * Math.PI) / 180, 12);
  });
});
```

## Steps

1. Delete `form.ts` and `form.test.ts` (broken importers of the old 2×2 model; zero external importers).
2. Replace `model.ts` with the 3×3 bench model above and `model.test.ts` with the test file above.
3. Replace `Scene.tsx`, `checks.ts`, and `checks.test.ts` with the stubs above.
4. Run the CHECK below.

CHECK: npx vitest run src/viz/linear-algebra/matrices-as-transformations && npx tsc --noEmit -p . && npx eslint src/viz/linear-algebra/matrices-as-transformations
COMMIT: feat(viz): replace matrices-as-transformations model with 3x3 cutter's bench arithmetic
