# Heights line (Distributions and sampling) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the abstract CDF/density page at `/atlas/probability/distributions-and-sampling` with the heights line: 1,000 adults sorted by height, sampling as "pick a random place in the line", every number derived and tested.

**Architecture:** A pure model (`heights.ts`) holds the three groups, the 1,000-person line, seeded picks, quarters and the histogram. A pure layout module (`layout.ts`) maps heights and places to SVG coordinates. A presentational `HeightsFigure.tsx` draws the SVG from props. `Explorer.tsx` owns URL state via the existing `useExperiment`, the controls and the reading. Lesson copy, companion text and the verification doc follow the new numbers.

**Tech Stack:** Next.js 16 static export, React, SVG, Vitest (jsdom per file), Playwright e2e. Existing kit: `@/viz/kit/Notebook` (`useExperiment`, `Notebook`, `Range`, `Choices`), `@/viz/kit/math/stats` (`normalCdf`, `normalPdf`, `invertMonotone`), `@/viz/kit/math/rng` (`createRng`), `@/viz/kit/hooks` (`useReducedMotion`).

**Spec:** `docs/superpowers/specs/2026-12-16-heights-sampling-design.md`

## Global Constraints

- No new npm dependencies. SVG only. Warm cream/graphite palette already used by the current `Explorer.tsx` (`#382e27` ink, `#776558` axes, `#9f3e2b` thread, `#d8c6b4` grid).
- Reader-facing text uses plain lesson language: no "plate", "engraving", "ink", "wash". "Place in the line", not "percentile thread". "CDF" may appear only in the "See the working" and "Equations & assumptions" panels.
- Data: women N(161.2, 7.1²), men N(175.1, 7.6²), everyone = ½·women + ½·men. Source: CDC NCHS Vital and Health Statistics Series 3 No. 50 (June 2025), Table 7, https://www.cdc.gov/nchs/data/series/sr_03/sr03-050.pdf
- The line holds `LINE_SIZE = 1000` people. Person `i` (0-based) has height `quantile((i + 0.5) / 1000)`. A pick is a person: `u = rng.next()`, `i = min(999, floor(u * 1000))`.
- Seed fixed at 17. The same URL gives the same pile.
- Motion only after a Pick press, ≤ 600 ms. Under `prefers-reduced-motion: reduce`, new picks appear at once.
- Desktop only for review. Keep the Notebook's existing responsive behaviour; no phone-specific work.
- Respect uncommitted work: commit by explicit path only.

## Review Focus

1. **Picks past the maximum.** Pressing Pick 500 at 1,800 picks must cap at 2,000, not overflow or wrap. *Test in Task 3: `caps picks at 2000`.*
2. **Bars taller than the fixed scale.** With 1 or 10 picks a bin's density can exceed `DENSITY_MAX` = 0.14. The bar must be clipped at the panel edge with a visible caret, not drawn outside the figure. *Test in Task 2: `clips bars over the fixed scale and marks them`.*
3. **Group switch keeps the picks.** Switching group with 500 picks must redraw the same 500 places (same `u` stream) on the new group's line, not reset to 0. *Test in Task 1: `same seed gives the same places across groups`.*
4. **Place at the ends.** Place 0 and place 0.999 must pick person 0 and person 999, with heights 137.84/184.56 (women). They must not return NaN or ±∞. *Test in Task 1: `ends of the line are finite people`.*
5. **Copied URL from the old page.** Old links carry `v.law`, `v.u`, `v.count` and so on. They must load the new page with defaults, not crash. *Test in Task 3: `ignores the old page's URL keys`.*

---

### Task 1: The height model

**Files:**
- Create: `src/viz/probability/distributions-and-sampling/heights.ts`
- Test: `src/viz/probability/distributions-and-sampling/heights.test.ts`

