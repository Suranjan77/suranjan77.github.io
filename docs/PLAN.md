# Development plan

The [current plan](one-site.md) brings all 58 lessons into one collection. All of them now have [their own design](lesson-designs.md). Independent learner evidence is pending. The 46-entry inventory below records the original maths and AI work. The three programming sessions have [their own guide](workbench.md).

[Jump to the topic index](#lesson-inventory) · [Review protocol](#review-protocol) · [Pilot sequence](#five-reference-experiences)

Read the [product vision](VISION.md) for the intended experience, [design specification](PLATE-SPEC.md) for constraints and [agent guide](../AGENTS.md) for ownership, model selection and commands.

## Product boundary

Each entry is an independently useful visualization of a technique, algorithm or mathematical idea. Test direct entry from search, a shared URL and a classroom embed. Someone studying elsewhere should be able to find a named operation, manipulate it, inspect the maths and leave immediately. Optional prompts and related links support exploration. Sequencing is appropriate for an algorithm’s internal states. Never require users to finish a walkthrough, pass a check or follow a path.

The phases below organise development. The review states measure our work. Neither appears as visitor progress. “Transfer task” means a question used during evaluation, never a mandatory exercise on the site.

## How to use a topic plan

Open a row in the [inventory](#lesson-inventory). The linked section is the working brief. Each track has one file so related concepts can share terminology. Links to related maths are optional context. They never restrict a visitor’s entry.

| Track | Topics | Design emphasis |
| --- | ---: | --- |
| [Probability](lessons/probability.md) | 5 | Trace one sample or observation through a change of denominator or distribution. |
| [Linear algebra](lessons/linear-algebra.md) | 5 | Manipulate geometry while preserving the link to coordinates and matrix entries. |
| [Calculus](lessons/calculus.md) | 6 | Compare a local prediction with a measured change. |
| [Classical ML](lessons/classical-ml.md) | 6 | Track which rows influence a fit, vote or split. |
| [Deep learning](lessons/deep-learning.md) | 7 | Inspect the intermediate state and isolate one operation inside a network. |
| [Diffusion](lessons/diffusion.md) | 5 | Separate noise, conditioning, predictions and random samples. |
| [Language models](lessons/language-models.md) | 8 | Follow one token, query or probability from input to output. |
| [Optimisation](lessons/optimisation.md) | 4 | Replay proposals using the same information, budget and random draws. |

### What the preventive review changed

All 46 briefs now include a **Visual test**. Each describes a change that must be intelligible from the drawing itself. The two prototypes retain their review history. The other 44 tests are predictions about proposed designs. None of these scenarios counts as a learner observation.

| Recurring risk | What to test before illustrating |
| --- | --- |
| The result replaces the operation | Exchange the denominator around the same true positives in Bayes or show which neighbour crosses the voting cut. A percentage or class label can hide both events. |
| A second change explains the result | Replay the same draw in decoding or the same optimiser state with one history cleared. Keep seeds, axes, identities and budgets comparable. |
| Different mechanisms produce identical outputs | Compare a closed output gate with erased memory in an LSTM. Expose the next state that distinguishes them. |
| The interesting difference vanishes at display size | Keep the unscaled error beside a magnified Jacobian stamp. Show the active terms in the phone crop even when the full drawing is folded away. |
| Guidance tells someone what to conclude | Put a short action beside the actual mark. In review, change the fixture and ask for a prediction before revealing the outcome. |

Use each test to reject a weak sketch early. If an unchanged picture plus a changing caption would still pass, specify the missing visual relationship. If the simplest table or diagram explains it better, use that as the starting point. Distinctiveness should come from what the reader can manipulate and infer. Treat the suggested cues as example wording for the relevant state. Show only the cue that applies, retire it after use and preserve open exploration.

**When implementation is requested**, start with one topic. The first build for each proposed visualization specifies a tractable numerical example. Treat sizes and presets as proposed fixtures. Reuse independently tested maths where possible. Record any substantive change in the topic section.

1. Reproduce the worked case by hand and with a model test. State what data is illustrative and where the approximation breaks down.
2. Prototype the primary gesture and its consequence using the simplest faithful representation. Compare with the alternative identified in the study question. Retain the alternative if it teaches the relationship more clearly.
3. Compose the desktop and phone views around that interaction. Keep live readings next to the relevant mark. On wide screens pair explanatory prose with calculations or controls where useful. Stack them in reading order on narrow screens.
4. Add the optional exact working, AI connection, accessible controls, reset, comparison and state sharing. A bare link and an embed must open on the working example. Preserve existing URLs and make old step links useful as example presets.
5. Verify the fresh case outside the interface. Change the values or intervention if the case already appeared in the visual test or a preset. Attach evidence to the topic section and update the inventory. The visitor never has to answer a review question.

## Priorities for the collection

1. **Useful on arrival.** Find by technique name or synonym, open a working example and identify what can change. Check this from a bare link before checking the homepage.
2. **Faithful under inspection.** Inspect the inputs, mathematical operation and effect together. For iterative algorithms, expose meaningful intermediate states, previous and next operations, and reset. For continuous relationships, prioritise direct manipulation.
3. **Useful alongside other material.** Support reproducible examples, links to a specific state where practical, legible embeds, projection in class and quick access to exact notation. Preserve the current experiment when opening background material.
4. **Optional discovery.** Related concepts, short suggestions and curated paths are secondary. Do not measure success by time spent, steps completed or visits to the next page.

## Delivery sequence

| Phase | Deliverable | Condition for moving on |
| --- | --- | --- |
| 0 · Direction | Vision, specification, pilot selection, review protocol and inventory | Documentation agreed. Implementation remains paused until requested. |
| 1 · Discovery | Use the existing briefs. Sketch two different interactions for each new topic, including direct entry and a narrow-screen version. | Compare what each gesture can teach. Select the simplest mathematically faithful option and write its transfer task before coding. |
| 2 · Prototypes | Use the five working pilots as independent references. Validate the core interaction in a rough prototype before illustration. | Each has a tested model, discoverable action, visible consequence, symbol mapping and a new case. Review each before starting the next. Log failures and revise. |
| 3 · Learning review | Test the five end to end with unfamiliar learners. Compare desktop, touch and keyboard use. | All five pass the review protocol. Rework a weak mechanism before adding a shared abstraction or expanding production. |
| 4 · Shared experience | Extract demonstrated common needs. Prototype finding a named technique, opening a direct link, using an embed and comparing related methods. | A visitor can find and manipulate a technique unaided, inspect a formula, reset and share a useful view. Verify the five still feel distinct. |
| 5 · Remaining 41 | Choose small batches by likely study needs, conceptual risk and connections between techniques. Reuse or revise existing work where it succeeds. | Apply the same evidence standard per visualization. Record the next batch only after reviewing the previous one. |
| 6 · Release and retirement | Check every route, static export, performance, accessibility and fallbacks. Remove unused legacy code only after proving no consumers remain. | Full project checks pass, URLs and embeds work, evidence is linked and open limitations are stated. |

## Five reference experiences

The order below is for design review. Each experiment tests a different need.

1. [Vectors](lessons/linear-algebra.md#vectors-and-dot-product) — isolate length and direction. The owner liked the direction and requested better use of the right column. That refinement is in the prototype. Independent learner evidence is pending.
2. [Bayes’ rule](lessons/probability.md#bayes-rule) — make a changing denominator tangible.
3. [Gradients](lessons/calculus.md#gradients) — evaluate whether spatial exploration helps explain a local measurement.
4. [SVD](lessons/linear-algebra.md#svd-low-rank) — connect reconstruction quality with a storage constraint.
5. [Self-attention](lessons/language-models.md#self-attention) — trace an abstract operation from toy arrays to a weighted output.

**Current work.** All 46 standalone SVG prototypes are available for owner and learner review, applying the five reference pilots and topic-specific design decisions across every track. Independent learner evidence remains pending under the [learning review](#learning-review).

### What the pilots changed

| Pilot | What survived inspection | What to challenge in another topic |
| --- | --- | --- |
| [Vectors](lessons/linear-algebra.md#pilot-vectors) | The pinned calculation exposes a changed multiplier even when the two shadows coincide. | Can two different states produce the same mark? Retain the distinguishing inputs beside it. |
| [Bayes](lessons/probability.md#pilot-bayes) | A reference switch keeps the numerator fixed. A labelled locator identifies a nonzero piece too small to see. | Which items enter or leave the denominator? Distinguish empty, tiny and excluded groups without inflating their area. |
| [Gradients](lessons/calculus.md#pilot-gradients) | A fixed radius supplies a visible upper bound. Near level, rounding the direction before evaluation had changed the claim. | Test either side of every threshold, inspect units after zoom and try the controls at the corners. |
| [SVD](lessons/linear-algebra.md#pilot-svd) | A selected pixel joins the two factor strips, while storage and total squared error describe the full image. | Can a local change go against the global trend? Keep the selected contribution separate from the total and the remaining error. |
| [Self-attention](lessons/language-models.md#pilot-attention) | Independent edits expose what changes a weight and what changes the content being mixed. Masked values remain inspectable. | Can the reader perturb one input without silently refitting, resampling or changing membership? |

For each new topic, open its **Design decision** alongside the worked example. Sketch the failure case first. Select an interaction that makes that case legible on a phone. Preserve the mathematics if a different composition works better. Never add pilot controls simply to make different subjects look alike.

**Engineering evidence, 14 December 2026.** The five pilots have standalone SVG views, keyboard alternatives, shareable URLs, embed controls and reset. The verifier checked 25 legacy entry links at each of 390 × 844, 1366 × 768 and 1920 × 1080. Screenshots are local under `_temp/five-<width>x<height>/`. Selected entry and comparison states were also inspected visually. Dragging the first attention value one unit to the right at equal weights moved the output from (1,1) to (1.5,1) at both phone and laptop widths. The gradient ring remained draggable from (2.2,2.2) facing north. The static build, SVG budgets, 2,416 unit tests and 217 browser tests passed. Lint reported one existing warning in the copper engine. The automated checks detect missing elements and overflow. They cannot establish that someone understood the construction.

**Remaining risks.** Try the smallest nonzero count, a cut near level, a pixel hidden by the reveal, coincident values and a vector of length zero with unfamiliar readers. Check whether each reader can recover without being prompted to reset. Include assistive technology and actual touch devices in the review. Browser emulation alone cannot settle either question.

## Review protocol

### Before building

Review the existing topic section against the [brief checklist](PLATE-SPEC.md#lesson-brief). Name the prerequisite, misconception, predicted response, allowed manipulation, invariant, mathematical check and unfamiliar problem. Record which alternative was discarded and why. Sketch what is visible at entry, after the first action and at the insight. Include recovery from a wrong prediction.

### Check what the picture explains

Before polishing a prototype, compare still frames from the actual laptop and phone layouts. Cover the final answer during review. Can a reviewer point to the input, trace the operation and explain the change from the marks and nearby labels? Identify what stayed fixed. If the explanation depends on opening a drawer, remembering an offscreen view or reading the answer back, revise the composition. For approximate or high-dimensional views, specify which qualitative prediction the picture supports and which quantities require calculation.

Compare the result with the simplest accurate alternative. Record one inference the proposed interaction makes easier, where the alternative works better and what happens to the largest area of the scene after the action. For [Bayes’ rule](lessons/probability.md#pilot-bayes), compare switching the denominator in a drawing with highlighting a row or column in a table. Capture a failed comparison in the brief and revise it before advancing. Keep this review separate from learner evidence.

### Check the states between presets

- **Mathematical consistency.** Move one small increment to either side of a special value. Compare the drawing, text, calculation, spoken alternative and reloaded URL. A rounded value alone cannot justify an exact equality, cancellation, extremum or empty group. Check which assumptions in the opening question still apply after editing.
- **Reachability.** Move the focal object to every permitted corner and turn handles outward. Test dragging back, keyboard recovery and touch at actual size. A visible numeric input does not prove that a clipped gesture works.
- **Comparison in context.** Capture the viewport after operating a control with the browser’s actual scroll position. Also inspect the full page for overflow. Verify the cause and effect remain readable together. Try a contribution smaller than a pixel, a sign change and a pinned comparison wherever applicable.

### Engineering and visual review

- Test closed forms, invariants, invalid inputs, limits, approximation error, deterministic starts and interaction checks. Compare the displayed result with an independent worked example.
- Exercise each step from a direct URL and through optional navigation. Include unexpected inputs, returning to a baseline, Back, reset, resize, touch, keyboard, reduced motion, drawer, equation reading and embed. Verify a focused control responds to its advertised keys.
- Confirm the core operation is usable without starting a guide or opening an explanation. Inspect actual screenshots at laptop, wide desktop and narrow phone sizes, plus browser zoom. Check the first action, intermediate interaction, extreme values and transfer state. Record viewport and input method. A clean automated result cannot certify legibility or discovery.
- For existing plates, run the repository verifier against a running local server. Omit `--steps` to visit all steps. Save screenshots separately between sizes because filenames repeat. The verifier has separate checks for the framed host and all five standalone pilots. Document any mismatch with a proposed layout and preserve equivalent coverage when changing a contract.

```powershell
node tools/verify-plate.mjs linear-algebra/vectors-and-dot-product --base=http://127.0.0.1:3000 --size=1366x768
```

### Learning review

Start with an external study scenario, such as “You are reading about truncated SVD and want to see what rank removes.” Let the participant choose how to use the visualization. Run the questions below as a facilitated design review outside the product.

Use consenting learners who know the assumed background and are unfamiliar with the target idea. A developer walkthrough or model critique is useful preparation. Record it separately from learner evidence. Use anonymised observations with no runtime tracking.

1. Open the experience without coaching. Ask what question it poses and what the learner would try first. Record the first action and any hesitation.
2. Ask for a prediction. Observe whether the learner can operate the control and identify what changed and what stayed fixed.
3. Invite a wrong turn or boundary case. Can the learner recover and explain the limit?
4. Ask the learner to connect a mark to a term in the equation and explain the result in plain words.
5. Present the unseen case without a target marker. Ask for a prediction, a reason and the AI connection. Record assistance and misconceptions, including a correct answer reached for the wrong reason.

**Initial pilot threshold.** For each pilot, observe at least three independent attempts. At least two of three learners should both use the core operation to resolve their study question unaided and explain a correct prediction on a fresh example. A recurring misconception, inaccessible core action or false mathematical inference blocks acceptance regardless of the count. Revise and repeat with fresh learners. This small formative sample guides design decisions and does not establish population-level effectiveness. If learners are unavailable, leave the review pending and report exactly what was verified.

### Evidence and status

Update the inventory row and link the supporting note in the relevant track section. Record date, revision, brief, devices, tests, screenshots, anonymised attempts, assistance, transfer reasoning, blockers and the next decision. Keep prior findings when revising. Reopen review after meaningful changes to the model or interaction.

| Review state | Evidence needed |
| --- | --- |
| Brief | Proposed interaction, design rationale, mathematical scope, first build and fresh case |
| Prototype | Working core experiment and passing model checks |
| Reviewed | Engineering and visual evidence across the full sequence |
| Accepted | Learning evidence meets the stated threshold, with no open blockers |

## Lesson inventory

Select any topic to open its design. Renderer and example counts describe the live standalone SVG routes. Historical framed plate scenes remain listed in `src/viz/plate-lessons.ts` for their model and rendering tests. P1–P5 name the five reference pilots; the remaining 41 topics now ship standalone notebook SVG prototypes built from those pilot findings. Independent learner evidence is pending for every topic.

| # | Track | Lesson | Renderer | Current steps | Priority | Review |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | probability | [`distributions-and-sampling`](lessons/probability.md#distributions-and-sampling) | Standalone SVG | 6 examples | Batch | Prototype |
| 2 | probability | [`bayes-rule`](lessons/probability.md#bayes-rule) | Standalone SVG | 6 legacy entry links | P2 | [Prototype](lessons/probability.md#pilot-bayes) |
| 3 | probability | [`lln-and-clt`](lessons/probability.md#lln-and-clt) | Standalone SVG | 6 examples | Batch | Prototype |
| 4 | probability | [`entropy-cross-entropy-kl`](lessons/probability.md#entropy-cross-entropy-kl) | Standalone SVG | 4 examples | Batch | Prototype |
| 5 | probability | [`maximum-likelihood`](lessons/probability.md#maximum-likelihood) | Standalone SVG | 4 examples | Batch | Prototype |
| 6 | linear-algebra | [`vectors-and-dot-product`](lessons/linear-algebra.md#vectors-and-dot-product) | Standalone SVG | 6 examples | P1 | [Prototype](lessons/linear-algebra.md#pilot-vectors) |
| 7 | linear-algebra | [`norms-and-projections`](lessons/linear-algebra.md#norms-and-projections) | Standalone SVG | 6 examples | Batch | Prototype |
| 8 | linear-algebra | [`matrices-as-transformations`](lessons/linear-algebra.md#matrices-as-transformations) | Standalone SVG | 6 examples | Batch | Prototype |
| 9 | linear-algebra | [`eigenvectors`](lessons/linear-algebra.md#eigenvectors) | Standalone SVG | 6 examples | Batch | Prototype |
| 10 | linear-algebra | [`svd-low-rank`](lessons/linear-algebra.md#svd-low-rank) | Standalone SVG | 6 legacy entry links | P4 | [Prototype](lessons/linear-algebra.md#pilot-svd) |
| 11 | calculus | [`derivatives`](lessons/calculus.md#derivatives) | Standalone SVG | 5 examples | Batch | Prototype |
| 12 | calculus | [`gradients`](lessons/calculus.md#gradients) | Standalone SVG | 5 legacy entry links | P3 | [Prototype](lessons/calculus.md#pilot-gradients) |
| 13 | calculus | [`chain-rule-computational-graphs`](lessons/calculus.md#chain-rule-computational-graphs) | Standalone SVG | 5 examples | Batch | Prototype |
| 14 | calculus | [`jacobians`](lessons/calculus.md#jacobians) | Standalone SVG | 5 examples | Batch | Prototype |
| 15 | calculus | [`taylor-and-curvature`](lessons/calculus.md#taylor-and-curvature) | Standalone SVG | 5 examples | Batch | Prototype |
| 16 | calculus | [`gradient-descent-optimisers`](lessons/calculus.md#gradient-descent-optimisers) | Standalone SVG | 5 examples | Batch | Prototype |
| 17 | classical-ml | [`regression`](lessons/classical-ml.md#regression) | Standalone SVG | 5 examples | Batch | Prototype |
| 18 | classical-ml | [`bias-variance-overfitting`](lessons/classical-ml.md#bias-variance-overfitting) | Standalone SVG | 5 examples | Batch | Prototype |
| 19 | classical-ml | [`k-nearest-neighbours`](lessons/classical-ml.md#k-nearest-neighbours) | Standalone SVG | 5 examples | Batch | Prototype |
| 20 | classical-ml | [`support-vector-machines`](lessons/classical-ml.md#support-vector-machines) | Standalone SVG | 5 examples | Batch | Prototype |
| 21 | classical-ml | [`decision-trees`](lessons/classical-ml.md#decision-trees) | Standalone SVG | 3 examples | Batch | Prototype |
| 22 | classical-ml | [`random-forests`](lessons/classical-ml.md#random-forests) | Standalone SVG | 2 examples | Batch | Prototype |
| 23 | deep-learning | [`universal-approximation`](lessons/deep-learning.md#universal-approximation) | Standalone SVG | 5 examples | Batch | Prototype |
| 24 | deep-learning | [`backpropagation`](lessons/deep-learning.md#backpropagation) | Standalone SVG | 5 examples | Batch | Prototype |
| 25 | deep-learning | [`convolutions`](lessons/deep-learning.md#convolutions) | Standalone SVG | 5 examples | Batch | Prototype |
| 26 | deep-learning | [`rnn-lstm`](lessons/deep-learning.md#rnn-lstm) | Standalone SVG | 5 examples | Batch | Prototype |
| 27 | deep-learning | [`residuals-and-normalisation`](lessons/deep-learning.md#residuals-and-normalisation) | Standalone SVG | 5 examples | Batch | Prototype |
| 28 | deep-learning | [`autoencoders-vae`](lessons/deep-learning.md#autoencoders-vae) | Standalone SVG | 5 examples | Batch | Prototype |
| 29 | deep-learning | [`gans`](lessons/deep-learning.md#gans) | Standalone SVG | 2 examples | Batch | Prototype |
| 30 | diffusion | [`forward-noising`](lessons/diffusion.md#forward-noising) | Standalone SVG | 5 examples | Batch | Prototype |
| 31 | diffusion | [`score-and-denoising`](lessons/diffusion.md#score-and-denoising) | Standalone SVG | 5 examples | Batch | Prototype |
| 32 | diffusion | [`reverse-sampling`](lessons/diffusion.md#reverse-sampling) | Standalone SVG | 6 examples | Batch | Prototype |
| 33 | diffusion | [`guidance`](lessons/diffusion.md#guidance) | Standalone SVG | 5 examples | Batch | Prototype |
| 34 | diffusion | [`training-objective`](lessons/diffusion.md#training-objective) | Standalone SVG | 2 examples | Batch | Prototype |
| 35 | llms | [`tokenisation-bpe`](lessons/language-models.md#tokenisation-bpe) | Standalone SVG | 4 examples | Batch | Prototype |
| 36 | llms | [`embeddings`](lessons/language-models.md#embeddings) | Standalone SVG | 2 examples | Batch | Prototype |
| 37 | llms | [`self-attention`](lessons/language-models.md#self-attention) | Standalone SVG | 2 legacy entry links | P5 | [Prototype](lessons/language-models.md#pilot-attention) |
| 38 | llms | [`multi-head-positional`](lessons/language-models.md#multi-head-positional) | Standalone SVG | 2 examples | Batch | Prototype |
| 39 | llms | [`transformer-block`](lessons/language-models.md#transformer-block) | Standalone SVG | 2 examples | Batch | Prototype |
| 40 | llms | [`next-token-training`](lessons/language-models.md#next-token-training) | Standalone SVG | 2 examples | Batch | Prototype |
| 41 | llms | [`sampling-and-decoding`](lessons/language-models.md#sampling-and-decoding) | Standalone SVG | 2 examples | Batch | Prototype |
| 42 | llms | [`rlhf`](lessons/language-models.md#rlhf) | Standalone SVG | 2 examples | Batch | Prototype |
| 43 | optimisation | [`landscapes-and-local-search`](lessons/optimisation.md#landscapes-and-local-search) | Standalone SVG | 4 examples | Batch | Prototype |
| 44 | optimisation | [`genetic-algorithm`](lessons/optimisation.md#genetic-algorithm) | Standalone SVG | 4 examples | Batch | Prototype |
| 45 | optimisation | [`particle-swarm`](lessons/optimisation.md#particle-swarm) | Standalone SVG | 4 examples | Batch | Prototype |
| 46 | optimisation | [`simulated-annealing`](lessons/optimisation.md#simulated-annealing) | Standalone SVG | 4 examples | Batch | Prototype |
