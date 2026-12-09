# The first plate: matrices as transformations (PL. XXII)

The reference for the first plate: what is built, the rulings it was built
under, and the review findings the build agent works from. **The order of work
is in [next-steps.md](next-steps.md)**; this file holds the detail each step
points to. It replaces `first-plate-wrapup.md` and `first-plate-review.md`
(9 Dec 2026) and Task 4 of the archived implementation plan
([archive/2026-12-08-first-plate-plan.md](archive/2026-12-08-first-plate-plan.md)).

Line numbers refer to the files on disk at HEAD `b6e2d13` plus the two
work-in-progress files listed in §0.4.

---

## 0. Where it stands

### 0.1 Done (Tasks 1–3, reviewed and approved)

| Task | Commits | What landed |
|---|---|---|
| 1. Plate kit into `src/viz/plate/` | `6a51b10`, `8666c6f` | `sheet.js`, `pull.js`, `burin3d.js`, `engine/` (MIT, vendored), `fonts/`, `fonts.css`, `test3d.html`, `README.md`, `CREDITS.md` |
| 2. `PlateStage` | `59457a8`, `ac65278` | Mounts a plate in React; pull ↔ step conversion at its boundary; `sheet.stop()` + `pull.dispose()` on unmount; `jsdom` + `*.test.tsx` in vitest |
| 3. `PlateMargin` | `ba18f70`, `95701ae` | `claim?: string` on `LessonStep`; observation log, challenge ✓, script marginalia, claims codex; purely presentational (all props) |

### 0.2 Decisions in force

- Teaching content lives in the lesson `.ts` files (`claim` on each step). No per-plate `teaching.ts`.
- No sound. Hero reports HF/HM/HL/HA and `spike-glove.html` are struck.
- The numbering in the spec wins: matrices is **PL. XXII**.
- PlateStage writes the frame log `window.__ft` (but see F5). The frame budget is advisory, not a gate.
- Component tests use a per-file `@vitest-environment jsdom` docblock.
- Route: `/atlas/linear-algebra/matrices-as-transformations`.
- One codex, server-rendered (`plates-session-plan.md` §4.5). This settles §C below.
- **States 1 and 5 are retitled** to what the plate draws (A4-d, decided 9 Dec 2026).

### 0.3 Task 4 rulings (a–h), still binding

- **(a)** The pull follows the ruler (`pathPt`). `pull.js` gains `setPath(fn)`, and the scene re-cuts it in `build()`.
- **(b)** `pull.js` gains a settable `onFreeDrag`, which turns the specimen.
- **(c)** Pull state ↔ step index is 1:1 (six states, six steps). The hero supplies the apparatus; the lesson supplies the state list.
- **(d)** PlateMargin gets `status = {met, notes}` from the Scene and `steps` from `findLesson`. (The page layout is reworked by D2.)
- **(e)** Self-check: the e2e smoke spec plus dev-server screenshots at each state (`?p=`), with `?still`, at 375 px, and with reduced motion.
- **(f)** Drop the hero's `clipView` workaround; it lives in `burin3d.js:111` now.
- **(g)** The hero's codex text moves into the single codex (see §C).
- **(h)** The pull's keyboard handling is scoped to the canvas (`pull.js:84`). PlateStage's `onKey` skips `defaultPrevented` events, so arrows don't double-move.

### 0.4 Work in progress, committed as WIP (keep; don't redo)

- `src/viz/plate/pull.js`: the `setPath(fn)` and `set onFreeDrag(fn)` setters (rulings a/b).
- `src/viz/linear-algebra/matrices-as-transformations/Scene.tsx`: chunk 1, 487 lines. It has the maths, the six
  matrices, `STATES`, `CODEX`, layouts, `pathPt`, the engraving constants, the component
  scaffold and the mount up to the `host.onStep` handler. **The file ends
  partway through the mount, so it doesn't compile.** It is committed as WIP so the
  branch could be pushed. `tsc` and `npm run build` fail on this branch until §0.7 is done.
  (CI only runs on `main`.)
