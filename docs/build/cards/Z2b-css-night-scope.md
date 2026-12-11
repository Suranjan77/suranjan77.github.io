# Card Z2b: the night scope is gone — dead CSS stripped from site.css and book.css

Owner: qwen. Depends on: Z2a (it removes the last `data-night` attribute, so every
rule scoped to it is unambiguously dead before this card runs).

## Goal

Card Z2a retired the `data-night` attribute; this card deletes the CSS that read it
and the class world that only the hud ever used: the night token scope, the field
canvas, the hud frame and panels, the instrument controls, the codex drawer, the
observation log and the kit sliders — out of `site.css` — plus the two night rules
in `book.css`. Everything else stays: the paper and ink tokens, the track pigments
(pinned by the curriculum tests), the type scale, the utility classes and the Orbit
loader. Every deleted class and token was verified to have zero consumers in `src/`
once Z2a has run: the only importers were files Z2a deletes.

## Read

- `src/app/(site)/site.css` — all 657 lines.
- `src/components/book/book.css` — lines 780–796 (the file end; the night rules are
  the last block).

## Files

- Modify: `src/app/(site)/site.css`
- Modify: `src/components/book/book.css`

## Interface

No exports, no components, no tokens added or renamed. Behaviour:

- No visual change on any page: every deleted rule is either scoped to
  `[data-night]` (an attribute nothing sets after Z2a) or styles a class only the
  deleted hud files used (verified by grep: `field-canvas` — `features/field/`;
  `hud-*`, `data-hud-panel` — `kit/HudSceneLayout.tsx`; `instrument-*` —
  `LessonCodex.tsx`/`LessonHud.tsx`; `kit-range` — `kit/controls.tsx`; `.codex`,
  `.log-entry-enter` — `LessonHud.tsx`; `--viz-*` — no consumers at all).
- Kept and still live: `--color-track-*` (site.css 35–42, pinned by
  `curriculum.test.ts`), the `--pigment` track rules (102–109, also pinned — the
  test checks `[data-track="…"]` selectors), `--accent-dim`/`--accent-glow`
  (139–142), the type scale (44–52), `--shape-card`/`--shape-pill` (94–95), the
  embed rule (424–427), the `label-mono`/`hairline`/`glow`/`text-balance`/
  `text-pretty` utilities (429–451) and the Orbit loader (510–526).
- `--font-instrument` in `src/app/(site)/fonts.ts` becomes unconsumed; this card
  does not touch `fonts.ts` — out of scope.

## Tests

`curriculum.test.ts` is the only test that reads these stylesheets: it reads
`site.css` (line 89) and pins `--color-track-${id}:` and `[data-track="${id}"]`
(lines 91–92) — both kept, so it passes unchanged. No test reads `book.css`. The
whole unit suite must pass unchanged.

## Steps

All line numbers refer to the current files. Delete the `site.css` ranges
**bottom-up** so the earlier numbers stay valid, then reword the four comments.
After each deletion keep exactly one blank line between surviving blocks — never
two.

1. `src/app/(site)/site.css`, delete (in this order):
   - 453–508 — the `/* Range sliders in the viz kit */` comment and every
     `.kit-range` rule.
   - 385–422 — `/* The codex drawer (LessonHud). */`, `.codex`, `.codex::backdrop`,
     `.codex[open]`, `@keyframes codex-in`, `/* The observation log (LessonHud). */`,
     `.log-entry-enter`, `@keyframes log-in`.
   - 281–383 — `/* The instrument HUD (src/viz/kit/instrument.tsx). */` and every
     `.instrument-*` rule (`label`, `matrix`, `icon` + hover, `range` + thumbs,
     `switch`, `button` + hover). The comment goes with them: the file it names no
     longer exists and no rule below it survives.
   - 231–279 — `/* Lessons drawn by the field (LessonHud): … */`, `.hud-frame`
     (+ both `@media (min-width: 64rem)` variants incl. `.hud-frame:has([data-hud-panel])`),
     `.hud-panel`, `.hud-step-button` (+ hover/disabled).
   - 216–229 — `/* The field: one fixed canvas … */`, `.field-canvas`,
     `html:has([data-night]) .field-canvas`.
   - 205–209 — `html:has([data-night]) :focus-visible`.
   - 196–199 — `html:has([data-night]) ::selection`.
   - 179–184 — `html:has([data-night]) body`.
   - 160–165 — `html:has([data-night])` (background-image, color-scheme,
     scroll-padding).
   - 143–147 — the five `--viz-*` tokens. Keep the `:root, [data-track]` block
     (139–142) with `--accent-dim`/`--accent-glow` and its closing brace (148).
   - 111–137 — the night token scope: its comment, `html:has([data-night])`
     (112–129, incl. the `--face-*`/`--shape-*`/`--accent`/`--counter` overrides)
     and the eight `html:has([data-night]) [data-track="…"]` accent swaps
     (130–137). The base `--face-display`/`--face-body` definitions (88–89) stay.
2. Reword four comments in `site.css` (after the deletions, so locate them by
   content, not line number):
   - The header paragraph (was lines 7–9): delete the three lines
     "Lessons that still run on the particle field (LessonHud) are not plates
     yet: … until each becomes a plate." The header keeps the "Atlas of Plates"
     lines and the quiz sentence.
   - Was line 34: `/* Night accents: only the field lessons ([data-night]) use these. */`
     → `/* One hue per track — the curriculum tests pin every track id. */`
   - Was line 44: `/* Type scale (the night lessons still use hero/display/title) */`
     → `/* Type scale */`
   - Was line 54: `/* Shape: square on paper; the night scope rounds them again */`
     → `/* Shape: square on paper */`
3. `src/components/book/book.css`, delete lines 792–796 — the comment
   "field lessons (the night scope) keep the running head…" and the two
   `html:has([data-night])` rules (`.bk-nav-menu > ul`, `.bk-search`). The file
   then ends with the `.bk-card.is-part .bk-card-top .bk-label` rule.
4. Grep guard — in `src/**/*.css`, none of these may match any file:
   `data-night`, `hud-frame`, `hud-panel`, `hud-step`, `field-canvas`,
   `instrument-`, `kit-range`, `log-entry`, `.codex`, `--viz-`.
   (`--font-instrument` in `fonts.ts` is TypeScript, not CSS, and contains no
   `instrument-` substring in any case.) Then run the CHECK. The build is part of
   it because a stylesheet is only compiled at build time — nothing else in the
   CHECK would catch a brace deleted with its block.

## Behaviour checklist

- [ ] No `[data-night]`-scoped rule remains in any stylesheet; no hud-world class
      remains.
- [ ] The kept list in Interface is intact: track pigments, type scale,
      `--accent-dim`/`--accent-glow`, shape tokens, utilities, Orbit loader, embed
      rule.
- [ ] The step 4 grep guard is clean.
- [ ] `curriculum.test.ts` passes unamended; the whole unit suite passes.
- [ ] `npm run build` passes — both stylesheets compile.

CHECK: npx vitest run src/content/curriculum && npx tsc --noEmit -p . && npx eslint src && npm run build
COMMIT: Z2b: the night scope is gone (dead CSS)