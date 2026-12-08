# R — Final review: Atlas of Plates (copperplate direction)

Date: 2026-12-08
Reviewer: lead's reviewer subagent, against `docs/plates-direction.md`,
`sketches/plates/specs/heroes.md`, `docs/worlds-plan.md` §6–§7 and the
user's verdict ("demo visuals approved; teaching aspects missing").
Range reviewed: `2a2ee56..bc72695` (committed divine work) plus the
uncommitted plates working tree. Self-checks: `shot.mjs` on all four heroes
(console-clean), PNG reads against the anti-slop checklist, fresh frame-time
measurement of all four at 1280×800 while pulling. Single pass, no subagents.

---

## Strengths

- **The four heroes are genuinely finished and within budget.** Measured frame
  times while pulling (`window.sketch.set(0.5)`, 80 frames): frontispiece
  median 5.6 ms / p95 6.2; matrices 5.6 / 6.6; landscape 5.6 / 7.9; attention
  5.5 / 6.0 — all well under the 16 ms rule (`heroes.md` rule 6). The maths is
  real, not decorative: Rosenbrock with exact gradient (`landscape.html`),
  GPT-2's real attention weights fetched live from
  `/public/data/divine/gpt2-attention.json` (`attention.html`), a worker-based
  exact PF-ODE solver (N=M=4000, Heun, `frontispiece.html:12-81`). Reactive
  captions, codex with an **exact/analogue** tag, script marginalia, washes,
  roundels, keyboard parity, reduced motion, `?still`, and phone portrait
  layouts are all present.
- **The kit separates cleanly.** `sheet.js` owns the page shell, world fit,
  cutting clock, codex and the test hook `window.sketch = { ready, set(p),
  get p() }` (`sheet.js:105-110`); `pull.js` owns the spring-damped surveyor's
  mark with full keyboard parity (arrows/Home/End/Space, `pull.js:63-76`), an
  aria-slider role (`pull.js:44`), and a one-shot hop after 7 s idle
  (`pull.js:81`); `burin3d.js` is a three-pass engraving shader with shadow
  maps. `engine/` is vendored MIT with a LICENSE and a "do not edit" note.
  `kit/README.md` documents the API.
- **The teaching apparatus already exists on the site.** `LessonHud.tsx:25-27,68`
  carries an observation log (per-step title/prompt/observe), live notes via
  `report(SceneStatus)` and `markReady` (`context.ts:5-21`); `site/lesson.html`
  mocks the full plate teaching page (Explanation of the Plate with drop cap,
  states, engraved-italic equations, "Where this appears in machines", "What
  the plate simplifies" with the exact tag, Further reading, pager, margin
  Builds on/Leads to). So the gap is design and copy, not capability.
- **The self-check harness works and the old bug is fixed.** All four heroes
  re-run with zero console errors/warnings/failed requests — the
  frontispiece's old *"Unary operator used immediately before exponentiation
  expression"* error is gone.
- **The Qwen fixes are real.** All four reports read `STATUS: done`;
  spot-checked 01 (`let DMAX = null;` at `matrices.html:45`), 02 (WASH_ON
  0.62→0.38 at line 48), 03 (exact `f(x,y)<0.05` level-set ring at
  `landscape.html:190-200`). `qwen/smoke.txt` = 4.
- **Data carries over.** `public/data/divine/` holds ae, bpe-merges, charlm,
  gan-collapse/good, glove-3k (bin+json), gpt2-attention/lens/tree, vae — and
  `attention.html` consumes gpt2-attention live.

## Issues

### Critical (Must Fix)

