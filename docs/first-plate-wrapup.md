# First plate — wrap-up, 9 Dec 2026

Record of everything done on branch `redesign/atlas-of-plates` (HEAD `95701ae`)
toward the Atlas of Plates direction: every lesson becomes a React-mounted
copperplate carrying its full teaching apparatus inside the plate itself.
The first plate is **matrices-as-transformations → PL. XXII**; the user reviews
it before the other seven tracks proceed.

This document is the session record. The SDD working ledger
(`.superpowers/sdd/2026-12-08-first-plate/progress.md`, gitignored) holds the
same rulings plus the per-task review verdicts; the two agree as of this writing.

---

## 1. Decisions recorded (session plan §10 + pre-flight)

Answered by the user and carried into every task:

- **Teaching content lives in the lesson `.ts` files** — `claim?: string` was
  added to `LessonStep` (Task 3). No per-plate `teaching.ts`.
- **No sound** on the plates.
- **Hero reports struck** — HF/HM/HL/HA and `spike-glove.html` are gone.
- **Spec roman-numeral numbering wins** — matrices is PL. XXII.
- **Copy the full kit** including `fonts/`, `test3d.html`, `README.md` —
  `fonts.css` references `fonts/`, so omitting it breaks `@font-face` on
  every plate.
- **PlateStage writes `window.__ft`** (frame log); only the three hero
  sketches (`frontispiece`, `attention`, `landscape`) write it themselves.
- **Frame budget is advisory, not a gate** — the median is load-dependent
  (227 ms cold, 0.80 ms warm in the smoke spot-check).
- **Tests**: add `jsdom` devDep, extend vitest `include` to `*.test.tsx`,
  per-file `@vitest-environment jsdom` docblock on component tests.
- **Task 4 self-check** = e2e smoke spec + dev-server screenshots
  (`shot.mjs` shoots files under the repo root, not Next routes).
- **Route** is `/atlas/linear-algebra/matrices-as-transformations`
  (`(site)/atlas/[track]/[slug]`).

---

## 2. Task 1 — the plate kit into `src/viz/plate/` — COMPLETE

Commits `4da10a3..8666c6f` (baseline `4da10a3` → `6a51b10` move → `8666c6f`
README path fixes). Review: **approved, 0 Critical / 0 Important**.

What landed: `sheet.js`, `pull.js`, `burin3d.js`, `fonts.css`, `CREDITS.md`,
`engine/` (burin, plate, wash, copper), `fonts/`, `test3d.html`, `README.md`.

Rulings: the README's Lemo-Opuscar mentions are kept (kit documentation, same
standing as `CREDITS.md`) but its stale paths were fixed inline (`8666c6f`).
The `burin3d.js` catcher `.replace` fragility is pre-existing kit code — parked.

## 3. Task 2 — `PlateStage`, mounting a plate in React — COMPLETE

Commits `59457a8` (feature) → `ac65278` (fix round 1), BASE `8666c6f`.
TDD held: RED (4 tests, import unresolved) → GREEN (4/4); full suite 1578 green;
`tsc` + eslint clean.

Review: **needs fixes** — 0 Critical, 2 Important, 6 Minor. Fix round 1
(`ac65278`) addressed both Importants: `onStep`/`setStep` normalised to step
indices at PlateStage's boundary (+ deep-link pull init), and kit
`sheet.stop()` + `pull.dispose()` end the loop on unmount. Re-review: all
findings addressed, no new Critical/Important breakage.

Deferred Minors (for the final whole-branch review): fixed pull path vs the
ruler (carried into Task 4 as a decision — `pull.dispose()` makes a re-cut
clean); no `.catch` on `createSheet` (PlateStage.tsx:120); keyboard test name
overclaims "full parity" (pins only ArrowRight); the mount-identity trap is
undocumented in the PlateMount docblock; missing trailing newlines + a
redundant `sheet.invalidate()` after `pull.set`; double `onStep` notification
per step change (PlateStage.tsx:238-239); StrictMode cleanup race — if cleanup
beats `createSheet` resolution the sheet's loop is orphaned (dev-only).

## 4. Task 3 — `PlateMargin`, the teaching margin — COMPLETE

Commits `ba18f70` (feature) → `95701ae` (fix round 1), BASE `ac65278`.
Delivered: `claim?: string` on `LessonStep`; `PlateMargin({ steps, status,
step, setStep })` porting LessonHud's observation log, Pinyon Script marginalia,
and a server-rendered codex carrying every claim. TDD RED→GREEN on first
implementation; 6/6 tests, full suite 1586 green, tsc/eslint clean,
console-clean (only environmental DEP0205).

Review: **needs fixes** — 0 Critical, 1 Important (context reach violated the
pure-presentational mandate), 4 Minor. Ruling: move `step`/`setStep` to PROPS.
Fix round 1 (`95701ae`): all four parts of the ruling hold; the silent-failure
mode is now a compile error (required props); the sixth test (dots/Back/Next →
setStep wiring) is sound and kept. Re-review: **all findings addressed**. The
codex judgement call was **ratified** (LessonCodex renders reference material,
not per-step claims — brief wording updated, not the code).

