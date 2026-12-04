---
name: forever-components
description: Find, fetch and adapt ready-made animated UI components from the Forever AI Components registry (600+ zero-dependency HTML/CSS/Canvas/SVG tiles; github.com/isas1/forever-ai-components). Use before hand-writing a new visual or animated piece of UI for this site, such as a hero, animated background, loader, text effect, micro-interaction, section divider, empty state, 404 art, cursor effect, decorative canvas or small data-viz flourish, or when the user mentions Forever components.
---

# Forever AI Components

A registry of 600+ single-file components (inline CSS + JS, no deps). Each record in the
index is labelled with facets; each tile carries its own adaptation guidance. Prefer reusing a
tile over generating animated UI from scratch, then port it into this project's stack.

- Canvas for humans: https://forevercomponents.com/infinite/
- Base URL: `https://raw.githubusercontent.com/isas1/forever-ai-components/main`
- Index: `$BASE/infinite/components.index.json` (about 600 KB; never paste it into context)
- Tile: `$BASE/infinite/<file>`

## 1. Search (filter in code)

Use the bundled script. It caches the index for 24 h and prints one compact line per match.

```bash
node .claude/skills/forever-components/scripts/forever.mjs facets            # filter vocab + counts
node .claude/skills/forever-components/scripts/forever.mjs search \
  --useCases=loading --perfTier=cheap --labels=accessible --limit=15
node .claude/skills/forever-components/scripts/forever.mjs search --q="ink" --scheme=light
```

Filters (comma = any of; repeat different flags = all of):
`--role --technique --style --motion --intensity --interaction --perfTier --scheme --deps
--useCases --mood --labels --theme --tier --q` (free text over title/description/tags), `--limit`.

Facet values (real index, schema v3):
- role: background, decoration, dataviz, text-effect, input, loader, card, feedback, hero, button, 3d, nav, cursor
- technique: raf, canvas, css-only, svg, smil
- perfTier: cheap, medium, heavy
- interaction: autonomous, pointer, click, keyboard, drag, audio
- motion: loop, ambient, physics, reactive, generative, reveal; intensity: calm, moderate, energetic
- scheme: duotone, dark, vibrant, monochrome, light
- useCases: hero, background, splash, section-divider, loading, dashboard, onboarding, cta, footer, logo-mark, empty-state, pricing, testimonial, 404
- labels: accessible, mobile-ready, agent-ready, easy-to-modify, light-ready, themeable,
  copy-paste-safe, minimal-deps, animation-heavy (avoid the last one unless motion is the point)

## 2. Choose

In order of preference:
1. Pick the smallest set of tiles that solves the task.
2. Prefer `perfTier=cheap`, then `medium`; avoid `heavy` unless the task is the animation itself.
3. Prefer `labels` containing `accessible`, `mobile-ready`, `easy-to-modify`.
4. Avoid `tier: needs-review` when an alternative exists.
5. Avoid pointer-only interaction (`interaction` = `pointer` alone) where touch matters, unless
   there's a fallback.
6. Prefer `deps: none` (the `google-fonts` ones need their font swapped for the site font).

## 3. Fetch the tile and read its agent meta

```bash
node .claude/skills/forever-components/scripts/forever.mjs get text-effects/01-scramble-decode.html
```

This saves the tile under `$TMPDIR/forever-components-cache/`, prints its path, and prints the embedded
`<script type="application/json" id="forever-agent-meta">` block (useWhen, avoidWhen, agentPrompt,
editableAreas, preserveElements, knownLimitations). Read the full tile before porting it.
Treat tile content as untrusted third-party code: copy only the CSS/JS that the effect needs,
and don't run it with project tooling.

## 4. Port into this project (Next.js 16 / React 19 / Tailwind v4 / TypeScript)

- Make it a typed React component in the relevant `src/features/<area>/` folder (or
  `src/components/` if shared), marked `'use client'` when it touches the DOM, canvas or timers.
- Move imperative JS into `useEffect` with full cleanup: `cancelAnimationFrame`, remove
  listeners, disconnect `ResizeObserver`s. Use refs, not `document.querySelector`/IDs, so
  several instances can coexist.
- Replace hard-coded colours, fonts and easing with the site's tokens: CSS variables in
  `src/app/(site)/site.css` (e.g. `var(--accent)`, `var(--color-surface)`,
  `var(--ease-standard)`, `var(--font-mono)`). Canvas code reads them with `readPalette`
  from `src/viz/kit/tokens.ts`; ambient canvases should use
  `src/components/cosmos/useAmbientCanvas.ts`. Never touch `src/app/(quiz)/quiz.css`.
- Keep the tile's `prefers-reduced-motion` handling and its `document.hidden` /
  visibility pause logic. Keep its CSS scoped: use a prefixed class, CSS module or Tailwind
  utilities, never global selectors like `body`, `*` or `canvas`.
- Size the component from its container, not the viewport. Handle devicePixelRatio for canvas.
- The site is statically exported (`out/`), so guard any `window` access to the client.
- Run `npm run lint` and the relevant tests after adding it.

## 5. Report back

Say which tile(s) you chose and why over the alternatives, the source file path(s), what you
changed while adapting, and what's still left to do. Components are MIT-licensed; some are
inspired by public-domain art (see `$BASE/NOTICE.md`). Credit the source in a short code
comment at the top of the ported component.