- The old divine Scene is in git at `3f8ba17:src/viz/linear-algebra/matrices-as-transformations/Scene.tsx`
  (`git show 3f8ba17:<path>`), for porting the teaching logic.

### 0.5 The six states (retitled)

| State | Matrix | Observation title |
|---|---|---|
| 0 | identity | Two pins lock the plane → rewrite for the cube (A4) |
| 1 | shear | **A shear keeps the volume** |
| 2 | stretch, det = 2 | Area is the determinant → "Volume is the determinant" |
| 3 | flattened, det = 0.02 | Flat loses information |
| 4 | A·B vs B·A | Order matters |
| 5 | inside out, det = −2 | **Below zero, the solid turns inside out** |

### 0.6 Facts needed to resume the Scene

- `createSheet` runs `build` before it resolves (`sheet.js:128`), so initial
  scene setup goes in the **mount**. The Scene's `build()` only fires on
  orientation flips.
- PlateStage's effect deps are `[mount, label]`. `mount` must stay
  `useCallback`-stable and capture only stable setters and refs.
- PlateStage draws the pull's mark. The Scene draws the ruler furniture (ticks,
  station numerals, ruler name).
- The sheet loop is kept alive by `onFrame` handlers (the pull's spring). The Scene's
  `busy` return only controls redraws. Keyboard handlers that change state
  call `sheet.invalidate()`.
- `three@0.185.1` ships no types, so `THREE` is `any`.
- Git Bash isn't on PATH for the SDD scripts. Use `& "C:\Program Files\Git\bin\bash.exe" <script>`.

### 0.7 What the rest of the mount must do

Append this after the trailing `host.onStep` block in `Scene.tsx`, as amended by the findings below:

- **Draw loop:** the wash bloom (`det < 0 → WASH_ON`), `setMaterials`,
  `setPeriods(portrait ? 2 : 1)`, view rects from `LY`, `poseSolid`,
  `burin.render()`, `border.draw`, then the title, PL. XXII, figure labels, det roundel,
  leader and ruler via `engraveText`. Return `busy || t < 7`. The caption and description
  come from the lesson (§C), not from `STATES[].cap` / `STATE_DESC`.
- **Teaching checks:** through a tested `checkMet` (§B).
- **`build(layout)`** re-cuts the border and updates `LY`. **`dispose()`** calls
  `burin.dispose()`. Close `mount`'s `useCallback` deps.
- **JSX:** `<PlateStage mount={mount} label={LABEL} />` and `<PlateMargin steps
  status={{met, notes}} step setStep />`, in the plate layout from D2.

---

## Review findings (9 Dec 2026)

Each finding has an id (A1, B3, …), the **evidence** (file:line), **why** it
matters, the **fix**, and **done when**: the test or check that proves it is
fixed. One finding is one task for the build agent; do them in the order in
[next-steps.md](next-steps.md).

Severity: **A = blocker** (the plate cannot work in the site without it) ·
**B–E = must fix before the user's review checkpoint** · **F = robustness, fix
during Task 4** · **G = cleanup after approval**.

---

## A. Blockers

### A1. Dragging the pull never changes the lesson step

- **Evidence.** `PlateStage.tsx:157`:
  `pull.onChange(() => { for (const fn of listeners) fn(toIndex(pull.target, …)); })`
  only notifies the scene's `onStep` listeners. Nothing in that path calls
  `live.current.setStep`. Only `host.setStep` (line 176) reaches the lesson.
- **Why.** The plan requires that the pull and the observation log be "two views of one
  state" (`plates-session-plan.md` §4.2). As built, dragging the mark leaves the margin, the
  `?step=` URL, LessonHud and `host.step` on the old step. The scene's
  teaching checks read `host.step`, so they would check the wrong
  observation. The old wrap-up said "PlateStage converts to index →
  setStep", but the code doesn't do that. The test at `PlateStage.test.tsx:75` only
  asserts the scene listener. It passes `setStep: () => {}` and never checks it.
- **Fix.** In the `pull.onChange` handler, compute `idx = toIndex(pull.target, stepCount)`.
  When `idx` differs from the last reported index, call
  `live.current.setStep?.(idx)` and then notify the scene listeners once.
- **Snap trap, which must be fixed in the same change.** The `[step]` effect
  (`PlateStage.tsx:237-240`) calls `pull.set(toState(step))`, and `instant` defaults to
  `true` (`pull.js:107`). Once A1 is in, crossing a station mid-drag
  → setStep → effect → `pull.set` snaps the mark onto the station under
  the reader's hand. Guard the effect: if `toIndex(pull.target) === step`, do
  nothing. Otherwise (Back/Next/dots) call `pull.set(toState(step), false)`
  so the mark springs there. Drop the effect's own `stepListeners.forEach`, because
  the `pull.onChange` path already notifies. That also removes the double
  `onStep` notification that was deferred as a Minor.
- **Done when.** New tests in `PlateStage.test.tsx`:
  (1) `sketch.set(0.5)` on a 6-step lesson calls the lesson's `setStep` with `3`,
  exactly once; (2) a simulated drag that crosses stations 0→1→2 leaves `pull.target`
  equal to the dragged value, not a station value; (3) changing the provider's
  `step` from 0 to 2 springs the pull (`pull.target === 0.4`, `pull.value` still
  < 0.4 right after) and calls each scene listener once with `2`.

### A2. `sheet.js` is a whole-page shell, mounted inside a grid cell

- **Evidence.** `sheet.js:29-46` injects
  `html,body{margin:0;height:100%;overflow:hidden}` and
  `#paper,#gl,#ink{position:fixed;inset:0;…}`, and also fixed `#cap` and `#codex`.
  `fit()` (`sheet.js:79-92`) sizes the canvases to `innerWidth × innerHeight`.
  `toWorld`/`toScreen` (`:100-101`) assume the canvas origin is the viewport
  origin. `stop()` (`:118-124`) never removes the `<style id="sheet-css">`.
  `.plate-stage` and the other `plate-*` classes have no CSS in `site.css`.
- **Why.** On the atlas page, the plate covers the site header and the
  margin, and the page can't scroll, so the codex and margin below the fold can't be reached. After
  client-side navigation away, `overflow:hidden` stays on every page of the
  site, because the style element is never removed. Scoping the CSS alone would not
  be enough: pointer hit-testing is computed in viewport coordinates.
- **Fix (kit change, keeping standalone behaviour).** Add a container mode:
  `createSheet({ host: HTMLElement, … })`. When `host` is given:
  - look up the layers inside the host (`host.querySelector('#ink')` or, better, the
    `data-layer` attributes), never with `document.getElementById`. This also fixes F7;
  - inject CSS scoped to the host's class, with **no** `html,body` rule.
    The layers are `position:absolute; inset:0` inside a `position:relative`
    host, and `#cap`/`#codex` are absolute within the host;
  - size from `host.getBoundingClientRect()` through a `ResizeObserver`, not from the
    window `resize`;
  - make `toWorld(clientX, clientY)` subtract `ink.getBoundingClientRect()`
    left/top before applying `ox/oy/scale`, and `toScreen` add them back;
  - have `stop()` disconnect the observer and remove the injected style element, if
    no other sheet is using it (keep a refcount).
  Without `host`, the current fullscreen behaviour stays as it is, so the sketches in
  `sketches/plates/` keep working.
  PlateStage passes `host: figureRef.current`. Add `.plate-stage` rules to
  `site.css`: `position:relative; min-height:0; aspect-ratio` or the grid
  cell's height, and `isolation:isolate`, so the multiply blend stays inside the
  figure.
- **Done when.** jsdom test: after mount, `getComputedStyle(document.body).overflow`
  is not `hidden`. After unmount, `#sheet-css` is gone. A `toWorld` test with a
  host offset by (200, 100) maps the host's top-left to world (−ox/scale, −oy/scale).
  e2e: on `/atlas/linear-algebra/matrices-as-transformations` the page scrolls
  to the footer; after navigating to `/atlas`, `body` scrolls.

### A3. Space/Enter means two things on the focused canvas

- **Evidence.** `pull.js:78` treats Space/Enter as "play through" and calls
  `preventDefault()`. That listener is on the canvas, so it runs before the window listener.
  `PlateStage.tsx:183` drops events with `defaultPrevented`. The Scene's swap
  (`Scene.tsx:469-474`) listens for Space/Enter at step 4.
- **Why.** When the canvas has focus (always, after any click on the plate,
  because `pull.js:56` focuses it), Space at step 4 plays the pull to the
  end and leaves step 4. The swap never fires. The swap also has no
  pointer control at all, so mouse and touch readers can't meet step 4's challenge.
- **Fix.** Give the swap its own key, **`S`**, and leave Space/Enter to the pull.
  Add a visible, engraved control for the swap that appears only at step 4: an
  "A·B ⇄ B·A" button rendered in the DOM overlay (`host.overlay`), so it is
  focusable and announced. Update the Scene header comment and the step-4 prompt
  to name both.
- **Done when.** Test: at step 4, `keydown S` on the focused canvas changes the order
  and the pull's target does not move. `keydown " "` on the canvas starts the play-through
  and does not swap. Clicking the overlay button swaps.

### A4. The lesson's teaching content describes a different picture

- **Evidence.** `src/content/curriculum/lessons/linear-algebra.ts:119-180`.
  `summary`, `interaction`, `tags`, every step's `observe` and `prompt`,
  `maths` and `assumptions` all describe the old 2D optical bench: stars,
  pins, cyan and coral bands, a 1D shadow strip, the letter F, brightness ∝ 1/|det|, a
  caustic line, two lenses on a rail, and a core inside a ring. The plate is a
  3×3 matrix acting on a hatched unit cube.
- **Why.** PlateMargin prints `observe` and `prompt` beside the plate. As written, the
  reader is told to "Pin two stars, then try pulling a third" next to a cube.
  The old plan only covered a copy-pass on `summary/interaction/inAI`, which
  is not enough.
- **Fix.** Rewrite, in plate vocabulary (ink, hatching, solid, state, mark,
  ruler):
  - every step's `title`, `observe`, `prompt`, and the new `claim`;
  - `maths`: 2×2 → 3×3 columns; replace "brightness ∝ 1/|det A|" with
    "line density ∝ 1/|det A| (conserved ink)"; keep composition and det(AB) = det A·det B;
    drop the 1D readout neuron unless decision A4-d keeps it;
  - `assumptions`: the honesty tag for conserved-ink hatching (exact, from the
    codex), and one line on why 3D;
  - `summary`, `interaction`, `tags` (drop "optics").
- **A4-d. DECIDED (user, 9 Dec 2026): (a) retitle.** States 1 and 5 used to
  "bridge": their titles ("A neuron reads one shadow", "Where flat walls end")
  claimed ideas the shear and inside-out states don't show. They now describe
  what the plate draws:
  - State 1: **"A shear keeps the volume"**. det A = 1, so the hatching keeps
    the same ink while the layers slide.
  - State 5: **"Below zero, the solid turns inside out"**. det A < 0 reverses
    orientation, and the madder wash marks it.
  - The readout-neuron and "flat walls" ideas leave this lesson. Its `maths`
    loses the "1D readout neuron" entry. Those ideas go to the lessons that need
    them (the perceptron / classical-ML plates); add a note to that track's
    plate plan when it is written.
  - The Scene header comment (`Scene.tsx:10-15`) and the `STATES` comment
    (`Scene.tsx:78-80`, "states 1 and 5 are the bridges") should use these titles.
    The state table in §0.5 already does.
  - (Rejected: (b), adding a projection figure and a core-and-ring note to the
    plate.)
- **Done when.** Every string in the matrices lesson object can be checked
  against what the plate draws. `npm test` still passes, including the curriculum
  content tests. A grep for `star|lens|caustic|cyan|coral|brightness` in that
  lesson object returns nothing, and neither does a grep for `neuron`.

---

## B. Teaching checks: re-specify them before writing them

The checks first planned (ported from the old divine Scene) were:
step 0, the mark pulled off station 0; step 1, a free-drag turn past about 0.6 rad;
step 2, |det| ≈ 2 within 0.15, with a note when det crosses zero; step 3,
`det < FLAT`; step 4, both A·B and B·A seen; step 5, a turn tally past about π·0.85.
They have to change, because some are met without doing anything and some can't
be reached at all.

- **B1. Steps 2 and 3 are met on arrival.** det is fixed by the state: exactly
  2 at state 2, and 0.02 < `FLAT` (0.05) at state 3. Reaching the station *is* the check.
  Either make that explicit (prompt: "Pull the mark to the third state and read
  det A under Fig. 2"; met when the mark **rests** on the station: `!pull.dragging`
  and `|pull.value − station| < 0.01`), or give the reader something to do.
  Recommendation: the rest-on-station rule, applied to all six steps as
  the baseline, with the per-step action on top where there is one.
- **B2. Step 0's "pulled off station 0" is trivial**, and after A1, leaving
  station 0's basin changes the step anyway. Make it: drag the mark at least
  0.05 away and release it back on station I. Log "The whole space moved with the
  mark, and came back to rest."
- **B3. Steps 1 and 5 can't be reached by keyboard or touch.** They depend on the
  free-drag turn. `pull.js:57` never gives a free drag on phones
  (`sheet.mobile()`), and there is no keyboard turn. Add:
  - keyboard: `[` / `]` turn the solid by ±5° (handled through `host.onKey`, and the
    pull ignores them);
  - touch: a two-finger horizontal drag, or a small engraved turn handle beside
    Fig. 2 inside the `grab` exclusion zone.
  Both should feed the same `turnBy(dTheta)` function that `onFreeDrag` uses.
- **B4. Clamp the turn.** `onFreeDrag` (`Scene.tsx:448-454`) adds to `yawRef` with
  no limit. `MAXFREE` (±50°) is declared at `:278` but never used. Clamp `yawRef` to
  ±`MAXFREE`, and add to `rotRef` only the change actually applied, so
  pushing against the stop doesn't count toward step 5's tally.
- **B5. Validate `?yaw=`.** `Scene.tsx:457` does `yawRef.current = +yaw0`. Use
  `Number.isFinite(v) ? clamp(v, ±MAXFREE) : 0`, otherwise NaN corrupts every pose.
- **B6. Use one met latch.** Today there are two: `metRef` (reset in `host.onStep`,
  `:486`) and `met` state (reset in the `[step]` effect, `:322-326`). The draw
  loop should only flip `metRef` false→true and call `setMet(true)` once.
  Reset both in one place: the `host.onStep` handler.
- **Done when.** A pure function `checkMet(step, inputs)` is exported from
  `model.ts` (or a new `checks.ts`) and unit-tested for all six steps, including
  "rest on station" and "a clamped turn doesn't count". The draw loop only calls it.

---

## C. Duplicated content: one source per kind of text

- **Evidence.** Each state has its text in four places: `STATES[].cap`
  (`Scene.tsx:81-130`), `STATE_DESC` (`:266-273`), the lesson's `claim` (to be
  added), and `CODEX` (`:149-156`). The page would render **three codexes**:
  PlateStage's client-side `<details>` (`PlateStage.tsx:252-257`), PlateMargin's
  "Explanation of the Plate" claims section (`PlateMargin.tsx:94-106`), and the
  page's server-rendered `LessonCodex` (`atlas/[track]/[slug]/page.tsx:101`).
