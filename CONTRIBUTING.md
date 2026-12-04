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
3. **Scene.** Add `Scene.tsx` as a client component built on `SceneLayout`.
   Use `Handle` for anything draggable, the kit controls, `useUrlState` for
   settings worth sharing, and `useLesson().step` to respond to the lesson's
   steps. Colours come from tokens only: CSS variables in SVG, `readPalette`
   in canvas.
4. **Register** the scene in `src/viz/registry.tsx`.
5. **Content.** In `src/content/curriculum/lessons/<track>.ts`, set
   `status: "live"` and fill in `maths` (TeX, rendered at build time),
   `steps`, `assumptions` and `references`.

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
- **Phones.** Works at 360px wide, with no hover needed. `touch-action: none`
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