1. **The teaching layer has no design document — this is the flagged gap.**
   `docs/plates-direction.md:4` says *"The plan of work is in the session
   plan"*, but that session plan exists nowhere in the repo (grep confirms).
   The direction doc covers the **visuals** thoroughly (§3 tokens/pigments,
   §4 type, §5 motion, §6 grammar vocabulary, §8 3D rules, §10 anti-slop) —
   which the user has approved — but never specifies the **teaching**: what
   each plate's observation log, per-observation challenge, live notes, codex
   claim and script marginalia actually *say*; how the 46 lessons' copy
   changes; or the text alternative for the drawn lettering.
   `worlds-plan.md:381-382` states the bar (*"Every chapter ends on a stated,
   checkable claim in one caption and in the codex"*) and `:411-413` names the
   risk (*"Refocus has one idea and no assessment. Each chapter needs its
   observation, its challenge and its codex"*), but the plates plan never
   turns that bar into a design. **Why it matters:** this is exactly what the
   user says is missing, and it blocks packaging the 46 lessons. **Fix:**
   write the session plan (or a teaching section in `plates-direction.md`)
   specifying, per plate, the observation/challenge/live-notes/codex-claim/
   script-note content and the divine→plate copy map.

2. **Plate numbering clashes between the plate and the page that embeds it.**
   `site/lesson.html:3,23,24,29,35` calls matrices **"Plate VIII"**, while
   `matrices.html:3,105` engraves **"PL. XXII"** and `heroes.md:119,166`
   specifies Plate XXII / PL. XXII (attention = XLI, landscape = XVIII).
   HS.md item 1 (`reports/HS.md:12`) flags it: the iframe shows XXII while the
   page says VIII. **Why it matters:** the contradiction sits inside the only
   teaching-layer artifact, so the reader sees two numbers for one plate.
   **Fix:** decide once — either the site adopts the spec numbering
   (XXII/XLI/XVIII) or the spec adopts sequential-from-curriculum — and make
   both sides agree.

### Important (Should Fix)

3. **Four of five hero reports are missing.** Only `reports/HS.md` exists;
   HF, HM, HL, HA have none, though `heroes.md` requires one per package
   (frames vs acceptance, maths locations, frame times, kit problems,
   deviations). The reviewer had to measure the frame budget itself. **Fix:**
   each hero writes its report in the `heroes.md` format, recording the
   `window.__ft` medians (budget passes; see Minor 11 for the one spike worth
   noting).

4. **The 46 lessons' copy still speaks the divine world, not the plate world.**
   `linear-algebra.ts:14,123-124,132,142-174` (stars, lenses, optics, light,
   beam, brightness), `llms.ts:41,55,69,83,179,192-193` (star-dome, photons,
   beams), `optimisation.ts:28,41,54` (lanterns, constellation),
   `probability.ts:259` (star), `deep-learning.ts:163` (light up). HS.md
   item 5 names it. Under the copperplate direction these become engraved
   plates, so the copy must be rewritten or the eight worlds blur back into
   one light-medium. **Fix:** a per-track copy pass as part of the teaching
   design (Critical 1).

5. **The fate of `src/viz/divine/` is undecided.** `DivineStage.tsx`,
   `DivineCanvas.tsx` and a real `host.ts` contract (canvas, overlay, caption,
   scope, reduced, data/bin, step/stepCount, onStep, report) exist, and only
   `diffusion/reverse-sampling/Scene.tsx:3` consumes `DivineStage`;
   `bc72695`'s message says *"visualisation kit in progress."* Meanwhile
   `site/lesson.html` embeds the plate as an **iframe** (`../matrices.html`).
   The direction never says which model ships. **Why it matters:** the kit's
   `sheet.hook`/`ready` contract and the host's `onStep`/`report` contract are
   two different integration surfaces; picking late means rework. **Fix:**
   decide iframe-embed vs React-mount and state it in `plates-direction.md` §9.

6. **Teaching text has no text alternative for the drawn lettering.** The
   codex is DOM and captions are aria-live (`sheet.js:44`), and the pull is an
   aria slider (`pull.js:44`), but the equations and claims engraved *into the
   canvas* (roundel softmax, script notes) are reachable only through the
   codex. `worlds-plan.md:387` requires *"text alternatives with the same
   claims."* **Fix:** ensure each codex restates the drawn claims (it mostly
   does — verify per hero).

### Minor (Nice to Have)

7. **Frontispiece `exact` flag is never set.** `frontispiece.html:150` builds
   `msg` without `exact`, so `levels[exact ? 0 : lv]` (`:71`) never uses level
   0 — dead code — while the codex says **"EXACT"** and "a softmax over the
   targets" (`:173-175`) even though the softmax runs over a compressed
   multi-resolution level set (`LV`). Defensible (the ODE integration is exact;
   compression is a speed device) but the codex should say so, or the flag
   should be wired for the final cut.

8. **Matrices carries a local kit workaround.** `matrices.html:287-301`
   ("kit fix: NORMAL_MAT lacks clipView()") and `grab: 70` vs the spec's 60.
   The clipView fix belongs in `burin3d.js` so every 3D plate gets it; the
   grab value should match the spec or the spec should be updated.

9. **Frame logs are never consumed.** `window.__ft` on frontispiece (`:181`),
   landscape and attention is written but nothing reads it, so the budget
   lives only in this review. A `shot.mjs` flag that prints medians would make
   it self-reporting.

10. **`spike-glove.html` is missing** though `heroes.md:229` references it.
    Build it or strike it from the spec.

11. **Landscape has one 63.5 ms max frame** (one-off during settle/re-cut;
    median 5.6 ms). Not a budget failure, but worth a line in the HL report.

12. **`.entry.prep` CSS is unused** (HS.md: no plates are "in preparation";
    all 46 are live). Harmless dead style; note it.

## Plan review

- `docs/plates-direction.md` is a strong **art**-direction document and fully
  covers the visuals the user approved. It is **insufficient for the teaching
  layer**: §6 supplies the vocabulary mapping (lesson = Plate N, steps =
  states, codex = Explanation of the Plate, atlas index = List of Plates,
  track = Part) but no teaching *content* design, no copy-rewrite plan, no
  per-plate teaching-text spec, and no accessibility-of-teaching-text section.
  Line 4 defers to a session plan that isn't in the repo.
- `specs/heroes.md` is a good per-package spec (acceptance lists, six agent
  rules including the <16 ms budget, a required report format) — but 4 of 5
  reports are missing and spike-glove is missing, so its own verification loop
  is incomplete.
- `docs/worlds-plan.md` §6 ("Judging") and §7 ("Teaching versus spectacle")
  hold the right bar; the plates plan simply doesn't carry it forward. The
  plan is **sufficient for the visuals, insufficient for the teaching** —
  precisely the user's complaint.

## Recommendations

1. **Write the teaching design** (the session plan): per-plate observation
   log, challenge per observation, live notes, codex claim, script marginalia,
   and the text alternative — plus the divine→plate copy map for the 46
   lessons.
2. **Resolve the numbering clash** (Critical 2) — one side changes, once.
3. **Write the four missing hero reports** (HF, HM, HL, HA) recording frame
   times; budget passes (median 5.5–5.6 ms, p95 ≤ 7.9 ms; note landscape's
   63.5 ms spike).
4. **Decide the `src/viz/divine` fate** — iframe embed vs React mount — and
   state it in §9.
5. **Build or strike `spike-glove.html`.**
6. **Wire or annotate the frontispiece `exact` flag**; move the matrices
   `clipView` workaround into the kit; add a `shot.mjs` frame-time print.
7. **Run a per-track copy pass** before packaging the 46 lessons.

## Declined to judge

- Whether the honeybee reference plate (`styleframe.jpg`) is the right finish
  bar — accepted as given (`kit/README.md:6`).
- Whether the tokens, pigments and type choices are right — the visuals are
  user-approved.
- The vendored `engine/` internals (burin/plate/wash/copper bodies) — MIT,
  do-not-edit, taken as given.
- Whether the eight worlds in `worlds-plan.md` are the right eight — out of
  scope here.
- The sound decision (`worlds-plan.md` §8.1) — pending the user, not this
  review.
- The rose-window emblem cliché risk (`worlds-plan.md` §7) — not this review.
- Home and atlas design (`worlds-plan.md` §4) — not this review.
- GloVe/GPT-2 licence finality (`worlds-plan.md` §7, §8.5) — already answered.
- KaTeX vs engraved-italic equation rendering in `lesson.html` — a style
  choice, approved.
- Whether 46 is the right lesson count — HS.md notes all 46 are live.

## Assessment

**Ready to proceed? With fixes.** The copperplate direction is visually
finished, console-clean and comfortably inside the frame budget, and the
teaching apparatus already exists on the site — but the teaching layer has no
design document (the user's flagged gap), the site mock contradicts its own
plate on numbering, the 46 lessons' copy still speaks the divine world, four
hero reports are missing, and the `src/viz/divine` integration fate is
undecided. Proceed with the plates direction; write the teaching design and
clear the Critical/Important items above before packaging the 46 lessons.