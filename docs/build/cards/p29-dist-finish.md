# Card P29: the finish gate — distributions-and-sampling stands as a plate

Owner: qwen. Depends on: P28.

## Goal

The `distributions-and-sampling` slice is complete: model, checks, lesson text, scene
frame, and all five drawn elements (u-rule, hopper & gate, ramp board, floor & bins,
Fig. 3 inset) are in place. This card pins what a finish owns — that
`"distributions-and-sampling"` stands in the plate registry and the folder hangs together
end to end under the design's exact numbers — with one `finish.test.ts`, then runs the
lesson's full check through `npm run build`. Both contract actions (registering the slug,
deleting old `form.ts`/`data.ts`) verify as no-ops on the current tree; the card records
the evidence and keeps the conditional branch in Steps should anything have drifted.

## Read

- `src/viz/plate-lessons.ts` lines 1–8 — `"distributions-and-sampling"` is already on
  line 6 among the nine plate slugs (registration is a NO-OP).
- `src/viz/registry.tsx` line 15 — routes `"distributions-and-sampling"` to
  `./probability/distributions-and-sampling/Scene` (`DistributionsScene`).
- `docs/build/cards/p11-bayes-finish.md` (whole) — house pattern for a finish card where
  both registration and old-file deletion are no-ops.
- `docs/build/cards/p20-dist-model.md` — `DEFAULT_SEED`, `INSET_US`, `PILE_N`,
  `distributions`, `drawSamples`, `pileCounts`.
- `docs/build/cards/p21-dist-checks.md` — `MIN_FALLEN`, `START`, `checkMet`.

## Files

- Create: `src/viz/probability/distributions-and-sampling/finish.test.ts`

No Modify or Delete lines: both contract actions verify as no-ops below.

## The two contract actions — verified no-ops

- **Registration (NO-OP).** `src/viz/plate-lessons.ts` line 6 already lists
  `"distributions-and-sampling"`. Nothing to add.
- **Old files (NO-OP).** `src/viz/probability/distributions-and-sampling/` contains no
  `form.ts` and no `data.ts`. Nothing to delete.

## Interface — `finish.test.ts`

Pure node test (no jsdom, no canvas) importing only `@/viz/plate-lessons`, `./model`, and
`./checks`. Pins:
1. `isPlateLesson("distributions-and-sampling")` is `true`.
2. The folder hangs together: `distributions`, `drawSamples`, `pileCounts`, `START` (6
   steps), `MIN_FALLEN` (`1000`), and `checkMet` all answer.
3. The design's numbers hold end to end: seeded 2,000-grain normal pile peaks at bin 20
   (170), exponential crowds left (bin 0 = 657, bin 39 = 0), bimodal leaves a thin gap
   between humps (bins 18–19 = 24 vs peak bins 12 = 96, 26 = 112), and Fig. 3's five
   equal u-drops produce unequal landings whose middle gap is more than twice the steep
   gaps.

## Tests (copy exactly)

Create `src/viz/probability/distributions-and-sampling/finish.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { isPlateLesson } from "@/viz/plate-lessons";
import { DEFAULT_SEED, INSET_US, PILE_N, distributions, drawSamples, pileCounts } from "./model";
import { MIN_FALLEN, START, checkMet } from "./checks";

describe("distributions-and-sampling finish", () => {
  it("the lesson stands as a plate", () => {
    expect(isPlateLesson("distributions-and-sampling")).toBe(true);
  });

  it("the folder hangs together: model, checks and six steps all answer", () => {
    expect(START).toHaveLength(6);
    expect(MIN_FALLEN).toBe(1000);
    expect(checkMet({ step: 1, controls: { n: 999 }, settled: true, seen: { poured: true } })).toBe(false);
    expect(checkMet({ step: 1, controls: { n: 1000 }, settled: true, seen: { poured: true } })).toBe(true);
  });

  it("the design's numbers hold end to end across all three boards and Fig. 3", () => {
    const norm = pileCounts(drawSamples(distributions.normal, PILE_N, DEFAULT_SEED));
    expect(norm[20]).toBe(170);

    const exp = pileCounts(drawSamples(distributions.exponential, PILE_N, DEFAULT_SEED));
    expect(exp[0]).toBe(657);
    expect(exp[39]).toBe(0);

    const bi = pileCounts(drawSamples(distributions.bimodal, PILE_N, DEFAULT_SEED));
    expect(bi[12]).toBe(96);
    expect(bi[18]).toBe(24);
    expect(bi[26]).toBe(112);

    const lands = INSET_US.map((u) => distributions.bimodal.quantile(u));
    expect(lands[2] - lands[1]).toBeGreaterThan(2 * (lands[1] - lands[0]));
  });
});
```

## Steps

1. Verify the two contract actions against the tree: confirm
   `"distributions-and-sampling"` is already on line 6 of `src/viz/plate-lessons.ts`
   (no-op) and confirm neither `form.ts` nor `data.ts` exists in
   `src/viz/probability/distributions-and-sampling/` (no-op).
2. Create `finish.test.ts` exactly as above. Run
   `npx vitest run src/viz/probability/distributions-and-sampling/finish.test.ts` — green.
3. Run the full CHECK below through `npm run build`, then write the report.

CHECK: npx vitest run src/viz/probability/distributions-and-sampling && npx tsc --noEmit -p . && npx eslint src/viz/probability/distributions-and-sampling && npm run build
COMMIT: feat(viz): finish distributions-and-sampling copperplate scene
