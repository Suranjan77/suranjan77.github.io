# Lesson design and engineering specification

Use the [vision](VISION.md) to choose what the learner should discover and the [plan](PLAN.md) to determine whether it worked. This specification applies to new designs and revisions. The existing plate API is one implementation option. The [topic index](PLAN.md#lesson-inventory) links to each planned experiment.

## Standalone use comes first

A lesson in this repository is a visual aid for someone learning elsewhere. The public experience opens on the usable technique. A visitor should be able to change an input, see the result, consult notation and reset without choosing a path or starting a tutorial. A teacher can share a self-contained example. A practitioner can jump straight to a boundary case. Keep context concise enough to work in an embed.

Guidance is available when wanted. Distinguish an algorithm step such as a merge or sampling iteration from a teaching suggestion such as “try a smaller vocabulary”. Let users step, replay or jump within the algorithm as its mathematics permits. Keep suggestions dismissible and preserve the experiment when leaving guidance. No grading, progress tracking, prerequisite gates or required answers.

## Lesson brief

Use this checklist to refine the existing track section before implementation. Keep the decisions and review evidence in that section.

| Decision | Required answer |
| --- | --- |
| External study context | What would someone be reading, implementing or explaining? Which operation must be ready on arrival? |
| Learner and question | What prerequisite can we assume? What might the learner currently believe? |
| Insight | What can they predict after experimenting? State the equation, units, domain, invariant and one failure case. |
| Two candidate interactions | What does the learner physically do in each? What can they infer? Compare clarity, fidelity, accessibility and computational cost. Choose one and explain why. |
| First view | Sketch the focal object, invitation and first action at laptop and phone sizes. What can wait? |
| Visible evidence | Sketch before and after at both sizes. Which marks must remain together? What can someone infer with the result hidden? Check the smallest meaningful difference and the most crowded comparison. |
| Experiment | What changes, what is held fixed, how does the learner compare and how do they recover? |
| Explanation | Map marks to terms. Identify a second representation and the learner question that warrants revealing it. |
| Limits and AI | Which values are exact, sampled, learned, illustrative or projected? Where does this operation appear in a real model? |
| Transfer | Give a fresh input, expected reasoning and a plausible wrong answer. How will the reviewer distinguish understanding from following a cue outside the product? |
| Verification | Specify worked examples, interaction checks, input modes, viewports and evidence to collect. |

### Run the topic’s visual test

Read the [five pilot findings](PLAN.md#what-the-pilots-changed) and the target brief’s design decision. Name the input a reader can vary, the information that survives the edit and the state most likely to make the proposed drawing misleading. Check a shared URL at that state. Keep the exact mathematical state independent of label precision, pixel quantisation and animation frames. If a view has a slider and a drag handle for the same operation, exercise both at the boundary.

Use the **Visual test** in the target section as a sketch review. It can use a separate diagnostic fixture. Keep that case out of the primary interface if it adds clutter. Draw the initial state and the changed state side by side at laptop and narrow widths. Mark the input, intermediate operation and visible consequence. Identify one competing explanation and the unchanged quantity that rules it out. Record which marks a reader must compare simultaneously.

Repeat with the final reading covered, motion disabled and colour removed. For a phone, preserve that comparison before fitting the rest of the scene. A compact trace, labelled overlap or local detail can replace a distant second panel. Check that the same relationship is available in reading order through controls and text. Record the weakest state, viewport and revision in the topic brief. Keep engineering results, visual critique and independent learner observations separate.

## Interaction and explanation

- Start with a specific, answerable question and a meaningful state. Make one primary action unmistakable. Put a short verb next to its target, show the permitted direction when useful and expose a keyboard equivalent. A hidden help panel cannot be the only instruction.
- Keep the action visible while values change. Show feedback where the effect appears. Explain what the change means in plain language. Use a second hint when the first is insufficient. Avoid simultaneous competing prompts.
- Reveal linked representations as they become useful. Keep the same quantity recognisable across views with consistent names, units and visual marks. Explain changes of scale, orientation and normalisation.
- Default to open exploration. In an optional guided example, a suggested action starts unperformed. Describe the resulting mathematical state without awarding a completion badge. Show what changed and allow another attempt. Preserve free navigation and deterministic direct entry.
- Provide a reference state, reset or reversible comparison. Use stable seeds for comparisons unless randomness is the variable under study. Never change random input silently when comparing methods.
- Introduce equations beside the quantity they explain. Give each term a visible referent and a plain-language reading. Keep the complete derivation or reference available in accessible HTML/KaTeX. Avoid requiring a drawer to learn the core idea.
- Write for a learner. Use “turn the arrow”, “sample”, “probability” and “direction” before naming specialised tools. Keep internal rendering terms out of prompts, labels and screen-reader text.

## Visual language

Use warm cream paper (`#f3eadb`), graphite (`#382e27`), light guides (`#a8998a`), coral (`#dc6a4c`) and restrained track colours. Keep the notebook recognisable through type, line quality and visual hierarchy. Choose marks for their explanatory purpose. A scene may omit a border, hatching, construction grid, highlight or wash. Never draw a pen, stylus, hand or plotter gantry.

| Intent | Useful marks | Constraint |
| --- | --- | --- |
| Primary object | Dark plotted lines, selected hatching, a restrained area wash | A filled region must have a defined meaning. Offset pigment is decorative and must never shift the measured boundary. |
| Comparison or construction | Light guidelines, a fixed baseline or ghost of the previous state | Keep essential information legible. Remove guides that compete with the result. |
| Available action | Coral centre, dark double ring or shaped grip, short verb and focus outline | Retain a recognisable shape without colour. Align visible target, pointer hit area and keyboard proxy. |
| Explanation | Plain text with a fine leader, bracket or underline | Reserve the ring for controls. Keep leaders clear of labels. |
| Selection or change | Mustard backing, weight, outline or a paired before/after | Never encode meaning by colour alone. |

Use Fraunces and Source Serif 4 for the interface and reading text. Reserve Bodoni Moda for large plotted lettering and script for optional short marginalia. Use the bundled EB Garamond fallback in canvas measurement and drawing for signs, Greek, subscripts and operators. Check negative values, multiplication, minus, equality, primes and subscripts in actual screenshots. Use KaTeX for structured mathematics. Draw unsupported symbols explicitly or give them an accessible text equivalent.

## Algorithm inspection

When illustrating a procedure, identify its input, evolving state, rule and output. Use a small reproducible example with numbers a reader can independently check. For BPE, for example, let someone inspect adjacent pair counts, the chosen pair, tie-breaking and the changed sequence after a merge. Make the previous state recoverable. Label any simplified rule that differs from a production implementation. A mathematical operation such as a merge is a useful navigation unit. A page of introductory prose is not a prerequisite to using it.

## Composition, access and motion

- Judge actual rendered size in CSS pixels. Start at 17–18 px for prose and at least 16 px for core instructions and mathematics. Aim for at least 14 px for essential labels. Use high-contrast ink for reading. Target 4.5:1 for normal text and 3:1 for large text and meaningful control outlines. Check at 200% zoom. Reflow instead of reducing the entire scene to fit.
- Design the phone composition alongside the desktop one. Stack a comparison, move text into document flow or use a focused view with orientation cues. Preserve access to context, values, reset and formulas. Avoid mandatory rotation, page-wide horizontal scrolling and precision dragging. A long equation may scroll locally with a visible affordance.
- Aim for 44 × 44 CSS px touch areas, measured after scaling. Avoid ambiguous overlaps. Offer a tap, stepper, keyboard or numeric alternative to drag and hold gestures. Check logical focus order, visible focus, meaningful names and values, keyboard escape and focus return. Never hijack navigation keys from a focused control.
- Give the figure an accessible description and a text equivalent for the current insight. Announce significant changes without reading every animation frame. A screen-reader user should be able to make the same prediction and inspect the outcome.
- Stay still at rest. Allow learner-triggered movement that preserves correspondence, shows an operation or exposes an intermediate state. Provide pause, replay or scrubbing where time matters. Honour reduced motion with equivalent static stages. Avoid ornamental autoplay, draw-in sequences and blooms.
- Use Three.js for meaningful spatial reasoning. Specify camera, units, occlusion handling, reset and a readable projection or cross-section. Separate camera motion from changes in the mathematical model. Provide an equivalent explanation and controls when WebGL is unavailable. Dispose GPU resources and stop idle rendering.

## Engineering contracts

Keep URL slugs, step links, embeds, prerequisite relationships, static export and existing tests working. If a host or schema prevents the chosen experience, describe the dependency and migration explicitly. Preserve equivalent coverage. The current curriculum tests require at least two steps for live lessons. Treat these as optional example states. If a single continuous experiment is sufficient, plan an explicit schema and test migration instead of inventing filler. There is no pedagogical quota of four to six.

- **Curriculum.** Maintain `src/content/curriculum/lessons/<track>.ts` with question, prerequisites, maths, steps, explanation, assumptions, AI connection and references. For each guided step, distinguish `prompt`, `observe` and `claim`. Use `codex` for the full account of what happens, why and under what assumptions. Paragraph count follows the explanation.
- **Model.** Keep `model.ts` deterministic, independent of display geometry and tested against known cases and properties. Reuse `src/viz/kit/math/` and `createRng(seed)`. Document units, numerical tolerances, rounding and singular cases. Separate illustrative data from empirical claims.
- **Checks.** In `checks.ts`, test each interactive `START` state, plausible near misses, repeated attempts, reset and success. Keep observational steps distinct from earned success when the host evolves. Never certify understanding from a boolean.
- **Layout.** Keep transforms and bounds together in `layout.ts` or an equivalent cohesive module. Test both directions of the transform and extrema. Use the same mapping for drawing, input and focus proxies.
- **Scene.** Keep React state, rendering and controls aligned. Register lazy scenes in `src/viz/registry.tsx` and use `src/viz/plate-lessons.ts` for plate routes. Avoid new dependencies and premature shared components. Check the technique budget in `scripts/check-static-budget.mjs`.

## Existing framed plates

For scenes using the current 1920 × 1080 framed world, keep `borderInk(ink, [70, 44, 1850, 1016])` and all data, labels, handles, insets and legend rectangles strictly within `SAFE = [96, 68, 1824, 990]`. Clip insets, measure labels at extremes, and reserve space for the interface outside the drawing. Never overlap the bottom border with `host.captionBox`. Keep one `.plate-frame` around `PlateStage`.

Keep `host.legend([x, y, width, height])` on the existing plate path and provide legible full-size equations. World coordinates describe available space, never a licence to shrink text indefinitely. A new composition may use a responsive HTML equation region with equivalent access and verification. Define and test its own bounds. Adapt the host and verifier together when adopting such a design.

For the rendering and control modules see the [plate kit reference](../src/viz/plate/README.md).
