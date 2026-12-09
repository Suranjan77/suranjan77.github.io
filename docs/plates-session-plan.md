# The Atlas of Plates: session plan

> **Status, 9 Dec 2026.** P-kit, P-stage and P-teach (§9 items 1–3) are built;
> P-linear-algebra (matrices) is in progress. Its state and review findings are in
> [first-plate.md](first-plate.md), and the order of work is in [next-steps.md](next-steps.md).
> §5's open choice is settled: `claim` on `LessonStep`, with no `teaching.ts`.

8 December 2026. This is the plan of work `docs/plates-direction.md` defers to
(§ Credit, line 4: "The plan of work is in the session plan"). It does two
things: it applies the copperplate direction to the main site, and it specifies
the **teaching apparatus** — the layer the direction doc supplies only as
vocabulary (§6) and the review flagged as the missing design
(`sketches/plates/reports/R-review.md`, Critical 1).

**Status of the sketches.** `sketches/plates/` — the kit, the four heroes, the
site mock — are proof-of-concept. They prove the direction works: console-clean,
inside the 16 ms frame budget (median 5.5–5.6 ms while pulling), with real maths
(a worker-solved PF-ODE, live GPT-2 attention weights, Rosenbrock with exact
gradient) and the teaching apparatus already present on the heroes. They are
not the deliverable. **The deliverable is the main site: every lesson becomes a
plate.**

> **Standing rule — never mention Lemo-Opuscar.** It is the source of the
> inspiration only; the site, the lessons and the plates never name it in copy.
> Attribution lives in `kit/CREDITS.md` (the MIT engine) and the direction
> doc's Credit note (provenance), and nowhere else visible. Today's mentions —
> the four site-mock footers (`site/home|list|part|lesson.html`), the
> frontispiece's engraved "Plate engine after Lemo-Opuscar" line
> (`frontispiece.html:349`), and `kit/README.md` — drop it when their packages
> are ported (P-heroes, P-site); CREDITS.md and the direction doc keep theirs.

---

## 1. What the PoC proved

| PoC | What it proved | Where it lands |
| --- | --- | --- |
| `sketches/plates/kit/` | The page shell, the pull, the 3D burin and the vendored engine work together; keyboard parity, reduced motion, `?still`, the `window.sketch` test hook. | `src/viz/plate/` (the real kit; the sketch copy was deleted 9 Dec) |
| The four heroes (HF, HM, HL, HA) | The copperplate grammar engraves real maths at 60 fps; captions + codex + script marginalia carry a claim. | The first four plate scenes (one per flagship track) |
| `sketches/plates/site/` | The site grammar: List of Plates, Part pages, lesson pages that embed a plate and set the explanation as a book page. | The Next.js site pages |
| `sketches/plates/qwen/` (now `docs/build-agent-rules.md`, `docs/build-tasks/`) | Small fix tasks can be cut for a cheap agent and verified by report. | The task-cutting process for the 46 plates |

## 2. The target: every lesson becomes a plate

`src/content/curriculum/lessons/*.ts` holds 46 lessons in 8 tracks. Each
becomes **one plate**:

- The lesson's one interaction (`interaction`) becomes the plate's **pull** —
  the reader's hand re-cuts the plate (`pull.js`).
- The lesson's steps (`steps: [{title, prompt, observe}]`) become the
  plate's **observation log** — one observation per state of the pull (§4).
- The lesson's `question` stays the plate's posed question (engraved lettering,
  roman capitals over an italic name — `plates-direction.md` §6).
- The lesson's codex (`LessonCodex.tsx`: summary, equations, In AI, What this
  picture simplifies, Further reading) becomes the plate's **Explanation of the
  Plate** (`sheet.js` codex, `?` key).
- The lesson's `prerequisites` become the plate's margin **Builds on / Leads
  to** (as `site/part.html` and `site/lesson.html` already mock).

One artifact teaches. The lesson page adds only the surrounding prose and
navigation; the plate carries the observation, the challenge and the codex —
the bar `docs/archive/worlds-plan.md` §6–§7 set and the plates plan never carried
forward.

## 3. Architecture: React mount (decided)

The site mounts plates in React, not iframes:

1. **The kit moves to `src/viz/plate/`** — `sheet.js`, `pull.js`, `burin3d.js`,
   `fonts.css`, and the vendored `engine/` (MIT, CREDITS.md). The sketches copy
   is retired once the first plate scenes land.
