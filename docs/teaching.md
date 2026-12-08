# Teaching and touch: what the diffusion review found, and the fix

Written 8 December 2026, after the user checked the five ported diffusion
lessons: "the interaction needs to improve, and the teaching aspect is low";
"just lines randomly when touched, and smoky or unclear visual". Every finding
below was checked on the GPU (`npm run shot:lesson`, and a pointer script that
hovers and taps the stage). The rules in section 3 hold for every ported
scene from now on; the diffusion track is the first to follow them.

## 1. Findings

### How the scene reacts to a hand

1. **A press anywhere grabs the spark and teleports it.** The spark's router
   gave any press on the canvas to the spark, and the spark jumped to where the
   finger was. Clicking low on a finished rose window threw it back into static.
   To the reader that looks random: one touch undid the picture.
2. **Hover draws a burst of lines.** Hovering over the picture picked up to 250
   grains and drew their whole paths. In reverse sampling those paths start in
   the static, far outside the stage, so a fan of lines shot off the edge; in
   forward noising the short arcs made a spiky tangle. Nothing said what the
   lines were, and they appeared for a hand that only passed over the stage.
   On phones, which have no hover, they never appeared at all.
3. **The whole sky moves with the pointer.** Pointer parallax shifted every
   out-of-focus grain as the mouse crossed the stage, and the static drifted on
   its own. The scene changed when the reader had done nothing, and grains were
   drawn away from the positions the maths gives them.
4. **Hidden controls.** The "bead on the left" was a small star with no name.
   Schedule, sampler and prompt lived on the keys S, D and C, and on "tap the
   sky", which only the step text mentioned.

### How the scene looks

5. **Smoke, not grains.** Noisy grains were drawn as soft discs up to 49 px
   across in fog colours, so static read as purple smoke. Worse, blur followed
   a threshold rather than the maths: in forward noising a picture that is
   still 99% signal (a = 0.99) was already drawn out of focus.
6. **Glow over everything.** Bloom, halation, light shafts and chromatic fringe
   were at hero-shot strength in every state, so the formed window and the
   one-step blur both sat in a red haze.
7. **Unnamed lights.** On score step 4 there are three bright stars, and
   nothing tells the grain from the best guess or from the bead. The loss ring,
   the average ray and the rays had no names either.

### How the lesson teaches

8. **The steps did the work.** Entering a step moved the scene to the step's
   answer and ticked its task: 22 of 24 steps showed "✓ Done" the moment they
   opened. The reader was told to pull the spark down, but it was already down.
9. **The answer came first.** The step card showed the observation (the
   conclusion) above the task, so every step told the reader what to see
   before they saw it. There was no moment to guess.
10. **The key quantity lived off stage.** Values like "a = 0.99, s = 0.12" or
    "w = 3.0" sat in the side panel; nothing in the picture showed them.
11. **One sentence three times.** The step prompt, the observation and the
    stage caption often said the same thing.

The cause of 4, 7 and 10 was the bar itself: "no legend" and "the controls
disappear" (art direction, section 3). They made the scenes beautiful and hard
to learn from.

## 2. What changes in the bar

The bar in [art-direction.md](art-direction.md) section 3 is now version 3:

- "No legend" becomes **name things in the picture, briefly**: short labels
  with a leader line, at the step where a thing first matters.
- "The controls disappear" becomes **controls are quiet, never hidden**: every
  parameter has a visible, named control; it dims while unused.
- New: **the reader does the step**, **predict before the reveal** and
  **grains stay grains** (no decorative blur or haze).

Awe still opens the door. The lesson is the room, and the room needs light to
read by.

## 3. The rules (and where each is implemented)

### Touch

- **T1. Grab, never teleport.** A press grabs a handle only within reach of it
  (about 44 CSS px, or on its visible rail). A press anywhere else never moves
  a handle. (`kit/spark.js`, the router.)
- **T2. Hover changes nothing.** Every effect that hover used to trigger is a
  tap: tap the picture to pin a trace, tap again elsewhere to move it, tap the
  empty sky to clear it. Phones and mice get the same lesson.
- **T3. Traces are few and named.** At most 12 paths, each with a dot at its
  start and at its end, kept inside the stage, with one labelled
  ("noise ε" → "pane x₀"). (`kit/threads.js` option `max`, scene labels.)
- **T4. The sky holds still.** No pointer parallax and no idle drift in lesson
  scenes: grains are where the maths puts them, and the picture changes only
  when the reader moves a control. (`createLens(..., { parallax: 0 })`.)
