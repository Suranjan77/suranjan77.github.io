# Card Z2a: the hud is gone — page shell, field provider, the hud scene kit

Owner: qwen. Depends on: Z1; every lesson finish card (the last card of each lesson
row); the M-slice shared-cleanup card (it deletes `src/viz/classical-ml/shared/RegionCanvas.tsx`
before this card removes `kit/hooks` and `kit/tokens`).
Z2b and Z3 run after this card; this card does not depend on them.

## Goal

By the time this card runs, every lesson is a plate: all finish cards have rewritten
their scenes and registered their slugs in `plate-lessons.ts`. The hud world —
`LessonHud`, `LessonCodex`, the particle field, the hud scene kit — has no consumers
left. Delete that world, collapse the lesson page shell to two branches (plate →
`PlateLesson`; everything else → the stacked fallback article), unwrap the root
layout's `FieldProvider`, and retire the `data-night` attribute only hud pages ever
set.

## Read

- `src/app/(site)/atlas/[track]/[slug]/page.tsx` — all 249 lines.
- `src/app/(site)/layout.tsx` — all 73 lines.
- `src/viz/plate-lessons.ts` — all 8 lines.
- `src/features/lesson/PlateLenses.tsx` lines 28–48 — the Explanation lens renders
  `lesson.codex` itself, which is why deleting `LessonCodex.tsx` loses no content.

## Files

- Modify: `src/app/(site)/atlas/[track]/[slug]/page.tsx`
- Modify: `src/app/(site)/layout.tsx`
- Modify: `src/viz/plate-lessons.ts`
- Delete: `src/features/field/` (the entire directory — 17 files incl. `optics/`)
- Delete: `src/features/lesson/LessonHud.tsx`
- Delete: `src/features/lesson/LessonCodex.tsx`
- Delete: `src/features/lesson/LessonCodex.test.tsx`
- Delete: `src/viz/hud.ts`
- Delete: `src/viz/kit/HudSceneLayout.tsx`
- Delete: `src/viz/kit/controls.tsx`
- Delete: `src/viz/kit/hooks.ts`
- Delete: `src/viz/kit/tokens.ts`
- Delete: `src/viz/diffusion/canvas.ts`

## Interface

No export changes, none added. `page.tsx` still default-exports `LessonPage`
(with `generateStaticParams` and `generateMetadata`, untouched); `layout.tsx`
still default-exports `SiteRootLayout`. Behaviour:

- Plate lesson pages render exactly as today — they already skipped the hud branch,
  the stacked article and `data-night`.
- The fallback branch (stacked header, `LessonStage`, the article grid) is kept
  unchanged but re-keys from `hud` to `plate`. No live lesson uses it today — all
  46 curriculum slugs are hud lessons and every finish card turns its lesson into a
  plate — it is the safety net for future non-plate lessons.
- `data-night` leaves the DOM. Nothing in `src/` sets it any more; the CSS that
  read it is dead and card Z2b deletes it.
- The root layout renders `SiteHeader`, `main` and `SiteFooter` as direct children
  of `<body>`; no provider wraps them (the field was their only consumer).

## Tests

This card deletes `LessonCodex.test.tsx` together with its component — no content
pin is lost: `matrices-lesson.test.ts` still pins the codex data itself
(`lesson.codex`), and plate pages render that text through `PlateLenses`. No other
test imports anything in the deletion set: the only other importer,
`matrices-as-transformations/form.test.ts`, is deleted by that lesson's finish
card, which runs before this one. The whole unit suite must pass unchanged.

## Steps

1. `src/app/(site)/atlas/[track]/[slug]/page.tsx` — three imports go: line 8
   `import LessonCodex from "@/features/lesson/LessonCodex";`, line 9
   `import LessonHud from "@/features/lesson/LessonHud";` and line 14
   `import { isHudLesson } from "@/viz/hud";`. Keep every other import (including
   `PlateLesson`, `plateLenses`/`plateMaths`, `LessonStage` and `Tex`).
2. Delete line 94, `const hud = isHudLesson(lesson.slug) || plate; // plates also
   skip the stacked article below`. Line 93, `const plate = isPlateLesson(lesson.slug);`,
   stays.
