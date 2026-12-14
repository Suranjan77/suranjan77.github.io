# Diffusion

Use two linked examples. A small original line drawing makes corruption recognisable. An analytic Gaussian mixture makes conditional expectations and sampling checkable. Never imply that the mixture denoiser learned the drawing. Label the noise convention in every view.

[All 46 designs](../PLAN.md#lesson-inventory) · [Shared build and review rules](../PLAN.md#how-to-use-a-topic-plan)

**Prototype evidence, 14 December 2026.** The five experiments preserve 23 legacy example indices. The focused deep-learning and diffusion model tests and two curriculum contracts passed together (159 tests). In Chromium at 390 × 844, worked cases checked exact signal/noise cancellation, chain replay and a frozen pin, the posterior midpoint at two noise scales, independent reverse draws, the zero-variance last reverse transition, score extrapolation and coincident tips, and the weighted-noise optimum with held batch membership. The observation drag passed at 390 × 844 and 1366 × 768, with a tap check at 390 × 844. Independent learner observations, physical-device touch and screen-reader review are pending.

The Chromium layout audit opened every legacy example directly at 390 × 844 and 1366 × 768 with reduced motion. It checked distinct example states, key-driven control changes, URL reload, reset, working disclosure, embed entry and horizontal fit at 200% zoom. Entry, comparison and greyscale failure-case captures are in `_temp/network-notebooks/`. The greyscale captures cover the final reading so the input, operation and consequence can be inspected from the marks.

## `forward-noising`

**Forward noising** · Related maths · [Expectation, the LLN and the CLT](probability.md#lln-and-clt)

**Study question.** What remains of an image at a specific noise level? A fade to random pixels obscures the changing signal and noise amplitudes.

**First view and interaction.** Slide a tracing sheet across a clean drawing and its corrupted counterpart. Pick a pixel to split its value into a scaled clean mark and a signed noise mark. Scrub time with a fixed noise field, change schedule, then resample. Offer a separate forward chain using fresh innovations at each transition.

**Mathematical contract.** With αₜ = 1−βₜ and cumulative product Aₜ, compute xₜ = √Aₜ x₀ + √(1−Aₜ) ε. Fixed ε across levels couples marginal samples for comparison. It does not produce a typical Markov trajectory. Show Aₜ/(1−Aₜ) as the unit-variance signal-to-noise ratio. Clip only for display.

**Visual test.** Start on a pixel with x₀ = 1 and a fixed illustrative ε = −1. Scrub through A = ½. The two signed lengths exactly cancel and then exchange dominance. Keep their shared zero aligned with the unclipped pixel reading. A grey pixel alone cannot tell cancellation from absence of signal. Mark the constructed noise separately from random draws.

**First build.** Use a 48×48 drawing and a floating-point buffer per noise field. Normalise clean pixel intensities to [−1,1]. Precompute schedule products and a deterministic pixel array. Show the selected clean, noise and noisy values before converting them to display intensities.

**Design decision from Vectors.** Pin one pixel and keep the noise sample ID beside it. A time edit rescales the same two terms. A resample changes the noise term at fixed coefficients. Transfer the unchanged clean coefficient to the pinned comparison. Distinguish a clipped white pixel from a true zero with a signed reading before display conversion.

**Small screens and input.** Place “Scrub the noise level” by the active control. Keep the two signed terms and their sum beneath the same pixel. Use a before/after toggle, time input and pixel coordinates. Keep the value breakdown beneath the selected patch.

**Verification and fresh case.** A = 1 gives the original. At A = 0.25, x₀ = 1 and ε = 0 give 0.5. Ask why reversing a fixed-noise scrub can restore the drawing. The interface retains the original and noise.

**Prototype design review.** A fade alone cannot distinguish cancellation from absent signal. Use the same selected pixel with a shared-zero strip for signal, noise and unclipped sum immediately beneath the image. When the result is covered, +√½ and −√½ still meet the same zero with equal lengths. Phone controls include coordinate fields and a tap on the image, with an independently frozen comparison seed and time. The marginal mode keeps one Gaussian field. The Markov mode lets the same drawing advance through 20 knots with new Gaussian innovations, and the strip shows its last transition. Switching off the constructed centre value at a fixed seed leaves other field values unchanged.

## `score-and-denoising`

**Score and denoising** · Related maths · [Forward noising](diffusion.md#forward-noising), [Partial derivatives and gradients](calculus.md#gradients)

**Study question.** Does a denoiser return the original point, a mode or an average? A field of arrows cannot show which clean values explain one observation.

**First view and interaction.** Open with a noisy point between two possible clean locations. Drag it and watch posterior mass redistribute between the locations. A balance marker shows the conditional mean. Draw a tangent on the log density at the same observation and connect its slope to the displacement.

**Mathematical contract.** Use additive noise y = x+σε with σ > 0. Compute responsibilities from prior weights times Gaussian likelihoods using log-sum-exp. Verify `E[x|y] = y + σ²∂ᵧ log p(y)`. Distinguish this convention from a scaled signal. A mean can sit between modes.

**Visual test.** Use equally likely clean points ±1. Pin y at zero, then move slightly right with σ = 0.6. The right support acquires more posterior weight. Carry the balance point back to the y ruler and span the gap from y with σ² times the log-density slope. At zero show the empty space beneath the balanced mean and the rising density on both sides. A stationary point need not be a clean sample.

**First build.** Use two log weights and normalise by subtracting their maximum. Start at y = 0.3, σ = 0.6. Compute the score analytically and compare against a finite difference of log density. Use the same y coordinate for the tangent and the posterior marker.

**Design decision from Bayes.** Treat each clean point as a possible source of the observation. Display the two prior-weighted likelihoods before normalisation and transfer the resulting shares to a balance beam. At extreme y report log weights to avoid showing an impossible source merely because its probability is visually negligible. The mean marker may sit over an empty location.

**Small screens and input.** Place “Move the noisy point” by the active control. Keep both supports, the balance point and observation on the same axis. Provide y and σ inputs, two accessible posterior percentages and a signed score readout. Toggle density and log density without moving y.

**Verification and fresh case.** For equally weighted clean points ±1 at y = 0 the score and mean are zero. Keep y at zero and change σ from 0.6 to 2. Ask whether the score or the type of stationary point changes. Symmetry keeps the score zero while the midpoint changes from a minimum to a maximum.

**Prototype design review.** A field of arrows hides which discrete sources contribute to the average. Put sources and posterior shares above the observation and mean ruler, then register the same x coordinate with the density tangent below. With the answer covered, equal source bars balance over an empty midpoint while the density shows local curvature. At phone width a tiny posterior share can disappear below the plot resolution. The percentage labels and finite log weights identify it without inflating its bar.

## `reverse-sampling`

**Reverse sampling** · Related maths · [Score and denoising](diffusion.md#score-and-denoising)

**Study question.** How can the same noisy observation yield several plausible earlier states? A single deterministic rewind suggests a unique lost history.

**First view and interaction.** Choose one late point in a short one-dimensional diffusion chain. Fork it into several candidate predecessors. Keep a shared history until the fork. Select a branch, take another reverse step or replay the same seed. Separate the selected component mean, the mixture mean and the sampled predecessor.

**Mathematical contract.** Use an exact toy model with a discrete prior over clean points. For s = t−1 compute weights P(x₀|xₜ), sample a component and then sample q(xₛ|xₜ,x₀) by Gaussian conditioning. Its variance is βₜ(1−Aₛ)/(1−Aₜ). Show the two coefficients of the posterior mean. Explain how a learned reverse kernel differs.

**Visual test.** Pin xₜ = 0 under an equal symmetric prior. Separate the component lottery from the within-component displacement. Hold the chosen component fixed while changing only the Gaussian draw, then repeat the comparison for the transition from time 1 to 0. The second displacement disappears while either clean endpoint remains possible. Keep the overall mean at zero distinct from both component centres.

**First build.** Start with clean values ±1, eight transitions and 16 forks. For A₀ = 1 and positive noise increments, the conditional mean coefficients on x₀ and xₜ are √Aₛ βₜ/(1−Aₜ) and √αₜ(1−Aₛ)/(1−Aₜ). Index random draws by branch and time for deterministic replay.

**Design decision from Self-attention.** Give the component choice and Gaussian displacement separate replay controls. Hold the first draw fixed while moving the second and connect each predecessor to its component centre. At the final step remove only the displacement control. Changing the chosen component can still change the clean endpoint even when the conditional variance within each component vanishes.

**Small screens and input.** Place “Fork this point” by the active control. Keep the chosen component, its spread and one predecessor beside their shared start. Replace a dense branch tree with a selectable list of predecessor values and one highlighted path. Label time indices explicitly.

**Verification and fresh case.** At s = 0 the within-component variance is zero, though component choice can remain uncertain. Check empirical predecessor moments against the mixture. Ask why repeatedly taking means changes diversity. It removes conditional randomness.

**Prototype design review.** A dense tree obscures which part of the transition is stochastic. Use an observation, component-centre and predecessor row, with a selectable branch and an independent Gaussian replay. With the reading covered, re-running offsets holds the first segment in place and changes only the second segment. At t = 1 the offset controls disappear and both endpoint choices are still visible. The mean uses a triangle distinct from the component squares. Taking a step moves the selected sample to the new origin of the diagram.

## `guidance`

**Classifier-free guidance** · Related maths · [Reverse sampling](diffusion.md#reverse-sampling), [Bayes' rule](probability.md#bayes-rule)

**Study question.** How does guidance trade coverage for condition preference? A gallery can conceal whether the condition, seed or sampler changed.

**First view and interaction.** Choose one class in a labelled two-cluster mixture. At a movable noisy point draw unconditional and conditional score tips. Extend a straight guide through both tips. Slide the combined tip along it. Compare batches with identical initial points, noise draws and step sizes. Inspect class mass and spread.

**Mathematical contract.** Use s = sᵤ + g(s꜀−sᵤ). Mark g = 0 as unconditional and g = 1 as conditional. Show that the alternative extra-strength convention uses w = g−1. Compute analytic mixture scores at the same time. Keep vector extrapolation distinct from any guarantee about final sample quality.

**Visual test.** Pin both score tips and copy the signed interval between them once beyond the conditional tip for g = 2. Mark the proposed sampler step separately with its time factor. Across the batch comparison connect the same initial draw in each run and show a fixed-bin tally. If the extrapolated tip moves while bin coverage stays unchanged, the picture must allow both facts.

**First build.** Use two conditional Gaussian densities at the same noise level with equal prior weight. Derive the unconditional score from posterior responsibilities. Implement a one-step vector comparison before a finite sampler. Document its integration rule and time grid.

**Design decision from Gradients.** Keep a signed ruler through the two score tips. When the conditional and unconditional scores coincide, collapse the interval to one labelled point. Preserve the guidance setting so separating the tips restores the extrapolation. If the combined tip leaves the visible region, extend the ruler with units before shortening any vector.

**Small screens and input.** Place “Extend past the conditional tip” by the active control. Retain the interval between both score tips while the combined tip moves. Provide g presets, a numeric field and a fixed-seed batch switch. Stack arrow arithmetic above a compact distribution summary.

**Verification and fresh case.** For scores −1 and 2, g = 2 yields 5. Test coincident scores at all scales. Ask whether stronger guidance must improve coverage. Compare against a pinned unguided batch and report only observed changes.

**Prototype design review.** A comparison of endpoint galleries conflates score arithmetic with its cumulative effect. Keep the signed score axis above paired endpoints for one batch and a fixed-bin count table. With values covered, the g = 2 tip extends past the conditional tip by one score interval. A coincident-tip state has a single labelled point and retains g. The ruler expands around extreme values and shows its bounds. The separate flow starts, integration steps and bin cutoffs stay fixed.

## `training-objective`

**The diffusion loss** · Related maths · [Reverse sampling](diffusion.md#reverse-sampling), [Backpropagation](deep-learning.md#backpropagation)

**Study question.** What target is a noise predictor fitted to? A finished loss curve hides how a clean sample becomes one training pair.

**First view and interaction.** Expose one reproducible draw containing x₀, time and noise. Assemble xₜ from its two terms. Show the sampled target and prediction together. Allow hiding the target for comparison. Draw the residual as the side of a square. Add a batch, index individual errors and inspect a shared parameter update.

**Mathematical contract.** Use the simplified unweighted mean squared noise loss and a labelled scalar predictor ε̂ = wxₜ at one time. Report derivative 2(ε̂−ε)xₜ for a single draw. Separate per-time means from overall sampling weights. A sampled noise target can differ from the optimal conditional mean.

**Visual test.** At fixed time and fixed w, pair two constructed examples with xₜ = 1 and ε = ±1. At w = 0 the two residual squares each have area 1 while their signed gradient contributions cancel. Move w towards one target. One square shrinks and the other grows more. Show their average alongside the two terms. A fitted prediction can leave irreducible error.

**First build.** Cache each training tuple by seed and time. Start with one scalar w per noise level to avoid implying that a single scalar fits all times. Separate a frozen-batch gradient from a newly sampled estimate. Keep ε standard normal at every time. Varying time changes how much xₜ reveals about ε. At fixed time average gradients across that time’s batch only.

**Design decision from SVD.** Separate one residual square from the mean over the batch. Pin the chosen tuple, move the predictor and keep its square linked to its row. The selected loss can fall as the batch average rises. Use signed gradient contributions for the parameter update because equal residual areas can push in opposite directions.

**Small screens and input.** Place “Adjust the predictor” by the active control. Keep the selected target, signed residual and its area together. Use fields for w and time. Keep ‘New draw’ distinct from ‘Update w’. Put the batch table below the chosen example.

**Verification and fresh case.** For xₜ = 2, ε = 1, w = 0 the loss is 1 and derivative −4. At xₜ = 1 give +1 three times the weight of −1. Ask which prediction minimises squared loss. The weighted mean is ½ even though the most frequent target is +1.

**Prototype design review.** A final loss curve obscures the sampled training target and can make equal losses look like equal gradients. Keep the prediction and target on a number line and draw the two opposing residual squares on a common scale. With the batch average covered, moving w from zero shrinks one square and enlarges the other. The gradient labels show their opposing signs. The positive-target-heavy fixture also labels its repeated contribution. On phones, a disclosure holds the full tuple table so the predictor control remains close to the visual.
