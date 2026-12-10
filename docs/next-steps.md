# Next steps

**Start here.** This is the single to-do list for branch `redesign/atlas-of-plates`.
Work top to bottom. Each item names the doc that holds its detail. Tick items
off in this file as they land, in the same commit.

Updated: 2026-12-10 (evening: site type and reader-facing wording).

**Desktop first** (decision 9 Dec, project.md): build, check and review on desktop only. Phone
and tablet work is deferred to the next version (§5). Don't extend or review portrait layouts until then.

| Read | For |
|---|---|
| [plates-direction.md](plates-direction.md) | The bar every page and plate is judged against. **§11 is the reader-facing wording rule (10 Dec): read it before writing any copy** |
| [plates-session-plan.md](plates-session-plan.md) | The architecture, the teaching apparatus (§4) and the work packages (§9) |
| [first-plate.md](first-plate.md) | The matrices plate: state, rulings, and the review findings (A1–G3) |
| [project.md](project.md) | What the project is, and the decision log |
| [archive/](archive/README.md) | Superseded plans. Don't build from them |

How builds run: one exact task at a time, given to the build agent (local Qwen via
opencode, or another agent). Each finding in `first-plate.md` has a **done when**.
An item is finished only when that check passes.

---

## 1. Finish the first plate (matrices, PL. XXII)

Nothing in the plate works inside the site until 1.1 is done. The ids refer to
[first-plate.md](first-plate.md). The half-built Scene is committed as WIP and
doesn't compile, so `tsc` and `npm run build` fail on this branch until 1.3 is done.