- **Why.** Session decision 1 puts teaching content in the lesson `.ts`. The session
  plan §4.3 says the caption states the challenge, and §4.5 says there is one codex,
  server-rendered. Four copies will drift apart. Three codexes confuse readers and
  repeat every claim three times for screen readers.
- **Fix (recommended).**
  - Caption = the current step's `prompt` (the challenge), set by PlateStage
    from the lesson, not by the scene. Delete `STATES[].cap`.
  - Figcaption description = the current step's `claim`. Delete `STATE_DESC`.
  - The scene keeps only drawing data in `STATES`: name, sub, A, yaw.
  - One codex: the server-rendered `LessonCodex`, extended with the plate's
    explanation paragraphs (move `CODEX` into the lesson as `codex?: string`,
    or into the `assumptions` / honesty tag). Remove `host.codex` and PlateStage's
    `<details>`, and keep the `?` key opening the server codex. Remove PlateMargin's
    claims section, or keep it and drop the claims from LessonCodex, but not both.
- **Settled by the spec** (`plates-session-plan.md` §4.5: "the plate page renders
  one codex, server-side"): the server `LessonCodex` survives, restyled and
  titled "Explanation of the Plate". PlateMargin's claims section is removed, and its
  claims render inside LessonCodex.
- **Done when.** A grep for each state's sentence finds it in exactly one file.
  The rendered page has one element labelled "Explanation of the Plate".

---

## D. Visual system

- **D1. PlateMargin still wears the dark HUD.** Evidence: `PlateMargin.tsx:34`
  `hud-panel` (translucent `--color-void` with `backdrop-filter: blur`, `site.css:179-185`),
  `:47` `bg-accent shadow-[0_0_8px_var(--accent-glow)]` dots, `:74,77`
  `hud-step-button` pills, `rounded-pill`. This is the glow look the plates direction
  dropped (`docs/plates-direction.md`). Fix: plate-grammar classes (ink on
  paper, hairline rules instead of rounded borders, Bodoni small caps for labels,
  EB Garamond for body text, roman-numeral station markers instead of glowing dots, no
  blur, no glow, no radius). Put them in a `plate-margin` section of `site.css` instead of
  reusing the HUD tokens. Done when: no `hud-*`, `accent-glow`, `rounded-*`
  or `backdrop` class or token remains in PlateMargin. Screenshots at 1440 px and
  375 px go to the user's review.
- **D2. The page layout is still LessonHud.** Matrices is a HUD lesson (`hud.ts:10`),
  so the page wraps the Scene in LessonHud's floating panels while PlateMargin
  repeats the observation log. Fix (recommended): a `plate` lesson kind. For
  plate lessons, the atlas page renders a plate layout (title band, stage,
  margin, then the single codex below) instead of LessonHud. Keep the existing
  `[grid-area:stage]` / `[grid-area:panel]` idea, but in a `.plate-frame` grid
  with paper-coloured page chrome. Done when: the matrices page has one
  observation log, and the smoke spec's body-level ArrowRight → `?step=2` still
  passes (whatever handled it in LessonHud has to move into the plate layout).

---

## E. Accessibility

- **E1. Two live regions announce every state.** `#cap` (`PlateStage.tsx:248`)
  and the sr-only figcaption (`:259`) are both `aria-live="polite"`. Keep the
  figcaption. Make `#cap` `aria-hidden="true"` (it is the visible write-on copy).
- **E2. The slider has no value text.** `pull.js:49` sets `aria-valuenow` from 0 to 100.
  Add an `opts.valueText(p)` option, and set `aria-valuetext` from it whenever `aria()`
  runs. PlateStage passes `p → "Observation 3 of 6: Area is the determinant"`.
- **E3. Live notes are not announced.** PlateMargin's notes section
  (`PlateMargin.tsx:85`) has no `aria-live`. Add `aria-live="polite"` to that
  section only (not to the whole aside).
- **E4. The swap and turn controls** (A3, B3) must be focusable DOM elements
  with labels, not canvas-only hit areas.
- **Done when.** An axe run on the matrices page in the e2e smoke spec finds no
  violations. A test asserts that exactly one `aria-live` region is inside the figure.

---

## F. Robustness and kit hygiene

- **F1. No `.catch` on `createSheet`** (`PlateStage.tsx:118`). Add
  `.catch(err => host-less fail path: console.warn + setFailed(true) + markReadyOnce())`.
- **F2. StrictMode orphan.** If cleanup runs before `createSheet` resolves, the
  `.then` returns early on `cancelled` (`:138`) but the sheet's loop keeps
  running. Fix: `if (cancelled) { sheet.stop(); return; }`. Test: unmount before
  resolution, and no rAF is rescheduled afterwards.
- **F3. Frame errors are silent** (`PlateStage.tsx:128`). Keep the loop alive, but
  `console.error` the first error in development.
- **F4. Shader patching by string `.replace` fails silently.** `Scene.tsx:393`
  (`if(!gl_FrontFacing) N=-N;`), `Scene.tsx:414` (`sh*0.75`), and
  `burin3d.js:262` (the catcher). If the source changes, nothing patches and nothing
  warns. Fix: add options `burin.material({ flipFacing: true })` and
  `burin.catcher(…, { shadowGain: 0.68 })` in `burin3d.js`, and drop the
  replaces in the Scene. Until then, wrap each replace in a helper that throws in
  development if the string didn't change.
- **F5. Debug globals in production.** `window.__ft` (`PlateStage.tsx:132-134`)
  is pushed on every frame, and `window.sketch` (`sheet.js:111-114`) is always set.
  Gate both behind `process.env.NODE_ENV !== "production" || ?debug`. Check that
  `shot.mjs` and e2e still work (they run against dev, or pass `?debug`).
- **F6. `?p=` and `?step=` can disagree.** `pull.js:27` reads `?p=` itself and
  overrides `opts.init`. After A1, the first `onChange` pushes the pull's step to
  the lesson, so `?p=` wins over `?step=`. That is acceptable if documented. Otherwise
  honour `?p=` only with `?debug`. Decide and write it in the kit README.
- **F7. Global element ids.** `#paper/#gl/#ink/#cap/#nogl/#codex` are found with
  `document.getElementById` (`sheet.js:57`). Two plates on one page, or a stale
  node left by a previous page, would be adopted. This is fixed by A2's host-scoped
  lookup. PlateStage should then use `data-layer="ink"` and similar instead of ids.
- **F8. Font weight.** `src/viz/plate/fonts/` holds about 2.1 MB of TTF (EB Garamond
  VF 851 KB + italic 754 KB). Bodoni and Pinyon use `font-display:block`.
  Fix: subset to Latin and convert to woff2 (expect about 70% smaller). Check whether
  the site already loads EB Garamond through `next/font`, and reuse that instead of a
  second copy. Make `fonts.css` use `font-display:swap` everywhere except the
  canvas-engraved faces, which `sheet.js:72` already awaits.
- **F9. Pull API documentation.** `set onFreeDrag` has no getter, and `setPath`
  doesn't check its argument. Document both in `src/viz/plate/README.md` (the
  rulings a/b) and add a `typeof fn === 'function'` guard.
