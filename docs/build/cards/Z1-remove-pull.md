# Card Z1: the pull is gone — PlateStage, pull.js, test3d.html, the kit docs

Owner: qwen. Depends on: every lesson finish card (the last cards of the lesson rows).
Z2a, Z2b and Z3 run after this card; this card does not depend on them.

## Goal

Delete the drag "pull" mechanism. Every redesigned lesson steps with `host.controls`
(K5) and its scene card rewrites the old scene first, so after every lesson finish card
no scene reads `host.pull` any more.

- Delete `src/viz/plate/pull.js` and the kit's 3D specimen page
  `src/viz/plate/test3d.html` (its only remaining consumer). Do not read either file.
- `PlateStage.tsx`: remove every `pull` reference (regions below). Keep `toIndex`/`toState`
  (module-local helpers, lines 73–74 — still used by the hook and the step effect),
  `lastIndexRef` and `stepListeners` (the `onStep` mechanism the K5 tests pin).
- `PlateStage.test.tsx`: delete the six pull-dependent test sites listed below; keep
  every other test, except the two figcaption pins in the C test, verbatim.
- `PlateStage.tsx` figcaption (line 409): the ruler's `aria-valuetext` was the only
  place that said `Step X of Y`; once the ruler is gone the sr-only figcaption carries
  the position (`Step 2 of 3: <claim>`), so the smoke test's step-restoration check
  (`e2e/smoke.spec.ts`, `getByText(/^Step 2 of/)`) and screen readers still hear it.
- `src/viz/plate/README.md`, `src/viz/plate/CREDITS.md`: the doc edits below.
- `src/viz/plate/controls/dial.js`, `path.js`, `point.js`: comments only — any mention
  of the pull/ruler becomes wording about steps and `host.controls`.
- `burin3d.js` STAYS: the linear-algebra scenes use it. Only `test3d.html` is deleted.

## Files

- Delete: `src/viz/plate/pull.js`
- Delete: `src/viz/plate/test3d.html`
- Modify: `src/viz/plate/PlateStage.tsx`
- Modify: `src/viz/plate/PlateStage.test.tsx`
- Modify: `src/viz/plate/README.md`
- Modify: `src/viz/plate/CREDITS.md`
- Modify: `src/viz/plate/controls/dial.js`
- Modify: `src/viz/plate/controls/path.js`
- Modify: `src/viz/plate/controls/point.js`

## Read

- `docs/build/RULES.md`
- `src/viz/plate/PlateStage.tsx` (all — 412 lines)
- `src/viz/plate/PlateStage.test.tsx` (all — 297 lines)
- `src/viz/plate/README.md` (all — 152 lines)
- `src/viz/plate/CREDITS.md` (all — 15 lines)
- `src/viz/plate/controls/dial.js` lines 1–5, `controls/path.js` lines 1–12 and 120–126,
  `controls/point.js` lines 1–5

## Interface

`PlateHost` loses `readonly pull: PlatePull`; everything else on it is unchanged.
`sheet.hook` keeps its 0..1 contract: `shot.mjs` calls `window.sketch.set(p)`, so the
hook's `set` still takes 0..1 and converts with `toIndex` itself.

The figure's sr-only figcaption becomes `Step {step + 1} of {steps.length}: {claim}`
when the lesson has steps, and stays exactly `{claim ?? description}` when it has none
(the specimen mounts and the ready tests pass no steps). It remains the figure's only
`aria-live` region; `e2e/smoke.spec.ts` pins it.

## Tests

`PlateStage.test.tsx` — delete exactly these six sites (find them by title; the line
numbers are from the current file):

1. "reports the pull's state to the lesson as a step index (0.5 of 6 steps → 3)" (~77)
2. "labels the ink canvas as a slider carrying the plate's name" (~85)
3. "operates the pull from the keyboard, with full parity (arrows step 0.04)" (~92)
4. "moves the pull to the lesson's step: setStep(3) on a 6-step lesson parks the pull at 3/5" (~103)
5. the whole `// --- A1: the pull drives the lesson` section (~130–165): all three tests
   in it (drag → step 3, no-snap mid-drag, Back/Next springs the pull to 0.4)
