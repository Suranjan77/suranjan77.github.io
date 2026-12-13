# Card P41: lln-and-clt checks — six step gates, restsOn removed

Owner: qwen. Depends on: P40.

## Goal

Replace P40's stub `checks.ts` and `checks.test.ts` with the real six-step gates for the weighbridge and chalk wall: `START` per step (crank detent, grain, shelf availability, and whether the chalk wall is open) and `checkMet({ step, controls, settled, seen })`. The old `restsOn`, `REST_EPS` and `MIN_PARENTS` exports and their tests are permanently deleted — nothing outside the folder ever imported them.

## Read

- `docs/lessons/probability.md` lines 243–275 — the Control and Steps sections: crank detents 1, 2, 5, 30; grain fixed at exponential on steps 1–5; grain shelf live from step 6 only; step 6 requires trying at least two grains at n = 30.
- `src/viz/probability/lln-and-clt/model.ts` — `SCOOP_COUNTS`, `type GrainId`, `type ScoopCount`.
- `src/viz/probability/lln-and-clt/checks.ts` — P40's stub replaced by this card.

## Files

- Modify: `src/viz/probability/lln-and-clt/checks.ts`
- Modify: `src/viz/probability/lln-and-clt/checks.test.ts`

## Interface

Pure module: imports only `SCOOP_COUNTS`, `type GrainId`, `type ScoopCount` from `./model`. No DOM, no engine, no React. No `restsOn`, no `REST_EPS`, no `MIN_PARENTS`.

```ts
import { SCOOP_COUNTS, type GrainId, type ScoopCount } from "./model";

/** Minimum distinct grains the reader must try on step 6 ("Any parent"). */
export const MIN_GRAINS = 2;

/** Arrival state of each of the six steps. */
export interface StepStart {
  /** Detent index into SCOOP_COUNTS (0 → 1, 1 → 2, 2 → 5, 3 → 30). */
  crankIndex: number;
  /** Grain loaded in the bin on arrival. */
  grain: GrainId;
  /** False on step 1 (empty plaster wall); true on steps 2–6. */
  wallOpen: boolean;
  /** True only on step 6, when the reader may swap grains on the shelf. */
  shelfLive: boolean;
}

export const START: readonly StepStart[] = [
  { crankIndex: 0, grain: "skewed", wallOpen: false, shelfLive: false }, // 1. The parent
  { crankIndex: 0, grain: "skewed", wallOpen: true, shelfLive: false },  // 2. n = 1
  { crankIndex: 1, grain: "skewed", wallOpen: true, shelfLive: false },  // 3. n = 2
  { crankIndex: 2, grain: "skewed", wallOpen: true, shelfLive: false },  // 4. n = 5
  { crankIndex: 3, grain: "skewed", wallOpen: true, shelfLive: false },  // 5. n = 30
  { crankIndex: 3, grain: "skewed", wallOpen: true, shelfLive: true },   // 6. Any parent
];

/** Snap a continuous dial value in [0, 3] to the nearest scoop detent. */
export function snapCrankIndex(v: number): number {
  return Math.max(0, Math.min(SCOOP_COUNTS.length - 1, Math.round(v)));
}

export function scoopsAt(crankIndex: number): ScoopCount {
  return SCOOP_COUNTS[snapCrankIndex(crankIndex)];
}

export interface Seen {
  /** Number of distinct grains viewed at n = 30 on step 6 (starts at 1 for the arrival grain). */
  grainsCount: number;
}

export interface CheckInputs {
  step: number;
  controls: { scoops: ScoopCount; grain: GrainId };
  settled: boolean;
  seen: Seen;
}

export function checkMet(i: CheckInputs): boolean {
  switch (i.step) {
    case 0:
      // Step 1 ("The parent"): exponential grain shown above an empty wall.
      return i.controls.grain === "skewed";
    case 1:
      // Step 2 ("n = 1"): crank settled at 1 scoop per sack.
      return i.settled && i.controls.scoops === 1;
    case 2:
      // Step 3 ("n = 2"): crank settled at 2 scoops per sack.
      return i.settled && i.controls.scoops === 2;
    case 3:
      // Step 4 ("n = 5"): crank settled at 5 scoops per sack (red chalk bell over tally).
      return i.settled && i.controls.scoops === 5;
    case 4:
      // Step 5 ("n = 30"): crank settled at 30 scoops per sack (σ/√30 narrowing).
      return i.settled && i.controls.scoops === 30;
    case 5:
      // Step 6 ("Any parent"): n = 30, settled, and at least two distinct grains tried.
      return i.settled && i.controls.scoops === 30 && i.seen.grainsCount >= MIN_GRAINS;
    default:
      return false;
  }
}
```

Consumer contract (implemented by P43): on every step arrival `host.onStep(step)`, the scene resets the grain-seen set to `new Set([START[step].grain])` **before** writing `START[step]` into the crank and grain-choice controls, so programmatic arrival never inflates `grainsCount` past 1.

