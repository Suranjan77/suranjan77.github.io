# Contributing

Noise to Meaning is a visual companion for people learning AI techniques elsewhere. “Lesson” means one independently usable visualization. Someone can land directly on a method, test an idea and return to their own work. Guidance is optional.

Start with the [vision](docs/VISION.md), [current plan](docs/PLAN.md), [design specification](docs/PLATE-SPEC.md) and [repository guide](AGENTS.md). The [topic index](docs/PLAN.md#lesson-inventory) links to the working designs for all 46 visualizations.

## Proposing a visualization

1. Describe what someone is reading, teaching or implementing when they reach for this visual aid. Identify the operation that should be available immediately.
2. Check the existing topic plan against the [brief](docs/PLATE-SPEC.md#lesson-brief). Compare two mechanisms with the same mathematical and accessibility criteria. Include direct-link, embed and phone sketches.
3. Check the [pilot priorities](docs/PLAN.md#five-reference-experiences). Broad conversion is paused. Start implementation only when the task calls for it.

## Building and reviewing

- Separate deterministic mathematics from rendering. Test a known example, invariants, limits, invalid states and any approximation. Explain the difference between a toy model and learned behaviour.
- Make the first interaction obvious. Keep feedback, equations and reset accessible independently of optional suggestions. Support keyboard, touch, reduced motion and a meaningful small-screen composition.
- Preserve public URLs, embeds and the existing registry contracts. Keep implementation and review evidence together. Run the scoped and full checks in [AGENTS.md](AGENTS.md) as appropriate. Existing gzip JS budgets are 235 KiB for SVG/canvas and 380 KiB for WebGL lessons.
- Follow the [review protocol](docs/PLAN.md#review-protocol). Include evidence of unassisted use, mathematical correctness and visual clarity. Distinguish engineering verification from observed learner understanding. Leave missing evidence pending. Evaluation questions are for reviewers and never gate access.

## Scope & Licence

Static export only: no analytics, accounts, cookies, or unnecessary third-party runtime scripts. Decorative site pieces adapted from Forever AI Components (MIT) retain their credit header (`.claude/skills/forever-components`). No explicit redistribution licence is granted for repository source.
