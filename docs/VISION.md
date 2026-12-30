# How Computers Work

**Interactive explanations of how programs store information, share work and learn from data.** Visitors can arrive through search, a shared example or a lesson link. Introduce the concept, its purpose and one small example before asking for an action. Show the effect of each change and explain the result where it appears.

The site works independently and alongside other material. All five subjects share one directory and the same navigation. It has no required order, enrolment, grades, completion targets or prerequisite locks. A successful visit might last thirty seconds. Someone checking the effect of a mask on one attention weight has as much reason to be here as someone discovering the operation for the first time.

This is the product direction. The [development plan](PLAN.md) distinguishes the existing atlas from future work. The [design specification](PLATE-SPEC.md) describes how to build and review an experience.

## Who uses the atlas

- **Studying a technique.** “My book says the gradient points uphill. Can I try different directions at the same point?” Open the slope probe directly and link the notation to the book’s formula.
- **Implementing an algorithm.** “Why did my attention output change?” Inspect a small reproducible example with explicit inputs, intermediate weights and output values.
- **Explaining an idea.** “Can I show the effect of a lower base rate?” Share a clean, resettable demonstration that works without the surrounding site.

State what knowledge each example assumes. Link background concepts without blocking entry. Support phone, keyboard and classroom display use.

The public directory covers 61 lessons in five subjects: data structures and algorithms, high-performance computing, maths, AI and software engineering. Each lesson belongs to one of 12 topics. All lessons can be filtered to a subject and the filtered URL is shareable. Visitors can find a familiar task such as editing a playlist or search for a technical term such as linked lists.

## The promise of a visualization

A learner should leave able to say **“I changed this, saw that, and can explain why.”** Look for evidence that an actual study question was resolved. A reasoned prediction on a fresh example is one way to check. Finishing steps or dragging a handle to a target tells us only that the controls worked.

Design for immediate use. Use an unfamiliar example in design reviews to test whether the visualization helps. The visitor never owes the site an answer.

1. **Choose the insight.** Write the misconception in the learner’s words. Identify a precise mathematical relationship that distinguishes it from the correct account.
2. **Give the learner a question worth trying.** Open on a meaningful state with one obvious action. Let visitors act immediately. An optional prompt can invite a prediction.
3. **Make cause and effect visible.** Change one thing first. Keep a baseline, scale or other stable reference so the learner can see what changed and what stayed fixed.
4. **Reveal the explanation in context.** Introduce a second representation when it answers a question the first one raised. Connect each symbol to a visible quantity. Make the full mathematics available on demand.
5. **Test the idea.** Make a boundary case or counterexample easy to inspect. Explain how the same operation enters an AI system and where the analogy stops.

These are design questions. They imply no required sequence. Open directly on the live example. Offer “Try this” prompts, comparisons and demonstrations as optional ways in. Keep the formula, reset and key controls available from the start. Observation, comparison, continuous exploration and discrete operations all have a place. Learners can revisit, undo and explore freely.

## Examples of the intended experience

In [vectors](lessons/linear-algebra.md#vectors-and-dot-product), pin a copy and change a length to isolate what cosine ignores. In [SVD](lessons/linear-algebra.md#svd-low-rank), spend a storage budget to recover an image. In [self-attention](lessons/language-models.md#self-attention), move a value and see why the output can change even when the weights stay fixed. The [topic index](PLAN.md#lesson-inventory) contains the full designs.

## One product, many experiments

| Keep familiar | Design afresh for each idea |
| --- | --- |
| How to recognise, focus and operate a control | What the learner manipulates |
| How to compare, undo, reset and find help | Which change, contrast or surprise reveals the relationship |
| Paper, graphite, restrained colour and readable type | Spatial composition, dimensionality, viewpoint and motion |
| Where to find explanations, assumptions and sources | When a symbol, graph or new representation earns attention |
| How to resume, revisit and continue | A useful comparison and its connection to AI |

Take precision and economy from Lemo Opuscar’s pen plotter, and the direction of attention over time from the tablet sketch explainer. Apply UI/UX Pro Max principles to legibility, hierarchy, feedback and recovery. Use Three.js when moving through space, slicing, projecting or changing viewpoint teaches something. A physical metaphor must repay the time it takes to learn. A conventional plot can be exactly the right evidence inside an original experiment.

## Ways into the collection

- **Home.** Let visitors try the promise immediately. For example, let them move an interval across a cloud of samples and compare the observed fraction with the area under a density. Offer a direct route into sampling, alongside browse and search. Keep the distinction between observations and the model explicit.
- **Atlas and tracks.** Make it easy to find a named method, an abbreviation or a question. Pair technique names with previews of what visitors can change. Preserve the index, prerequisite graph and optional paths as navigation aids. Every visualization is a valid entry point.
- **Visualization.** Keep the current question, action and effect together. Allow exploration without blocking navigation. Provide a short hint before a detailed explanation. Support a return to the baseline and a meaningful comparison.
- **Connections.** Offer a related experiment when useful. Signed projections can link to the question of how attention scores become a weighted mixture. The visitor can equally return to a paper or share the current example.
- **Return visit.** A direct link or embed should work without a tour, prior visit or surrounding site navigation. Show the method name, meaning of controls and reset. Preserve the useful comparison in a shareable state where practical. Preserve static hosting, privacy, embeds and access without accounts.

## What stays outside the product

Do not build a course player, mandatory introductions, graded exercises, forced prediction dialogs, progress dashboards, streaks or completion badges. No visitor should have to click through several screens to reach the operation named in a link. A stepper is valuable for inspecting an algorithm iteration or replaying a transformation. Keep it optional and allow direct manipulation. The existing “lesson” term in routes, code and the inventory identifies a unit of content. It implies no compulsory teaching format.

## How we decide

When visual novelty, technical ambition and comprehension compete, protect mathematical truth first, then comprehension and access. Remove decoration, controls or entire representations that do not help someone reason. Keep anything that makes a relationship easier to discover, including a well-chosen blank space or a moment of stillness.

A release needs both technical evidence and observed learning. Record which is available. The [review protocol](PLAN.md#review-protocol) makes missing evidence visible.
