# Deep learning

Expose intermediate values in intentionally small networks. State which weights are editable, fixed or trained. Recompute every dependent value when a parameter changes. Keep the same example visible when switching between a signal and its explanation.

[All 46 designs](../PLAN.md#lesson-inventory) · [Shared build and review rules](../PLAN.md#how-to-use-a-topic-plan)

**Prototype evidence, 14 December 2026.** The seven experiments preserve 32 legacy example indices. The focused deep-learning and diffusion model tests and two curriculum contracts passed together (159 tests). In Chromium at 390 × 844, worked cases checked hinge growth (¼ to ½), the 0.05025 measured backpropagation nudge, a repeated stencil response of 3, a negative response before clipping, two different gate interventions, pre/post-norm output, unchanged VAE KL after resampling and fixed GAN coverage during a discriminator update. Pointer drags on the hinge and noise point also passed at 390 × 844 and 1366 × 768, with a tap check on the noise point at 390 × 844. Independent learner observations, physical-device touch and screen-reader review are pending.

The Chromium layout audit opened every legacy example directly at 390 × 844 and 1366 × 768 with reduced motion. It checked distinct example states, key-driven control changes, URL reload, reset, working disclosure, embed entry and horizontal fit at 200% zoom. Entry, comparison and greyscale failure-case captures are in `_temp/network-notebooks/`. The greyscale captures cover the final reading so the input, operation and consequence can be inspected from the marks.

## `universal-approximation`

**MLPs and universal approximation** · Related maths · [Linear and logistic regression](classical-ml.md#regression)

**Study question.** How can straight pieces approximate a curved function? A network diagram hides what each hidden unit contributes.

**First view and interaction.** Start with a bent line and handles at two hinges. Move a hinge or change the slope jump. Lift one unit out of the sum and show its contribution as a separate fold. Offer a target curve and a fit using equally spaced knots. Compare the same weights with all rectifiers removed.

**Mathematical contract.** Construct `f(x)=b+mx+Σcᵢ max(0,x−tᵢ)` on a compact interval. Compute interpolation coefficients from adjacent slope differences. Separate the constructive one-dimensional example from general approximation results. Width can reduce error for continuous targets without guaranteeing successful training.

**Visual test.** Pin the original sum and increase one slope jump by 1. The entire left side stays registered. At distances ¼ and ½ to the right, the new gaps are ¼ and ½ even beyond a later hinge. Keep both gaps attached to the curve. Replacing rectifiers with identity maps removes the point where the difference starts.

**First build.** Sample a known target at fixed knots, starting with three pieces. Use SVG polylines for the exact piecewise-linear fit. Compare target and model on a denser independent grid. Label any displayed maximum as a sampled estimate unless proved analytically.

**Design decision from SVD.** Use a removable tracing of one rectifier over the full fit. Drag its coefficient through zero. Every affected height changes by a signed multiple of the same ramp. Keep the ramp and the remaining target error separately selectable. The ramp can improve the total fit while worsening one location, so hold the probe steady when changing width.

**Small screens and input.** Place “Bend this hinge” by the active control. Keep the hinge and the downstream gap in the same crop. Keep the sum large. Select a hinge by number and edit position and slope with steppers. Show the local interval and sampled error.

**Verification and fresh case.** Set b = 0, m = −1 and one coefficient 2 at zero to reproduce |x|. Ask what two coincident hinges with coefficients +2 and −2 add. Their slope jumps cancel everywhere despite the extra units.

**Prototype design review.** An array of hidden-unit tiles could show every coefficient, but a plot preserves the invariant along the entire left half-line. In the laptop and phone constructions, the target, the unedited fit, the edited fit and the probe stay on one set of axes. With the result covered, move the probe from the left of the first knot to ¼ and ½ past it and increase the jump by 1. The first gap stays flat and the following gaps grow. At a zero contribution the marks coincide, so the reading supplies the signed gap and distinguishes error from the removed unit. The fitting target is the quadratic x²/4 − ¾.

## `backpropagation`

**Backpropagation** · Related maths · [Chain rule and computational graphs](calculus.md#chain-rule-computational-graphs), [MLPs and universal approximation](deep-learning.md#universal-approximation)

**Study question.** How much does one parameter contribute to loss? Highlighting a large activation alone confuses signal magnitude with sensitivity.

**First view and interaction.** Use one input feeding a hidden rectifier and two outputs. Pick a weight and nudge it. Keep the original forward values faintly visible. Trace backwards from each output to the shared weight. Place predicted and measured loss changes on the same signed scale before allowing one training update.

**Mathematical contract.** Use h = ReLU(wx), outputs (h,2h), and half the sum of squared residuals. Accumulate both upstream contributions before multiplying by the local derivative. Choose derivative zero at the kink and explain the convention. Compute all gradients from the same forward snapshot.

**Visual test.** At the starting weights fold the two return paths onto one signed scale. The residuals 1 and 2 become contributions 1 and 4 after the output multipliers. With a +0.01 nudge show their predicted +0.05 against the measured +0.05025 on a magnified difference scale. Reset before applying any update. A highlighted activation of 1 cannot supply the missing factor of two.

**First build.** Keep one explicit array of activations and a matching reverse trace. Start with the numeric case below. Compare an analytic derivative with perturbations of 0.01 and 0.001. Show the preactivation before and after perturbation to flag a crossed kink.

**Design decision from Gradients.** Place the finite perturbation and tangent prediction on the same loss scale. When the perturbation straddles the ReLU kink, mark both activation states and the crossing. Offer a one-sided check. A discrepancy at the kink can follow from the derivative convention even when the reverse trace is correct.

**Small screens and input.** Place “Nudge this weight” by the active control. Keep both return amounts beside their sum even with the forward graph collapsed. Offer forward and backward views of the selected path. A numeric perturbation and a ‘Restore weights’ button sit beside the loss.

**Verification and fresh case.** At x = w = 1 with targets (0,0), loss is 2.5 and dL/dw = 5. Compare with central differences away from zero. Ask why increasing w locally has no effect for negative preactivation. The hidden output stays zero.

**Prototype design review.** A complete network with animated backpropagation would split attention between forward signals and reverse derivatives. The compact graph keeps just the shared unit and two return paths. With the answer covered, align the lengths for 1 and 4 with the sum; even without colour the shared zero and labels show the doubling on the second path. The tangent and measured loss bars nearly coincide in the default case, especially on a phone. Their difference has its own labelled magnified scale and the active/inactive gate labels survive a kink-crossing edit.

## `convolutions`

**Convolutional networks** · Related maths · [Backpropagation](deep-learning.md#backpropagation)

**Study question.** Why can one filter recognise a feature in several places? A heatmap alone hides the products that produced each pixel.

**First view and interaction.** Slide a transparent 3×3 stencil over a tiny high-contrast image. Lift the covered patch beside the result pixel. Each coefficient lights its signed contribution. Brush a new edge, rotate the stencil and change stride or padding. The active result stays linked to its receptive field.

**Mathematical contract.** Compute the cross-correlation commonly called convolution in CNNs. Sum elementwise products plus bias, then optionally rectify. Keep signed values before activation. For unit dilation use floor((n+2p−k)/s)+1 per axis. Explain border effects and why striding changes translation behaviour.

**Visual test.** Cut the same 3×3 edge patch from two positions and stack the nine products in register. Slide the stencil between them. Only the output address changes. Flip the edge in one patch, exposing three negative contributions. Show the negative sum beside the rectified zero so clipping cannot look like a missing feature.

**First build.** Start with a 7×7 binary glyph, a 3×3 kernel and unit stride. Compute the full 5×5 valid output. Keep patch coordinates, products and sum in one operation. Link the same source cells to every output they influence.

**Design decision from SVD.** Let the reader lift one product from the stencil onto a signed sum ruler at the chosen output pixel. Preserve its row and column through a stride change. If a previous window is no longer sampled, leave an outline labelled skipped. A zero response and an unsampled position need different marks.

**Small screens and input.** Place “Slide the stencil” by the active control. Place the signed sum against the selected patch before the full output grid. Use a focusable cell grid with arrow movement and a tap-to-select output. Put the product table beneath the image and speak row, column and sum.

**Verification and fresh case.** A vertical-edge kernel with columns −1,0,1 repeated on three rows returns 3 on three identical rows [0,0,1]. Ask what happens when only the centre column turns to ones. The response stays 3 because those weights are zero.

**Prototype design review.** A painted output heat map communicates spatial structure, while a linked stencil and product table also supports a claim about repeated responses. The two identical edge patches start at source corners (0, 1) and (4, 3). With the result covered, the three contributing ones still line up in the right column. At stride two the outlined probe can be skipped. The border changes from solid to dashed and the output position is unselected, regardless of colour. On phones, nine individually labelled products and the signed sum follow the same small source and output grids. The brush retains multiple edited cells.

## `rnn-lstm`

**RNNs and LSTMs** · Related maths · [Backpropagation](deep-learning.md#backpropagation), [Jacobians](calculus.md#jacobians)

**Study question.** How much of an earlier signal survives later inputs? A long chain of cells can obscure the memory itself.

**First view and interaction.** Send one marked impulse followed by blanks through a scalar recurrent cell. Select a time and expose the old contribution still present. Compare a tanh recurrence with an LSTM cell-state track. Change one forget gate at a chosen time and replay from that point with the same inputs.

**Mathematical contract.** Compute hₜ = tanh(whₜ₋₁+uxₜ+b). For the gated demonstration use cₜ = fₜcₜ₋₁+iₜgₜ and hₜ = oₜ tanh(cₜ). Label directly supplied gates as interventions. Offer the ordinary sigmoid gate equations separately. Distinguish state, visible output and the direct memory path.

**Visual test.** At the third blank compare closing the output gate once with clearing the forget gate once, holding later gates fixed and adding no writes. Both give a blank visible output. Reopen the output at the next position and show which stored trace survives. Label exact zero as a forced gate. For tanh, compare replay with and without the pulse since nonlinear states cannot generally be split additively.

**First build.** Begin with eight time positions and one channel. Cache prefix states and recompute the suffix from the first edit. Offer a counterfactual in which only the output gate closes. Keep the original input sequence fixed.

**Design decision from Self-attention.** Move the output shutter while leaving the memory track exposed. Carry the same stored value into the next cell before reopening it. Compare with closing the forget gate at the same time. For supplied gates keep future values fixed. If gates depend on the previous hidden output, disclose that the intervention can also change future writes.

**Small screens and input.** Place “Close this gate once” by the active control. Keep the intervention and next state visible together across both traces. Scrub a time index with previous/next buttons. Stack the two state strips with common time alignment. Expose gate values as a compact table.

**Verification and fresh case.** With c₀ = 1, no writes and f = 0.5, c₃ = 0.125. Ask what happens if only the second forget factor changes to 1. The third state doubles to 0.25 because a single halving was skipped.

**Prototype design review.** A time scrub of one animated cell hides the next output, so use three aligned strips. With values covered, closing output only leaves the memory dots in place, while clearing memory drops both traces. The intervention and next time remain inside the same shaded crop on a phone. Small nonzero bars can look blank at late times or when the forget factor is near zero. Their adjacent two-time table reads the values independently of display resolution. Keep memory once sets f to 1 at exactly the edited time, making the 0.125-to-0.25 comparison reproducible.

## `residuals-and-normalisation`

**Residual connections and normalisation** · Related maths · [Backpropagation](deep-learning.md#backpropagation), [Jacobians](calculus.md#jacobians)

**Study question.** What does a skip connection carry, and what does normalisation change? A depth-versus-accuracy chart cannot isolate these operations.

**First view and interaction.** Start with a three-component activation. Split the original and the learned change into aligned strips. Fade the change to zero, add the paths and compare with a plain block. Switch pre- and post-normalisation while preserving the same input and branch weights. Select a channel to inspect the arithmetic.

**Mathematical contract.** Use LN(x) = γ⊙(x−mean)/√(variance+ε)+β over features of one example. Show x+F(LN(x)) and LN(x+F(x)) separately. Explain the identity term in the residual derivative and its limits. Avoid promising stability for arbitrary depth.

**Visual test.** Set the branch multiplier to zero and slide the normalisation operation across the join. Keep the middle channel pinned at 2 on the bypass. It reaches the output unchanged in pre-norm and lands on zero after centring in post-norm. Show the three source values around their common mean beside that join. An isolated channel cannot explain the shift.

**First build.** Start with one three-feature row and an editable diagonal branch. Use γ = 1, β = 0 and ε = 10⁻⁵. Store both branch inputs and sums. Add a short repeated stack only after one block can be inspected fully.

**Design decision from Bayes.** Bracket exactly the features contributing to the selected mean and variance. Move the bracket from branch input to post-addition sum while keeping the raw bypass visible. Selecting another feature changes the highlighted numerator only. A constant row should collapse to the learned offsets without any division-by-zero warning when ε is positive.

**Small screens and input.** Place “Move normalisation across the join” by the active control. Keep the bypass value and selected output on the same row. Use one row per feature and an editable branch multiplier. Put mean and variance beneath the operation that computed them.

**Verification and fresh case.** For x = (1,2,3), mean is 2 and variance 2/3. With F = 0, pre-norm preserves x while post-norm gives LN(x). Ask about a constant input. With ε > 0 the normalised output reduces to β.

**Prototype design review.** A single selected feature cannot explain the centring group. Show the fork and movable LN block above the three-feature table with both outputs. With the answer covered, the highlighted middle feature is still exactly the group mean for a zero branch. Abbreviated headers keep the feature, bypass, branch, join and both outputs on one phone row. The caption identifies each operation. The constant row drives every centred value to zero and the ε term remains in the denominator.

## `autoencoders-vae`

**Autoencoders and VAEs** · Related maths · [Backpropagation](deep-learning.md#backpropagation), [Entropy, cross-entropy and KL](probability.md#entropy-cross-entropy-kl), [SVD and low rank](linear-algebra.md#svd-low-rank)

**Study question.** What does sampling a latent representation add to reconstruction? A smooth gallery alone may imply that every point is supported by data.

**First view and interaction.** Select a simple glyph from a small bundled data set. Show its input, encoded location and decoded reconstruction. In variational mode reveal the posterior ellipse and a draggable standard-normal sample. Move between two codes with the same decoder. Mark areas far from encoded examples.

**Mathematical contract.** Use reproducible tiny model weights with documented provenance, or explicitly label a procedural example. Show z = μ + σ⊙ε with positive σ. For a diagonal Gaussian against a standard normal, KL is ½Σ(μ²+σ²−1−log σ²). Keep expected reconstruction cost distinct from one sampled cost and from KL.

**Visual test.** Draw ε in its own unit circle, then carry its two signed offsets onto the posterior axes. For ε = (1,−1) and σ = (½,2), step from μ by (½,−2). Return to ε = 0 with the same encoder and decoder. The location moves and the reconstruction may change while the KL stays fixed. Keep the latent displacement visible beside the decoded pair.

**First build.** Start with a grid of eight simple monochrome shapes. If trained weights are bundled, include their preprocessing and latent dimension. Cache the decoded background separately from point samples. State whether the displayed latent view is native or projected.

**Design decision from Vectors.** Pin the standard-normal sample separately from the latent point. Changing one posterior scale stretches only that coordinate’s displacement at fixed noise. Re-sampling should keep the posterior outline and KL fixed. Pair both decoded thumbnails with the same original. Use distinct symbols for mean, draw and prior centre when they coincide.

**Small screens and input.** Place “Move the noise point” by the active control. Keep the scaled offset and the changed reconstruction beside the input. Provide two latent coordinate inputs, a mean/sample toggle and fixed-noise comparison. Display original and reconstruction at identical scale.

**Verification and fresh case.** At μ = 0 and σ = 1 the KL is zero. Ask whether this guarantees perfect reconstruction. Matching the prior imposes no such guarantee. Test that fixed ε reproduces the same output.

**Prototype design review.** A gallery can show plausible decoded shapes without explaining how the same noise moved under two scales. Keep an independent noise sketch beside a native latent plot and use original/current/pinned thumbnails at the same scale. With numeric results covered, the noise arrow remains fixed when scaling one coordinate and the latent arrow stretches vertically or horizontally. When the draw, mean, pin or prior coincide, the outlined ring, square and cross have distinct sizes. The eight exemplar codes, drawn as dots, show where source examples are sparse. Shapes and weights are procedural and the KL uses the exact diagonal Gaussian expression. Matching the standard normal at zero noise gave KL 0 and pixel MSE 0.13 at both browser widths. The mean square, prior cross, pinned ring and current dot stay distinguishable when they coincide.

## `gans`

**Generative adversarial networks** · Related maths · [Autoencoders and VAEs](deep-learning.md#autoencoders-vae)

**Study question.** Why can plausible individual samples still signal a failing generator? Looking at one generated example hides missing modes.

**First view and interaction.** Use two clusters of real points and movable generated clusters on one line. Inspect the discriminator’s response at each generated point. Freeze one player and advance the other by one update. Pin a collapsed generator beside a balanced one. Show coverage and discriminator score separately.

**Mathematical contract.** Use a differentiable toy generator with two location parameters, fixed noise draws and a small logistic discriminator with nonlinear features. Expose discriminator binary cross-entropy and generator loss −mean log D(G(z)). Freeze discriminator parameters while differentiating through its input. Keep the analytic optimal discriminator overlay distinct from the trained one.

**Visual test.** Start with the two generated groups on the left cluster and a flat discriminator at ½. Line up the empty right bin with its real samples. Take one discriminator step. Only the score curve can change. For a generator step freeze that curve and mark its local slope at a selected generated point. A flat curve supplies zero location gradient even with a missing mode. Never imply that one step repairs coverage.

**First build.** Use two equally weighted target clusters near −2 and 2. Plot fixed bins and a separate smooth discriminator trace. Validate each player’s gradient numerically on a fixed batch. Reject an update that produces non-finite values and retain the previous snapshot.

**Design decision from Self-attention.** Give each player its own active control. During a generator preview, mark the discriminator score before and after the proposed move on one frozen curve. During a discriminator preview, keep generated points stationary and move only the curve. Require coverage markers for both modes even if the score chart is cropped away.

**Small screens and input.** Place “Update the discriminator” by the active control. Pin the empty region against the score curve and name the frozen player. Use a player selector and update button. Offer numeric cluster centres and a count table for each region. Replay identical batches on reset.

**Verification and fresh case.** Where the two densities agree and are positive, optimal D is ½. Ask what an optimal discriminator would report where the generated density is triple the positive data density. Its real-class probability is ¼, even if generated points there look plausible.

**Prototype design review.** An evolving point cloud can hide either a frozen discriminator or the missing cluster. Put real and generated strips under one score curve and repeat the counts below. With the numerical result covered, the right real band and empty generated band show collapse even when the score is flat. The discriminator preview holds points fixed. The generator preview shows a move along one fixed curve. The optional dotted optimum uses the real and generated continuous uniform-jitter densities. Its gaps are distinct from the learned score trace.