6. "E2: the slider carries aria-valuetext naming the observation" (~173)

Keep verbatim, untouched: "the sheet reports ready" (~72), the frame-loop-on-unmount
test (~111), E1 (~168), the codex C test (~189), F1 (~196), F2 (~204), F5 (~216), the
whole K5 block (~224 "a scene that never reads host.pull gets no ruler", ~230, ~235,
~243 "without a ruler, window.sketch drives the steps", ~250, ~258 deep-link, ~264,
~274 "unmounting removes the controls' proxies" — its null-slider expectation stays),
and both K6 tests (~282, ~293). No new tests.

One edit to a kept test (not a deletion) — the figcaption pins in the C test
("the caption is the step's prompt and the description is its claim", ~179). It renders
a 6-step lesson; its two `figcaption` assertions change with the new format:

- the step-1 render: `toBe("Claim 1")` → `toBe("Step 2 of 6: Claim 1")`
- the step-4 render: `toBe("Claim 4")` → `toBe("Step 5 of 6: Claim 4")`

The two caption pins (`"Prompt 1"`, `"Prompt 4"`) and everything else in the test stay.

Two mechanical follow-ups the deletions force:

- Line 11 `import { act, useState } from "react";` — `useState` is only used by the
  deleted A1 section; the import becomes `import { act } from "react";`.
