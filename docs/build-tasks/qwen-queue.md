# The plate queue (for the local build agent)

Written 9 December 2026 for an unattended run (opencode + Qwen, about 21 hours).
Work **top to bottom**. One plate at a time, in four small tasks. Tick each box
in this file as it is done, and write one line per task in
`docs/build-tasks/qwen-log.md` (task id, done/failed, the check's last line).

## Your memory is this file (context is compacted about every 100k tokens)

Your conversation will be summarised and cut many times during the run. Keep
everything you need **on disk**, never only in your head:

- **Tick the box** in the queue table the moment a task's check passes, and add
  its log line, before starting the next task.
- **Before each task**, write the first line of `docs/build-tasks/qwen-log.md` as
  `NOW: <plate #> <slug> task <A|B|C|D> started` (replace the old NOW line).
- **After a compaction** (or whenever unsure where you are): re-read only this
  file's rules and the queue table, the NOW line, and `git status --short`. The
  first unticked box is your task. If the NOW task left half-written files, finish
  it or restore them as in rule 2. Do not redo ticked tasks.
- **Keep reading small.** Don't re-read the whole brief, the direction doc or all
  four finished plates after every compaction. Re-read just the design section for
  the current plate and the one reference Scene you are copying, in parts
  (`offset`/`limit`), and only the parts you need.
- Write task C in steps (layout constants and lettering first, then Fig. 2, then
  Fig. 1, then the roundel, then states and notes), saving the file and running
  `npx tsc --noEmit -p .` after each step, so a compaction mid-task loses little.

## Before you start

Read, once: `docs/build-agent-rules.md`, `docs/build-tasks/plate-build-brief.md`,
`docs/plates/README.md` (numbering, conventions, copy pass), and
`docs/plates-direction.md` §2, §5, §6, §10 and **§11 (reader-facing wording, 10 Dec)**.

**Changed 10 Dec 2026, after plates I–III, VI–X and XXXII were built:** the site now
says *lesson*, *topic*, *step* and *slider*. Readers never see plate or engraving words.
The finished plates were rewritten to match, so copy from them as they are now. Their
canvases show the topic name alone and no `PL.` number. Don't add `PL.` or `PART N ·`
to new plates.

The finished plates to copy from, simplest first:
`src/viz/linear-algebra/vectors-and-dot-product/` (Plate VI),
`norms-and-projections/` (VII), `matrices-as-transformations/` (VIII),
`src/viz/diffusion/reverse-sampling/` (XXXII).

## Rules for this run (these override the brief where they differ)

1. **Git:** after a plate's task D passes, commit that plate and nothing else:
   `git add -A src/viz/<track>/<slug> src/content/curriculum src/viz/plate-lessons.ts docs/build-tasks`
   then `git commit -m "feat: <slug> becomes Plate <N> (local build)"`. Never push,
   never switch branch, never reset, rebase, stash or amend.
2. **If a plate fails** (a check still fails after 4 tries in one task): write why
   in the log, then put the lesson back as it was with
   `git checkout -- src/viz/<track>/<slug> src/content/curriculum src/viz/plate-lessons.ts`
   and delete any new files you made in that folder. Move on to the next plate.
   A broken plate must never be left in the tree.
3. Edit only the files a task names. Never edit `src/viz/plate/`, `src/features/`,
   `src/app/`, `src/components/`, `site.css`, `book.css`, or another lesson's folder.
   The site pages are finished (P-site, 10 Dec). Adding a slug to
   `src/viz/plate-lessons.ts` is all it takes for the site to show that lesson in the
   new style: its card on the home, All lessons and topic pages changes, and its
   lesson page drops the dark field look. Nothing else in the site needs touching.
   Never add a link to `/play` (the classroom quiz is a hidden path).
4. The design numbers in `docs/plates/README.md` are internal ids only (the queue
   order and commit messages). They are never drawn or written anywhere a reader sees. The site's
   `?step=` is 1-based (state I is `?step=1`).
5. You cannot judge images: do not spend time on screenshots. The lead reviews
   every plate afterwards. Do make sure no label is placed on top of another by
   computing their boxes (see vectors' label search).

## The four tasks of every plate

For plate `<slug>` in `src/viz/<track>/<slug>/`, design section in the file named
in the queue:

- **A · the lesson.** In `src/content/curriculum/lessons/<track>.ts`, rewrite this
  lesson's `interaction`, its six `steps` (`title`, `prompt` = the design's
  challenge, `observe`, `claim`), add a three-paragraph `codex` (what the plate
  shows; the idea; the honesty sentence starting "Exact." or "Approximate."), and
  fix `assumptions`. Copy pass: none of the banned words (README and
  `plates-direction.md` §11). Translate the design's internal words (state, station,
  mark, ruler, ink, wash, roundel, burnish/re-cut, plate) into lesson words. Check:
  `npx vitest run src/content` passes. If a test pins the old text, update the test.