Deferred: claim duplication between PlateStage's caption and the codex region
(**Task 4's Scene to watch**); `key={s.title}`/`key={note}` uniqueness
assumptions (PlateMargin.tsx:42,55,87,99); two pre-existing tsc casing errors
(reverse-sampling/Scene.tsx); margin page layout deferred to Task 4. Minors
from the first review also deferred: no live region on the log; inline
fontFamily pins Pinyon Script to the page.

---

## 5. Task 4 — the matrices plate — IN PROGRESS (controller-implemented)

### Rulings carried (a–h)

- **(a)** the hero's pull follows the ruler (`pathPt`); PlateStage's path is
  fixed and `pull.js` had no setter → **added `setPath(fn)`** to pull.js's api,
  scene re-cuts in `build()`.
- **(b)** the hero's `onFreeDrag` turns the specimen; PlateStage doesn't pass
  it → **added a settable `onFreeDrag`** to pull.js's api.
- **(c)** PlateStage maps pull state ↔ step index 1:1 (six steps, six states);
  the Scene defines its own six states — the hero supplies the engraving
  apparatus, the lesson supplies the state list.
- **(d)** PlateMargin wiring: `status` = `{met, notes}` from the Scene's state;
  `steps` from the curriculum (`findLesson`). matrices IS a HUD lesson
  (`hud.ts:10`), so its page wraps the Scene in LessonHud's floating panels
  while PlateMargin duplicates the HUD's observation log — for this first
  plate the user review checkpoint judges the page layout.
- **(e)** self-check = e2e smoke spec + dev-server screenshots at each state
  (`?p=` deep-links the pull), `?still`, 375px, reduced motion; frame budget
  advisory.
- **(f)** drop the hero's `clipView` workaround (matrices.html:287-301) — the
  fix now lives in `burin3d.js` (line 111).
- **(g)** port the hero's CODEX constant (matrices.html:51-58) into the plate's
  codex via `host.codex(html)`.
- **(h)** the pull's keyboard is canvas-scoped (pull.js:79), not window —
  verified: PlateStage's `onKey` skips `defaultPrevented`, so focused-canvas
  arrows don't double-move; the smoke spec's body-level ArrowRight →
  `?step=2` survives.

### State on disk (uncommitted — keep, don't redo)

- **`src/viz/plate/pull.js`** — `setPath(fn)` + `set onFreeDrag(fn)` setters
  added (rulings a/b). Uncommitted.
- **`src/viz/linear-algebra/matrices-as-transformations/Scene.tsx`** — chunk 1,
  **457 lines**. Contains: the header docblock; mat3 maths (`det3`, `lerpMat3`,
  `mul3`, `rotY`, `mv3`); the six matrices (`I3`, `SHEAR3`, `STRETCH` det 2,
  `TURN3`, `AB`/`BA`, `FLATTENED` det 0.02, `INSIDE_OUT` det −2); the six
  `STATES` (name/sub/full/A/yaw/cap) per the committed mapping;
  `matAt`/`yawAt`/`stateOf`/`num`; `CODEX`; layout interfaces +
  `layoutOf`/`pathPt`; `STATE_DESC`; engraving constants (ELEV/FOV/MAXFREE/
  WASH_ON/CORNERS/SHADOW_K/FIELDS/TONE); the component scaffold (refs, `log`,
  `swapOrder`, `reset`, swapRef/resetRef effects, the latch refs
  `pulledRef`/`triesRef`/`prevDetRef`); and the mount through
  cameras/materials/meshes/shadow/borderInk/`pull.setPath`+`onFreeDrag`/
  `?yaw=` deep-link/`host.onKey`/`host.onStep`. **The file ends after the
  `host.onStep` handler — mid-mount.**

### The committed six-state mapping

| State | Matrix | Observation the claim states |
|---|---|---|
| 0 | identity | "Two pins lock the plane" |
| 1 | shear | "A neuron reads one shadow" *(claim bridges)* |
| 2 | stretch, det = 2 | "Area is the determinant" |
| 3 | flattened, det = 0.02 | "Flat loses information" |
| 4 | A·B ≠ B·A | "Order matters" |
| 5 | inside-out, det = −2 | "Where flat walls end" *(claim bridges)* |

### Teaching checks (re-keyed from the old divine Scene, dumped to
`C:\Users\suran\AppData\Local\Temp\old-scene.tsx`)

Latch via `metRef` (reset on step change); checks run in the draw loop against
the live `host.step` + values:

- step 0 — the mark pulled off station 0 (`pulledRef` flag, plane gave way).
- step 1 — free-drag turn past a threshold (~0.6 rad).
- step 2 — `|det| ≈ 2` within 0.15, plus a log when det crosses zero
  (mirror / inside-out), tracked by `prevDetRef`.
