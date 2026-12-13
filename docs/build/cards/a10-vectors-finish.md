# Card A10: vectors-and-dot-product finish — end-to-end gate and build

Owner: qwen. Depends on: A3, A9.

## Goal

Close the `vectors-and-dot-product` slice: verify the two finish-card contract actions (registration in `src/viz/plate-lessons.ts` is a **NO-OP** because `"vectors-and-dot-product"` is already registered on line 6; no `form.ts` or `data.ts` exist in this folder), add `finish.test.ts` pinning the end-to-end sundial and word-rose numbers, and run the full check through `npm run build`.

## Read

- `src/viz/plate-lessons.ts` lines 1–8 — confirms `"vectors-and-dot-product"` is already in `plateLessons` (NO-OP).
- `src/viz/registry.tsx` line 20 — confirms dynamic import of `./linear-algebra/vectors-and-dot-product/Scene`.
- `docs/build/cards/a1-vectors-model.md` and `docs/build/cards/a2-vectors-checks.md` — exports and pinned numbers.

## Files

- Create: `src/viz/linear-algebra/vectors-and-dot-product/finish.test.ts`

(No edit to `src/viz/plate-lessons.ts` — already registered. No deletions — neither `form.ts` nor `data.ts` exists.)

## Interface

`finish.test.ts` — pure Node test (no jsdom), importing `@/viz/plate-lessons`, `./model`, and `./checks`:
- Pins `isPlateLesson("vectors-and-dot-product") === true`.
- Pins `START[0]` gives `dot ≈ 3.12` (two decimals), `START[2]` gives `dot < 0`, `START[3]` starts at unit length `1` and doubling to `2` doubles `dot` without changing `cosine`.
- Pins `START[4]` starts where reach and direction agree on `"chord"`, turning to `100°` produces a reach/direction disagreement (`"arch"` vs `"line"`), and `restsOn` is absent from `./checks`.

## Tests (copy exactly)

Create `src/viz/linear-algebra/vectors-and-dot-product/finish.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { isPlateLesson } from "@/viz/plate-lessons";
import { ROD, analysePair, leaderByCosine, leaderByDot, polar, queryAtAngle, words } from "./model";
import { START, checkMet } from "./checks";
import * as checksModule from "./checks";

describe("vectors-and-dot-product finish", () => {
  it("stands as a registered plate lesson with no legacy restsOn export", () => {
    expect(isPlateLesson("vectors-and-dot-product")).toBe(true);
    expect("restsOn" in checksModule).toBe(false);
    expect(typeof checkMet).toBe("function");
    expect(words).toHaveLength(10);
  });

  it("holds the sundial and word-rose numbers end to end", () => {
    const s0 = START[0];
    const p0 = analysePair(polar(s0.angleDeg, s0.len), ROD);
    expect(p0.dot).toBeCloseTo(3.12, 2);

    const p2 = analysePair(polar(START[2].angleDeg, START[2].len), ROD);
    expect(p2.dot).toBeLessThan(0);

    const p3One = analysePair(polar(START[3].angleDeg, START[3].len), ROD);
    const p3Two = analysePair(polar(START[3].angleDeg, START[3].len * 2), ROD);
    expect(p3Two.dot).toBeCloseTo(2 * p3One.dot, 10);
    expect(p3Two.cosine).toBeCloseTo(p3One.cosine, 12);

    const qStart = queryAtAngle(START[4].queryDeg);
    expect(leaderByDot(qStart)).toBe(leaderByCosine(qStart));
    const qDiff = queryAtAngle(100);
    expect(leaderByDot(qDiff)).not.toBe(leaderByCosine(qDiff));
  });
});
```

## Steps

1. Verify `"vectors-and-dot-product"` is present in `src/viz/plate-lessons.ts` (NO-OP) and confirm neither `form.ts` nor `data.ts` exists in `src/viz/linear-algebra/vectors-and-dot-product/`.
2. Create `finish.test.ts` exactly as above.
3. Run the CHECK below through `npm run build`.

CHECK: npx vitest run src/viz/linear-algebra/vectors-and-dot-product && npx tsc --noEmit -p . && npx eslint src/viz/linear-algebra/vectors-and-dot-product && npm run build
COMMIT: feat(viz): finish vectors-and-dot-product copperplate scene
