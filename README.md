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
npm run dev
```

Open `http://localhost:3000`. The classroom quiz also needs its relay; see
`relay/README.md`.

## Validation

```bash
npm run lint
npm run test                 # curriculum, viz-kit maths, lesson models, quiz logic
NEXT_PUBLIC_QUIZ_RELAY_URL=ws://127.0.0.1:8787 npm run build
npm run budget               # gzip JS per page; lesson budgets follow their technique
npm run e2e                  # smoke tests over every sitemap URL, redirects and the 404
npm run e2e:play             # the classroom quiz, end to end through a local relay
```

Set `CHROMIUM_PATH=/usr/bin/chromium` (or similar) to run the browser tests
with a system Chromium instead of Playwright's own.

## Structure

- `src/content/curriculum/`: the lessons and tracks, and the prerequisite
  graph that topological order, routes and star-chart positions are derived
  from.
- `src/app/(site)/`: the site. It covers home, `/atlas`, `/atlas/[track]`,
  `/atlas/[track]/[slug]` and `/about`.
- `src/app/(quiz)/`: the classroom quiz (`/play`, `/play/host`,
  `/play/privacy`). It has its own root layout and a frozen stylesheet
  (`quiz.css`), so site redesigns cannot change it.
- `src/viz/kit/`: shared scene code: seeded maths (`math/`), canvas and
  animation hooks, SVG handles, controls, URL state, and server-side KaTeX.
- `src/viz/<track>/<lesson>/`: one folder per live lesson, holding
  `model.ts` (pure maths), `model.test.ts` and `Scene.tsx`.
- `src/viz/registry.tsx`: lesson slug → lazily loaded scene.
- `src/components/cosmos/`: decorative pieces (hero, loader, cards and so on),
  several adapted from Forever AI Components (MIT, credited in each file and on
  `/about`).
- `src/components/site/`: header, footer and command palette.
- `src/features/play/`, `relay/`, `docs/classroom-quiz.md`: the quiz, its
  Cloudflare relay and its design notes.

See `CONTRIBUTING.md` to add a lesson.

## Embedding

Add `?embed=1` to any lesson URL to show only its visualisation. The lesson
page's "Copy embed code" button produces a ready-made iframe.
