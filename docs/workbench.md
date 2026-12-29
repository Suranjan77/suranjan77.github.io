# The three programming sessions

The twelve computing lessons belong to the same curriculum as maths and AI. Nine of them are one picture each and work like every other lesson: see [lesson designs](lesson-designs.md). This page is about the other three, `arrays`, `counting-work` and `shared-memory`, where a learner also writes Python. Their entries in `src/content/curriculum/lessons/computing.ts` have `technique: "session"` and `parts`. `/atlas?subject=computing` still lists all twelve.

A learner can start with any part, for example `/atlas/data-structures/arrays#names`. Start each direct entry with what the learner will understand and the practical reason it matters. Put that before the first question, choice or action. Write a distinct purpose for each part in its session file. Introduce the situation, units and a worked step where they help. Check the opening without reading any earlier part, including on a phone. Keep course names, codes, numbering and outside prerequisites out of the interface, URLs and downloads. These lessons are public. The homepage, topic pages, All lessons, search and sitemap use `src/content/library.ts`, which reads the curriculum. Use `/atlas/<topic>/<slug>` for every canonical lesson. Old `/bench` links forward without losing query parameters or selected parts. Preserve stable session keys and runtime asset paths.

Shared links depend on stable slugs and anchors. Keep old bookmarks working when changing an address. Check the matching exercise links with `npm run pages:check` in the adjacent teaching repository. A push to main publishes these pages.

| Piece | Where |
|---|---|
| Names, descriptions and parts of the three sessions | `src/features/bench/catalogue.ts` |
| Their other texts, track, prerequisites and references | `src/content/curriculum/lessons/computing.ts` |
| Search and topic groups | `src/content/library.ts`, `src/content/match.ts`, `src/features/atlas/Directory.tsx` |
| The page of every lesson | `src/app/(site)/atlas/[track]/[slug]/page.tsx` |
| Old bookmark redirects | `src/app/(bench)/`, `LegacyLink.tsx` and `Forward.tsx` |
| Rules: the deal, the worst case, the verdicts, the remarks | `src/features/bench/model.ts` (pure, tested) |
| Cards that record what a program does | `public/bench/cards.py` |
| Python in a worker, and stopping it | `public/bench/python-worker.mjs`, `python.ts`, `usePython.ts` |
| The frame of a page: stages, steps, next step, save and clear | `Session.tsx`, `store.ts` |
| Watch counts by index, moving blocks and list aliases | `TopicTwo.tsx`, `ArrayReadings.tsx`, `ArrayBlocks.tsx`, `public/bench/arrays.py` |
| Sketching cumulative copies, testing growth and the watch case | `ArrayGrowth.tsx`, `array-growth.ts`, `watch.ts` |
| Threads that share memory, in every order | `public/bench/threads.py`, `threads.ts`, `ThreadDesk.tsx`, `ThreadParts.tsx` |
| Mystery boxes; lines to sort | `boxes.ts`, `MysteryBoxes.tsx`; `InOrder.tsx` |
| The case and the objections to each choice | `Choose.tsx`, with one `Case` for each topic |
| Replay, cards, trays, the sentence under a picture | `parts.tsx` |
| Pyodide 314.0.8, unchanged, MPL-2.0 | `public/bench/python/314.0.8/` (see `NOTICE.txt`) |

## What deserves a page

Start with the simplest way to teach the idea. A web experiment should expose something a reader cannot readily see in a short worked example or in their own program. For example, let a learner reconnect links and immediately inspect the forward and reverse paths. Keep reading, argument and paper exercises in the teaching materials when the browser would only reveal prepared answers.

Use the kit in `src/viz/kit/Lesson.tsx` for a single picture. Use `Session` when there is a learning reason to connect several interactions, such as comparing a hand trace with the actual execution of a learner's program. The catalogue describes the parts a page needs. There is no quota or compulsory final activity.

## Rules

- **Nothing is sent anywhere.** Work stays in `sessionStorage`. Programming sessions can also save a text file.
- **Everything is individual.** One student, one screen. No activity needs a partner.
- **Nothing is locked, timed or scored.** In a programming session every part opens at once. The menu has two rows: up to four numbered stages, and below them
  the steps of the open stage. A stage with one step has no second row. Names say what the reader does there. Next names what follows, moves keyboard focus into the activity and Back returns to the previous part.
- **Show the evidence.** In the arrays activity, drawing and numeric inputs edit the same prediction. The graph and the table
  compare it to the same copy counts. Test both endpoints and a size immediately after a resize.
- **Make the first step clear on its own.** Open the activity directly. Check that a newcomer can tell what the
  labels mean and what to try. For example, the watch shows how minute 1 maps to index 0 before asking for minute 2.
  Use small numbers, at most two short sentences of instruction, a gap (`____`) in the editor and usable hints.
- **Check the steps after the opening.** Walk through an ordinary attempt, an unexpected result and a retry. At each decision, make it clear what the control changes and why the next comparison is useful. Put the result next to the relevant action or diagram. Interpret it using the learner’s own numbers, including units, the baseline and any limits of the model. Leave feedback visible long enough to read and give a specific way to recover. Prefer a changed mark or one short sentence over a repeated panel of instructions.
- **The thread page never speaks about speed.** It shows whether a program is right in every order: all of
  them up to 1,000, and 300 drawn by chance above that. Label any measured times separately from simulated steps.
- **The replay is the truth.** It shows only what `cards.py` recorded: never a guess at the intention.
  A different order of work is not a fault; `judge` reports a broken rule, a pair never compared, or an error.
- **Stopping a program ends the worker.** GitHub Pages cannot send the headers a gentle interrupt needs.
  A program is stopped after ten seconds.
- **No Python package is loaded.** A new library means a new download: ask first.

## The sentence under the picture

One or two sentences say what the last action showed (`Says`, `remark`, `raceRemark`). They use the reader's own numbers and
suggest what to look at next. They never mark, praise or joke about the reader.

- **By hand**: a pair tried twice, a card that has met every other card, the last pair, an old number written over a new one.
- **In a replay**: each step with the real values of the variables. "Let me guess" lets the reader predict the next step.
- **In the case**: somebody disagrees with whatever was chosen. Some of these objections have a hole in them.

Thopa is not in the sessions.
