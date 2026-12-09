# The First Plate: Linear Algebra (matrices) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Put the first copperplate plate into the main site — the `matrices-as-transformations` lesson — by migrating the plate kit into `src/`, mounting plates in React, and giving the plate its teaching margin. The user reviews this plate before the other seven tracks proceed.

**Architecture:** The plate kit (`sheet.js`, `pull.js`, `burin3d.js`, vendored `engine/`) moves from `sketches/plates/kit/` to `src/viz/plate/`. A new `PlateStage` React component mounts a plate (the kit's `createSheet`) inside the lesson page and wires the kit's `sheet.hook` to the lesson's step navigation (`host.onStep`), so the pull *is* the step control and `shot.mjs --p=` self-checks keep working. The teaching apparatus (observation log, per-observation challenge, live notes, codex) is presented as the plate's margin — "inside the plate." The matrices `Scene.tsx` is rewritten to render a plate instead of the divine field, keeping its teaching logic and porting the matrices hero's engraving.

**Tech Stack:** Next.js (React, App Router), TypeScript, the plate kit (Canvas 2D + WebGL via three.js), KaTeX, the existing `shot.mjs` self-check harness.

**Spec:** `docs/plates-session-plan.md` (the session plan) and `docs/plates-direction.md` (the art direction). This is the **first of several plans**; later plans deliver the other seven tracks and the site pages.

## Global Constraints

- **Frame budget:** median < 16 ms while pulling (`heroes.md` rule 6). The self-check prints frame times.
- **Never mention Lemo-Opuscar in copy** — it is the source of inspiration only; attribution lives in `kit/CREDITS.md` and the direction doc's Credit note, nowhere else (standing rule, session plan § Status).
- **Accessibility:** full keyboard parity on the pull (arrows / Home / End / Space), `prefers-reduced-motion` honoured, `?still` renders the finished plate, readable at 360 px.
- **Console-clean:** no errors, warnings or failed requests in the self-check.
- **Text alternative:** the codex restates every claim drawn into the canvas.
- **Numbering:** spec roman-numeral numbering wins — matrices engraves **PL. XXII**; the curriculum `order` field is internal (drives navigation, not the engraving).
- **No sound.**
- **`engine/` is vendored MIT** — copied unmodified; its LICENSE travels with it.

## Review Focus

The five input classes / failure modes the spec implies but no task's tests
exercise on their own. Each is pinned to the task that owns the code.

- **Reduced motion** (`prefers-reduced-motion: reduce`): the plate must still
  teach — caption, margin and codex carry the claim without the cut animation.
  → Task 4.
- **Phone / portrait** (360 px): the plate fits and the teaching margin stays
  readable. → Task 4.
- **Keyboard:** the pull is fully operable without a pointer. → Task 2.
- **Frame budget:** median frame time while pulling stays < 16 ms. → Task 4
  (the self-check prints it).
- **No-JS / search:** the codex is server-rendered, so the claim is in the page
  for search and for readers without the field. → Task 3.

---

### Task 1: Move the plate kit into `src/viz/plate/`

**Files:**
- Create: `src/viz/plate/sheet.js`, `src/viz/plate/pull.js`, `src/viz/plate/burin3d.js`, `src/viz/plate/fonts.css`, `src/viz/plate/CREDITS.md`, `src/viz/plate/engine/` (burin.js, plate.js, wash.js, copper.js, index.js, LICENSE)
- Modify: `src/viz/plate/burin3d.js` — fold in the `clipView()` fix
- Modify: `sketches/divine/tools/shot.mjs` — print frame-time medians

**Interfaces:**
- Consumes: the kit files in `sketches/plates/kit/`.
- Produces: `src/viz/plate/` — `createSheet` (from `sheet.js`), the pull
  (`pull.js`), the 3D burin (`burin3d.js`), `PIGMENT` + `ROMAN` (from
  `sheet.js`). Imported by `PlateStage` (Task 2) and every plate scene.

- [ ] **Step 1: Copy the kit**

```powershell
New-Item -ItemType Directory -Force src/viz/plate | Out-Null
Copy-Item sketches/plates/kit/sheet.js, sketches/plates/kit/pull.js, sketches/plates/kit/burin3d.js, sketches/plates/kit/fonts.css, sketches/plates/kit/CREDITS.md src/viz/plate/
Copy-Item -Recurse sketches/plates/kit/engine src/viz/plate/engine
```

`engine/` stays vendored and unmodified (MIT); confirm `engine/LICENSE` (or the
kit's CREDITS.md licence note) came across.

- [ ] **Step 2: Fold the `clipView()` fix into `burin3d.js`**

The matrices hero carries a local workaround (`sketches/plates/matrices.html:287-301`,
"kit fix: NORMAL_MAT lacks clipView()"). Move that fix into
`src/viz/plate/burin3d.js` so every 3D plate gets it, and delete the local
workaround when the matrices plate scene is written (Task 4). Read the
workaround first, then apply the same correction inside `burin3d.js`'s
normal-matrix path.

- [ ] **Step 3: Make the self-check report frame times**

In `sketches/divine/tools/shot.mjs`, after the page settles, read
`window.sketch` frame timings (the heroes write `window.__ft`) and print the
median and p95. Exit non-zero only on a console error / pageerror (as today),
so the < 16 ms budget is self-reporting, not a failure gate.

- [ ] **Step 4: Verify the kit loads from `src/`**

Run: `node sketches/divine/tools/shot.mjs src/viz/plate/test3d.html src/viz/plate/shots --p=0.5`
(or open `test3d.html` in the browser). Expected: the 3D specimen engraves, the
console is clean, and the frame-time line prints a median under 16 ms. If
`test3d.html` was not copied, copy it too — it is the kit's smoke test.

- [ ] **Step 5: Commit**

```bash
git add src/viz/plate sketches/divine/tools/shot.mjs
git commit -m "feat(viz): move the plate kit into src/viz/plate"
```

---

### Task 2: `PlateStage` — mount a plate in React

**Files:**
- Create: `src/viz/plate/PlateStage.tsx`
- Create: `src/viz/plate/PlateStage.test.tsx`
- Reference (do not modify): `src/viz/divine/DivineStage.tsx`, `src/viz/divine/host.ts`

**Interfaces:**
- Consumes: `createSheet`, the pull and `burin3d` from Task 1; `useLesson`
  (`@/features/lesson/context`) for `step`, `stepCount`, `setStep`,
  `markReady`, `report`.
- Produces: `PlateStage({ mount, label, description })` — a React component
  that mounts one plate. `PlateMount = (host: PlateHost) => void | { dispose?(): void }`,
  where `PlateHost` extends `DivineHost` (`host.ts`) with the plate's
  `caption(text)` and `codex(html)` surfaces. Plate scenes import `PlateStage`
  and pass their engraving as `mount`.

- [ ] **Step 1: Write the failing test**

`PlateStage.test.tsx` renders `PlateStage` with a stub `mount` that calls
`host.ready()` and asserts: (a) `markReady` fires, (b) moving the pull to a
state calls `host.onStep`'s callback with that state (the `sheet.hook` ↔
`onStep` wiring), (c) the canvas gets `role`/`aria-label` from `label`. Use
the existing test setup (jsdom / vitest as the repo uses).

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run src/viz/plate/PlateStage.test.tsx`
Expected: FAIL — `PlateStage` does not exist yet.

- [ ] **Step 3: Implement `PlateStage.tsx`**

Model it on `DivineStage.tsx` (`src/viz/divine/DivineStage.tsx`): it fills the
stage, follows the lesson step, reports readiness and live notes. The
difference is the mount surface — it calls the kit's `createSheet` (Task 1)
instead of a divine scene, and wires `sheet.hook({ set, get })` so that
`set(p)` drives the cutting clock **and** `host.onStep` reports the state to
the lesson, while `host.setStep(k)` moves the pull to state *k*. Keyboard
parity comes from `pull.js` (arrows / Home / End / Space); reduced motion and
`?still` are handled by `sheet.js`.

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx vitest run src/viz/plate/PlateStage.test.tsx`
Expected: PASS — `markReady` fires, the pull drives `onStep`, the canvas is
labelled.

- [ ] **Step 5: Commit**

```bash
git add src/viz/plate/PlateStage.tsx src/viz/plate/PlateStage.test.tsx
git commit -m "feat(viz): PlateStage mounts a plate in React and wires the pull to the lesson step"
```

---

### Task 3: The teaching margin — observation log, challenge, live notes, codex

**Files:**
- Modify: `src/content/curriculum/types.ts:31-37` — extend `LessonStep`
- Create: `src/features/lesson/PlateMargin.tsx`
- Create: `src/features/lesson/PlateMargin.test.tsx`
- Reference: `src/features/lesson/LessonHud.tsx:67-121` (the current floating
  observation log), `src/features/lesson/LessonCodex.tsx` (the codex)

**Interfaces:**
- Consumes: `LessonStep` (extended), `useLesson`'s `status` (`{met, notes}`).
- Produces: `LessonStep { title: string; prompt: string; observe: string; claim?: string }`
  — `claim` is the checkable claim stated in the caption and the codex. And
  `PlateMargin({ steps, status })` — renders the observation log (title +
  observe + prompt/challenge with the ✓/→ met state), the live notes (as script
  marginalia), and the codex, styled as the plate's margin.

- [ ] **Step 1: Extend `LessonStep`**

Add `claim?: string` to `LessonStep` in `types.ts`. The challenge (`prompt`)
and the observation (`observe`) already exist; `claim` is the one-sentence
checkable claim the codex states and the caption poses. (Decision 1: teaching
content lives in the lesson `.ts` files.)

- [ ] **Step 2: Write the failing test**

`PlateMargin.test.tsx` renders `PlateMargin` with two steps and a
`status = { met: true, notes: ["det A crossed zero…"] }`; asserts the
observation log shows both titles, the met step shows the ✓, the live note
appears as a marginal note, and the codex region carries the claim. Assert the
codex is rendered server-side (present in the HTML without the client
hydrating) — the no-JS / search guarantee.

- [ ] **Step 3: Run the test to verify it fails**

Run: `npx vitest run src/features/lesson/PlateMargin.test.tsx`
Expected: FAIL — `PlateMargin` does not exist yet.

- [ ] **Step 4: Implement `PlateMargin.tsx`**

Port the observation-log markup from `LessonHud.tsx:67-121` (step dots,
Back/Next, the ✓/→ challenge line, the live-notes list) into a component
styled by the plate grammar (`plates-direction.md` §4 type, §6 grammar): the
log sits in the plate's margin, live notes in Pinyon Script marginalia, the
codex is the "Explanation of the Plate." Reuse `LessonCodex.tsx` for the codex
body. This is the "inside the plate" presentation — one artifact teaches.

- [ ] **Step 5: Run the test to verify it passes**

Run: `npx vitest run src/features/lesson/PlateMargin.test.tsx`
Expected: PASS — the log, the ✓, the marginal note and the server-rendered
codex claim all appear.

- [ ] **Step 6: Commit**

```bash
git add src/content/curriculum/types.ts src/features/lesson/PlateMargin.tsx src/features/lesson/PlateMargin.test.tsx
git commit -m "feat(lesson): the teaching margin — observation log, challenge and codex inside the plate"
```

---

### Task 4: The matrices-as-transformations plate (review checkpoint)

**Files:**
- Modify: `src/viz/linear-algebra/matrices-as-transformations/Scene.tsx` —
  render a plate instead of the divine field
- Modify: `src/content/curriculum/lessons/linear-algebra.ts:117-180` — add
  `claim` to each of the six steps; copy-pass the summary/interaction from the
  divine world to the plate world
- Keep: `model.ts`, `model.test.ts`, `form.ts`, `data.ts` and their tests — the
  teaching logic (det, composition, readout, `met`, `notes`, `report`) is
  unchanged; only the visual surface changes.

**Interfaces:**
- Consumes: `PlateStage` (Task 2), `PlateMargin` (Task 3), the kit (Task 1),
  the six `LessonStep`s with their new `claim`s.
- Produces: the matrices plate — the first plate scene. Its `mount` draws the
  six-state engraving (porting `sketches/plates/matrices.html`): identity,
  shear, stretch (|det A| = 2), flattened (det A = 0), inside-out (det < 0),
  and the A·B / B·A order. Engraves **PL. XXII**.

- [ ] **Step 1: Rewrite `Scene.tsx` to mount the plate**

Replace the `HudSceneLayout` + `useField` divine surface with
`<PlateStage mount={…} label={…} description={…} />` plus `<PlateMargin
steps={…} status={…} />`. The `mount` function builds the six-state engraving
(port the drawing from `sketches/plates/matrices.html`; the `clipView` fix now
lives in `burin3d.js`, so drop the local workaround). Keep every piece of
teaching logic: the per-step `met` checks, the `log(...)` live notes,
`report({ met, notes })`, the keyboard handlers.

- [ ] **Step 2: Add the claims and copy-pass the lesson**

In `linear-algebra.ts:139-170`, add `claim` to each of the six steps — the
checkable claim the caption poses and the codex states (e.g. step 3: "Bring
|det A| to 2 and the F halves its brightness."). Copy-pass the `summary`,
`interaction` and `inAI` from the divine world (stars, lenses, light, beam) to
the plate world (engraving, burin, groove, wash, stipple) — the first slice of
the per-track copy pass (session plan §6).

- [ ] **Step 3: Self-check the plate**

Run: `node sketches/divine/tools/shot.mjs <the matrices plate route> src/viz/linear-algebra/matrices-as-transformations/shots --p=0.5`
Expected: console-clean (no errors/warnings/failed requests), a frame-time
median under 16 ms, and the six states engrave. Then re-run at `--p=0`,
`--p=1` and with `?still` and `prefers-reduced-motion`, and at 375 px wide —
the plate fits, the margin is readable, and the claim is stated at every state.

- [ ] **Step 4: Review checkpoint — the user reviews this plate**

Stop and show the user the plate (screenshots at each state + the margin).
This is the review the user asked for ("linear algebra first, and I will
review after that"). Do not proceed to the next track until they approve.

- [ ] **Step 5: Commit**

```bash
git add src/viz/linear-algebra/matrices-as-transformations src/content/curriculum/lessons/linear-algebra.ts
git commit -m "feat(viz): the matrices plate — first copperplate lesson with its teaching margin"
```

---

## After this plan

The other seven tracks follow the same shape (kit + PlateStage + PlateMargin
are done; each track is a plate scene + copy pass + numbering). The session
plan §9 lists them: P-copy (per-track copy pass), P-number (the numbering
table), P-46 (the remaining lessons), P-site (the site pages). Those become
their own plans once this first plate is reviewed.