- **B · the model and checks.** Add what the design needs to `model.ts` (pure
  functions, no DOM), with tests in `model.test.ts`; write `checks.ts` (`checkMet`
  for the six states, as in vectors) and `checks.test.ts` with one test per state.
  Check: `npx vitest run src/viz/<track>/<slug>` and `npx tsc --noEmit -p .`.
- **C · the scene.** Rewrite `Scene.tsx` as the plate: start from a copy of the
  closest finished plate's Scene, keep its structure (layout constants, `MET_NOTE`,
  `PlateStage` with `steps`, `report`, `cutBorder` then `host.legend`, roundel,
  ruler), then replace the figures with the design's. The running head is the topic
  name alone; no `PL.` line. All canvas text, `MET_NOTE` and `LABEL` follow §11. Check:
  `npx tsc --noEmit -p .` and `npx eslint src/viz/<track>/<slug>`.
- **D · register and clean up.** Add the slug to `src/viz/plate-lessons.ts`; delete
  `form.ts` (and `form.test.ts`) if nothing else imports it (grep first). Check, all
  must pass: `npx tsc --noEmit -p .`, `npx eslint src`, `npx vitest run`,
  `npm run build`. Then commit (rule 1).

## Task 0 · renumber the finished plates (done; superseded 10 Dec)

The `PL.` strings were later removed from every canvas (§11). Nothing to do here.

Change only the engraved `PL.` string (search the Scene for `PL.`), nothing else:

- [x] `src/viz/linear-algebra/vectors-and-dot-product/Scene.tsx`: `PL. XX.` → `PL. VI.`
- [x] `src/viz/linear-algebra/norms-and-projections/Scene.tsx`: `PL. XXI.` → `PL. VII.`
- [x] `src/viz/linear-algebra/matrices-as-transformations/Scene.tsx`: `PL. XXII.` → `PL. VIII.`

Check: `npx tsc --noEmit -p .` and `npx vitest run`. Commit:
`chore: renumber Plates VI–VIII`.

## The queue

