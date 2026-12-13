# Card A1: the vectors-and-dot-product model — sundial arithmetic and mason's words

Owner: qwen. Depends on: K6.

## Goal

Replace the `vectors-and-dot-product` lesson's model and test wholesale for the new copperplate design ("The sundial and the word-rose", `docs/lessons/linear-algebra.md` lines 23–111), dropping the old pull-station machinery (`STATIONS`, `stationOf`, `modeOf`, `arrowAt`) and replacing the old animal/vehicle/fruit toy words with the design's ten mason's words (*stone, arch, plumb, chord, course, mortar, joint, level, square, line*). Also stub `Scene.tsx` (preserving the default export `VectorsScene` imported by `src/viz/registry.tsx` line 20) and `checks.ts`/`checks.test.ts` so the folder compiles cleanly while A2–A10 rebuild it.

One resolved arithmetic pin from the design: line 40 says "30° to start, length 2 units" while lines 48, 78 and the lesson's `claim` pin the starting value at **3.12**. With `b = (2, 0)` and `θ = 30°`, `1.8 × 2 × cos 30° = 3.1177 ≈ 3.12` (whereas length 2 gives 3.46). Therefore `LEN_START = 1.8` for steps 1–3, and step 4 (*Twice as long*) starts at `LEN_UNIT = 1.0` so doubling to `LEN_DOUBLE = 2.0` fits inside the 330 px dial (`2 × 142.5 = 285 px < 330 px`) and takes two half-unit notches.

## Read

- `docs/lessons/linear-algebra.md` lines 23–111 — the design (Composition, Steps, Honesty).
- `src/viz/linear-algebra/vectors-and-dot-product/model.ts` lines 1–132 — existing exports to keep or drop.
- `src/viz/linear-algebra/vectors-and-dot-product/Scene.tsx` line 171 — confirms default export `VectorsScene`.
- `src/viz/kit/math/vec.ts` lines 1–40 — `angleBetween`, `cosine`, `dot`, `norm`, `project`, `Vec2`.

## Files

- Modify: `src/viz/linear-algebra/vectors-and-dot-product/model.ts` (replace whole file)
- Modify: `src/viz/linear-algebra/vectors-and-dot-product/model.test.ts` (replace whole file)
- Modify: `src/viz/linear-algebra/vectors-and-dot-product/Scene.tsx` (replace with stub; A4 rewrites it)
- Modify: `src/viz/linear-algebra/vectors-and-dot-product/checks.ts` (replace with stub; A2 rewrites it)
- Modify: `src/viz/linear-algebra/vectors-and-dot-product/checks.test.ts` (replace with stub; A2 rewrites it)

## Interface

`model.ts` — pure, imports only `@/viz/kit/math/vec`:

- `ROD: Vec2 = [2, 0]` — the fixed east–west rod `b`.
- `DEG = Math.PI / 180`
- `ANGLE_START = 30`, `ANGLE_RIGHT = 90`, `ANGLE_BEHIND = 115`
- `LEN_START = 1.8` (gives `a · b = 3.1177 ≈ 3.12` at 30°), `LEN_UNIT = 1`, `LEN_DOUBLE = 2`, `LEN_MAX = 2.2`
- `QUERY_LEN = 1.5`, `QUERY_START = 120`, `QUERY_STEP = 5`
- `polar(angleDeg: number, len: number): Vec2`
- `PairAnalysis` & `analysePair(a: Vec2, b: Vec2): PairAnalysis` — exact `{ dot, normA, normB, cosine, angleDeg, signedAngle, projection, shadow }`; zero vector yields `cosine: NaN`, `angleDeg: NaN`, `signedAngle: 0`, `shadow: 0`.
- `Word` (`{ word: string; vector: Vec2 }`) and `words: readonly Word[]` — ten hand-placed toy mason's words:
  - `stone: [1.65, 0.45]`, `mortar: [1.05, 0.42]`, `course: [1.55, -0.25]`, `joint: [1.00, -0.30]`
  - `arch: [-0.45, 1.65]`, `chord: [-0.85, 1.50]`, `line: [-0.15, 1.15]`
  - `plumb: [-0.40, -1.60]`, `level: [-1.05, -1.25]`, `square: [-0.12, -1.08]`
- `Ranked` (`Word & { cosine: number; dot: number }`)
- `rankByDot(query: Vec2, vocabulary = words): Ranked[]` — sorted descending by `dot`.
- `rankBySimilarity(query: Vec2, vocabulary = words): Ranked[]` — sorted descending by `cosine`.
- `leaderByDot(query: Vec2): string` and `leaderByCosine(query: Vec2): string`.
- `queryAtAngle(angleDeg: number): Vec2` — `polar(angleDeg, QUERY_LEN)`.
- Removed: `STATIONS`, `stationOf`, `modeOf`, `arrowAt`, `queryAt`, `ANGLE_I/II/III`, `LEN_SHORT/LONG`.

Stub `Scene.tsx` (default export MUST be `VectorsScene`; imports nothing from `./model` or `./checks`):

```tsx
"use client";

/* Placeholder while the sundial and word-rose are rebuilt — A4 replaces this file. */
import { useMemo } from "react";
import { findLesson } from "@/content/curriculum";
import PlateStage, { type PlateMount } from "@/viz/plate/PlateStage";
import { B, borderInk, engraveText, FONTS } from "@/viz/plate/engine/index.js";

export default function VectorsScene() {
  const lesson = useMemo(() => findLesson("vectors-and-dot-product"), []);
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
        engraveText(ctx, "Vectors", 960, 100, { font: FONTS.roman, size: 30, track: 0.14 });
        return false;
      },
    };
  };
  return <PlateStage mount={mount} label="Vectors and dot-product similarity" steps={steps} />;
}
```

