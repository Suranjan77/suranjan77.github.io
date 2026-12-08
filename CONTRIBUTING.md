# Contributing

The work now is porting the eight worlds from `sketches/divine/` into the
site, one track at a time. Status and the order are in
[docs/project.md](docs/project.md); the plan is [docs/worlds.md](docs/worlds.md).
`src/viz/diffusion/` is the worked example: every lesson there is ported.

## Porting a chapter

A chapter's sketch (`sketches/divine/<track>/<slug>.html`) is the reference.
Its spec is in `sketches/divine/specs/<track>.md`. The port is faithful: same
maths, constants, shaders, captions and codex. If the sketch is wrong, fix the
sketch first and check it with the sketch self-check
([sketches/divine/README.md](sketches/divine/README.md)).

1. **First pass.** Generate `scene.js` and read what it prints:

   ```bash
   python3 scripts/port-sketch.py sketches/divine/<track>/<slug>.html src/viz/<track>/<slug>/scene.js
   ```

2. **Hand fixes** for every line it prints:
   - `window` key listeners become `host.onKey(fn)` (it skips text inputs and
     only passes ←/→ when focus is inside the stage, since ←/→ outside change
     the lesson step).
   - DOM made by the sketch page (hidden `<input type="range">` twins for a
     bead, links) is created in code and appended to `host.overlay`, with
     `className: 'sr-only'` for screen-reader-only controls; listen with
     `host.scope.on(el, 'input', fn)`.
   - `setTimeout` becomes `host.scope.timeout`; workers go through
     `host.scope.worker`; data comes from `host.json(name)` or
     `host.bin(name)` (from `public/data/divine/`).
   - `innerWidth` and `innerHeight` fallbacks become the canvas size; the
     stage is not the window.
   - Set the canvas's role and label with `host.canvasAttrs({ role:
     'slider', 'aria-label': … })`, taken from the sketch's `<canvas>`.
3. **Teaching layer** ([docs/teaching.md](docs/teaching.md)). Replace the
   bead and any key-only or tap-the-sky toggle with named controls from
   `kit/teach.js` (`createControls`), draw the spark's rail with
   `createRail`, add `createLabels` for each object the steps name and one
   `createGauge` for the lesson's key number. Pass `{ parallax: 0 }` to
   `createLens`, drop idle drift, keep out-of-focus grains small, turn hover
   effects into taps, and cap traces at about 12.
4. **Beats.** Add a `BEATS` array, one entry per lesson step, each with a
   `setup` (the state before the task) and a `goal` (the state the task
   reaches). Register `host.onStep(i => …)` to move the scene to the step's
   setup only, and only where the reader's state does not already fit it;
   register `host.onShow(() => …)` to play the goal when the reader presses
   Show me. Springs (`spark.pT = p`) for normal motion, `set()` under reduced
   motion. On the first call at step 0, leave the scene's own opening alone.
   `onStep` fires synchronously at mount: register it after everything it
   touches is declared.
5. **Report.** Each frame, call a `reportBeat()` that sends
   `host.report({ met, notes, guided: true })` (whether the reader has done
   the step's task, judged on the reader's own state, and two or three live
   readouts; `guided` makes the card hold the observation back until then) and
   `host.describe(text)` (what is on screen, in words). Send only when they
   change.
6. **Scene.tsx** becomes a thin wrapper:

   ```tsx
   "use client";
   import DivineStage from "@/viz/divine/DivineStage";
   import { mount } from "./scene.js";
   export default function Scene() {
     return <DivineStage mount={mount} label="…" description="…" />;
   }
   ```

   Then delete the lesson's `form.ts`. Keep `model.ts` and `model.test.ts`.
7. **Lesson text.** In `src/content/curriculum/lessons/<track>.ts`, rewrite
   `interaction`, `steps` (title, prompt, observe: one per beat) and
   `assumptions` to describe the new scene. Give at least one step a
   `predict` (a question, two or three choices, the answer). Every observation
   must be true in the scene: check a claim by measuring it, not by reading
   the code. Keep the stage captions short and different from the card.
8. **Check every step** in a browser on the GPU:

   ```bash
   npm run dev
   npm run shot:lesson -- /atlas/<track>/<slug> /tmp/<slug> --steps=1,2,3,4,5
   ```

   It exits 1 on any console error or a scene that never mounts, and prints
   each step's caption and observation log (did the step's check pass?).
   Add `--show` to press Show me on each step and capture the goal. Look at
   every PNG, and once with `--mobile` and `--reduced`.

When a whole track is ported, tick it in `docs/project.md`, run the
validation below, commit, and push.

## The site's scene API

`src/viz/divine/host.ts` documents everything a scene gets. In short:
`DivineStage` (inside the lesson HUD) mounts `DivineCanvas`, which creates a
fresh canvas and a `scope` per mount; disposing the scope on navigation stops
every frame, listener, timer and worker and releases the GL context. The kit
in `src/viz/divine/kit/` is the sketches' kit with those site changes. Keep
the two kits in step: a fix in one goes into the other.

## Quality bar

The bar for the picture is [docs/art-direction.md](docs/art-direction.md)
section 3; the touch and teaching rules are in
[docs/teaching.md](docs/teaching.md). For the lesson:

- **Truth.** The maths in `scene.js` matches the spec; the codex tag (exact,
  analogue, plain) is honest; simplifications are in `assumptions`.
- **Keyboard.** The spark and every control work from the keyboard; every
  toggle has a key, shown on its control; ←/→ change step.
- **Screen readers.** The canvas has a role and label; `describe` says what is
  on screen now.
- **Reduced motion.** No springs, drift or grain; timed play cuts between
  held states.
- **Phones.** Works at 360 px, nothing needs hover, nothing important under
  the bottom 15% of the stage.
- **No WebGL 2:** the stage shows its fallback; the lesson still reads.
- **Budget.** `npm run budget` passes.

## Validation

```bash
npm run lint && npx tsc --noEmit && npm run test
NEXT_PUBLIC_QUIZ_RELAY_URL=ws://127.0.0.1:8787 npm run build
npm run budget && npm run e2e
```

Run `npm run e2e:play` as well when a change touches layouts, global CSS or
anything under `src/app/(quiz)`.

## Data

Generators are in `scripts/data/` and write to `public/data/divine/`, which
the site and the sketches both load. Each Node script has a `--check` mode:

```bash
node scripts/data/train/charlm.mjs --check
```

GloVe and GPT-2 need their git-ignored downloads and Python environment; see
[docs/worlds.md](docs/worlds.md) section 2.2 and `scripts/data/requirements.txt`.

## Third-party components

Decorative pieces may be adapted from Forever AI Components (MIT) with the
project skill (`.claude/skills/forever-components`). Read a tile in full
before porting it, copy only the effect, and keep the credit comment at the
top of the file.

## Scope and licence

Keep the site static and free of analytics, accounts, advertising, tracking
cookies, and third-party runtime scripts without a clear technical need.

The repository does not contain an explicit reuse licence. Being able to read
the source does not grant the right to redistribute it.
