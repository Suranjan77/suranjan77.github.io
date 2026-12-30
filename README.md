# How Computers Work

An interactive guide to data structures and algorithms, high-performance computing, maths, AI and software engineering. A fitness watch introduces
array indexing. A second example shows how a line can predict values from
measurements. Each opens with enough context to try it on its own.

The public [lesson directory](src/content/library.ts) brings together 61 lessons
in 12 topics across five subjects. See the [design of each lesson](docs/lesson-designs.md) and the [guide to the programming sessions](docs/workbench.md). Existing lesson addresses
and bookmarks stay valid when the directory changes.

Each visualization is intended for independent use. Suggested paths and worked
examples are optional. The site is evolving towards this design. See the
[product vision](docs/VISION.md), [development plan](docs/PLAN.md), [46 topic designs](docs/PLAN.md#lesson-inventory)
and [visualization design guide](docs/PLATE-SPEC.md).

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
  `Explorer.tsx` (standalone interactive SVG explorer), pure maths/experiment
  modules and unit tests (plus historical `Scene.tsx` / `model.ts`).
- `src/viz/registry.tsx`: lesson slug → per-route explorer resolved at build time.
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
