# Queue

The task list for [the plan](../superpowers/plans/2026-12-10-lesson-compositions.md),
top to bottom. `tools/run-cards.ps1` runs the first `todo` row whose owner is
`qwen`. It stops at a row that belongs to the lead or the user. There are no review stops
on the way: the lead writes every design (L2) and every card (L4) first, putting the card
rows between L4 and L5, and the agent then runs them all. The review is at the end (L5, U1).
The lead marks lead and user rows `done` by hand.

| Id | Owner | Status | Card | What |
| --- | --- | --- | --- | --- |
| K1 | qwen | done | `cards/K1-registry.md` | the control registry |
| K2 | qwen | done | `cards/K2-path-handle.md` | a handle dragged along a path |
| K3 | qwen | done | `cards/K3-point-and-choice.md` | a point in a box; a choice between drawn things |
| K4 | qwen | done | `cards/K4-dial-and-hold.md` | a dial; press-and-hold; the controls' index |
| K5 | qwen | done | `cards/K5-stage-steps.md` | steps without the ruler; `host.controls` |
| K6 | qwen | done | `cards/K6-caption-and-docs.md` | the caption's place; focus ring; kit docs |
| L1 | lead | done | — | review the kit: findings in the plan |
| L2 | lead | done | — | every lesson's design: Bayes and gradients first, then topic by topic |
| L3 | lead | done | — | the rules docs (plates-direction §6, §7; docs/lessons/README.md) |
| L4 | lead | todo | — | every card, rows inserted below in build order, plus the closing cards |
| L5 | lead | todo | — | the final pass: all checks, every step screenshotted, findings recorded |
| U1 | user | todo | — | the review of everything |