**Interfaces:**
- Produces:
  - `type GroupId = "women" | "men" | "everyone"`; `const GROUP_IDS: readonly GroupId[] = ["women", "men", "everyone"]`; `const GROUP_LABELS: Record<GroupId, string> = { women: "Women", men: "Men", everyone: "Everyone" }`
  - `const LINE_SIZE = 1000`, `const MAX_PICKS = 2000`, `const SEED = 17`
  - `const HEIGHT_RANGE: readonly [number, number] = [130, 210]`, `const BIN_WIDTH = 2` (40 bins)
  - `interface Group { id: GroupId; density(cm: number): number; cdf(cm: number): number; quantile(u: number): number }`
  - `const groups: Record<GroupId, Group>`. `quantile` uses `invertMonotone(cdf, u, 100, 250, 60)`, with u clamped to [1e-9, 1 − 1e-9].
  - `personHeight(group: Group, index: number): number`, which is `quantile((index + 0.5) / LINE_SIZE)`.
  - `personAt(place: number): number`, which is `min(LINE_SIZE − 1, max(0, floor(place * LINE_SIZE)))`.
  - `drawPlaces(count: number, seed = SEED): number[]`, giving `count` values of `rng.next()` from `createRng(seed)`, clamped to `MAX_PICKS`.
  - `quarterCuts(group: Group): [number, number, number]`, the heights at u = 0.25, 0.5, 0.75.
  - `pileDensities(heights: readonly number[]): number[]`, 40 bins: `count / heights.length / BIN_WIDTH`. A height outside HEIGHT_RANGE is clamped into the end bin (none occur for 1,000-person lines; the test proves it).

- [ ] **Step 1: Write the failing tests.** Use these exact values (derived in `docs/verification/distributions-and-sampling.md`). Tolerance is `toBeCloseTo(v, 1)` unless stated.

```ts
it("matches CDC Table 7 percentiles within 0.41 cm", () => {
  const P = [0.05, 0.1, 0.15, 0.25, 0.5, 0.75, 0.85, 0.9, 0.95];
  const women = [149.6, 152.0, 153.9, 156.4, 161.2, 166.1, 168.6, 170.4, 172.5];
  const men = [162.2, 165.2, 167.5, 170.0, 175.2, 180.1, 183.0, 184.8, 187.2];
  P.forEach((p, i) => {
    expect(Math.abs(groups.women.quantile(p) - women[i])).toBeLessThanOrEqual(0.4);
    expect(Math.abs(groups.men.quantile(p) - men[i])).toBeLessThanOrEqual(0.4);
  });
});
it("line ends, quartiles and median per group", () => {
  // [shortest, Q1, median, Q3, tallest]
  const want = { women: [137.84, 156.41, 161.20, 165.99, 184.56], men: [150.09, 169.97, 175.10, 180.23, 200.11], everyone: [139.26, 160.68, 167.91, 175.52, 198.59] };
  for (const id of GROUP_IDS) {
    const g = groups[id];
    const got = [personHeight(g, 0), ...quarterCuts(g).slice(0, 1), quarterCuts(g)[1], quarterCuts(g)[2], personHeight(g, 999)];
    got.forEach((v, i) => expect(v).toBeCloseTo(want[id][i], 1));
  }
});
it("everyone has one hump at 165.3 cm with peak density 0.0352", () => { /* scan 130..210 step 0.01: exactly one local max, at 165.33 ± 0.02, value 0.03521 ± 0.00002 */ });
it("peak densities: women 0.05619, men 0.05249", () => { /* density at the mean, toBeCloseTo(v, 5) */ });
it("densities integrate to 1 over 100..250", () => { /* midpoint rule, 15,000 slices, toBeCloseTo(1, 6) for each group */ });
it("ends of the line are finite people", () => { expect(personAt(0)).toBe(0); expect(personAt(0.999)).toBe(999); expect(personAt(1)).toBe(999); expect(Number.isFinite(personHeight(groups.women, personAt(0)))).toBe(true); });
it("same seed gives the same places across groups", () => { expect(drawPlaces(500)).toEqual(drawPlaces(500)); expect(drawPlaces(10)).toEqual(drawPlaces(500).slice(0, 10)); });
it("caps places at MAX_PICKS", () => { expect(drawPlaces(5000)).toHaveLength(2000); });
it("pile of the whole line sums to area 1 and has no clamped heights", () => { /* heights = 1000 people of each group; all inside HEIGHT_RANGE; sum(d)*BIN_WIDTH = 1 */ });
```