- **F10. Duplicate `reduced`.** `host.reduced` (`PlateStage.tsx:165`) recomputes
  what `sheet.reduced` already holds. Use `sheet.reduced`.

---

## G. Cleanup after the user approves the plate

- **G1.** After the Scene swap, `matrices-as-transformations/data.ts`, `form.ts`
  and their tests are dead code. Only `FLAT` from `model.ts` is still used. Check with
  a grep for other importers, then delete them. Do the same for
  `@/features/field/optics/solvers` (`solveMat2Pins`) and `@/viz/kit/math/mat2` if
  the old pilot was their only user.
- **G2.** The chunk-1 Scene has imports and constants that chunk 2 will use
  (`useLayoutEffect`, `order`, `PAL`, `mv3`, `CORNERS`, `SHADOW_K`, `ELEV`,
  `WASH_ON`, `engraveText`, `roundelFrame`, `leader`, `wrapLines`). After chunk 2,
  run `npx eslint` on the file, not only `tsc`, and delete whatever is still unused.
- **G3.** The two pre-existing tsc casing errors (`reverse-sampling/Scene.tsx`)
  and the `key={s.title}` / `key={note}` uniqueness assumptions in PlateMargin
  (deferred Minors) belong to the final whole-branch review.

---

## H. Order of work