| # | Plate | Lesson (`src/viz/<track>/<slug>`) | Design | A | B | C | D |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | IX | linear-algebra/eigenvectors | `pl-xxiii-eigenvectors.md` | [x] | [x] | [x] | [x] |
| 2 | X | linear-algebra/svd-low-rank | `pl-xxiv-svd.md` | [x] | [x] | [x] | [x] |
| 3 | I | probability/distributions-and-sampling | `part-1-probability.md` | [x] | [x] | [x] | [x] |
| 4 | II | probability/bayes-rule | `part-1-probability.md` | [x] | [x] | [x] | [x] |
| 5 | III | probability/lln-and-clt | `part-1-probability.md` | [x] | [x] | [x] | [x] |
| 6 | IV | probability/entropy-cross-entropy-kl | `part-1-probability.md` | [ ] | [ ] | [ ] | [ ] |
| 7 | V | probability/maximum-likelihood | `part-1-probability.md` | [ ] | [ ] | [ ] | [ ] |
| 8 | XI | calculus/derivatives | `part-3-calculus.md` | [ ] | [ ] | [ ] | [ ] |
| 9 | XII | calculus/gradients | `part-3-calculus.md` | [ ] | [ ] | [ ] | [ ] |
| 10 | XIII | calculus/chain-rule-computational-graphs | `part-3-calculus.md` | [ ] | [ ] | [ ] | [ ] |
| 11 | XIV | calculus/jacobians | `part-3-calculus.md` | [ ] | [ ] | [ ] | [ ] |
| 12 | XV | calculus/taylor-and-curvature | `part-3-calculus.md` | [ ] | [ ] | [ ] | [ ] |
| 13 | XVI | calculus/gradient-descent-optimisers | `part-3-calculus.md` | [ ] | [ ] | [ ] | [ ] |
| 14 | XVII | classical-ml/regression | `part-4-classical-ml.md` | [ ] | [ ] | [ ] | [ ] |
| 15 | XVIII | classical-ml/bias-variance-overfitting | `part-4-classical-ml.md` | [ ] | [ ] | [ ] | [ ] |
| 16 | XIX | classical-ml/k-nearest-neighbours | `part-4-classical-ml.md` | [ ] | [ ] | [ ] | [ ] |
| 17 | XX | classical-ml/support-vector-machines | `part-4-classical-ml.md` | [ ] | [ ] | [ ] | [ ] |
| 18 | XXI | classical-ml/decision-trees | `part-4-classical-ml.md` | [ ] | [ ] | [ ] | [ ] |
| 19 | XXII | classical-ml/random-forests | `part-4-classical-ml.md` | [ ] | [ ] | [ ] | [ ] |
| 20 | XXIII | deep-learning/universal-approximation | `part-5-deep-learning.md` | [ ] | [ ] | [ ] | [ ] |
| 21 | XXIV | deep-learning/backpropagation | `part-5-deep-learning.md` | [ ] | [ ] | [ ] | [ ] |
| 22 | XXV | deep-learning/convolutions | `part-5-deep-learning.md` | [ ] | [ ] | [ ] | [ ] |
| 23 | XXVI | deep-learning/rnn-lstm | `part-5-deep-learning.md` | [ ] | [ ] | [ ] | [ ] |
| 24 | XXVII | deep-learning/residuals-and-normalisation | `part-5-deep-learning.md` | [ ] | [ ] | [ ] | [ ] |
| 25 | XXVIII | deep-learning/autoencoders-vae | `part-5-deep-learning.md` | [ ] | [ ] | [ ] | [ ] |
| 26 | XXIX | deep-learning/gans | `part-5-deep-learning.md` | [ ] | [ ] | [ ] | [ ] |
| 27 | XXX | diffusion/forward-noising | `part-6-diffusion.md` | [ ] | [ ] | [ ] | [ ] |
| 28 | XXXI | diffusion/score-and-denoising | `part-6-diffusion.md` | [ ] | [ ] | [ ] | [ ] |
| 29 | XXXIII | diffusion/guidance | `part-6-diffusion.md` | [ ] | [ ] | [ ] | [ ] |
| 30 | XXXIV | diffusion/training-objective | `part-6-diffusion.md` | [ ] | [ ] | [ ] | [ ] |
| 31 | XXXV | llms/tokenisation-bpe | `part-7-language-models.md` | [ ] | [ ] | [ ] | [ ] |
| 32 | XXXVI | llms/embeddings | `part-7-language-models.md` | [ ] | [ ] | [ ] | [ ] |
| 33 | XXXVII | llms/self-attention | `part-7-language-models.md` | [ ] | [ ] | [ ] | [ ] |
| 34 | XXXVIII | llms/multi-head-positional | `part-7-language-models.md` | [ ] | [ ] | [ ] | [ ] |
| 35 | XXXIX | llms/transformer-block | `part-7-language-models.md` | [ ] | [ ] | [ ] | [ ] |
| 36 | XL | llms/next-token-training | `part-7-language-models.md` | [ ] | [ ] | [ ] | [ ] |
| 37 | XLI | llms/sampling-and-decoding | `part-7-language-models.md` | [ ] | [ ] | [ ] | [ ] |
| 38 | XLII | llms/rlhf | `part-7-language-models.md` | [ ] | [ ] | [ ] | [ ] |
| 39 | XLIII | optimisation/landscapes-and-local-search | `part-8-optimisation.md` | [ ] | [ ] | [ ] | [ ] |
| 40 | XLIV | optimisation/genetic-algorithm | `part-8-optimisation.md` | [ ] | [ ] | [ ] | [ ] |
| 41 | XLV | optimisation/particle-swarm | `part-8-optimisation.md` | [ ] | [ ] | [ ] | [ ] |
| 42 | XLVI | optimisation/simulated-annealing | `part-8-optimisation.md` | [ ] | [ ] | [ ] | [ ] |

Each lesson's folder already exists with a `model.ts` that computes much of what
its plate needs: read it before task B and reuse it.

## Not in this run

The particle field's removal (`src/features/field/`, `FieldProvider`, the
`[data-night]` scope in `site.css`) and merging into `main` wait for the lead's
review of these plates. The site pages (P-site) are already done.

Known failures that are not yours: in `e2e/smoke.spec.ts`, `calculus/jacobians`
overflows a 390 px phone by 1 px, and `calculus/gradients` sometimes logs a
TypeError. Both happen on the field version of those lessons; turning them into
plates should clear them.