- The header comment (lines 2–9) mentions "the pull"; reword that clause away (the sheet,
  the `sheet.hook` ↔ `onStep` wiring and the labelled canvas are PlateStage's own).

## Steps

1. `PlateStage.test.tsx`: the six deletions, the import fix, the header reword, and the
   two C-test figcaption pins (Tests section above).
2. `PlateStage.tsx`, in this order:
   - Header comment (lines 3–20): rewrite. It describes the pull as the step control;
     after this card the mount is: `createSheet` fills the stage (paper, ink, caption);
     the scene receives the sheet and the K1 control registry on the host; `sheet.hook`
     keeps the `window.sketch` test hook alive (`set(p)` 0..1 → the lesson's step,
     `get` → the current step as 0..1); `onStep` listeners always receive an index and
     `setStep(n)` takes an index.
   - Delete `import { createPull } from "./pull.js";` (line 28).
   - Delete `type PlatePull = ReturnType<typeof createPull>;` (line 34).
   - Delete `readonly pull: PlatePull;` and its doc comment (lines 50–51) from
     `PlateHost`.
   - Delete `const pullRef = useRef<PlatePull | null>(null);` (line 102); reword the
     `lastIndexRef` comment (103–104) so it no longer mentions the sheet's pull handler
     (the step effect announces a change exactly once — that is all it needs to say).
   - Delete the `runPull` declaration and its two-line comment (lines 152–154).
   - Frame wrapper: delete `pullRef.current?.draw(ctx);` (line 195) and reword the
     comment above it (line 193: "The controls' marks are cut last, on top of the
     engraving.").
   - `sheet.hook` (lines 213–223): both branches collapse — `set` always does
     `live.current.setStep?.(toIndex(p, live.current.stepCount)); sheet.invalidate();`
     and `get` always returns
     `toState(live.current.step, live.current.stepCount)`. Reword the comment (214–215:
     the hook is the test's hand: it moves the lesson's step).
   - `host.setStep` (lines 241–247): always `live.current.setStep?.(n);` — delete the
     `ruler` branch; reword the comment (241–242: the host asks the lesson directly).
   - Delete the entire lazy `get pull()` getter and its leading comment (lines
     283–319). It sits in the `host` object literal after `sheet, controls,` — removing
     it removes `pull` from the host the scene receives.
   - Cleanup: delete `runPull?.dispose()` (~347) and `pullRef.current = null` (~351);
     reword the surrounding comment (345–346) so it no longer mentions the ruler.
   - Step effect (lines 362–380): collapse to the no-pull branch —
     `if (step !== lastIndexRef.current) { lastIndexRef.current = step; for (const fn of stepListeners.current) fn(step); }`;
     reword the comments (362–368) so they describe only that.
    - Figcaption (line 409): prepend the step position the ruler used to announce
     through `aria-valuetext`. The figcaption becomes two expressions: first,
     when `steps` is non-empty, the template literal
     `` `Step ${step + 1} of ${steps.length}: ` ``; second, the existing
     `steps?.[step]?.claim ?? desc`, unchanged. A lesson with steps reads
     `Step 2 of 6: <claim>`; one without steps keeps today's caption exactly
     (the specimen mounts and the ready tests pass no steps). The figcaption
     stays the figure's only `aria-live` region; `e2e/smoke.spec.ts`'s
     step-restoration check (`getByText(/^Step 2 of/)`, ~line 60) depends on this.
3. Delete `src/viz/plate/pull.js` and `src/viz/plate/test3d.html`.
4. `src/viz/plate/README.md`:
   - Line 7: drop the "`test3d.html` (3D, in this directory) and" clause; the
     "Working examples:" line keeps only the external 2D engine example.
   - Line 16: delete the `pull.js` row from the Files table.
   - Line 28: delete `import { createPull } from './pull.js';` from the page skeleton.
   - Line 32: replace the pull-based hook line with
     `sheet.hook({ set: v => { /* move the scene's state to v (0..1) */ }, get: () => state });`
   - Line 44: "(the pull invalidates for you when it moves)" → "(the controls invalidate
     for you when they move)".
   - Line 50: "`set(p)` must put the main pull at `p` instantly." → "`set(p)` must move
     the scene's state to `p` instantly."
   - Line 77: "only when the pull value has moved enough" → "only when the state has
     moved enough".
   - Self-check section (lines 93–106): delete the three `shot.mjs` command lines and
     the "first line … last two" paragraph. Replace with: `tools/shot.mjs` shoots any
     static page in the repository (it serves the repo itself, waits for
     `window.sketch.ready`, then calls `window.sketch.set(p)` per `--p=` value):
     `node tools/shot.mjs <page.html> <out-dir>/<id> --p=0,0.5,1`. Keep the final
     paragraph (lines 105–106, "Exit 0, then READ every PNG …") unchanged.
   - Section header line 108 "Container mode, debug hooks and the pull API (9 Dec 2026)"
     → "Container mode and debug hooks (9 Dec 2026)"; delete the Pull bullet
     (lines 115–116, including the `?p=` deep-link sentence) entirely; keep the other
     two bullets (110–114) unchanged.
   - Delete the closing `host.pull` paragraph (lines 150–152).
   - Line 3 mentions `sketches/plates/` — leave it; card Z3 owns that fix.
5. `src/viz/plate/CREDITS.md` line 13: "`burin3d.js`, `sheet.js`, `pull.js`: ours." →
   "`burin3d.js`, `sheet.js`: ours." Keep everything else.
6. Controls comments only (no behaviour change): `controls/dial.js` line 2;
   `controls/path.js` lines 2, 4, 6, 10 and 123; `controls/point.js` line 2 — wherever
   they mention the pull or the ruler, say steps and `host.controls` instead. `path.js`
   keeps its own `?p=` deep-link (line 21 reads the URL param) — that is the path
   control's, not the pull's; do not touch its behaviour.
7. Grep guard: `host.pull`, `createPull` and `pull.js` appear nowhere in `src/` except
   the K5 negative test's name and its assertion lines. Then run the CHECK.

## Behaviour checklist

- [ ] `pull.js` and `test3d.html` are gone; nothing in `src/` imports them.
- [ ] `PlateHost` has no `pull`; `toIndex`/`toState`, `lastIndexRef`, `stepListeners`
      and the `onStep`/`setStep` contract all still work (the K5 tests prove it).
- [ ] The six test sites are deleted and nothing else in the test file changed; the
      whole plate suite passes.
- [ ] `sheet.hook` still answers `set(p)` in 0..1 (shot.mjs contract).
- [ ] The README and CREDITS describe only what exists.
- [ ] `npm run build` passes — no scene still reads `host.pull`.

CHECK: npx vitest run src/viz/plate && npx tsc --noEmit -p . && npx eslint src && npm run build
COMMIT: Z1: the pull is gone (plate kit)