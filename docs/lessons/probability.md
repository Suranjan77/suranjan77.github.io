# Probability

Make the denominator, source of randomness and unit of observation visible. Use a common seed when comparing settings. Label expected counts separately from observed counts.

[All 46 designs](../PLAN.md#lesson-inventory) · [Shared build and review rules](../PLAN.md#how-to-use-a-topic-plan)

**Engineering review.** The four notebook experiments below were checked in Chromium at 390 × 844 and 1366 × 768. The 20 example links opened at distinct states, including direct embeds. Browser checks exercised keyboard ranges, reset and extreme states including the CDF jump, Cauchy overflow, zero model mass and near-invisible density threads. Entry screenshots and selected comparison and extreme states are stored locally in `_temp/geometry-browser/`. Physical touch devices, assistive technology and independent learner sessions remain pending.

## `distributions-and-sampling`

**Distributions and sampling**

**Study question.** How does a uniform random draw become a sample from a chosen density? A histogram alone hides the journey of one draw.

**First view and interaction.** Place a movable horizontal thread at u = 0.75 on a cumulative curve. Follow it to the curve and down to x. Let the visitor stretch a band of u values and see the resulting interval under the density. Switch between uniform, triangular and two separated intervals with the same draws. Add seeded batches only on request.

**Mathematical contract.** Use the generalised inverse `inf{x : F(x) ≥ u}` for 0 < u < 1. For F(x) = x² on [0,1], u = 0.25 gives x = 0.5. Plot bin mass divided by width for density. Distinguish sample variation from the exact shaded probability. Connect the same operation to token sampling.

**Visual test.** Slide a fixed quarter of the uniform axis from [0, ¼] to [¾, 1] on the triangular example. Align the two shaded footprints with their endpoints on the CDF. The same mass fills half the x axis at the left and only about 0.134 at the right. Use limiting endpoints for bands. At a gap, leave the missing density visibly empty even when a band spans it.

**First build.** Start with SVG curves derived from closed-form CDFs. For the gap example use equal mixtures on [0,1] and [2,3]. Use the same uniform stream for the selected point and bins. Add Canvas marks for large batches only if needed.

**Design decision from Bayes.** Treat a gap as a break in the mapping. In the two-interval mixture, park the thread at 0.5 and step just above. Its foot jumps from 1 across the gap to just above 2. Split the density shading at the gap. A continuous sweep of the foot through the gap would invent impossible samples. Leave the old foot as a hollow tick until the next edit.

**Small screens and input.** Place “Slide this probability band” by the active control. Keep the mapped interval under the band with shared x ticks. Stack the two aligned x axes. A percentile input moves the thread. Announce u, x and interval mass.

**Verification and fresh case.** Check mass sums to one and a CDF plateau skips its gap. With F(x) = x², ask where the upper half of draws go. They land above √0.5, despite that interval occupying less than half the width.

**Implementation sketch.** Compared a histogram-only sample view with a CDF thread and density stacked on the same x ticks. Keep the gap blank in both density and batch bins. The connecting horizontal plateau is useful, but a foot animated through the gap would imply forbidden draws. Keep a hollow previous foot through the next comparison.

**Model and implementation review.** The generalised inverse maps u = 0.5 to x = 1 and u = 0.501 to x = 2.002 on the two-interval law. A fresh band [0.4,0.65] maps to [0.8,2.3] and still has mass 0.25. Seeded bins include no samples from the gap. The underlying laws have zero density beyond their support. Independent learner evidence is pending.

## `bayes-rule`

**Bayes' rule** · Related maths · [Distributions and sampling](probability.md#distributions-and-sampling)

### Pilot bayes

**Study question.** Why can a test that detects 90% of affected cases leave only a 15% chance of the condition after a positive? Someone reading a classifier evaluation may confuse sensitivity with precision. Assume familiarity with percentages and fractions. The same nine true positives belong to two different reference groups. Let the reader switch which group surrounds those nine.

#### Review of the first prototype · 13 December 2026

**Original decision.** Keep the worked example, patterned marks, exact table, adjustable prevalence, pin, reset and shareable states. The model computes the right result. The composition gives the largest space to the population after it has stopped explaining the result.

- At entry the fraction reads 9/58.5. The missing 49.5 appears after filtering or in the working. The earlier brief already required both contributions on entry. This is an implementation miss.
- At 1366 × 768, “Keep positives” leaves 941.5 of 1,000 slots faint. A separate strip shows the mix. The percentage stays fixed, the invitation still asks for the filter and the reader must match the two views by pattern. The old plan prescribed fixed slots without testing whether they help explain the sum.
- At 390 × 844 with the 1% mix pinned and prevalence at 10%, both strips fit, but the population starts below the viewport. The old mobile ordering separated the source counts from their effect. A repeat compounds the problem by fitting just 58.5 tested observations into 1,000 slots.
- The old review prompt supplied the false positives and total. That could reward someone who could repeat the arithmetic without knowing which group to count.

#### Revised prototype · change the frame around the same nine

**First build.** Draw two horizontal paper strips with a shared origin and one common count scale. Each has a labelled positive portion at the left and a pale negative remainder. Bring the positive portions together end to end immediately below, using fine construction lines from their cut edges. A bracket spans all positives. Use matching hatch and text at both ends of each connection. The nine affected positives are the hinge of the drawing. Keep them fixed when switching reference groups.

| Source for 1,000 synthetic observations | Positive portion | Negative remainder |
| --- | --- | --- |
| 10 affected | 10 × 90% = 9 | 1 |
| 990 unaffected | 990 × 5% = 49.5 | 940.5 |

**Scale matters.** At phone width nine units on a scale of 1,000 take only a few pixels. Keep the population overview compact. Magnify the cut pieces together on a labelled detail scale so 49.5 takes 5.5 times the length of 9. Draw the one missed case on this same detail scale when comparing against all ten affected. Use external labels for thin pieces. Never enlarge one class independently, impose a minimum data width or ask someone to count tiny cells. If a detail must rescale between examples, label its total and preserve the numeric comparison.

**First view and interaction.** Start with “Among positives” selected. Show the two multiplications, joined pieces and `9 / (9 + 49.5) = 9 / 58.5 ≈ 15.38%` together. Read the picture in one sentence, “Even 5% of 990 contributes more positives than 90% of 10.” Place “Compare the same 9 cases” beside a labelled two-position control. Generate the wording from the current counts and their ordering. No introductory overlay.

**First action.** Switch to “Among affected”. The bracket now spans the nine detected cases and one missed case, `9 / (9 + 1) = 90%`. Set the detail scale from the larger of the two totals before switching. Keep the nine in place and change the adjoining piece, label and question together. Switch back to see the 49.5 false positives rejoin. Make the distinction readable in still frames and with reduced motion. The toggle changes the question being asked. It never reruns the test.

**Explore.** Put prevalence beside the source counts. Offer precise keyboard and touch access near zero. Keep sensitivity and false-positive rate fixed and visible. Moving to 10% makes the affected group ten times larger, while the unaffected group shrinks from 990 to 900. Trace `90 / (90 + 45) = 2/3` against the pinned original. Sensitivity stays at 90%. Pin the inputs and counts as well as the percentage. Compare like questions, identify any changed rates and allow unpin and reset. Label equal-width share bars as proportions if used.

**Small screens and input.** On a laptop put the joined detail beside its source cuts and attach the fraction directly to the bracket. On a phone stack compact source lines, bracket, fraction and controls. Keep this group together when pinning. Move full population texture, derivation, embed and advanced controls out of its way. Use native controls and a text equivalent of the selected comparison. Prototype against a two-way table that switches its highlighted row and column around the same cell. The drawing should make the exchanged piece easier to identify. If the table communicates that more clearly, revise the drawing before illustration. Keep the table with totals for precise inspection. Choose the renderer after testing both sketches.

#### Mathematical and review checks

**Mathematical contract.** Use expected counts throughout. A fractional count is an average over repetitions. For prevalence `p`, sensitivity `s` and false-positive rate `f` in [0, 1], the two positive contributions are `1000ps` and `1000(1−p)f`. Precision is `ps / (ps + (1−p)f)`. Sensitivity is the input `s`. When there are no affected cases the expected count ratio among affected is undefined even though the model has a sensitivity setting. When there are no positives, show an empty bracket and undefined precision. Avoid division by zero, stale percentages and rounded-away nonzero contributions.

**Limits.** At `s = f > 0` precision equals prevalence. At `f = 0` with true positives it is 100%. At `p = 0` and `f > 0` it is 0%. Test empty groups, all affected, all positive, and very small nonzero counts with both reference groups. At equal contributions use equal lengths and neutral wording.

**Optional repeat.** Keep advanced settings separate. In the repeat view state the assumption of independent outcomes given true class and unchanged rates beside the result. Trace `1,000 → 58.5 first positives → 8.1 + 2.475 = 10.575 double positives`. Label `P(affected | +,+) ≈ 76.60%`. Use the first positives as the new source, with an explicit scale change. Disable an impossible repeat and provide a return to one test.

**Visual test.** Before accepting the switch, cover both percentages. A reviewer should still see a single missed case leave and 49.5 false positives take its place. If only the bracket caption changes, the switch has failed.

**Visual acceptance.** Capture entry, reference switch, pinned change, empty group and repeat at 1366 × 768 and 390 × 844. Verify reflow at 320 CSS px and zoom. With the final percentage covered, trace the two sources, identify what joins the nine and reconstruct the denominator in either state. At default laptop and phone sizes the active control, exchanged piece and fraction must be readable together without scrolling. Verify the two contributions remain identifiable without colour or motion.

**Verification and fresh case.** In a facilitated review after exploration, ask “In another population 2% are affected. The test is unchanged. What would a positive mean there, and why?” Take a prediction before showing the result. If already explored, choose another unseen value. Reviewer key at 2% is `18 / (18 + 49) ≈ 26.87%`. Listen for an explanation of where the 49 came from and why 90% answers another question. Transfer to classifier precision by asking which predictions form its denominator. Keep this prompt outside the website.

**Engineering evidence, 13 December 2026.** Standalone Canvas prototype in the working tree. The model and browser checks reproduce 9/58.5 at entry, 90/135 in the fresh case, 100% with perfect specificity when the positive group is nonempty, and an undefined result when it is empty. The independent repeat gives 8.1/10.575. The static route passes its JavaScript budget. The Bayes browser tests cover keyboard, emulated touch at 320 CSS px, a real iframe, reduced motion, reset, pin and reload, and all six legacy entry links. The verifier captured all six links at 1366 × 768, 1920 × 1080 and 390 × 844 in `_temp/verify/bayes-<size>/`. A separate reflow check at 683 CSS px and 2× pixel density exposed the table and formula without page-wide overflow. Visual inspection led to moving the gathered strip beside the fraction and leaving untested repeat slots blank.

**Engineering evidence, 14 December 2026.** Revised standalone SVG strip-and-bracket prototype (`FrameDiagram.tsx`, `Explorer.tsx`, `experiment.ts`). Shows both source multiplications (`10 × 90% = 9` and `990 × 5% = 49.5`), fine construction lines, magnified joined detail strip on a shared `detailScale = max(positive, affected)`, denominator bracket, and `9 / (9 + 49.5) = 9 / 58.5 ≈ 15.38%` together on entry. Switching to “Among affected” keeps the `9` hinge fixed in position and pixel width while swapping `49.5` false positives for `1` missed affected case (`9 / 10 = 90%`). Verified in Vitest (`experiment.test.ts`, 13 tests covering limits, `s = f`, `f = 0`, `p = 0`, empty groups, repeat, small nonzero formatting, equal-contribution wording, and 2% fresh case `18/67`), Playwright (`e2e/bayes.spec.ts`: keyboard, narrow 320px touch embed, iframe, pin/reload, reset, repeat), static export + bundle budget (`195.6 KiB / 235 KiB`), and visual inspection of `1366 × 768` and `390 × 844` screenshots where the switch, exchanged piece, bracket, fraction, and prevalence slider all fit above the fold.

#### Design review of the SVG revision · 14 December 2026

**Keep the mechanism.** At 1366 × 768 and 390 × 844, both source products are present before any action. Switching reference groups preserves the nine and replaces 49.5 with one. With the percentage covered the denominator can be recovered from the two pieces and their labels. The 10% comparison gives 90/(90+45), the repeat explicitly names independence within each class, and a missing conditioning group is reported as undefined. The old grid problem is resolved.

**Revision implemented for review.** The active question follows the test and reference group. Small contributions have leader marks and both scale totals are in HTML. A pin places the old and current fractions together under prevalence. Use these cases to check the result.

- **Follow the missing case.** The single missed case occupies a narrow sliver on the affected view. Its value is in the legend, separated from the cut. Label it externally with a short leader to the cut edge. Retain the shared scale. At 0.1% prevalence with both test rates 0.1%, the expected 0.001 true positives occupy less than a pixel. Identify nonzero mass with a labelled locator, distinguish it from an empty group and leave the count scale intact.
- **Make the comparison readable at phone size.** At 390 × 844, scale annotations shrink to roughly 10–11 CSS pixels in height and the pinned 1% summary falls below the initial viewport after changing prevalence to 10%. Use a compact pair of aligned current and pinned fractions beside the control. Keep absolute counts distinct from equal-width proportions. Move the secondary scale text into reflowing labels. Check both reference groups after pinning, including a changed rate and a repeat.
- **Keep the question true to the active state.** The opening question about a low probability persists at 66.67% and after two positives at 76.6%. Use a neutral live question about the selected group when leaving the introductory case. Replace “hinge” in the legend with the observed role, such as “affected and positive”. In the repeat, name both the first-positive cohort and the second outcome. Confirm a reader can tell which test and which group the fraction describes without opening the working.

**Recheck.** Capture the visible viewport after the switch, after increasing prevalence with a pin, and after a repeat. Check the diagram against the exact table, including the zero case and a subpixel contribution. Keep the 2% case for independent review.

**Learning evidence pending.** No independent learner sessions have taken place. Discoverability, transfer reasoning and assistive-technology use still need direct observation.

## `lln-and-clt`

**Expectation, the LLN and the CLT** · Related maths · [Distributions and sampling](probability.md#distributions-and-sampling)

**Study question.** Why does one running average stabilise while repeated averages form a bell? Overlaying both on one axis confuses sample size with repetition count.

**First view and interaction.** Open on a skewed exponential sample. Select a row of observations to see its balance point. Extend every row by the same number of draws or add independent rows of the current size. Each row deposits just its mean on a separate axis. A switch standardises that axis. Keep the parent distribution visible.

**Mathematical contract.** Use IID exponential draws with rate 1, mean and variance 1. Show E[X̄] = 1, SD(X̄) = 1/√n and Z = √n(X̄−1). Separate the law of large numbers from the finite-variance central limit theorem. Include a Cauchy example with no population mean. Connect to uncertainty in minibatch estimates.

**Visual test.** Highlight one row and ring its single deposited mean. Add rows and watch that ring stay put. Extend every row from 16 to 64 with its original prefix intact and show the theoretical one-SD span halve on the same raw axis. Keep a short trail of the selected row’s means beside it. A single trail can move away from 1 even as the ensemble narrows.

**First build.** Generate a repeatable matrix of observations indexed by replicate and draw. Begin with 64 rows of 16 draws. Cache row prefix sums. Freeze histogram bounds across matched comparisons and count overflow explicitly.

**Design decision from Self-attention.** Use two independent edits with a shared record of draws. Mark which entries were added and leave all retained observations in place. A row-count edit may change the histogram height scale, so compare relative frequencies in fixed bins with a common theoretical width marker. Keep raw and standardised units visibly distinct on replay.

**Small screens and input.** Place “Add draws to each row” by the active control. Keep one row linked to one mean and label both sample size and row count. Pin the selected row and replace tiny observations with a numeric list. For Cauchy draws remove the theoretical mean, SD and standardisation controls. Use a separate ‘Add rows’ button.

**Verification and fresh case.** At n = 16 the theoretical standard deviation is 0.25. Check seeded summaries against direct sums. Ask what happens if the same 1,024 draws are regrouped as 16 rows of 64. The grand mean is unchanged, theoretical row-mean SD halves and the histogram has fewer observations.

**Implementation sketch.** Compared a running-average plot with linked rows and a histogram on a separate axis. The histogram is about repetitions. Keep the selected sequence and its one mean visible at both widths. Preserve fixed bin units and a theoretical spread ruler when comparing row counts.

**Model and implementation review.** A direct prefix sum recovers the seeded row mean. Regrouping the same 1,024 draws as 64×16 and 16×64 preserves the grand mean. The theoretical one-SD bracket halves as n increases from 16 to 64. Overflow counts remain in the denominator. The standardised plot can be compared with the normal limit, and the Cauchy comparison removes population spread and standardisation. Independent learner evidence is pending.

## `entropy-cross-entropy-kl`

**Entropy, cross-entropy and KL** · Related maths · [Distributions and sampling](probability.md#distributions-and-sampling)

**Study question.** How many extra bits does a wrong prediction cost? A pair of probability bars hides how frequently each surprise is paid.

**First view and interaction.** Give each possible symbol a strip of width p and height −log₂ q. Edit the model distribution on a separate ruler with linked dividers that preserve total mass. Lay the true-model rectangles behind them. Select a symbol to read its expected cost. Reveal the difference of total areas after the comparison.

**Mathematical contract.** Compute H(p,q) = H(p) + D_KL(p‖q) in bits per symbol. Individual differences may be negative. Zero true mass contributes zero. Positive p with zero q produces infinite cross-entropy. Keep any rendering cap separate from the arithmetic. Link to next-token loss and the conversion to nats.

**Visual test.** Mark the areas gained and saved against the matched model with opposite hatch directions. For p = (½,½), move q from equal shares to (¾,¼). Slide the saved patch over the extra cost at the same scale. The uncovered area is about 0.208 bits per symbol. Keep widths fixed while editing q so moving the prediction cannot silently change who pays.

**First build.** Start with three classes, p = (0.5,0.25,0.25) and q uniform. Use SVG rectangles with common bits-per-symbol height units. Moving a divider trades mass only between its neighbours. Keep the data distribution locked unless specifically editing p.

**Design decision from SVD.** Keep a signed difference layer separate from the total cost. The same overall KL can hide very different losses on rare symbols. Select a thin strip by name and magnify its width with a labelled ratio outside the area sum. At q = 0 with positive p, replace the finite top edge with an open continuation and label infinity.

**Small screens and input.** Place “Move this model divider” by the active control. Keep the affected pair of cost rectangles together on the original width scale. Stack labelled strips over a numeric probability editor. Provide a ‘Match p’ action and retain the original q for comparison.

**Verification and fresh case.** With p = (½,½), q = (¾,¼), expect 1 bit entropy and about 1.208 bits cross-entropy. Reverse the arguments and ask why the cost changes. The weighting distribution changes too.

**Implementation sketch.** Compared two probability bars with probability-weighted cost areas. The area preserves the frequency of payment. Thin changes can disappear at phone scale, so keep a named per-symbol term and distinguish saved from gained areas by opposing hatch directions.

**Model and implementation review.** The two-class cost is 1.208 bits after rounding and the saving and gain sum to KL. Moving the left divider from 100/300 to 125/300 in the three-class comparison reduces A’s cost, increases B’s, and leaves C’s unchanged. The optional area overlay reshapes the signed totals to a common height. Positive data mass at zero model probability is shown as an open continuation and reported as infinite. Independent learner evidence is pending.

## `maximum-likelihood`

**Maximum likelihood** · Related maths · [Bayes' rule](probability.md#bayes-rule), [Entropy, cross-entropy and KL](probability.md#entropy-cross-entropy-kl)

**Study question.** Which parameters best explain fixed data? Dragging only a fitted curve obscures why one poorly explained observation can matter so much.

**First view and interaction.** Start with three observations at −1, 0 and 1. Slide a Gaussian along the number line and stretch its width. Each observation has a vertical thread to its density and a linked log-density contribution. Select one to inspect the sum. Pin the fit before adding an outlier.

**Mathematical contract.** Use independent Gaussian observations with σ > 0. Sum `−log σ − log(2π)/2 − (x−μ)²/(2σ²)` in natural units. Compare with the sample mean and variance using divisor n. Density can exceed one. Identical observations give no finite positive-width maximiser. Connect to regression under Gaussian noise.

**Visual test.** Pin μ = 0 and σ = 1. Widen to σ = 2 with the original three points, then repeat with a fourth at 5. Align each change in log density about zero and join the signed lengths. The distant point now gains enough to outweigh three losses. Keep its contribution visible even when its density thread is shorter than one pixel.

**First build.** Cache count, mean and sum of squared deviations. Begin with the single-observation log terms, then add the analytic optimum overlay. Show the likelihood surface only as an optional check for readers studying optimisation.

**Design decision from Vectors.** Give each observation two aligned log contributions, pinned and current. When adding an outlier, evaluate both parameter settings on the expanded data before showing a difference. A sum over three observations beside one over four confounds fit with sample size. Mark the extra observation and allow removing it without losing the reference parameters.

**Small screens and input.** Place “Widen the curve” by the active control. Keep the selected observation’s signed change beside the total change. Use two labelled sliders above the contribution list. Replace the optional parameter surface with a slice through the current μ or σ.

**Verification and fresh case.** Expect μ = 0 and σ² = 2/3 initially. Check that moving either parameter away reduces the optimum value. Ask what happens after duplicating every observation. The optimum is unchanged and the log likelihood doubles.

**Implementation sketch.** Compared the density curve alone with paired log-density contributions. Keep the observation identities visible on both. A distant observation can have an invisible density thread at either width, so the same observation keeps a full signed log-change slot below. Evaluate both pinned and live curves on the same observation list after adding or deleting a point.

**Model and implementation review.** With the same three observations a width of two loses likelihood to the unit-width reference. Adding the same distant observation to both models reverses the comparison. Duplicating every point doubles log likelihood and leaves the optimum unchanged. A numeric table preserves each aligned contribution, including density threads too small to see. Independent learner evidence is pending.