2. **`DivineStage` becomes `PlateStage`** (`src/viz/plate/PlateStage.tsx`).
   It keeps the host contract in `src/viz/divine/host.ts` (canvas, overlay,
   caption, scope, reduced, data/bin, step/stepCount, onStep, report, describe,
   canvasAttrs, onKey, navigate, visible, ready, fail) and adds the teaching
   contract of §4. `DivineCanvas`'s fallback text ("The observations and the
   codex still describe it") already assumes this apparatus.
3. **`window.sketch` bridges the two surfaces.** `sheet.hook({set, get})`
   (`sheet.js:108-111`) is the test hook today; PlateStage wires the same hook
   to the lesson's step navigation (`host.onStep` / `host.setStep`), so the
   pull IS the step control and the self-checks (`shot.mjs --p=`) keep working.
4. **Data stays.** `public/data/divine/` (ae, bpe-merges, charlm, gan, glove,
   gpt2-attention, vae) is consumed by plate scenes through `host.data/json/bin`
   unchanged. The directory may be renamed `public/data/plates/` at migration;
   not a blocker.

## 4. The teaching apparatus (inside the plate)

This is the design the direction doc lacks. Every plate carries five teaching
elements; all five are part of the plate page, styled by the plate grammar —
not a floating HUD beside the scene.

### 4.1 The pull is the observation

The reader drags the surveyor's mark (`pull.js`) along the cut path; `p`
(0→1) is the observation state. Each **state of the pull** is one observation.
The plate's states are authored per lesson (the heroes already do this: six
states on matrices, the ODE integration on the frontispiece). The observation
log walks the same states.

### 4.2 The observation log

A margin panel (DOM, accessible — the same role `LessonHud.tsx:68-121` plays
today) listing the plate's observations:

- **title** — the observation's name (present tense, e.g. "The cube turns
  inside-out").
- **observe** — what to notice once you have done it.
- **prompt** — the challenge (4.3).
- Step dots + Back/Next, as today. The pull and the log are two views of one
  state: moving the pull to state *k* selects observation *k* and vice versa
  (`host.onStep` ↔ `sheet.hook.set`).

### 4.3 The challenge (one per observation)

The challenge is stated **in the caption** — the plate's reactive single line
(`sheet.js` `caption()`, aria-live, the write-on animation). When the reader
reaches state *k*, the caption poses the checkable claim: *"Find the state
where det A changes sign — the cube is inside-out."* The log marks it met
(`status.met`, the ✓) when the scene confirms the reader did it. This is the
"stated, checkable claim in one caption" of `archive/worlds-plan.md` §6, now per
observation instead of once per chapter.

### 4.4 Live notes (script marginalia)

Notes that react to **what the reader did**, written in Pinyon Script in the
plate's margin — the engraved analogue of `LessonHud`'s `status.notes`
(`LessonHud.tsx:99-110`). Scenes report them via `host.report({met, notes})`;
the plate renders them as marginalia (DOM for screen readers, script face for
eyes). Triggers are authored per plate: overshooting a state, idling mid-cut,
finding the max-weight token, stopping exactly on a contour. The reviewer's
rule: a live note must say something the caption does not — it reacts, it does
not repeat.

### 4.5 The codex (Explanation of the Plate)

`sheet.js`'s codex (`?` key, `sheet.js:62-67`) carries the claim, the exact
maths and the honesty tag (**exact / analogue / plain**). It must **restate
every claim drawn into the canvas** (roundel equations, script notes) — the
text alternative `archive/worlds-plan.md` §6 requires. The React `LessonCodex`
(summary, KaTeX equations, In AI, What this picture simplifies, Further
reading, Builds on / Leads to) merges into it: the plate page renders one
codex, server-side so search and no-JS readers get it.

### 4.6 What the lesson page keeps

Only: the question (also engraved on the plate), breadcrumb, navigation
(Back/Next plate), and the share/embed controls. Everything else is the
plate's.

## 5. Teaching content authoring

Teaching content is authored **per lesson, in the lesson's own files**:

- `steps` (already in `types.ts:31-37`) gain the challenge and live-note
  triggers: `LessonStep` becomes `{title, prompt, observe, notes?: string[]}`
  or a per-plate content module beside the scene (`src/viz/<track>/<slug>/
  teaching.ts`). Decision below (§10).
- The codex content stays server-rendered (`LessonCodex.tsx`) and moves onto
  the plate page.
