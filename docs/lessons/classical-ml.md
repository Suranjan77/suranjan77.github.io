# Classical machine learning

Keep data identity stable across fits. Distinguish training rows, evaluation rows and unseen queries by shape. Expose the fitted rule, its errors and the consequence of changing one assumption.

[All 46 designs](../PLAN.md#lesson-inventory) · [Shared build and review rules](../PLAN.md#how-to-use-a-topic-plan)

## `regression`

**Linear and logistic regression** · Related maths · [Norms and projections](linear-algebra.md#norms-and-projections), [Partial derivatives and gradients](calculus.md#gradients)

**Study question.** Why does a line through labelled points behave differently from a probability model? Two unrelated fit screens make it hard to compare losses.

**First view and interaction.** Start with binary observations on a horizontal scale. Stretch a line by its intercept and tilt. Toggle the same linear predictor through a sigmoid. Select a row to expand its contribution to a strip of total loss. Add a confident mistake and compare fitted parameters with a pinned manual fit.

**Mathematical contract.** Show z = wx+b, squared error for a linear prediction and stable binary log loss `softplus(z)−yz` for the sigmoid model. Separate probability from a decision threshold. Label any regularisation. With separable data show why an unregularised finite logistic optimum may be absent.

**Visual test.** Pin a positive row at z = 0 and pull its score to −4. Keep the same row attached to the raw line and sigmoid. Show the probability assigned to its true label shrinking from ½ to about 0.018 while its log cost grows from 0.69 to 4.02. Sweep the decision threshold across the probability. Only the class stamp changes. Keep squared error and log loss on separately labelled scales.

**First build.** Use a small fixed set of labelled points with at least one overlap. Compute the linear optimum analytically for varying x. Use an explicitly bounded iterative fit for logistic mode, exposing convergence status. Keep input editing separate from refitting.

**Design decision from Self-attention.** Choose a row and draw its raw score on a continuous ruler through the sigmoid. A separate decision gate crosses the probability tick. Moving that gate changes the prediction stamp without moving the loss mark. Editing a coefficient moves every affected score. Make refitting explicit so the gate experiment cannot accidentally train a new model.

**Small screens and input.** Place “Tilt the predictor” by the active control. Pin one labelled row with its score, assigned probability and cost during the edit. Offer slope and intercept inputs, a row picker and a fit button. Keep the active observation beside its numerical loss.

**Verification and fresh case.** At z = 0 the predicted probability is ½ and loss is ln 2. Moving only the threshold leaves log loss unchanged. For a negative row at z = 3, ask whether raising the threshold to 0.99 removes the penalty. The decision changes from positive to negative, but the loss stays near 3.05.

**Prototype review, 14 December 2026.** Compare separate least-squares and logistic panes with the shared predictor and two rulers. The shared predictor isolates the effect of the decision gate without changing any score. At phone width the gate originally sat below other controls. It now sits with the probability tick. Route state preserves the pin and both coefficients. The model checks the 0 and −4 positive-row scores, the negative-row cost at a 0.99 gate, and both fits.

## `bias-variance-overfitting`

**Overfitting and the bias–variance trade-off** · Related maths · [Linear and logistic regression](classical-ml.md#regression), [Expectation, the LLN and the CLT](probability.md#lln-and-clt)

**Study question.** Why can a lower training error accompany worse predictions? One lucky split gives no view of sampling variability.

**First view and interaction.** Print multiple fits to independent noisy draws of the same hidden curve on translucent sheets. Slide a vertical probe through the stack. See predictions land on a single ruler, with their mean and the known target marked. Change polynomial degree with all draws held fixed.

**Mathematical contract.** Use a bounded interval, a known sine target and independent zero-mean noise of variance σ². Use stable least squares and a degree below the sample count. At the probe decompose mean squared prediction error against fresh noisy labels into squared bias, variance and σ². Mark finite-ensemble estimates and keep evaluation data separate.

**Visual test.** At one probe join the true curve to the mean prediction with one segment and fan out from the mean to individual fits. Square each length before averaging the spread. With predictions 1 and 3 around target 2, the first segment disappears while the fan remains. Show label noise as a separate fixed reference. Compare degree changes against the same training rows, including their training error.

**First build.** Generate repeated training sets on [−1,1] with fixed sample count, grouped seed and independent evaluation noise. Solve polynomial least squares using QR or an equivalent stable method. Show the mean fit before offering individual draws.

**Design decision from Vectors.** Retain matched fits by replicate ID between degrees. Select one prediction in the fan to connect its two positions on the same ruler. Keep the ensemble mean and target fixed in meaning even when a fit leaves the plot. Use an edge indicator with its true value and include that replicate in the error calculation.

**Small screens and input.** Place “Change the degree” by the active control. Keep the mean, true value and spread on one ruler with the selected degree. Swap the stack for a prediction strip on phones. Offer a sample selector, degree input and resample action. Keep the target tick visible and its full curve optional.

**Verification and fresh case.** For equally weighted predictions 1 and 3 against target 2, bias is zero and population variance one. Ask what more repeats change. They improve the estimate of variability without reducing the variability of a single fit.

**Prototype review, 14 December 2026.** Compare a stack of sampled curves with a prediction strip at one x. The strip keeps mean, target and matched per-fit deviations together. The opening strip crowded predictions onto a narrow section of the axis, so the first view uses a narrower fixed ruler. Exact values remain in the fit picker and overflow arrows preserve the contribution of predictions beyond the ruler. Curves are optional. The model checks exact QR recovery, decreasing training error and the two-fit decomposition.

## `k-nearest-neighbours`

**k-nearest neighbours** · Related maths · [Norms and projections](linear-algebra.md#norms-and-projections)

**Study question.** Which observations actually decide a prediction? A coloured decision map hides the membership change at the kth neighbour.

**First view and interaction.** Drag a query through two interleaved groups. Distances unwind onto a sorted measuring tape with a movable cut after k entries. Selecting a tick connects it to the observation. Change k or rescale one feature while pinning the query. Reveal the decision regions only on request.

**Mathematical contract.** Start with unweighted Euclidean voting. Order equal distances by stable row ID and resolve tied vote counts using the nearest tied class. Display both conventions. Treat the fraction as a local vote share. Limit k to available rows. Connect feature units to retrieval quality.

**Visual test.** At k = 3 arrange two permanent neighbours A and B and two contenders of opposite classes. Drag across the contenders’ perpendicular bisector. Keep their IDs attached as the third and fourth tape ticks trade places. Transfer just the exchanged vote into the tally. On the bisector show the tie decision even though the distance circle touches both.

**First build.** Use 12 points with editable coordinates and stable IDs. Recompute the sorted list on each move. Draw the exact kth distance circle in metric coordinates. In original units a rescaled metric may appear elliptical. Cache the optional sampled background separately.

**Design decision from Bayes.** Show who enters and who leaves using two adjacent slots at the cut. If several distances tie, expand just that group into an ordered list, anchored to one distance tick. Moving k through a tie changes membership without moving the radius. Colouring a disk alone would incorrectly count everyone on the boundary.

**Small screens and input.** Place “Move the query” by the active control. Keep the two ticks straddling the cut and the votes beside the crosshair. Use a movable crosshair with arrow keys, k stepper and a labelled neighbour list. A tap on a point reads distance and membership.

**Verification and fresh case.** With ordered labels A,B,B,A,A the result switches A → B → A at k = 1,3,5. Ask whether a distant added point can change k = 3 with the metric frozen. It cannot enter the selected set.

**Prototype review, 14 December 2026.** Compare a sampled decision map with the query ellipse and ranked boundary table. Use the ellipse and rank slots as the primary evidence. A closed ellipse alone wrongly includes an uncounted tied neighbour, so the counted and outside rows straddle a dashed table cut. Keyboard ranges move the query and a pointer can drag the same crosshair. Model tests check the equal-distance boundary, the one-vote switch and the distant-point case.

## `support-vector-machines`

**Support vector machines** · Related maths · [Norms and projections](linear-algebra.md#norms-and-projections), [Linear and logistic regression](classical-ml.md#regression)

**Study question.** Why do only some examples determine the separator? A boundary alone conceals the limiting constraints.

**First view and interaction.** Stretch two parallel contact lines against opposing point sets. Rotate their shared normal and observe the available gap. Mark contact points and compare the manual gap with a solver fit. Move a distant point, then a touching point. Introduce an outlier and switch to soft margins.

**Mathematical contract.** For labels ±1 show `yᵢ(w·xᵢ+b)` and hinge loss max(0,1−margin). In hard mode minimise ½‖w‖² subject to every signed margin being at least one and flag infeasibility. In soft mode fit ½‖w‖² + CΣloss with C > 0. The canonical gutter width is 2/‖w‖ for nonzero w. Distinguish slack from misclassification. Use solver coefficients to identify support vectors and expose tolerance.

**Visual test.** Use the four corners (±2,±1) labelled by the sign of x and an extra positive at (4,0). Drag the extra point to (3,0), then to (1,0). In hard-margin mode the right contact stays at 2 until the point passes it, then follows the point. Keep the old contact as a tick. Switch to soft mode and distinguish geometric contact from a nonzero solver coefficient.

**First build.** Start with two small separable point sets and explicit supporting lines. Implement a checked two-dimensional linear solver before any kernel extension. A manual separator should carry a ‘candidate’ label until the optimum is independently verified.

**Design decision from Gradients.** Use a one-dimensional projection beside the candidate normal. The gap is between the nearest opposing projections. Rotate through the first overlap and show the signed gap passing zero. Only draw a feasible hard separator when that direction permits one. Keep the solver’s independently optimised direction available so one failed orientation cannot imply global infeasibility.

**Small screens and input.** Place “Pull this point inward” by the active control. Keep the old and new contact ticks on a common normal. Provide angle and offset inputs plus a point selector. Display one constraint numerically. Keep solver comparison available without dragging.

**Verification and fresh case.** For two classes on x = ±2, the centred hard-margin gap is 4. Test coincident opposite labels in soft mode. Ask whether margin 0.6 means an error. The class is correct but incurs slack 0.4.

**Prototype review, 14 December 2026.** Compare watching a trained line move with inspecting the projected contacts. The projection explains why moving E from 4 to 3 does nothing. A separate tick keeps the pinned contact readable on a phone. The analytic hard fit is scoped to these class hulls, and the soft fit lists nonzero coefficients. Model tests check the unchanged contact, inward contact, failed orientation, slack 0.4 and coincident opposite labels.

## `decision-trees`

**Decision trees** · Related maths · [Entropy, cross-entropy and KL](probability.md#entropy-cross-entropy-kl)

**Study question.** How does a sequence of one-dimensional questions carve up two-dimensional space? A finished tree hides the examples behind each choice.

**First view and interaction.** Place an adjustable cut across a labelled rectangle. Its two sides deposit counts into paired trays. Lock the cut and select just one child for the next split. Highlight the corresponding branch when tracing a new query. Allow undo, a suggested greedy cut and pruning.

**Mathematical contract.** Compare parent Gini `1−Σp²` with the child impurities weighted by sample counts. Search midpoints between distinct sorted feature values. Disallow empty leaves, define ≤ as left, and use deterministic ties. Display training and held-out errors separately.

**Visual test.** Give the trays widths proportional to their counts and heights equal to their impurity. Start with three A and one B. Peel off one A. The remaining tray has height 4/9 but covers only ¾ of the width. Overlay its area on the parent’s 3/8 to expose the small gain of 1/24. In a child, reset the full width to that node and retain its boundary.

**First build.** Use a dozen points, two features and depth capped at three for the drawing. Store node membership by row ID. Recompute candidate scores only within the selected node. On undo restore the previous tree and the highlighted query path.

**Design decision from Bayes.** Leave a small outline of the parent rectangle when focussing a child. Preserve row IDs across the spatial cut and the impurity trays. On the next split, use the child count as the local denominator. Show its fraction of the whole tree separately. Check a small pure leaf whose disappearance barely affects total error.

**Small screens and input.** Place “Slide the cut” by the active control. Keep both child areas inside a single parent outline. Use an axis switch and candidate-step buttons. Replace the branching diagram with a tappable path of inequalities and the current leaf counts.

**Verification and fresh case.** Splitting two A and two B into pure halves gains 0.5. Ask why a perfectly balanced XOR data set frustrates a greedy positive-gain rule. Every first axis split can have zero gain even though a second split solves it.

**Prototype review, 14 December 2026.** Compare a branching diagram with a focused spatial cut and two weighted trays. The focused version keeps the source rows and local denominator visible. A narrow pure tray can have zero height, so its width, fraction and row IDs remain visible. The routed query is available as inequalities and the URL retains the committed tree. Model tests check the 1/24 gain and a zero-gain XOR root followed by a positive child gain.

## `random-forests`

**Random forests** · Related maths · [Decision trees](classical-ml.md#decision-trees), [Overfitting and the bias–variance trade-off](classical-ml.md#bias-variance-overfitting)

**Study question.** When do extra trees stop helping? Counting trees hides whether they repeat the same mistakes.

**First view and interaction.** Start with a single test point and a wall of small vote slips. Fan one open to see its sampled row IDs, duplicates and candidate features at a selected split. Grow a seeded forest and watch vote share change. Compare with a stack of identical copies of one tree.

**Mathematical contract.** Bootstrap n rows with replacement for each tree. Sample candidate features at each split. Fix tree settings, aggregate hard class votes with explicit ties and retain earlier trees when increasing the count. For a training row compute out-of-bag performance only from trees omitting it. Display ‘no votes’ when none qualify.

**Visual test.** Keep a small fixed strip of labelled held-out rows beside the selected point. Stamp each tree’s errors in its own aligned row. Clone one mistaken tree and look for the same vertical stack of errors. Then add independently bootstrapped trees and inspect where votes differ. A changing vote on one point cannot establish lower generalisation error. Keep out-of-bag eligibility separate.

**First build.** Start with one shallow tree and a fixed random stream per tree index. Cache sampled IDs, split features and predictions. Put the selected tree in the foreground. Aggregate the rest into a vote distribution to keep the cost bounded.

**Design decision from Bayes.** Switch a selected training row between all trees and eligible out-of-bag voters. Slide ineligible slips out of the denominator with their IDs intact. A row drawn twice still disqualifies only one tree. Show the remaining count before the vote share and an empty tally if every tree included that row.

**Small screens and input.** Place “Copy this tree” by the active control. Keep one repeated error column beside the count. Offer an independent tree next. Show a tally, an indexable slip and a row inclusion list. Offer deterministic add-one and add-ten controls, plus a seed reset.

**Verification and fresh case.** For draw [1,1,3,4] from four IDs only 2 is out of bag. Three trees vote A, B, B. Only the first omitted the selected training row. Ask for the out-of-bag prediction. It is A despite the full vote for B.

**Prototype review, 14 December 2026.** Compare a decision field with aligned vote slips and held-out error stamps. The slip wall shows the repeated error vertically, while the eligibility tally shows precisely which trees contributed. On a phone, the detailed slip page shows up to six rows and the aggregate retains all votes. The fixed three-slip case isolates out-of-bag counting. Model tests check bag replay, copies, duplicates, no eligible voters and the differing full and out-of-bag winners.

### Prototype review evidence

The responsive experiments use HTML controls and SVG figures or tables. The model checks are under the corresponding topic folders. Chromium checked all 25 direct example URLs at 390 × 844 and 1366 × 768 with reduced motion. Each topic also had a boundary interaction and reset check after bare embedded entry. Entry and edited-state screenshots were inspected at both sizes. The kNN query and SVM point were dragged at both sizes, and keyboard ranges reached both extremes in kNN. At 360 and 683 CSS pixels, Enter opened both explanation panels and the page stayed within the viewport. Local captures are in `_temp/method-review/`. Engineering review does not supply independent learner evidence. Learner sessions, physical touch devices and assistive technology review are pending.