## Tests (copy exactly)

Replace `src/viz/probability/lln-and-clt/checks.test.ts` wholesale with:

```ts
import { describe, expect, it } from "vitest";
import {
  MIN_GRAINS,
  START,
  checkMet,
  scoopsAt,
  snapCrankIndex,
  type CheckInputs,
} from "./checks";

const at = (over: Partial<CheckInputs> = {}): CheckInputs => ({
  step: 0,
  controls: { scoops: 1, grain: "skewed" },
  settled: true,
  seen: { grainsCount: 1 },
  ...over,
});

describe("START and crank snapping", () => {
  it("pins the six step arrival states", () => {
    expect(START).toHaveLength(6);
    expect(START.map((s) => scoopsAt(s.crankIndex))).toEqual([1, 1, 2, 5, 30, 30]);
    expect(START.map((s) => s.wallOpen)).toEqual([false, true, true, true, true, true]);
    expect(START.map((s) => s.shelfLive)).toEqual([false, false, false, false, false, true]);
    for (const s of START) expect(s.grain).toBe("skewed");
  });

  it("snaps continuous crank values to the four detent indices", () => {
    expect(snapCrankIndex(-1)).toBe(0);
    expect(snapCrankIndex(0.4)).toBe(0);
    expect(snapCrankIndex(0.6)).toBe(1);
    expect(snapCrankIndex(2.4)).toBe(2);
    expect(snapCrankIndex(2.6)).toBe(3);
    expect(snapCrankIndex(9)).toBe(3);
    expect([0, 1, 2, 3].map(scoopsAt)).toEqual([1, 2, 5, 30]);
  });
});

describe("checkMet", () => {
  it("step 1 passes when the exponential parent is loaded", () => {
    expect(checkMet(at({ step: 0 }))).toBe(true);
    expect(checkMet(at({ step: 0, settled: false }))).toBe(true);
    expect(checkMet(at({ step: 0, controls: { scoops: 1, grain: "uniform" } }))).toBe(false);
  });

  it("steps 2–5 require the crank settled at 1, 2, 5, then 30 scoops", () => {
    expect(checkMet(at({ step: 1, controls: { scoops: 1, grain: "skewed" } }))).toBe(true);
    expect(checkMet(at({ step: 1, settled: false, controls: { scoops: 1, grain: "skewed" } }))).toBe(false);
    expect(checkMet(at({ step: 1, controls: { scoops: 2, grain: "skewed" } }))).toBe(false);

    expect(checkMet(at({ step: 2, controls: { scoops: 2, grain: "skewed" } }))).toBe(true);
    expect(checkMet(at({ step: 2, controls: { scoops: 5, grain: "skewed" } }))).toBe(false);

    expect(checkMet(at({ step: 3, controls: { scoops: 5, grain: "skewed" } }))).toBe(true);
    expect(checkMet(at({ step: 3, controls: { scoops: 2, grain: "skewed" } }))).toBe(false);

    expect(checkMet(at({ step: 4, controls: { scoops: 30, grain: "skewed" } }))).toBe(true);
    expect(checkMet(at({ step: 4, settled: false, controls: { scoops: 30, grain: "skewed" } }))).toBe(false);
    expect(checkMet(at({ step: 4, controls: { scoops: 5, grain: "skewed" } }))).toBe(false);
  });

  it("step 6 requires n = 30, settled, and at least two grains tried", () => {
    expect(MIN_GRAINS).toBe(2);
    expect(
      checkMet(at({ step: 5, controls: { scoops: 30, grain: "skewed" }, seen: { grainsCount: 1 } })),
    ).toBe(false);
    expect(
      checkMet(at({ step: 5, controls: { scoops: 30, grain: "bimodal" }, seen: { grainsCount: 2 } })),
    ).toBe(true);
    expect(
      checkMet(at({ step: 5, settled: false, controls: { scoops: 30, grain: "bimodal" }, seen: { grainsCount: 2 } })),
    ).toBe(false);
    expect(
      checkMet(at({ step: 5, controls: { scoops: 5, grain: "bimodal" }, seen: { grainsCount: 3 } })),
    ).toBe(false);
  });

  it("rejects out-of-range steps", () => {
    expect(checkMet(at({ step: -1 }))).toBe(false);
    expect(checkMet(at({ step: 6, controls: { scoops: 30, grain: "bimodal" }, seen: { grainsCount: 3 } }))).toBe(false);
  });
});
```

## Steps

1. Replace `checks.test.ts` with the file above and run `npx vitest run src/viz/probability/lln-and-clt/checks.test.ts` — red.
2. Replace `checks.ts` with the implementation above (confirming `restsOn` is absent). Re-run — green.
3. Run the CHECK below.

CHECK: npx vitest run src/viz/probability/lln-and-clt && npx tsc --noEmit -p . && npx eslint src/viz/probability/lln-and-clt
COMMIT: feat(viz): add six-step checks for lln-and-clt and remove restsOn