- **The copy pass** (§6) rewrites the lesson prose from the divine world to
  the plate world at the same time.

## 6. The copy pass (divine → plate)

The 46 lessons' copy still speaks the divine world — stars, lenses, lanterns,
light (`linear-algebra.ts:14,123-174`; `llms.ts:41-193`; `optimisation.ts:28-54`;
`probability.ts:259`; `deep-learning.ts:163`; HS.md item 5). Under copperplate
these become engraved plates, so each track gets a copy pass:

| Divine vocabulary | Plate vocabulary |
| --- | --- |
| star, lens, light, beam | burin, groove, cut, engraving |
| lantern, constellation | plate mark, wash, stipple |
| observation HUD | observation log in the margin |
| the world fills the middle | the plate fills the page |
| instrument | roundel, magnifier, leader line |

The pass is per-track and runs with each track's plate scenes, not as one big
rewrite — a plate whose copy still says "star" is half-built.

## 7. Numbering (decided: spec numbering wins)

Plates are numbered as natural-history plates are: engraved roman numerals
(matrices = **PL. XXII**, attention = **PL. XLI**, landscape = **PL. XVIII**,
per `heroes.md`). The site adopts the spec numbering: `site/lesson.html` and
`emblems.js` change from "Plate VIII" to the engraved numbers, and the
curriculum's `order` field stays internal (it drives navigation, not the
engraving). The numbering table (which lesson gets which PL. number) is cut
once, at migration, from the track order — it is a one-time artifact, not a
per-lesson decision.

## 8. What survives from the divine work

- **The data** (`public/data/divine/`) — consumed unchanged.
- **The tools** (`tools/shot.mjs`, `tools/serve.mjs`) — the self-check loop
  carries over; add the frame-time print (R-review Minor 9).
- **The host contract** (`src/viz/divine/host.ts`) — extended, not replaced
  (§3.2).
- **The lesson content structure** (`types.ts`, `steps`, `assumptions`,
  `references`, `maths`) — kept; the copy pass rewrites its prose.
- **The pull, keyboard parity, reduced motion, `?still`** — already in the kit.
- **Superseded:** the eight Refocus light worlds' visuals (the heroes replace
  them); `src/viz/divine/`'s scene copies (rewritten as plate scenes); the
  floating-HUD look of `LessonHud` (becomes the plate's margin).

## 9. Work packages (preview — `writing-plans` cuts these)

1. **P-kit** — move the kit to `src/viz/plate/`; fold the matrices `clipView`
   workaround into `burin3d.js`; add the frame-time print to `shot.mjs`.
2. **P-stage** — `PlateStage` from `DivineStage`; wire `sheet.hook` ↔
   `host.onStep`; the teaching contract (§4).
3. **P-teach** — the observation log, challenge captions and script marginalia
   in the kit; the merged codex on the plate page.
4. **P-linear-algebra** — build the linear-algebra plate (matrices) first, with
   its full teaching apparatus; **the user reviews it** before the other tracks
   proceed. The other three heroes (frontispiece, landscape, attention) stay
   proof-of-concept references for their tracks; their missing reports are
   struck (§10). Where a hero is ported, the port drops any Lemo-Opuscar
   mention (standing rule, § Status).
5. **P-copy** — the per-track copy pass, starting with the four ported tracks.
6. **P-number** — the numbering table; align `site/lesson.html` + emblems.
7. **P-46** — the remaining 42 lessons, track by track, each a plate scene +
   teaching apparatus + copy pass.
8. **P-site** — the site pages (home, list, part, lesson) in the plate grammar;
   the four footers drop the Lemo-Opuscar mention (standing rule, § Status).
   (`spike-glove.html` is struck, §10.)

## 10. Decisions (8 December 2026)

- **Teaching content lives in the lesson `.ts` files** — `LessonStep` is
  extended (challenge + live-note triggers); no separate `teaching.ts` modules.
- **No sound** — the no-sound decision stands; `archive/worlds-plan.md` §8.1 is closed.
- **The missing hero reports are struck** — HF, HM, HL, HA reports are not
  written; the four heroes stay proof-of-concept references for their tracks.
- **`spike-glove.html` is struck** — removed from `heroes.md` and the plan;
  GloVe's plate is P-46's classical-ml work.
- **Linear-algebra is the first track** — its plate (matrices) is built first
  and **the user reviews it** before the other tracks proceed. P-heroes is
  reframed to P-linear-algebra accordingly (§9).