- **T5. Visible controls.** Every parameter other than the spark has a named
  control on the stage: a slider with its value and marked stops, or a
  two-way switch with both options written out. Keys still work and are shown
  on the control. The secondary bead light is gone. (`kit/teach.js`
  `createControls`.)
- **T6. The spark has a rail.** Its track is drawn, with both ends named
  ("picture" and "static", "noise" and "data") and its value beside it.
  (`kit/teach.js` `createRail`.)

### Clarity

- **C1. Grains stay grains.** Out-of-focus grains are small soft dots (radius
  at most about 7 px), not discs of smoke; any blur follows the maths, not a
  threshold.
- **C2. Glow is restrained while teaching.** Shafts at most 0.3, halation at
  most 0.15, fringe and grain halved; bloom only on the brightest thing.
- **C3. Colour keeps identity where it is known.** In forward noising each
  grain keeps its pane's colour at every noise level, so the reader sees the
  colours scatter; fog colours are used only where the grain's identity is
  truly unknown.

### Teaching

- **L1. The reader does the step.** Entering a step moves the scene only to
  the step's *setup* (the state before the task), never to its *goal*. The task
  is checked against what the reader did. A **Show me** button in the step card
  plays the goal for anyone who wants it. (`BEATS` as `{ setup, goal }`,
  `host.onShow`, the HUD.)
- **L2. Task first, observation after.** The card shows the task; the
  observation appears once the task is done or Show me is pressed.
  (`report({ guided: true })`, the HUD.)
- **L3. Predict, then see.** Every lesson has at least one step whose card
  asks a question with two or three choices before the task; once the task is
  done the card says whether the guess was right, and why. (`predict` on a
  lesson step.)
- **L4. Name things in the picture.** A label with a short leader line marks
  each new object at the step it first matters (the grain, the best guess, the
  score, the loss ring). At most three at a time. (`kit/teach.js`
  `createLabels`.)
- **L5. The number lives in the picture.** One small gauge per lesson draws its
  key quantity as geometry on the stage: the a/s quarter circle, the posterior
  over panes, the sampling steps along time, the rose/moon split, the loss as
  error plus floor. (`kit/teach.js` `createGauge`.)
- **L6. One sentence, one place.** The stage caption names the event in a few
  words; the card explains it. No sentence appears twice.

## 4. Status

Paused on 8 December 2026, mid-way. Done (shared, not yet used by the scenes):

- **T1** in both kits: `spark.js` grabs a handle only within reach or on its
  rail; other short taps go to `onCanvasTap(canvas, fn)`.
- **T3** in both kits: `threads.js` draws start and end dots (`draw({ ends:
  true })`) and exposes the picked `ids`.
- **T4** in both kits: `createLens(canvas, { parallax: 0 })`.
- **T5, T6, L4, L5**: `src/viz/divine/kit/teach.js` (`createControls`,
  `createRail`, `createLabels`, `createGauge`, `toCss`) and its `.teach-*`
  styles in `site.css`.
- **L1–L3** in the lesson: `host.onShow`, `report({ guided: true })`, the
  step card's Show me, task-first card and predictions (`predict` on a
  step), and `shot-lesson --show`. A scene that does not report `guided`
  keeps the old card.

Next, lesson by lesson (start with reverse-sampling, then the other four):
use the kit pieces in `scene.js` (move the spark to a side rail, replace the
bead and hidden keys with controls, tap instead of hover with about 12
traces, labels, one gauge, small out-of-focus grains, restrained glow, no
drift); turn `BEATS` into `{ setup, goal }` with `onStep` and `onShow`;
judge `met` on the reader's own state; rewrite the steps' text with one
`predict` per lesson; check every step with `shot-lesson` with and without
`--show`.

| Lesson | Touch | Clarity | Teaching |
| --- | --- | --- | --- |
| forward-noising | grab-only only | to do | to do |
| score-and-denoising | grab-only only | to do | to do |
| reverse-sampling | grab-only only | to do | to do |
| guidance | grab-only only | to do | to do |
| training-objective | grab-only only | to do | to do |

The sketches in `sketches/divine/` stay the visual reference for the other
tracks; the teaching layer (`kit/teach.js`, Show me, predictions) exists only
in the site, since it hangs off the lesson HUD. Kit fixes to shared files
(`spark.js`, `lens.js`, `threads.js`) go into both kits.