- [ ] **Step 2: Run them and confirm they fail.** Run `npx vitest run src/viz/probability/distributions-and-sampling/heights.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement `heights.ts`** to the interface above. Use `normalCdf`, `normalPdf` and `invertMonotone` from the kit. Everyone's cdf and density are the ½/½ sums.
- [ ] **Step 4: Run the tests and confirm they pass.** Same command. Expected: PASS, 9 tests.
- [ ] **Step 5: Commit.** `git commit -m "Add the heights model: CDC-fitted groups, a 1,000-person line and seeded picks" -- src/viz/probability/distributions-and-sampling/heights.ts src/viz/probability/distributions-and-sampling/heights.test.ts` (after `git add` of the same two paths).

### Task 2: Layout and the figure

**Files:**
- Create: `src/viz/probability/distributions-and-sampling/layout.ts`, `HeightsFigure.tsx`, `heights.css`
- Test: `src/viz/probability/distributions-and-sampling/HeightsFigure.test.tsx` (`// @vitest-environment jsdom`, render with `createRoot` + `act`, as in `src/viz/probability/bayes-rule/Scene.test.tsx`)

**Interfaces:**
- Consumes: everything in Task 1.
- Produces:
  - `layout.ts`: `VIEW = { w: 720, h: 440 }`; `yOfHeight(cm) = 400 − (cm − 130) * 4.5` (130 cm at y 400, 210 cm at y 40); `xOfPlace(place) = 60 + place * 400` (line panel x 60–460); `PILE_X0 = 490`, `PILE_LEN = 210`; `DENSITY_MAX = 0.14`; `barLength(d) = min(d, DENSITY_MAX) / DENSITY_MAX * PILE_LEN`; `QUARTER_FILLS = ["#e6cfa8", "#c9a36a", "#a27f4c", "#7d6142"]`.
  - `HeightsFigure(props: { group: GroupId; places: readonly number[]; newFrom: number; place: number; quarters: boolean })`. `places` are the picked u values. Picks at index ≥ `newFrom` get class `hs-new`, which `heights.css` animates. The figure renders:
    - **The line.** One `<path data-part="skyline">` whose top edge steps through all 1,000 person heights at `xOfPlace((i + 0.5)/1000)` and `yOfHeight(h)`, filled `#382e27` at 0.85 opacity.
    - **The place axis** under the line, with ticks at 0, 25, 50, 75 and 100 % labelled "0%" … "100%", and the caption "Place in the line (shortest → tallest)".
    - **The height axis** on the left, ticks every 10 cm from 130 to 210, labelled "cm".
    - **The pile:** horizontal bars from `PILE_X0`, one `<rect data-part="bar">` per non-empty bin, at the bin's y span, length `barLength(density)`. A bar whose density > DENSITY_MAX also gets a `<path data-part="overflow">` caret at its right end. Over it, the outline `<polyline data-part="outline">` of `density(cm)` for cm 130..210 step 0.5, at x = `PILE_X0 + barLength(density)`. The caption is "Heights picked so far".
    - **The marker:** `<g data-part="marker">` at `xOfPlace(place)` under the line, a red line up to the person's head at `yOfHeight(personHeight(personAt(place)))`, then straight right to `PILE_X0` (the thread). A small dot on the axis at that height.
    - **Recent picks:** for the last ≤ 30 picks, a `<circle data-part="pick">` on the line at the person's head and a matching dot at the pile edge. New ones get class `hs-new`.
    - **Quarters** (when `quarters`): four `<rect data-part="quarter-line">` under the line, each 100 px wide. Four `<rect data-part="quarter-band">` spanning the full width from x 60 to `PILE_X0 + PILE_LEN`, between consecutive cuts. The outer bands run to the shortest and tallest person. Each takes the same `QUARTER_FILLS[k]` at 0.35 opacity, drawn behind everything.
  - `heights.css`: `.hs-new { animation: hs-drop 600ms ease-out both }`, a keyframe from `opacity:0; transform: translateY(-12px)` to rest, and `@media (prefers-reduced-motion: reduce) { .hs-new { animation: none } }`.

- [ ] **Step 1: Write the failing tests.**

