# One site, 58 distinct lessons

**A record of how the collection came together. All 58 lessons are built, and [lesson designs](lesson-designs.md) describes them as they are now. Independent learner review is pending.**

A visitor should recognise **How Computers Work** from the navigation and typography. They should recognise the **lesson** from what they can do in its picture, even with the title covered.

[Site changes](#one-collection) · [First review](#three-pilots-to-review-together) · [All 58 designs](#lesson-by-lesson) · [Rollout and checks](#rollout-and-checks)

## What the original build told us

- All 12 computing lessons already appear in the main directory and search. Workbench adds a second destination for exactly those lessons. The homepage, header, footer, search, About page, breadcrumbs and addresses still reinforce the split.
- Of the 46 maths and AI lesson entry components, 41 use the same `Notebook` arrangement of question, visual, control column, readout and working. 42 contain at least one range control. These are source counts, not a judgement that every slider is wrong.
- The practical cost is clearest in convolution. A student has to translate a position on an image into row and column sliders, then use a third slider to choose a product. A movable stencil could teach the operation directly.
- There is valuable work to preserve. The bus map already knows the shortest route. The tokeniser already marks which pairs can merge. The programming sessions already save students’ work. Keep the models, working examples and useful behaviour while reconsidering each screen.

## One collection

**Navigation.** Keep the site name as Home, plus All lessons, Topics, About and Search. Remove Workbench as a public name, menu item, homepage action, footer link, separate directory and search result. A search for the old name should still find Computing. Nobody needs to know which part of the repository owns a lesson.

**Home.** Put one small, usable example beside the site introduction. Keep the fitness watch. A student can select a minute and see why minute 3 is stored at index 2. Link straight to Arrays and offer one way to browse all lessons. Show Computing, Maths and AI together with their twelve illustrated topics. Give each subject a concrete entry point and let visitors reveal its lesson links in place. Keep direct lesson discovery on the homepage. Move the second large example into Regression if it repeats that lesson.

**Browse and search.** Use the same catalogue for home, topic pages, search and the directory. Keep title, purpose and subject visible where they help someone choose. Support ordinary phrases such as “remove a song” alongside “linked list”. Make filters shareable and restore them on Back. Replace the isolated AI emphasis below the directory with useful connections across subjects, such as following one pixel from memory access to convolution. Keep existing useful maths and AI routes accessible by their old links.

**Inside a lesson.** Use the same compact header, topic breadcrumb, readable type, paper and ink palette, focus treatment, sharing and reset behaviour wherever applicable. Link back to the topic and offer a related idea with a reason to visit. Use the space in between however the idea needs. A map can fill the width. A paragraph can be the thing you manipulate. A programming exercise can put editable code beside its failing example. No mandatory mascot, side panel, question, quiz or fixed number of steps.

**Addresses.** Use the existing `/atlas/<topic>/<lesson>` convention for all 58. For example, `/bench/graphs` would forward to `/atlas/search-algorithms/graphs` and `/bench` to All lessons filtered to Computing. Keep the old addresses working, including older redirects, selected parts, example parameters and embeds. On the static host, preserve the query and fragment in the forwarding page and include an ordinary fallback link. Keep download URLs and saved code working. List only the new destinations in navigation, canonical metadata and the sitemap. Update the teaching repository’s link checker and guidance alongside the migration.

## Three pilots to review together

Pick one example per subject with a different kind of thinking. Compare the existing screen and the proposed screen side by side on a laptop and phone. These are the first design decisions to test, not templates for the other 55.

### Computing · Graphs and routes

**Purpose.** Find a bus route with the fewest links. A link is one ride between adjacent stops. The map makes no claim about travel time.

**First view.** Show College, Harbour and the two stops one link from College. Trace the first link as a worked example. Explain that checking all stops one ride away before going farther is what makes the shortest route guarantee possible on this map.

**Action and evidence.** Tap an available stop on the map. Draw a discovery mark and its distance directly beside the stop. Keep the order of exploration visually separate from the route a passenger can ride. After finding a route, replay the same map one distance at a time. Highlight the first detour and count the extra links, or explain why both searches tied. Compare this with a simple route replay and keep direct selection only if it makes the difference clearer.

**Review.** Can a new reader distinguish a stop the search inspected from a stop on the passenger’s route?

### Maths · Expectation and sample averages

**Purpose.** Understand why averaging more measurements can make an estimate steadier, and why repeating the experiment answers a different question.

**First view.** One row of readings ends in a dot at its average. Show the arithmetic for that row. Underneath, other rows contribute one dot each to the same number line.

**Action and evidence.** Extend each row using the same underlying draws, or repeat the experiment by adding rows. Highlight one row and follow its dot. With the finite-variance example, larger samples tend to narrow the spread of averages. More repetitions fill in the picture at the same sample size. Preserve the counterexample and the standardised view as optional investigations. Compare this with a histogram alone.

**Review.** Can someone point to what one dot represents and explain which action changes the precision of one estimate?

### AI · Convolutional networks

**Purpose.** See how the same small filter detects an edge at different places in a picture.

**First view.** A 3 × 3 stencil sits over a simple 7 × 7 image. One matched pair of values and the sum of all nine products explain one output pixel.

**Action and evidence.** Place the stencil directly on a new patch or select an output pixel to reveal its source. Edit an input pixel and mark precisely which outputs change. Keep the filter weights in view. Introduce stride and padding only when comparing positions or boundaries. Compare this with selecting outputs alone, especially on narrow screens.

**Review.** Can a reader identify an input outside the selected patch and predict why it cannot change this output?

## Lesson by lesson

Each row proposes the central experience. It may retain a strong existing visual, rework an interaction or replace the composition entirely. For every lesson, compare an alternative and inspect the actual examples before deciding. Prefer a clear worked illustration when an extra control adds nothing.

### Computing

| Topic and lesson | What the learner does and sees |
| --- | --- |
| Data structures · Arrays and dynamic arrays | Pick a minute on a watch, follow its reading to a numbered slot, then fill the last slot and watch existing readings move during growth. |
| Linked lists | Reconnect the playlist around a removed song. Step forwards and backwards through the highlighted tracks to see which direction still reaches it. |
| Search trees | Insert the same alarms in two orders. Align the resulting trees and trace the checks needed to find the same alarm. |
| Search algorithms · Counting the work in a search | Compare catalogue items in pairs. Leave a triangular trail of checked pairs so duplicates, missed comparisons and the cost of one extra item are visible. |
| Graphs and routes | Explore the bus map and distinguish discovery order from the shortest ride. See the pilot above. |
| Software systems · Rolling out a change | Release an update to selected tills on a shop floor. Replay the same delayed failure to see which customers were exposed before the rollback. |
| Deadlines and priorities | Follow file ownership along a schedule. Lend the waiting job’s priority to the holder and see when the file is released relative to the deadline. |
| Messages between machines | Match a send with a receive across two machine histories. Two blocking sends leave both waiting, with the missing receive marked on each side. |
| Parallel computing · Balancing workloads | Reassign files between workers. The finishing edge moves only when the longest queue changes. |
| Pixels and memory | Trace a scan over a photograph. Show each fetched memory block and mark the next pixels served from it before another fetch. |
| One thread per pixel | Regroup pixels by the edit each needs. In a synchronised strip of lanes, see which workers sit idle during each branch. |
| Counting together in shared memory | Interleave two workers’ reads and writes to a shared total. Replay the lost vote with a protected update and connect that moment to the actual code. |

For the three programming sessions, review every existing part separately. Carry a concrete example into the editor, identify the line or behaviour to change, and show the smallest failing input with expected and observed results. Keep editable Python, saved drafts, independent entry and downloads. A watch recording, a missed pair and an overwritten vote each need their own explanation.

### Maths

| Topic and lesson | What the learner does and sees |
| --- | --- |
| Probability · Distributions and sampling | Select a height interval on a distribution. Trace its probability area to the observations that land in it across repeated samples. |
| Bayes’ rule | Keep the two aligned count strips. Isolate positive results from both groups and show exactly which people form the new denominator. |
| Expectation, LLN and CLT | Grow one sample or add repetitions. Trace one average into the distribution of averages. See the pilot above. |
| Entropy, cross-entropy and KL | Lay the ideal bit cost and predicted bit cost against the same observed outcomes. Show how their weighted totals differ and what zero predicted probability means. |
| Maximum likelihood | Fit a curve to fixed observations. At each observation show its contribution to the total log likelihood as the curve widens. |
| Linear algebra · Vectors and dot products | Turn an arrow through a right angle and watch its signed shadow pass through zero. Connect that change to a similarity ranking. |
| Norms and projections | Expand a diamond, circle or square until it touches the same line. Mark all closest points when a whole edge ties. |
| Matrices as transformations | Pull a basis arrow. A gridded drawing moves with it, exposing shear, collapse and reversal of orientation. |
| Eigenvectors | Rotate a line through a transformation. Mark when the transformed arrow stays on that line, including a reversal. |
| SVD and low rank | Rebuild a picture one layer at a time. Inspect a single pixel alongside total error and the storage cost of the factors. |
| Calculus · Derivatives | Bring two measuring triangles towards the same point from opposite sides. At a corner the slopes keep disagreeing. |
| Partial derivatives and gradients | Choose a walking direction on a contour map. A linked elevation profile shows the uphill rate for that direction. |
| Chain rule | Follow one small input change down two branches. Bring their signed contributions together to show cancellation. |
| Jacobians | Stamp a small square onto a warped grid. Shrink the stamp and compare its actual boundary with the local linear prediction. |
| Taylor series and curvature | Pin a tangent and a quadratic approximation at one point. Move along the curve and measure both prediction errors at the same distance. |
| Gradient descent, momentum and Adam | Fork an optimiser run at one point. Clear its stored history in one copy and compare the next update from the same gradient. |
| Optimisation · Landscapes and local search | Inspect only reachable neighbours on a cost landscape. Reveal the full landscape to explain how a locally best point can miss a better valley. |
| Genetic algorithms | Splice two parent bit strings, then mutate one bit. Trace inherited values and the new value through the offspring. |
| Particle swarm | Freeze one particle and separate its current motion, personal best and group pull. Reassemble the arrows to predict its next location. |
| Simulated annealing | Replay a proposed uphill move with the same random draw at two temperatures. Show the draw crossing the acceptance threshold. |

### AI

| Topic and lesson | What the learner does and sees |
| --- | --- |
| Classical machine learning · Linear and logistic regression | Fit a line to measurements, then compare a probability curve with a movable decision threshold. Mark which errors change when only the decision changes. |
| Overfitting and bias–variance | Stack translucent fits from different training samples and slice through one input. Compare the average prediction with the spread of individual predictions. |
| Nearest neighbours | Place an unknown point among labelled examples. Expand its neighbourhood and watch the decisive vote change at an equal-distance boundary. |
| Support vector machines | Widen a separating corridor until it meets supporting points. Move a distant point, then a supporting one, and compare the fitted boundary. |
| Decision trees | Cut a labelled scatterplot and see its points split into child groups. Size each group’s contribution to impurity by how many points it holds. |
| Random forests | Trace a disputed prediction back through individual trees and their sampled rows. Distinguish repeated mistakes from genuinely different votes. |
| Deep learning · Universal approximation | Place bends along a target curve. Reveal where each added unit starts changing the constructed piecewise line. |
| Backpropagation | Select a shared weight. Trace the loss contributions from both outputs back to it and verify their sum against a small weight change. |
| Convolutional networks | Move a stencil on an image and trace one output back to its nine inputs. See the pilot above. |
| RNNs and LSTMs | Follow an early signal through a sequence. Close the output gate for one position and inspect what remains in memory when it reopens. |
| Residual connections and normalisation | Route the same feature row through two join diagrams. Compare what survives along the bypass when normalisation changes position. |
| Autoencoders and VAEs | Choose a shape and decode several points from its encoded distribution. Keep the decoder fixed to isolate variation from sampling. |
| Generative adversarial networks | Inspect generated examples one at a time, then reveal their population against the real distribution to expose a missing cluster. |
| Language models · Tokenisation with BPE | Edit a short text and join repeated adjacent symbols at their seams. Show why overlapping pairs cannot both merge in one pass. |
| Embeddings | Rotate the view of a pair of token vectors that overlap on screen. Expose the hidden coordinate and compare actual similarity with apparent closeness. |
| Self-attention | Select a word and trace what other words contribute to it. Mask one source or edit its content to separate attention weight from value. |
| Multi-head attention and position | Align two heads above the same sentence. Shift all position labels together and compare which connections change under each encoding. |
| Transformer block | Edit the final token and trace which earlier outputs are reachable through the mask, mixing operation and per-token steps. |
| Next-token training and scaling | Reveal a sentence one target at a time. Mark the cost of a surprising token within the mean loss and compare equivalent runs at different scales when data supports it. |
| Sampling and decoding | Pin a draw to a probability strip. Cut off unlikely tokens and redistribute the remaining mass to see why the same draw can select a different word. |
| RLHF and preferences | Compare two candidate responses. Show the reward gain beside the cost of moving away from the reference policy and identify when the preference reverses. |
| Diffusion · Forward noising | Pin a pixel in a drawing. Follow the weighted image and fixed noise contributions into that pixel as the image becomes noisier. |
| Score and denoising | Locate a noisy observation between two clusters. Reveal the possible clean sources and why their conditional mean can sit between them. |
| Reverse sampling | Branch several reverse trajectories from the same noisy state. Separate their shared predicted direction from each random step. |
| Classifier-free guidance | Align conditional and unconditional prediction arrows. Extend their difference to show where stronger guidance points beyond the conditional estimate. |
| Diffusion loss | Inspect one training example with its known noise. Match each prediction to the correct target and highlight exactly which residual enters the loss. |

## Rollout and checks

1. **After approval, unify discovery.** Inventory the existing paths, part links, share parameters, embedded views and storage keys. Use one navigation and topic structure for new links. Test old destinations before removing the separate directory. Update [the vision](VISION.md), [the earlier plan](PLAN.md), [the computing guide](workbench.md) and authoring instructions to prevent the split returning.
2. **Review the three pilots before scaling.** Show the opening, one meaningful change and one revealing edge case on phone and desktop. Compare them side by side with the originals. If changing labels would let the same screen teach another pilot, revisit the design. Record what still needs a learner to verify.
3. **Rework the remaining 55 in small groups.** Start with the strongest dependence on detached controls, including nearest neighbours and projections. Review related ideas together, such as search trees and decision trees, to catch copycat designs. Keep existing custom interactions when they already teach the intended distinction. Track every example and programming part, including bookmarked states. Retire the fixed layout only once its last use has been replaced.
4. **Verify the complete collection.** Check every directory entry, search result, direct link and relevant embed. Test back navigation, saved work, downloads, slide links, reset and sharing. Run the mathematical tests, build, lint, browser suite and page-size checks. Inspect the finished screens together for repeated layouts and unexplained differences.

### What earns a pass

- **A clear start.** Before the first action, a visitor knows what they are learning, why it helps, what the marks mean and which units apply.
- **A visible result.** Cover the explanation. The picture, worked example or code trace should still show what changed. Restore the explanation and check that it says why the change matters, including a wrong turn or a surprising result.
- **A reason for each control.** Keep a slider for a meaningful continuous quantity when it is the clearest way to explore it. Use direct selection for a stop, a pixel or a word. Share keyboard handling, numerical code, URL state and accessibility helpers freely. Avoid enforcing a common scene layout.
- **Equal access.** Provide tap and keyboard alternatives to dragging, visible focus, labelled marks alongside colour, generous touch targets and a reduced-motion view. Keep action and consequence visible together on a narrow phone. No essential hover or compulsory animation.
- **Evidence.** Try a fresh example with someone unfamiliar with the lesson. Record what they understood and where they hesitated. Keep learner review marked pending until it actually happens.

### Pilot review

| Lesson | Design choice and reproducible check |
| --- | --- |
| [Graphs and routes](../src/viz/search-algorithms/graphs/Explorer.tsx) | A fixed replay alone cannot show how an exploration choice causes a detour. Select Market, Museum and Quay on the map to find the four-link ride. Replay the same map by distance to find Harbour in three links. Return to the original journey. |
| [Sample averages](../src/viz/probability/lln-and-clt/Explorer.tsx) | A histogram alone obscures the source of a dot. The first four waits give a mean of about 0.868 minutes. Repeat with 16 more rows and the selected mean stays fixed. Extend the samples to 16 readings and its mean becomes 1.142 minutes, while the expected spread halves. |
| [Convolution](../src/viz/deep-learning/convolutions/Explorer.tsx) | Output selection alone hides why another area of the image can give the same score. Move the stencil between the matching strokes, then change the pixel at row 1, column 4. Only one output changes with the default settings. |

The automated checks live in [lesson-pilots.spec.ts](../e2e/lesson-pilots.spec.ts) and [library.spec.ts](../e2e/library.spec.ts). The unchanged line-fitting example on the homepage introduces prediction with a fixed dataset. It retains its shared links and a simpler purpose than the full regression lesson. The remaining 55 lesson sketches are for a later review.