Stub `checks.ts` and `checks.test.ts` (A2 replaces both; `restsOn` is already absent):

```ts
/* Placeholder — A2 replaces this file. */
export interface CheckInputs {
  step: number;
  controls: { angleDeg: number; len: number; queryDeg: number; mode: "reach" | "direction" };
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

/* Placeholder — A2 replaces this file. */
describe("checkMet placeholder", () => {
  it("reports only what has settled", () => {
    const i: CheckInputs = {
      step: 0,
      controls: { angleDeg: 30, len: 1.8, queryDeg: 120, mode: "reach" },
      settled: false,
      seen: {},
    };
    expect(checkMet(i)).toBe(false);
    expect(checkMet({ ...i, settled: true })).toBe(true);
  });
});
```

## Tests (copy exactly)

Replace `src/viz/linear-algebra/vectors-and-dot-product/model.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import {
  ANGLE_BEHIND,
  ANGLE_RIGHT,
  ANGLE_START,
  LEN_DOUBLE,
  LEN_START,
  LEN_UNIT,
  QUERY_START,
  ROD,
  analysePair,
  leaderByCosine,
  leaderByDot,
  polar,
  queryAtAngle,
  rankByDot,
  rankBySimilarity,
  words,
} from "./model";

describe("vectors and dot product — sundial arithmetic", () => {
  it("agrees between the component and geometric definitions", () => {
    const a = [1.3, -0.4] as const;
    const b = [0.2, 2.1] as const;
    const r = analysePair(a, b);
    expect(r.dot).toBeCloseTo(1.3 * 0.2 + -0.4 * 2.1, 12);
    expect(r.dot).toBeCloseTo(r.normA * r.normB * r.cosine, 12);
  });

  it("reads 3.12 at the starting 30° rod against b = (2, 0)", () => {
    const r = analysePair(polar(ANGLE_START, LEN_START), ROD);
    expect(r.dot).toBeCloseTo(3.12, 2);
    expect(r.shadow * r.normB).toBeCloseTo(r.dot, 12);
    expect(r.cosine).toBeCloseTo(Math.cos((30 * Math.PI) / 180), 12);
  });

  it("casts no shadow at 90° and a negative one behind the pivot", () => {
    const edge = analysePair(polar(ANGLE_RIGHT, LEN_START), ROD);
    expect(edge.dot).toBeCloseTo(0, 12);
    expect(edge.shadow).toBeCloseTo(0, 12);
    expect(edge.angleDeg).toBeCloseTo(90, 10);

    const behind = analysePair(polar(ANGLE_BEHIND, LEN_START), ROD);
    expect(behind.dot).toBeLessThan(0);
    expect(behind.shadow).toBeLessThan(0);
  });

  it("doubles the dot product without moving the cosine when a doubles", () => {
    const one = analysePair(polar(ANGLE_START, LEN_UNIT), ROD);
    const two = analysePair(polar(ANGLE_START, LEN_DOUBLE), ROD);
    expect(two.dot).toBeCloseTo(2 * one.dot, 12);
    expect(two.cosine).toBeCloseTo(one.cosine, 12);
  });

  it("returns NaN cosine for the zero vector instead of dividing by zero", () => {
    const r = analysePair([0, 0], ROD);
    expect(Number.isNaN(r.cosine)).toBe(true);
    expect(r.dot).toBe(0);
    expect(r.shadow).toBe(0);
  });
});

describe("the ten mason words and query ranking", () => {
  it("lists the ten design words", () => {
    expect(words.map((w) => w.word)).toEqual([
      "stone", "mortar", "course", "joint", "arch", "chord", "line", "plumb", "level", "square",
    ]);
  });

  it("starts at 120° where reach and direction agree on chord", () => {
    const q0 = queryAtAngle(QUERY_START);
    expect(leaderByDot(q0)).toBe("chord");
    expect(leaderByCosine(q0)).toBe("chord");
  });

  it("changes the reach leader within two 5° turns and disagrees with direction at 100°", () => {
    expect(leaderByDot(queryAtAngle(110))).toBe("arch");
    expect(leaderByDot(queryAtAngle(100))).toBe("arch");
    expect(leaderByCosine(queryAtAngle(100))).toBe("line");
  });

  it("cycles through at least five distinct leaders around the rose", () => {
    const seen = new Set<string>();
    for (let deg = 0; deg < 360; deg += 5) seen.add(leaderByDot(queryAtAngle(deg)));
    expect(seen.size).toBeGreaterThanOrEqual(5);
  });

  it("ignores query length when ranking by direction (cosine)", () => {
    const short = rankBySimilarity(polar(100, 0.2)).map((w) => w.word);
    const long = rankBySimilarity(polar(100, 5.0)).map((w) => w.word);
    expect(short).toEqual(long);
    const dots = rankByDot(queryAtAngle(100)).map((w) => w.dot);
    expect([...dots].sort((a, b) => b - a)).toEqual(dots);
  });
});
```

## Steps

1. Replace `model.ts` and `model.test.ts` per Interface and Tests above.
2. Replace `Scene.tsx`, `checks.ts`, and `checks.test.ts` with the stubs above.
3. Run the CHECK below and verify all tests pass with zero TypeScript or lint errors.

CHECK: npx vitest run src/viz/linear-algebra/vectors-and-dot-product && npx tsc --noEmit -p . && npx eslint src/viz/linear-algebra/vectors-and-dot-product
COMMIT: feat(viz): replace vectors-and-dot-product model with sundial and mason words