- [x] **1.1 Kit and stage fixes** (all done 9 Dec, see the report in first-plate.md; A3's own test still needs WebGL in the page), one commit each with tests, before any more Scene
  work:
  - [x] A2: the sheet lives inside its container (no `html,body` CSS, sized from the host, style removed on stop)
  - [x] A1: dragging the pull sets the lesson step, with the snap guard. The `pull.js` setters are already committed; add F9's guard
  - [x] A3: the swap moves to `S`, Space stays with the pull, and the swap gets a pointer control
  - [x] F1, F2, F3, F5, F7, F10: robustness in PlateStage
  - [x] E1, E2: one live region, and slider value text
- [x] **1.2 Lesson content** (done 9 Dec: lesson rewritten, one codex in LessonCodex; PlateStage takes a `steps` prop, which the Scene passes in 1.3, and the `?` key for the codex lands in 1.4) (A4, with A4-d decided: retitle states 1 and 5). Rewrite the
  whole matrices lesson object for the cube. Then apply §C: the caption is the
  step's `prompt`, the description is its `claim`, there is one server-rendered codex,
  and `STATES[].cap`, `STATE_DESC`, `host.codex` and PlateMargin's claims section go.
- [x] **1.3 Finish the Scene mount** (done 9 Dec; visual check pending in 1.5) (first-plate.md §0.7): the draw loop, `checkMet`
  as specified in §B (tested), the keyboard and touch turn (B3), and F4's burin options
  in place of the shader string replaces.
- [x] **1.4 Layout and style:** D2 (a plate layout instead of LessonHud for plate
  lessons), D1 (PlateMargin in the plate grammar, with no HUD glow), E3, E4.
- [x] **1.5 Self-check:** (done 9 Dec, see first-plate.md report; axe and the full six-state screenshot set outstanding) `npm run build`, `npm test`, `npx tsc --noEmit`, `npx eslint`,
  `npx playwright test e2e/smoke.spec.ts`. New e2e checks: dragging the mark updates
  `?step=`; the page scrolls to its footer; after navigating away, `body` scrolls;
  axe finds no violations; the body-level ArrowRight → `?step=2` still passes.
  Dev-server screenshots at all six states (`?p=`), with `?still`, at 375 px, and with reduced motion.
- [x] **1.6 Commit** the finished Scene and lesson, then write a short report (screenshots,
  self-check output) and add it to `first-plate.md`.
- [x] **1.7 Stop for the user's review** (approved on desktop 9 Dec, after the overlap and shadow fixes).

## 2. Clean up the repository

Five art directions have passed through this repo: Night Observatory, the
particle field, instruments of light, Refocus/divine, and now plates. Each left code,
sketches and docs behind. Clean up in the order below, because some remnants are still in use.

### 2.1 Safe now (no live dependents)

- [x] **Delete `sketches/light/`** (done 9 Dec) (5 files). These are the instruments-of-light sketches,
  superseded. Only archived docs link to them.
- [x] **Delete `sketches/plates/kit/`** (done 9 Dec: heroes and site mock repointed; hero shots identical before and after, MAD 0) (19 files, 2.2 MB), the copy left behind
  when the kit moved to `src/viz/plate/`. It has already drifted (`sheet.js`,
  `pull.js`, `burin3d.js`, `README.md`, `test3d.html` differ). First repoint the
  four heroes and the site mock from `./kit/` to `../../src/viz/plate/` (and
  `../../../src/viz/plate/` from `sketches/plates/site/`), then shoot each hero once with
  `shot.mjs` to confirm it still renders.
- [x] **Prune `sketches/plates/reports/`** (done 9 Dec: shots deleted, `R-review.md` and `HS.md` kept; `shots/` is git-ignored) (70 tracked files, 83 MB, mostly PNGs). The hero
  reports were struck (decision 8 Dec). Keep `R-review.md` and the
  few shots the user wants as the reference finish. Delete the rest (`rev-*`, `dbg-*`, `q0*`,
  the HF/HM/HL/HA sets). They stay in git history. Rewriting history to reclaim the space
  is a separate user decision (§4).
- [x] **Prune `sketches/plates/qwen/`** (done 9 Dec: `RULES.md` moved to `docs/build-agent-rules.md`; new tasks go in `docs/build-tasks/`): tasks 01–04 and their reports are done. Keep
  `RULES.md` (the working rules for the local build agent), and move it to
  `docs/build-agent-rules.md` if it is meant to cover `src/` work too.
- [x] **Dead modules in `src/viz/kit/`** (done 9 Dec: `SceneLayout`, `instrument`, `plane`, `field`, `svg`, `useUrlState` deleted; `scale` kept, `controls.tsx` imports it): `SceneLayout`, `instrument`, `plane`, `field`,
  `svg`, `scale` and `useUrlState` have no importers outside the kit. Confirm with
  `npx knip` (or by deleting them and running `tsc` and the tests), then delete them and
  their tests.
- [x] **`CONTRIBUTING.md`** (done 9 Dec) step 3 says scenes are "built on `SceneLayout`". Rewrite
  the "add a lesson" steps for plates (PlateStage + PlateMargin + lesson `claim`s),
  and point to this file.
- [x] **`docs/.claude/launch.json`** (done 9 Dec: moved to the root `.claude/launch.json`) is a stray preview config (it runs `npm --prefix ..`).
  Move it to the root `.claude/launch.json` if it is still used; otherwise delete it.
- [x] **`.superpowers/`** (deleted locally 9 Dec) (the SDD ledger for the first plate) is local and untracked.
  Its rulings are now in `first-plate.md`, so it can be deleted locally.

### 2.2 Blocked until something moves out

- [x] **`sketches/divine/`** (done 9 Dec: the shot tools are in `tools/`, the data scripts in `scripts/data/` and they now write straight to `public/data/`; the git-ignored `.venv` and `.cache` moved with them, and the folder is deleted) (149 files, 15 MB tracked; plus about 1 GB of untracked local
  reports): the Refocus worlds are superseded, but three things in it are still used:
  - `tools/shot.mjs`, `tools/serve.mjs`, `tools/diff.mjs`: the self-check harness
    (used by `src/viz/plate/README.md` and `docs/build-agent-rules.md`). Move them to `tools/`
    at the repo root and update both references.
  - `data/build-*.mjs`, `data/requirements.txt`, `data/train/`: the scripts that
    produce `public/data/divine/*`. Move them to `scripts/data/`.
  - Then delete `sketches/divine/` (including the git-ignored local data and reports).
- [x] **`public/data/divine/` → `public/data/`** (done 9 Dec): rename it, and update `DATA` in
  `PlateStage.tsx:68` and any scene that hard-codes the path.
- [x] **`src/viz/divine/`** (done 9 Dec): `createScope` and the host type (now
  `StageHost`) moved into `src/viz/plate/`; the folder and the `.divine-*` rules are
  deleted, because `diffusion/reverse-sampling` was converted early to Plate XXXII
  ([plate-reverse-sampling.md](plate-reverse-sampling.md)).
- [ ] **The particle field** (`src/features/field/`, `FieldProvider` in
  `src/app/(site)/layout.tsx:61`, `LessonHud`, `HudSceneLayout`, `viz/kit/controls`,
  `hooks`, `tokens`, and every lesson's `form.ts`) still drives **44 live lessons**.
  Remove it lesson by lesson as each becomes a plate (§3). Delete the
  engine, `FieldProvider` and the `.hud-*` rules in `site.css` together with the
  last converted lesson. Each lesson's old `form.ts` and `data.ts` go in the same
  commit as its plate scene (for matrices this is G1 in first-plate.md).
- [x] **Night Observatory site styling** (dark tokens, glass panels, glow) went in
  P-site (§3). What is left of it is the `[data-night]` scope for field lessons.

## 3. After the first plate is approved

**Status 10 Dec:** Plates I–III, VI–X and XXXII are built and rewritten to the §11 wording.
The other plates are queued in [build-tasks/qwen-queue.md](build-tasks/qwen-queue.md), which
now points the build agent at §11 (no `PL.` or `PART N ·` on canvases, no plate or
engraving words in lesson objects, and design docs translated rather than copied).

**Status 9 Dec:** Plates VI (vectors) and VII (norms) built (Sonnet, reviewed). Every other plate is designed: [docs/plates/](plates/README.md) (with the numbering table, P-number decided). The rest of the plates are queued for the local build agent in [build-tasks/qwen-queue.md](build-tasks/qwen-queue.md); the lead reviews each one afterwards.

These are the work packages in [plates-session-plan.md](plates-session-plan.md) §9, in order:

- [ ] **P-copy and P-46, track by track:** linear algebra (the other four lessons),
  then calculus, probability, deep learning, classical ML, diffusion, LLMs, optimisation.
  Per lesson: a plate scene, its teaching apparatus, the copy pass (plates-direction.md §11:
  plain lesson words, no light *and* no plate or engraving words), and the deletion of that
  lesson's field code (§2.2). Use `archive/light-plan.md` and
  `archive/worlds-plan.md` only for **what each lesson teaches**, never for how it looks.
  The four hero sketches are the visual references for their tracks.
- [ ] **Move ideas between lessons:** the readout-neuron "shadow" and "no flat wall
  separates a core from its ring", taken out of matrices (A4-d), go into the
  perceptron / classical-ML plates.
- [x] **P-number:** the numbering table is decided (docs/plates/README.md). Since 10 Dec the numbers are internal ids only, never shown to readers.
- [x] **P-site** (built 10 Dec on desktop): home, All lessons, topic pages,
  About, the search sheet, header, footer and the 404 are paper and ink
  (`src/components/book/`, `book.css`). No plate mark or bevel on site pages (the user's ruling).
- [x] **Site type** (10 Dec, commit ae229a9): Fraunces and Source Serif 4 on site pages
  (plates-direction.md §4). The user approved ("it's better").
- [x] **P-voice** (10 Dec): every reader-facing string on the site and in the nine built plates
  (pages, lesson objects, canvas text, notes, aria labels) rewritten to plates-direction.md §11.
  Read through and approved by the user.
- [x] **Readable explanations panel** (10 Dec): wider, larger text, open leading, numbered
  steps (plates-direction.md §4). The canvases themselves are untouched.
  Lessons not yet engraved keep the dark design for their page only (`[data-night]` in `site.css`);
  that scope goes with the last field lesson.
- [ ] **Voice check of the older lessons:** the lessons still on the field (not in
  `plate-lessons.ts`) haven't been checked against §11. Most of their copy gets rewritten
  when each becomes a plate. Until then, a quick pass over `src/content/curriculum/lessons/*.ts`
  for any lesson outside `plate-lessons.ts` can catch plate or engraving words (`grep -nE
  "plate|engrav|\bink\b|wash|burnish|roundel|station|ruler|the mark"`); `deep-learning.ts`'s
  "Drag the marker" is fine. Don't touch their scenes.
- [ ] **Docs wording:** `docs/plates/*.md` keep the internal words on purpose (§11). Don't
  rewrite them; translate when building.
- [ ] **Merge into `main`** once every lesson is a plate, the field is deleted, and
  `npm run budget` passes. Fonts (F8) must be subset before then: the site faces come from
  `next/font` (self-hosted, latin subset at build), so only the canvas TTFs in
  `src/viz/plate/fonts/` still need subsetting. They stay; the canvases keep their lettering.
- [ ] Remove `sketches/plates/` itself once the site pages replace the mock and the
  heroes have been ported.

## 5. Next version: phones and tablets

- [ ] Portrait plate layouts reviewed and finished for every plate (matrices already has one, unreviewed).
- [ ] Touch turn and pull checked on real devices; 375 px screenshots in the self-check.
- [ ] `e2e/smoke.spec.ts` "fits a phone" made to pass on this setup.

## 4. Open questions for the user

- **`_temp/`** holds two tracked PDFs (`ICDL A4 Researching a Topic.pdf`,
  `Unit9_Assignment2_Guide.pdf`) in a repository published on GitHub Pages. If they are
  quiz source material, move them out of the repo or into the quiz's
  sources. If they are private, delete them. They are still in history, so
  removing them fully would need a history rewrite.
- **History rewrite** to drop about 100 MB of PoC screenshots and the PDFs: yes or no.
  (It is optional, and disruptive to any other clones.)
- ~~**`diffusion/reverse-sampling`:** convert it early~~ Done 9 Dec: Plate XXXII.
- ~~**Canvas lettering faces**~~ Decided 10 Dec: the canvases keep Bodoni Moda, EB Garamond
  and Pinyon Script ("leave the visualisation, it's a work of art").