```tsx
it("draws one skyline and one bar per non-empty bin", /* places = drawPlaces(500), group everyone: 1 skyline; bar count = number of bins with count > 0 */);
it("puts the thread at the picked person's height", /* place 0.5, group everyone: the thread's horizontal segment y = yOfHeight(personHeight(groups.everyone, 500)) ± 0.01, ending at x = PILE_X0 */);
it("clips bars over the fixed scale and marks them", /* places = drawPlaces(1): its one bar has width PILE_LEN and one overflow caret exists */);
it("shows four quarter bands whose middle two are thinner than the outer two", /* quarters on, everyone: band heights in px = 4.5 × [21.43, 7.23, 7.60, 23.07] ± 0.1 */);
it("marks only new picks as animated", /* places = drawPlaces(20), newFrom 10: exactly 10 .hs-new picks among the pick markers */);
it("keeps every mark inside the view box", /* every rect/path/polyline/circle bbox computed from attributes stays in 0..720 × 0..440 for each group with 2,000 picks */);
```

- [ ] **Step 2: Run them and confirm they fail.** Run `npx vitest run src/viz/probability/distributions-and-sampling/HeightsFigure.test.tsx`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement `layout.ts`, `HeightsFigure.tsx` and `heights.css`.** The figure is pure: no state, no effects. Give it `role="img"` and an `aria-label` that states the group, the number of picks and the marker's place and height in words.
- [ ] **Step 4: Run the tests and confirm they pass.** Expected: PASS, 6 tests.
- [ ] **Step 5: Commit** the four files by path. Message: "Draw the heights line, sideways pile, thread and quarter bands".

### Task 3: The Explorer (state, controls, reading)

**Files:**
- Modify (rewrite): `src/viz/probability/distributions-and-sampling/Explorer.tsx`
- Test: `src/viz/probability/distributions-and-sampling/Explorer.test.tsx` (jsdom; mock `next/navigation` as the Bayes test does; set `location.search` before render)

**Interfaces:**
- Consumes: Tasks 1–2.
- Produces: the default export `Explorer`, registered unchanged in `src/viz/registry.tsx`.
  - `spec = { group: [2, 0, 2, 1], picks: [0, 0, 2000, 1], place: [0.61, 0, 0.999, 0.001], quarters: [0, 0, 1, 1], prev: [0, 0, 2000, 1] }`. `prev` is the pick count before the last press; it drives `newFrom`.
  - Step presets, in this order: `[{ picks: 1, prev: 0 }, { picks: 500, prev: 0 }, { picks: 10, prev: 0 }, { picks: 500, quarters: 1 }, { group: 0, picks: 500 }, { place: 0.5 }]`.
  - Question: "If you pick one adult at random, how tall will they be?"
  - Controls:
    - Three buttons: "Pick 1", "Pick 10", "Pick 500". Each sets `prev: picks` and `picks: min(2000, picks + n)`. A button is disabled at 2,000.
    - `Range` "Place in the line", 0–0.999 step 0.001, formatted as `${(v*100).toFixed(1)}%`.
    - `Choices` "Group" over `GROUP_LABELS`.
    - A toggle button "Split into quarters" with `aria-pressed`.
    - A "Clear picks" button that sets picks 0 and prev 0.
  - Reading, exact template: `Place ${pct}% → person ${i+1} of 1,000, ${h.toFixed(1)} cm.` Then, when picks > 0, ` ${picks} picked so far.` Then, when quarters are on, ` Quarters span ${w1}, ${w2}, ${w3} and ${w4} cm.`, using widths to 0.1 cm (shortest→Q1, Q1→Q2, Q2→Q3, Q3→tallest).
  - Working panel, one paragraph: everyone is lined up from shortest to tallest; a random place u between 0 and 1 picks the person at that place; their height is F⁻¹(u); where the line rises slowly many people share similar heights, so random places land there often. Then name the source in a sentence with the CDC link.

- [ ] **Step 1: Write the failing tests.**

```tsx
it("reads the default place", /* default: text contains "Place 61.0% → person 611 of 1,000, 171.1 cm." (everyone; personHeight(everyone, 610) to 0.1) */);
it("caps picks at 2000", /* ?v.picks=1800: click "Pick 500" → reading contains "2000 picked"; all three Pick buttons disabled */);
it("ignores the old page's URL keys", /* location.search = "?v.law=2&v.u=0.5&v.count=128": renders, reading shows the default place */);
it("step 6 lands on the middle of the line", /* ?step=6 → reading contains "person 501 of 1,000, 167.9 cm" */);
it("quarters reading lists the four widths", /* ?v.quarters=1 → contains "21.4, 7.2, 7.6 and 23.1 cm" */);
```

