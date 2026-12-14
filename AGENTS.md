# Agent guide for Noise to Meaning

Build a collection of standalone interactive visualizations for people learning AI techniques and algorithms elsewhere. A visitor can arrive from a lecture, book, notebook or shared link, manipulate the example immediately, inspect the mathematics and leave. Keep the scientific notebook identity. “Lesson” is a repository term. Never impose a course sequence, prerequisite locks, graded tasks or completion UI. Guides and paths are optional. Transfer questions belong to design evaluation.

## Start with the task

- **Current direction.** Track-by-track conversion is paused. [The plan](docs/PLAN.md) starts with five independent pilots. Documentation and design requests do not authorise implementation. Follow the user’s current scope.
- **Product decisions.** Read [the vision](docs/VISION.md) and the relevant phase of [the plan](docs/PLAN.md).
- **Lesson work.** Read the [lesson brief and design specification](docs/PLATE-SPEC.md) and only the target slug section of `docs/lessons/<track>.md`. For `llms`, use `language-models.md`. Use the [topic index](docs/PLAN.md#lesson-inventory) to find the current design. The first-build fixture and fresh case guide future implementation. Preserve owner feedback and keep review tasks out of the public interface.
- **Kit work.** See [the plate kit](src/viz/plate/README.md) and the API section in the specification. Inspect the actual host before proposing changes.
- **Frozen quiz.** Never read or touch `src/app/(quiz)/`, `src/features/play/` or `relay/` unless explicitly working on `/play`. Its guide is `docs/classroom-quiz.md`.

## When implementation is requested

1. Start from the external study context, misconception and unfamiliar transfer problem. Compare two interaction concepts before selecting one. Keep the first action discoverable and show the mathematical consequence where it occurs.
2. Give one owner responsibility for a lesson’s curriculum, mathematical model, interactions, rendering and evidence. Delegate bounded work below. Keep the coordinator responsible for mathematical review, integration and the final decision. Avoid simultaneous edits to shared files.
3. Run the topic’s **Visual test** on laptop and phone sketches before polishing. Cover the answer and trace the change through the marks. Record any failure and revise the brief before proceeding. Reuse shared affordances while allowing different compositions and mechanisms. Extract new common components after the pilots demonstrate a repeated need.
4. Apply the [review protocol](docs/PLAN.md#review-protocol). Verify direct entry and embeds without starting a guide. Inspect every optional step, wrong turns, extreme states and transfer cases at real display sizes. A screenshot, a green test suite or a model’s opinion cannot substitute for an unfamiliar learner. Record missing evidence as pending.

## Cost-aware delegation for future implementation

Use lower-cost sub-agents for implementation within their demonstrated capabilities. Check the available model list and any current cost information at assignment time. Select the least expensive suitable model. Names below are examples from the planning session, not guaranteed availability or a price ranking.

| Assignment | First candidate | Scope and review |
| --- | --- | --- |
| Routine changes with an exact contract | `gpt-6-luna` | Fixtures, focused regression tests, small UI wiring, copy or inventory updates. Provide expected outputs. |
| Bounded feature work | `gpt-6.2-sol` | Implement a specified model, interaction, responsive layout or accessible control. Require tests and a worked example. |
| Visual and interaction inspection | `gpt-6.1-terra` | Inspect screenshots, compare viewports, reproduce keyboard and pointer issues. Report observations and reproduction steps. |
| Unresolved mathematical or architectural risk | Coordinator | Review derivations, misleading metaphors, cross-lesson changes and disputed results. Escalate only the unresolved portion when justified. |

Pass a small brief with the slug, permitted files, inputs, acceptance examples, exclusions and required evidence. Use the lowest adequate reasoning effort. Keep each assignment independent and minimise duplicated context. If a model is unavailable, choose a comparable economical option by capability. If pricing is unavailable, prefer the explicitly affordable model for routine work and report any uncertainty. Avoid repeated blind retries. Diagnose a failure and narrow or escalate the task. Do not delegate or incur implementation work during a planning-only request.

## Repository constraints

- Next.js 16 static export on GitHub Pages. Preserve links, embeds, privacy and technique budgets. No new npm dependencies. Respect existing uncommitted work.
- Use a warm cream ground, graphite, clear type and restrained colour. No visible drawing tools. Stay still at rest. Learner-driven explanatory motion needs a reduced-motion equivalent. Use Three.js where space matters.
- Existing framed plates retain `borderInk(ink, [70, 44, 1850, 1016])` and `SAFE = [96, 68, 1824, 990]`. Keep captions and navigation clear of the canvas. For responsive alternatives, specify and verify equivalent bounds, equation access and hit targets.
- Windows PowerShell 5.1 lacks `&&` and `||`. Run commands separately and check exit codes. Replace placeholders below. For documentation-only work, verify links, inventory and consistency without running application builds.

## Implementation checks

```powershell
npx vitest run src/viz/<track>/<slug> src/content/curriculum
npx tsc --noEmit -p .
npx eslint src/viz/<track>/<slug>
# With a running local server, for current plate routes
node tools/verify-plate.mjs <track>/<slug> --size=1366x768
```

Before merging application changes, run the full gate.

```powershell
npm run lint
npm run test
$env:NEXT_PUBLIC_QUIZ_RELAY_URL="ws://127.0.0.1:8787"
npm run build
npm run budget
npm run e2e
```