3. Delete the comment line 97 ("Lessons not yet engraved keep the old dark design
   for their page only (site.css, the night scope).") and re-key the article
   (line 98) on `plate`, dropping `data-night`:
   `<article data-track={lesson.track} className={plate ? "" : "mx-auto max-w-page px-4 pt-10 sm:px-6"}>`
   Keep `data-track`.
4. Delete the middle branch: line 111, `      ) : hud ? (`, and lines 112–119 (the
   whole `<LessonHud … />` element, including the `codex={<LessonCodex … />}` prop).
   The `      ) : (` that was line 120 now closes the `plate ?` ternary directly
   before the fallback fragment.
5. Line 135: `{hud ? null : (` becomes `{plate ? null : (`. Those were the last
   `hud` uses — the file has none left (verified: lines 94, 98, 111 and 135 were
   the only readers).
6. `src/app/(site)/layout.tsx`: delete line 8,
   `import { FieldProvider } from "@/features/field/FieldProvider";`; remove
   `<FieldProvider>` (line 63) and `</FieldProvider>` (line 69) and de-indent
   `SiteHeader`, `main` and `SiteFooter` (lines 64–68) by two spaces, so the body
   reads:

   ```tsx
         <body className="flex min-h-dvh flex-col font-sans text-ink">
           <SiteHeader />
           <main id="main-content" className="min-w-0 flex-1">
             {children}
           </main>
           <SiteFooter />
         </body>
   ```

   `(quiz)/layout.tsx` does not use `FieldProvider` — leave it alone.
7. `src/viz/plate-lessons.ts` header comment, lines 2–4: replace
   "…(a plate layout, one codex below), not LessonHud. Server-safe, like hud.ts.
   Grow this set…" with "…(a plate layout, one codex below). Server-safe. Grow this
   set…". The set itself (line 6) is untouched — finish cards own adding slugs.
8. Delete the hud world. Every importer listed below is already gone or rewritten
   when this step runs:
   - `src/features/field/` — the entire directory (17 files incl. `optics/`). Every
     importer was an old hud scene whose scene card rewrote it, or `page.tsx` /
     `layout.tsx`, whose imports steps 1 and 6 removed.
   - `src/features/lesson/LessonHud.tsx` — its only importer was `page.tsx` (branch
     deleted in step 4).
   - `src/features/lesson/LessonCodex.tsx` and `src/features/lesson/LessonCodex.test.tsx`
     — their only importer was `page.tsx` line 8. No content is lost:
     `PlateLenses.tsx` line 38 renders `lesson.codex` itself, and
     `matrices-lesson.test.ts` keeps pinning the codex data.
   - `src/viz/hud.ts` — `isHudLesson`'s only importer was `page.tsx` line 14.
   - `src/viz/kit/HudSceneLayout.tsx`, `src/viz/kit/controls.tsx`,
     `src/viz/kit/hooks.ts`, `src/viz/kit/tokens.ts` — the hud scene kit. Their
     importers were old scenes (rewritten by scene cards), `features/field/engine.ts`
     (deleted with its directory) and classical-ml's `RegionCanvas.tsx` (deleted by
     the M-slice shared-cleanup card, which runs before this one).
   - `src/viz/diffusion/canvas.ts` — zero importers; dead code.

   Keep everything else: the rest of `src/features/lesson/` (`context.ts`,
   `lensSlot.ts`, `LessonStage.tsx`, `PlateLenses.tsx`, `PlateLesson.tsx`,
   `useLessonSteps.ts` — verified: none of them imports anything above),
   `src/viz/registry.tsx`, `src/viz/kit/scale.ts`, `src/viz/kit/Tex.tsx` and
   `src/viz/kit/math/`.
9. Grep guard — in `src/`, none of these may match any `.ts`/`.tsx` file:
   `@/features/field`, `LessonHud`, `LessonCodex`, `@/viz/hud`, `HudSceneLayout`,
   `@/viz/kit/controls`, `@/viz/kit/hooks`, `@/viz/kit/tokens`, `diffusion/canvas`.
   Restrict the search to `*.ts` and `*.tsx`: `site.css` still mentions LessonHud in
   comments until card Z2b rewords them. `npm run build` in the CHECK catches any
   relative importer of the deleted `canvas.ts`. Then run the CHECK.

## Behaviour checklist

- [ ] The page shell has exactly two branches — `plate ? <PlateLesson …/> : <>fallback</>` —
      and `data-night` is gone from the DOM and from `src/`.
- [ ] The root layout renders header, main and footer directly under `<body>`;
      `FieldProvider` is gone.
- [ ] The step 9 grep guard is clean.
- [ ] The whole unit suite passes; `LessonCodex.test.tsx` is gone with its component
      and no other test changed.
- [ ] `npm run build` passes — no page, scene or test imports anything deleted.

CHECK: npx vitest run && npx tsc --noEmit -p . && npx eslint src && npm run build
COMMIT: Z2a: the hud is gone (page shell)