The order of work is in [next-steps.md](next-steps.md) §1.

---

## Report: 1.1–1.6 (9 Dec 2026)

**Landed:** A1, A2, A3 (code), A4, B1–B6 (`checks.ts`, 12 tests), C, D1, D2, E1–E4, F1–F5, F7, F9, F10, the F4 burin options
(`flipFacing`, `shadowGain`), and the finished Scene mount. The matrices page now uses a `PlateLesson` layout
(`src/viz/plate-lessons.ts` selects it).

**Self-check (all run on this branch):**
- `npx vitest run`: 68 files, 1622 tests pass. `npx tsc --noEmit` and `npx eslint src`: clean (3 vendored-engine warnings).
- `npm run build`: passes. To get there I renamed `reverse-sampling/scene.js` to `mount.js`: on Windows `./scene.js`
  resolved to `Scene.tsx` (the casing clash listed under G3).
- `e2e/plate.spec.ts` (new, 5 tests) passes against the static export: dragging the mark sets `?step=`; body ArrowRight
  gives `?step=2`; the page scrolls to the footer and `body` scrolls after navigating away; one live region and one codex;
  no horizontal overflow at 375 px.
- Run with `CHROMIUM_PATH` pointing at system Chrome (the Playwright browser is not installed here).
- Screenshots taken in the in-app browser: desktop at state I, phone (375 px) at states VI and V. All six states at
  every size, and the reduced-motion pass, are not yet done.

