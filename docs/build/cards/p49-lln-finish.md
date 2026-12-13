# Card P49: the finish gate — lln-and-clt stands as a plate

Owner: qwen. Depends on: P48.

## Goal

Close out the `lln-and-clt` slice: verify that `"lln-and-clt"` is registered in `src/viz/plate-lessons.ts` (already present — NO-OP), verify that no leftover `form.ts` or `data.ts` exist in `src/viz/probability/lln-and-clt/` (already absent — NO-OP), add `finish.test.ts` joining the plate registry, model and checks end to end against the design's exact numbers, and run the full check through `npm run build`.

## Read

- `src/viz/plate-lessons.ts` lines 1–8 — confirms `"lln-and-clt"` is already in `plateLessons` on line 6 (registration is a NO-OP).
- `src/viz/registry.tsx` line 17 — confirms `LlnCltScene` default export is routed for `"lln-and-clt"`.
- `src/viz/probability/lln-and-clt/model.ts` and `checks.ts` — exports verified end to end by `finish.test.ts`.

## Files

- Create: `src/viz/probability/lln-and-clt/finish.test.ts`

## Contract actions — both verified NO-OPs

1. **Plate registration:** `"lln-and-clt"` is ALREADY listed in `src/viz/plate-lessons.ts` line 6 (`new Set([..., "lln-and-clt"])`). Do NOT edit `src/viz/plate-lessons.ts`; `finish.test.ts` pins `isPlateLesson("lln-and-clt") === true`.
2. **Legacy files:** `src/viz/probability/lln-and-clt/` contains neither `form.ts` nor `data.ts`. Confirm via directory listing; nothing to delete.

## Tests (copy exactly)

Create `src/viz/probability/lln-and-clt/finish.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { isPlateLesson } from "@/viz/plate-lessons";
import {
  GRAIN_IDS,
  SACK_COUNT,
  SCOOP_COUNTS,
  TALLY_COLS,
  parentOf,
  sackWeights,
  sampleStats,
  tallyBins,
} from "./model";
import { MIN_GRAINS, START, checkMet } from "./checks";

describe("lln-and-clt finish", () => {
  it("stands registered as a plate lesson", () => {
    expect(isPlateLesson("lln-and-clt")).toBe(true);
  });

  it("joins model constants and six-step checks cleanly", () => {
    expect(SCOOP_COUNTS).toEqual([1, 2, 5, 30]);
    expect(GRAIN_IDS).toEqual(["skewed", "bimodal", "uniform", "spike"]);
    expect(SACK_COUNT).toBe(1500);
    expect(TALLY_COLS).toBe(48);
    expect(START).toHaveLength(6);
    expect(MIN_GRAINS).toBe(2);
  });

  it("holds the design's exact numbers end to end", () => {
    const exp = parentOf("skewed");
    expect(exp.mean).toBeCloseTo(0.19, 2);
    expect(exp.sd).toBeCloseTo(0.18, 2);
    expect(exp.sd / Math.sqrt(30)).toBeCloseTo(0.033, 3);

    // n = 1 wears the parent's left cliff; n = 2 rounds it off and moves the peak inward.
    const t1 = tallyBins(sackWeights("skewed", 1));
    const t2 = tallyBins(sackWeights("skewed", 2));
    expect(t1.peakCol).toBe(0);
    expect(t2.peakCol).toBeGreaterThan(0);

    // Every grain narrows by √30 at n = 30.
    for (const id of GRAIN_IDS) {
      const p = parentOf(id);
      const s = sampleStats(sackWeights(id, 30));
      const ratio = s.sd / (p.sd / Math.sqrt(30));
      expect(ratio).toBeGreaterThan(0.94);
      expect(ratio).toBeLessThan(1.06);
    }

    // Step 6 requires trying at least two grains at n = 30.
    expect(
      checkMet({ step: 5, controls: { scoops: 30, grain: "skewed" }, settled: true, seen: { grainsCount: 1 } }),
    ).toBe(false);
    expect(
      checkMet({ step: 5, controls: { scoops: 30, grain: "bimodal" }, settled: true, seen: { grainsCount: 2 } }),
    ).toBe(true);
  });
});
```

## Steps

1. Confirm `"lln-and-clt"` is in `src/viz/plate-lessons.ts` and that neither `form.ts` nor `data.ts` exists in `src/viz/probability/lln-and-clt/`.
2. Create `src/viz/probability/lln-and-clt/finish.test.ts` exactly as above.
3. Run the full CHECK below including `npm run build`.

CHECK: npx vitest run src/viz/probability/lln-and-clt && npx tsc --noEmit -p . && npx eslint src/viz/probability/lln-and-clt && npm run build
COMMIT: feat(viz): verify lln-and-clt finish gate and full build
