# Build brief: one lesson becomes a plate

For a build agent turning one lesson into a plate from its design doc in
`docs/plates/`. The lead (who wrote the design) reviews your screenshots and commits;
you never run git.

## Read first, in this order

1. The plate's design doc (`docs/plates/pl-*.md`). It is the spec: layout,
   states, challenges, notes, checks. Where it leaves a detail open, choose what
   the two finished plates do.
2. `docs/plates-direction.md` §2, §5, §6, §7, §10 and **§11** (the medium, the
   anti-slop checklist and the reader-facing wording). Every plate is judged against
   §10 and §11.
3. The two finished plates, as working references for every API you need:
   - `src/viz/linear-algebra/matrices-as-transformations/Scene.tsx` (+ `checks.ts`,
     `checks.test.ts`): a 2D/3D plate with turn buttons.
   - `src/viz/diffusion/reverse-sampling/Scene.tsx` (+ `checks.ts`, `model.ts`):
     stations past which the figure is burnished and re-cut, `.plate-turns`
     buttons, an engraved tally, `host.legend`.
   Copy their structure: layout constants at the top, `MET_NOTE` per state,
   `PlateStage` with `steps`, `report({ met, notes })`, `cutBorder(sheet.layout)`
   then `host.legend([...])`, the roundel with `roundelFrame` and `leader`,
   `engraveText` for all lettering, `Wash` for colour, `PIGMENT["linear-algebra"]`
   (or the plate's track) for the wash.
4. The lesson object in `src/content/curriculum/lessons/<track>.ts` and the
   matrices lesson in `linear-algebra.ts` as the model of a converted lesson
   (`steps[].prompt / observe / claim`, `codex`).

## What you build (the files you may edit)

- `src/viz/<track>/<slug>/Scene.tsx`: rewrite as the plate scene.
- `src/viz/<track>/<slug>/checks.ts` and `checks.test.ts` (new): pure `checkMet`
  per the design's Checks section, with tests for every state.
- `src/viz/<track>/<slug>/model.ts` and `model.test.ts`: add what the design asks
  (keep existing exports that are still used; delete ones that only the old Scene
  used, with their tests).
- Delete `src/viz/<track>/<slug>/form.ts` (and `form.test.ts`, `data.ts` if only the
  old scene used them). Check with grep that nothing else imports them.
- The lesson object: rewrite `interaction`, and every step's `title`, `prompt`
  (= the design's challenge), `observe` and `claim` to match the six states in
  order (six steps). Add a `codex` of three short paragraphs (what the plate shows;
  the idea; the honesty sentence, starting "Exact." or "Approximate."). Fix
  `assumptions` if they mention the old picture. Copy pass: follow
  `plates-direction.md` §11. Use plain lesson words (lesson, step, slider, shaded,
  drawn, redrawn), with no plate, engraving, ink, wash, burnish, roundel, station or
  ruler words, and no light, beam, lamp, lens, glow, star or observatory words. The
  design doc uses the internal words, so translate them, never copy.
- `src/viz/plate-lessons.ts`: add the slug to the set.
- Any existing test that pins the old copy (grep the test files for the old
  step titles) must be updated to the new content, not deleted.

Do not edit anything in `src/viz/plate/`, `src/features/`, `src/app/`, `src/components/`,
`site.css` or `book.css`. The site picks up a new plate from `plate-lessons.ts` alone.
If the plate needs a kit change, stop and say so in your report.

## Rules of the plate (common mistakes)

- Every line goes through the kit's burin (`B.Ink`, `B.outline`, `B.hatch`): no
  `ctx.stroke()` of even-width lines except ruled borders, axes and the ruler.
- Tone is hatching, never a fill. Colour only as a `Wash`, only on the thing taught.
- Nothing fades, slides or pops: on a state change, burnish (clear the region) and
  re-cut (grow the ink at burin speed), as reverse-sampling does with `CUT_S`.
- All text on the plate is `engraveText` (Bodoni capitals for heads and figure
  labels, italic Garamond for notes). Keep every label off every figure: check the
  screenshot for overlaps. Canvas text, `MET_NOTE`, log notes and the scene's `LABEL`
  follow §11 too. Write "drag the slider", not "drag the mark along the ruler".
- Layout: running head (the topic name alone at left, e.g. `"PROBABILITY"`, with **no**
  `PART N ·` prefix and **no** `PL. N.` at right), title and subtitle as in the finished plates; the ruler
  near the bottom; Fig. 1 left, Fig. 2 centre, the roundel right; leave the bottom
  left corner free for `host.legend` (about 400 × 220 world units).
- Desktop landscape only. Do not build a portrait layout.

## Check your work

Run, and fix until all pass:

```
npx tsc --noEmit -p .
npx eslint src
npx vitest run
npm run build
```

Then look at the plate. Serve the build and screenshot every state at 1920 × 1080
with Playwright (Chrome is at `C:/Program Files/Google/Chrome/Application/chrome.exe`):
write a temporary script in the scratchpad directory you were given (never in the
repo), start `node scripts/serve-static.mjs` in the background if nothing answers
on http://localhost:3000, open
`/atlas/<track>/<slug>?step=N` for N = 1..6 (1-based: N is state N), wait about 6 s, and save
`<slug>-N.png` in the scratchpad. Open each PNG and check it against the design and
the §10 checklist: overlaps, clipped text, labels on figures, even-width strokes,
fills. Fix and reshoot. Also run
`CHROMIUM_PATH="C:/Program Files/Google/Chrome/Application/chrome.exe" npx playwright test e2e/plate.spec.ts`.

## Report

End with a short report: files changed, the check results (last lines), the six
screenshot paths, and anything you could not do or decided yourself. Keep it under
40 lines.