**Not done / needs a decision:**
- **axe** is not in `devDependencies`, so E's "axe finds no violations" check is missing. Adding `@axe-core/playwright` is a
  dependency decision for the user.
- `e2e/smoke.spec.ts` "mounts its scene" and "fits a phone" fail on this Windows setup for every lesson (vectors too), from
  404s on `__next.*.txt` prefetch files in the static server and a `networkidle` that never settles. Not caused by this work.
- A3's own test (S swaps, Space doesn't; button swaps) is not written: it needs WebGL in the page. Checked by hand only on
  the code path.
- Visual review items for the user: the caption sits over the ruler labels at the foot of the figure; the turn buttons overlap
  the lower-left of the figure; the `?` key scrolls to the codex instead of opening a panel.
- Fonts (F8) and F6's `?p=` rule: `?p=` wins over `?step=` on load (documented in the kit README).

**Verified 9 Dec (second pass):** tsc, eslint (0 errors), vitest (1622), `npm run build` and `e2e/plate.spec.ts` (5/5) all
re-run and pass. Screenshots at all six states (`?step=1..6&still`, desktop) and at 375 px (state III) taken in the
in-app browser: each state reads as distinct. `?p=` is the pull position 0–1, not a state number (`?p=1` is state VI).
Seen in the shots, for the review: the turn buttons sit on the ruler's first ticks, the A·B ⇄ B·A button on its last ticks
(state V), and at 375 px the state III shadow runs off the right edge of the figure and the caption sits on the ruler labels.
Reduced motion was not shot separately (`?still` takes the same finished-cut path).

**Overlaps fixed (9 Dec):** the turn buttons and the A·B ⇄ B·A button now sit at plate-world points the Scene sets
(`turnAt`, `swapAt` in each layout): beside det A, and under Fig. 3's note on landscape, so they follow the plate's fit
and never touch the ruler. The caption has its own band: the stage is 16:10 (9:17.6 on phones), the sheet takes
`alignY: 0` and pins the plate to the top, and the caption is printed below the plate mark. The phone "shadow off the
edge" was a kit bug, not layout: `burin3d.js` called `setViewport(0, 0, res, res)` on the shadow target, which three.js
scales by the pixel ratio, so above DPR 1 the shadow map was drawn 1.5× too large and the shadow landed in the wrong place.
It affected every phone and retina screen; removing the call fixes it.
