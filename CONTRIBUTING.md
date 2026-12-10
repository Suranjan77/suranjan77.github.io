# Contributing

## Adding a lesson

Every lesson is already in the curriculum, most with `status: "planned"`.
Building one means turning it live:

1. **Model.** Create `src/viz/<track>/<slug>/model.ts`. It holds pure
   functions only: no React, no DOM, no `Math.random`. Use
   `createRng(seed)` from `@/viz/kit/math/rng`, and reuse `stats`, `vec` and
   `mixture` from the kit before writing new maths.
2. **Tests.** Add `model.test.ts` next to it. Test known answers (a textbook
   value, a closed form) and properties: softmax sums to one, a gradient
   matches finite differences, a sampler's histogram matches its density.
3. **Scene.** Lessons are being redrawn as engraved plates ([the plan](docs/superpowers/plans/2026-12-10-lesson-compositions.md)
   §3; the matrices lesson is the reference). Add `Scene.tsx` as a client component that renders
   `<PlateStage mount={…} label={…} steps={…} />` from `@/viz/plate/PlateStage` and
   `<PlateMargin …/>` from `@/features/lesson/PlateMargin`. The mount draws the plate with the kit in
   `src/viz/plate/` (read its README): the pull along the ruler is the step control, so don't add
   a separate step UI. Teaching checks go in a pure, tested `checks.ts`. Lessons not yet converted
   still use the particle field (`HudSceneLayout`); don't start new work on it.
4. **Register** the scene in `src/viz/registry.tsx`, and add the slug to `src/viz/plate-lessons.ts`
   so its page uses the plate layout.
5. **Content.** In `src/content/curriculum/lessons/<track>.ts`, set
   `status: "live"` and fill in `maths` (TeX, rendered at build time),
   `steps` (each with its `prompt`, the caption's challenge, and its `claim`, what the codex
   states), `assumptions` and `references`. Write the text once there: the caption, the margin
   and the codex all read it.
6. **Check on desktop.** This version is desktop first: screenshot every state at desktop widths
   with `?step=N&still`. Phones and tablets come in the next version.

`npm run test` fails if a live lesson is missing its model, test, scene,
registry entry or content.

## Quality bar

- **One idea.** The default state is already interesting, with no set-up
  needed.
- **Keyboard.** Every handle and control works from the keyboard. ←/→ change
  step.
- **Screen readers.** The scene's `description` says what is on screen now, in
  words.
- **Reduced motion.** Nothing animates on its own. Animations become steps
  you trigger, and the end state is still reachable.
- **Phones (next version; this version is desktop first).** Works at 360px wide, with no hover needed. `touch-action: none`
  is set on the stage only.
- **Performance.** No allocation in frame loops. Loops pause off screen and in
  hidden tabs. If an animation drives a readout, finish it instantly when its
  canvas is not visible.
- **Budget.** `npm run budget` passes. The budget comes from the lesson's
  `technique`: SVG and canvas lessons get 235 KiB, WebGL lessons 380 KiB.
- **Honesty.** Simplifications go in `assumptions`; claims link to a
  reference.

## Validation

```bash
npm run lint && npm run test
NEXT_PUBLIC_QUIZ_RELAY_URL=ws://127.0.0.1:8787 npm run build
npm run budget && npm run e2e
```

Run `npm run e2e:play` as well when a change touches layouts, global CSS or
anything under `src/app/(quiz)`.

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
