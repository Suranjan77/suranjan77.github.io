# Noise to Meaning

An atlas of the maths behind AI. It covers probability, linear algebra and
calculus, then the models built on them: classical machine learning, deep
learning, diffusion models and large language models. Every lesson asks one
question and answers it with something you can drag, slide and break.

The site is a static export served by GitHub Pages. It has no analytics,
accounts or cookies.

## Development

```bash
npm install
npm run dev                  # the site, http://localhost:3000
npm run sketches             # the sketch pages, http://localhost:8123/sketches/divine/
```

The classroom quiz also needs its relay; see `relay/README.md`.

Start with [docs/project.md](docs/project.md): status, workflow and
decisions, with a map of the other documents. To port a chapter or change a
lesson, see [CONTRIBUTING.md](CONTRIBUTING.md).

## Validation

```bash
npm run lint && npx tsc --noEmit
npm run test                 # curriculum, viz-kit maths, lesson models, quiz logic
NEXT_PUBLIC_QUIZ_RELAY_URL=ws://127.0.0.1:8787 npm run build
npm run budget               # gzip JS per page; lesson budgets follow their technique
npm run e2e                  # smoke tests over every sitemap URL, redirects and the 404
npm run e2e:play             # the classroom quiz, end to end through a local relay
npm run shot:lesson -- /atlas/<track>/<slug> /tmp/out --steps=1,2,3   # every step on the GPU
```

Set `CHROMIUM_PATH=/usr/bin/chromium` (or similar) to run the browser tests
with a system Chromium instead of Playwright's own.

## Structure

| Path | What |
| --- | --- |
| `src/content/curriculum/` | Lessons and tracks, and the prerequisite graph that order, routes and star-chart positions are derived from |
| `src/app/(site)/` | The site: home, `/atlas`, `/atlas/[track]`, `/atlas/[track]/[slug]`, `/about` |
| `src/app/(quiz)/` | The classroom quiz, with its own root layout and frozen stylesheet |
| `src/features/lesson/` | The lesson page's HUD, steps, observation log and codex |
| `src/viz/<track>/<slug>/` | One folder per lesson: `model.ts` and `model.test.ts` (pure maths), `Scene.tsx`, and `scene.js` once ported (else the older `form.ts`) |
| `src/viz/divine/` | The site's world renderer: the kit (`kit/`), `DivineCanvas`, `DivineStage` and the `host` API scenes receive |
| `src/viz/kit/` | Shared lesson code: seeded maths (`math/`), KaTeX, tokens, the HUD layout for unported scenes |
| `src/features/field/` | The older three.js light field, used by unported lessons; retired when porting ends |
| `src/viz/registry.tsx` | Lesson slug → lazily loaded scene |
| `src/components/` | Site chrome (`site/`) and decorative pieces (`cosmos/`, several adapted from Forever AI Components, MIT) |
| `sketches/divine/` | The eight worlds as standalone pages, their kit, specs, tools and review; see its README |
| `scripts/data/` | Generators for `public/data/divine/` (trained models, GloVe, GPT-2 data) |
| `scripts/` | Build budget, static server, quiz figures, `port-sketch.py`, `shot-lesson.mjs` |
| `docs/` | The project record, the worlds plan, the art direction, the quiz notes and its source PDFs |
| `src/features/play/`, `relay/`, `public/play/` | The quiz, its Cloudflare relay and its figures |

## Embedding

Add `?embed=1` to any lesson URL to show only its visualisation. The lesson
page's "Copy embed code" button produces a ready-made iframe.