- [ ] **Step 2: Run them and confirm they fail.** Expected: FAIL on the reading text.
- [ ] **Step 3: Rewrite `Explorer.tsx`** to the interface. Pass `newFrom = useReducedMotion() ? picks : prev`.
- [ ] **Step 4: Run the tests and confirm they pass.** Expected: PASS, 5 tests.
- [ ] **Step 5: Commit** `Explorer.tsx` and `Explorer.test.tsx` by path. Message: "Rebuild Distributions and sampling around picking people from a line sorted by height".

### Task 4: Lesson copy, companion text and old code removal

**Files:**
- Modify: `src/content/curriculum/lessons/probability.ts` (the `distributions-and-sampling` entry only), `src/content/curriculum/dist-lesson.test.ts`, `src/features/companion/fieldNotes.ts` (this slug's note only), `src/features/companion/notes.ts` (this slug only), `src/features/companion/search.ts` (add keys)
- Delete: in `src/viz/probability/distributions-and-sampling/`: `Scene.tsx`, `Scene.test.tsx`, `checks.ts`, `checks.test.ts`, `model.ts`, `model.test.ts`, `finish.test.ts`, `experiment.ts`, `experiment.test.ts`, `draw-floor-bins.ts`, `draw-hopper-gate.ts`, `draw-inset.ts`, `draw-ramp-board.ts`, `draw-u-rule.ts`, and their `.test.ts` files

**Interfaces:**
- Lesson entry. Keep the slug, track, order, title, technique "svg", status, phase, featured, inAI and minutes.
  - `question`: "If you pick one adult at random, how tall will they be?"
  - `summary`: "Line everyone up from shortest to tallest and pick a random place in the line. That is how computers draw a number from any distribution."
  - `interaction`: "Pick people at random from a line of 1,000 adults sorted by height and watch their heights pile up. Split the line into quarters to see where heights are crowded."
  - `tags`: ["density", "quantile", "inverse transform sampling", "gaussian", "histogram", "heights"]
  - `maths`:
    - "Picking a place": `X=F^{-1}(U),\quad U\sim\mathrm{Uniform}(0,1)`
    - "Why it works": `P(F^{-1}(U)\le x)=P(U\le F(x))=F(x)`
    - "Everyone": `p(x)=\tfrac12\,\mathcal N(x;161.2,7.1^2)+\tfrac12\,\mathcal N(x;175.1,7.6^2)`
  - `steps` (title / prompt / observe / claim):
    1. "Pick one person" / "Press Pick 1." / "A random place in the line picks one person, and their height joins the pile." / "A random place gives a random height."
    2. "Pick 500" / "Press Pick 500." / "The pile takes the shape of the outline." / "Picking random places reproduces the population's shape."
    3. "Small piles are noisy" / "Clear the picks, then press Pick 10." / "The bars jump around the outline while the outline stays put." / "A bar's wobble shrinks like one over the square root of the number of picks."
    4. "Equal people, unequal heights" / "Split the line into quarters." / "The middle quarters span 7.2 and 7.6 cm; the outer quarters span 21.4 and 23.1 cm." / "Where heights are crowded, a quarter of the people fits in a narrow range."
    5. "Women only" / "Switch the group to Women." / "The outline is narrower and taller than for everyone." / "The same line idea samples any shape."
    6. "The middle person" / "Move the place to 50%." / "Person 501 of 1,000 is about 167.9 cm." / "Half the line is shorter than the median."
  - `codex`: the summary plus the four claims of steps 1, 2, 4 and 6.
  - `assumptions`:
    - "Heights for adults aged 20 and over follow a normal curve for each sex, fitted to CDC NHANES August 2021–August 2023 percentiles. Every published percentile is within 0.41 cm of the curve."
    - "Everyone means equal numbers of women and men."
    - "Picks are seeded, so the same link shows the same pile. A pick chooses one of the 1,000 people, so the tallest possible pick is the tallest person in the line."
    - "When a cumulative curve has a flat stretch (a range nobody has), the first x reaching the place is used, so empty ranges are never picked."
  - `references`: keep Devroye and Blitzstein & Hwang. Add `{ label: "CDC NCHS, Anthropometric Reference Data, Aug 2021–Aug 2023 (Series 3, No. 50), Table 7", href: "https://www.cdc.gov/nchs/data/series/sr_03/sr03-050.pdf" }`.
- fieldNotes for this slug: `note("toss", "Pick 10", "Pick ten people and compare the bars with the outline. Then pick five hundred.", "I caught every sample. Some of them with my forehead.")`.
- notes.ts for this slug: ["Line everyone up by height. A random place in the line is a random person.", "Where heights are crowded, a quarter of the line covers only a few centimetres.", "Pick ten, then five hundred, and watch the pile settle onto the outline."].
- search.ts: add `"quantile"`, `"inverse transform"` and `"sampling a distribution"`, each mapping to "distributions-and-sampling".

- [ ] **Step 1: Update `dist-lesson.test.ts`** to assert: the six step titles above; step 4's observe contains "7.2 and 7.6 cm"; step 6's observe contains "167.9 cm"; `maths[1].tex` contains `F^{-1}(U)`; and a reference href contains "sr03-050".
- [ ] **Step 2: Run it and confirm it fails.** Run `npx vitest run src/content/curriculum/dist-lesson.test.ts`.
- [ ] **Step 3: Edit the lesson, companion files and search, then delete the old files.**
- [ ] **Step 4: Run** `npx vitest run src/content/curriculum src/features/companion src/viz/probability/distributions-and-sampling`, then `npx tsc --noEmit -p .`. Expected: all pass. No dangling imports of the deleted files (`grep -rn "distributions-and-sampling/\(Scene\|model\|experiment\|checks\|draw-\)" src` is empty).
- [ ] **Step 5: Commit** the edited and deleted paths by path. Message: "Rewrite the sampling lesson copy for the heights line and remove the unused hopper scene".

### Task 5: Verification of every number, and the full gate

**Files:**
- Modify (rewrite): `src/viz/probability/distributions-and-sampling/verification.test.ts`, `docs/verification/distributions-and-sampling.md`

**Interfaces:**
- `verification.test.ts` re-derives every number the page or copy states, independently of `heights.ts`. It implements its own erf by power series (to 1e-15) and its own bisection, then asserts that `heights.ts`, the Explorer readings (Task 3 values) and the lesson copy (step 4 and 6 numbers) all agree with it. It also checks the seeded 2,000-pick pile for each group with a χ² goodness-of-fit test against the discrete 1,000-person line (expected bin probability = people in bin ÷ 1,000). The test passes at α = 0.01; record the χ² values.
- The doc is rewritten in the same structure as today's: the theorem and its proof (unchanged), the data source with the Table 7 rows, the SD fit (least squares with the mean fixed: σ = Σzᵢ(qᵢ − μ) / Σzᵢ²; women 7.0636 → 7.1, men 7.5818 → 7.6) and the model-vs-table residuals, then each stated number with its derivation:
  - the quartiles and quarter widths per group;
  - the one-hump proof for everyone: for an equal mix with roughly equal spreads, two modes need |μ₁ − μ₂| > 2σ, and 13.9 < 2 × 7.1 = 14.2; confirmed numerically, single mode at 165.33 cm;
  - the median person 501 at 167.9 cm;
  - the noise table: the standard error of a bar at 10, 500 and 2,000 picks for the tallest bin;
  - the χ² results. The old section 6 diagnosis moves to a short "History" note saying the page was replaced on 2026-12-16.

- [ ] **Step 1: Write the new verification test.**
- [ ] **Step 2: Run it.** Run `npx vitest run src/viz/probability/distributions-and-sampling`. Expected: PASS. Copy the χ² values it logs into the doc.
- [ ] **Step 3: Rewrite the doc.**
- [ ] **Step 4: Run the full gate.** In PowerShell, run each separately and check its exit code: `npm run lint`, `npm run test`, `$env:NEXT_PUBLIC_QUIZ_RELAY_URL="ws://127.0.0.1:8787"`, `npm run build`, `npm run budget`, `npm run e2e`. Expected: all pass. If an e2e spec drives this page's old controls (for example Thopa's lesson scenes), update it to the new labels in this task.
- [ ] **Step 5: Check in the browser.** At 1366×768, open the page and run through steps 1–6. Screenshot steps 2, 4 and 5. Confirm that the thread meets the pile at the right height, that the quarter bands line up across both panels, and that no text overlaps.
- [ ] **Step 6: Commit** the test and the doc by path. Message: "Prove every number on the heights sampling page against CDC data and independent derivations".