- step 3 — `det < FLAT` (`FLAT = 0.05`, from `./model`).
- step 4 — `ordersSeenRef` has both `AB` and `BA`.
- step 5 — turn tally past ~π·0.85 (or tries), tracked by `triesRef`.

### Key facts for resumption

- **Build timing**: `createSheet` runs `build` before it resolves (sheet.js
  line 128), so the Scene's `sceneRef` is null at first build — the initial
  scene setup goes in the **mount**; the Scene's `build()` only fires on
  orientation flips.
- **Grid mapping**: PlateStage wrapper gets `[grid-area:stage]`; PlateMargin
  wrapper gets `[grid-area:panel]` + `data-hud-panel` (triggers the desktop
  `:has([data-hud-panel])` three-column rule in `site.css`). LessonScene
  (the registry) renders the Scene as a direct child of `.hud-frame`, so the
  fragment wrappers are correct.
- **Mount stability**: PlateStage's effect deps are `[mount, label]` — `mount`
  must be useCallback-stable; it captures only stable setters/refs
  (`setMet`/`setNotes`/`log`/`swapRef`/`resetRef`), so deps stay small.
- **The pull's mark**: PlateStage's frame wrapper draws it (`pullRef.current?.draw(ctx)`);
  the Scene draws the **ruler furniture** (ticks, station names/roman numerals,
  ruler name) — not the mark.
- **`pull.onChange`** fires with `pull.target`; PlateStage converts to index →
  `setStep`. Small drags within station 0's basin keep step 0, so step 0's
  pulled-flag met check can fire before the reader leaves.
- **`moving`** in the sheet loop comes from `onFrame` handlers — the pull's
  spring keeps the loop alive on its own; the Scene's `busy` return only
  controls redraws. `reset`/`swap` keyboard handlers must call
  `sheet.invalidate()` to wake the loop (already wired in chunk 1).
- **`three@0.185.1` ships no types** — `THREE` is `any` through JS inference;
  no friction. `plate-*` classes are intentionally bare (no CSS matches them yet).
- **No `bash` on PATH** — use `& "C:\Program Files\Git\bin\bash.exe" <script>`
  for SDD scripts under `C:\Users\suran\.cache\opencode\npm\git-superpowers-*\...`.

---

## 6. What remains for Task 4 (next session starts here)

1. **Append the rest of the mount** to `Scene.tsx` (edit on the unique trailing
   `host.onStep` block): the draw loop (wash bloom `det < 0 → WASH_ON`,
   `setMaterials`/`setPeriods(portrait ? 2 : 1)`, view rects from `LY`,
   `poseSolid`, `burin.render()`, `border.draw`, title/PL. XXII/fig labels/det
   roundel/leader/ruler via `engraveText`, caption on state change via
   `sheet.caption(STATES[st].cap)`, `host.describe(STATE_DESC[st])`,
   `return busy || t < 7`); the re-keyed teaching checks (above);
   `host.codex(CODEX)`; `build(layout)` re-cutting the border + updating `LY`;
   `dispose()` calling `burin.dispose()`; close `mount`'s useCallback deps.
2. **Append the JSX**: `<PlateStage mount={mount} label={LABEL}
   description={STATE_DESC[0]} />` in a `[grid-area:stage]` wrapper +
   `<PlateMargin steps={steps} status={{ met, notes }} step={step}
   setStep={setStep} />` in a `[grid-area:panel]` wrapper with `data-hud-panel`.
3. **Add `claim`** to the six steps in `src/content/curriculum/lessons/linear-algebra.ts`
   (lines 139-170) + a copy-pass aligning `summary`/`interaction`/`inAI` to
   plate-world vocabulary.
4. **Self-check** (ruling e): `npm run build && npx playwright test
   e2e/smoke.spec.ts`; dev-server screenshots at all six states (`?p=`
   deep-links the pull), `?still`, 375px, reduced motion; verify the smoke
   spec's body-level ArrowRight → `?step=2` survives.
5. **Commit**: `git add src/viz/linear-algebra/matrices-as-transformations
   src/content/curriculum/lessons/linear-algebra.ts src/viz/plate/pull.js` +
   `git commit -m "feat(viz): the matrices plate — first copperplate lesson
   with its teaching margin"`.
6. **Write `task-4-report.md`** (six-state mapping, self-check output,
   screenshot paths, keyboard finding, TDD evidence); dispatch its reviewer;
   ledger the Minors.
7. **Planned stop**: show the user screenshots at each state + the margin;
   do not proceed to the next track until they approve.

---

## 7. Working tree at wrap-up

```
 M src/viz/linear-algebra/matrices-as-transformations/Scene.tsx   (chunk 1, 457 lines)
 M src/viz/plate/pull.js                                          (setPath + onFreeDrag setters)
```

Both are **keep, don't redo**. Nothing else is staged or modified.