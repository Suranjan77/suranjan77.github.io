# Calculus

Let a visitor choose where to measure, what direction to perturb and how far to move. Distinguish exact local derivatives from finite changes. Label the variable held fixed.

[All 46 designs](../PLAN.md#lesson-inventory) · [Shared build and review rules](../PLAN.md#how-to-use-a-topic-plan)

**Engineering review.** The five notebook experiments below were checked in Chromium at 390 × 844 and 1366 × 768. The 25 example links opened at distinct states, including direct embeds. The common-run secants, signed branch sum, matched stamp, proposed endpoint and memory fork were reviewed at both widths. Browser checks exercised keyboard ranges, reset and the recorded extreme states. Entry screenshots and selected comparison and extreme states are stored locally in `_temp/geometry-browser/`. Physical touch devices, assistive technology and independent learner sessions remain pending.

## `derivatives`

**Derivatives as slopes**

**Study question.** When is a slope at a point meaningful? A tangent already drawn at the answer hides the limiting process.

**First view and interaction.** Fit a movable pair of measuring jaws to a curve. Fix x and narrow the signed separation h. Transfer the measured horizontal and vertical changes to a magnified triangle that keeps its aspect ratio. Flip sides without changing |h|. Compare a smooth curve with an absolute-value corner.

**Mathematical contract.** Display `(f(x+h)−f(x))/h` for h ≠ 0. Draw the analytic derivative separately where it exists. Keep the finite measurement visible when zoom changes. Explain cancellation at very small h and why finite differences help check gradients.

**Visual test.** Bring the two jaws equally close from opposite sides. On x² at 2, place the two rise/run triangles on a common unit run so their slopes close in from 3.5 and 4.5. Repeat at the corner of |x|. The gap persists at every scale. Hide the analytic tangent until comparison so it cannot supply the inference.

**First build.** Draw two SVG measurement triangles on demand, with h = ±0.5 initially. Keep a short table at powers of ten. Calculate by direct subtraction and compare against an analytic simplification to expose numerical cancellation.

**Design decision from Gradients.** Use a magnifier with the run set to one only in the comparison inset. Keep the actual signed h in the main drawing. If floating-point addition makes x+h equal x, stop the measured secant and show why the reading failed. Leave the analytic limit available separately. A displayed zero difference cannot establish a zero derivative.

**Small screens and input.** Place “Bring the jaws closer” by the active control. Keep both signed slopes on one unit run. Place the triangle below the curve with signed h presets and a left/right switch. Give x its own stepper and announce both differences.

**Verification and fresh case.** For x² at x = 2 the secant slope is 4+h. At zero for |x| the two sides give −1 and 1. Ask whether a symmetric difference returning zero at the corner proves differentiability. It conceals the disagreement.

**Implementation sketch.** Compare secants on the curve only with a second common-run view. The latter keeps the relative slopes distinguishable on the phone when the sample points nearly coincide. Keep the common-run lines visible with the analytic tangent hidden. Flag a rounded-away step before drawing a spurious flat secant.

**Model and implementation review.** The x² fixture gives 3.5 and 4.5. At x = 0.2 on |x|, a step of −0.5 crosses the corner and gives −0.2. A step of −0.1 stays on the same arm and gives the derivative 1. If x + h rounds to x, the measured secant is unavailable. Independent learner evidence is pending.

## `gradients`

**Partial derivatives and gradients** · Related maths · [Derivatives as slopes](calculus.md#derivatives), [Vectors and dot-product similarity](linear-algebra.md#vectors-and-dot-product)

### Pilot gradients

**Study question.** Why does the gradient point uphill if its components were measured along the axes? A free-orbit surface alone makes apparent steepness depend on the camera.

**First view and interaction.** Start on a contour map with a movable pin and a rotatable cutting line with a positive-direction arrow. Lay the corresponding height profile directly below with the tangent at the pin. Turning the line changes the measured slope. Offer east, north and steepest comparisons. An optional Three.js cutaway lifts that exact slice into space. Test it against the map-only version.

**Mathematical contract.** Start with f(x,y) = x² + 2y². Use unit u and profile f(p+tu), so its derivative at zero is ∇f(p)·u. Keep map units isotropic. Make the partials available immediately. Offer the resultant gradient as a reversible overlay. At zero gradient every first derivative vanishes. Include a saddle to separate this from a minimum. Connect to the negative gradient in training.

**Visual test.** At (1,1), show east and north unit tangent rises of 2 and 4 as detachable signed lengths. Turn the directed cut towards (2,−1)/√5. Project the two lengths onto that direction and join them end to end beside the profile. They cancel exactly although the slice curves upwards. Reverse a non-flat cut to see the sign change. A camera tilt must leave the construction intact.

**First build.** Build a 2D SVG map and linked profile first, pinned at (1,1). Compute the profile directly from the function. Add the Three.js view only if seeing the cut in space improves interpretation. Its camera must leave the numerical query unchanged.

**Small screens and input.** Place “Turn the cut” by the active control. Keep the pin, signed components and local tangent aligned. Collapse the terrain first. Place a focusable direction dial beside numeric pin coordinates. Keep a fixed camera reset and provide the full map and profile without WebGL.

**Verification and fresh case.** At (1,1) the gradient is (2,4), maximum slope √20. Direction (2,−1)/√5 gives zero. At (2,0), ask which unit direction gives the steepest rise and what a northward step does. East gives slope 4. North has zero initial slope but raises the height by twice the squared step.

**Engineering evidence, 14 December 2026.** Standalone 2D SVG pilot (`Explorer.tsx`, `ContourMap.tsx`, `ProfileAndJoin.tsx`, `experiment.ts`) with isotropic 1:1 contour map, draggable pin and cut handle, linked height profile `f(p + t·u)` with tangent slope triangle, and detachable signed component join (`∂f/∂x · u_x + ∂f/∂y · u_y`) on a fixed symmetric scale per pin. Includes reversible `∇f` overlay, East/North/Steepest/Level/Reverse controls, numeric pin coordinates, and Bowl (`x² + 2y²`) vs Saddle (`x² − y²`) comparison at `(0, 0)`. Verified in Vitest (`experiment.test.ts`, 8 tests covering `(1, 1)`, `(2, −1)/√5` cancellation, reversal, fresh case `(2, 0)`, and saddle vs minimum at `(0, 0)`), Playwright (`e2e/gradients.spec.ts`: controls, reload persistence, saddle, 320px narrow touch embed, legacy `?step=1..5`, real iframe), static export + bundle budget (`195.6 KiB / 380 KiB`), and visual inspection at `1366 × 768` and `390 × 844`. Independent learner evidence is pending.

#### Design review · 14 December 2026

**Original findings and regression cases.** Keep the linked contour, profile and signed contributions. East, North and Reverse make a useful comparison at one pin. The missing link is why a direction between the axes beats both axis measurements. The current Steepest button supplies the direction, and the separate bars show a sum without showing why it is maximal.

1. **Correct the mathematical readings first.** At (1,1) on the bowl, enter 333.6°. The readout gives +0.01 while the prose says the terms cancel to zero. At 333.43° the equation shows 2 × 0.89 = 1.79. Compute with the unrounded unit vector, use ≈ where displayed terms are rounded and distinguish a small signed slope from exact cancellation. The Level preset should use the exact normalised perpendicular (4,−2)/√20. Preserve that choice on reload. For a manually entered angle either side of level, retain the sign in the drawing, text and accessible reading. Apply the same distinction to near-maximum claims. Check 333.4°, exact Level and 333.6° in that order.
2. **Let the reader find the maximum.** Compare the current bars with a small signed ruler along the cut. Project the fixed gradient tip onto it, retaining the end of the full gradient length as a reference. Turning the cut changes the projected length. At alignment it fills the available length, at right angles it vanishes and in reverse it changes sign. Couple that endpoint to the tangent rise per unit run. Preserve the two contributions as the explanation of the same projection. At (1,1), check 2 east, 4 north and √20 along (2,4)/√20. Hide the result and preset labels during review. Can someone align the cut and justify why turning farther cannot increase the rise? A capped overlay arrow can indicate direction only. Never measure magnitude from its clipped length.
3. **Keep the gesture usable.** At (2.2,2.2) facing north, the draggable ring lies beyond the map clip. Reserve space around the admissible pin region or provide a separate direction dial that stays reachable. Test outward cuts at all four corners by touch, pointer and keyboard. Preserve equal map units. Where the profile extends beyond the map, indicate the continuation.
4. **Bring the evidence into one view.** At 1366 × 768 the bottom of the component diagram is cut off on entry. At 390 × 844 the direction slider and presets sit below the map, profile and explanation. After selecting Level the map can be entirely offscreen. Put the turn control against the map, keep the local tangent and signed endpoint in the same viewport, and move secondary controls and longer prose below. Use readable HTML labels in place of shrinking the two charts together. Check the actual viewport before and after a tap, including at 320 CSS px.

**Revision.** The directed cut now has a signed projection ruler with one fixed radius per pin. Its upper semicircle folds the two possible sides of the cut together because both have the same cosine. The map reserves a margin for outward cuts, the profile keeps one vertical scale per pin and presets retain direction precision through reload. Use the cases above for review.

**Release check.** The legacy entries still open examples. Standalone smoke coverage now checks focused keyboard rotation, saved URLs and all five examples. Keep the body-level step shortcut confined to framed topics.

## `chain-rule-computational-graphs`

**Chain rule and computational graphs** · Related maths · [Derivatives as slopes](calculus.md#derivatives)

**Study question.** Why can one input contribute through several paths? A single chain of boxes hides the sum at a branch.

**First view and interaction.** Split x into a square branch and a triple branch. Rejoin them as y = x² + 3x. Tap a wire to send a small signed change downstream. Reverse the view to trace output sensitivity upstream. Let the visitor temporarily cover one branch’s contribution while retaining the true total.

**Mathematical contract.** Show local derivative factors on edges, products along paths and their sum at the shared input. Compare the exact finite change with `(2x+3)Δx`. The difference is (Δx)². Treat reverse mode as accumulating contributions once per outgoing use. Link to shared weights.

**Visual test.** At −1.5, nudge x by 0.1. Show −0.30 and +0.30 as opposed first-order displacements that return to the start. On the square path alone extend the exact endpoint by +0.01. Preserve that sliver in a labelled magnifier. A wire lighting up tells us where the signal went but loses the cancellation.

**First build.** Use a short ordered list of primitive operations. Cache forward values, propagate sensitivities in reverse order and sum at reused nodes. Expose a read-only trace beside the branching SVG so the same numbers can be checked against autodiff code.

**Design decision from Self-attention.** Mark every use of x with the same source ID. Fold the two reverse paths into one signed input accumulation. Muting one path removes only its contribution in a clearly labelled partial sum. Keep a thin marker at the complete derivative. Compare at the cancellation point where the output sensitivity vanishes but neither path is inactive.

**Small screens and input.** Place “Nudge x” by the active control. Join both path amounts at the same x marker and keep the finite remainder beside them. Lay out one branch per row, keeping x and y visible. Provide a button for each path and a numeric Δx. No timed traversal is required.

**Verification and fresh case.** At x = −1.5 the path derivatives −3 and 3 cancel. Ask what a step of −0.2 does there. The first-order terms cancel again, yet y rises by 0.04. Test both modes against the analytic result.

**Implementation sketch.** Compare animated sensitivities with static branches and signed addition. Static marks enable a reversed view and preserve the meeting point under reduced motion. At cancellation the two endpoints overlap on either width, so keep the exact remainder in a separate enlarged ruler.

**Model and implementation review.** The reverse-mode engine matches the two analytical path factors in the cancellation fixture. At x = 0.5 and h = −0.1 the first-order change is −0.4 and the square remainder is +0.01, giving an exact −0.39. The signed addition view leaves room for both coloured paths and has a separate fixed remainder ruler. Independent learner evidence is pending.

## `jacobians`

**Jacobians** · Related maths · [Partial derivatives and gradients](calculus.md#gradients), [Matrices as transformations](linear-algebra.md#matrices-as-transformations)

**Study question.** What does a derivative mean when both the input and output have two coordinates? A global warped grid hides the local approximation error.

**First view and interaction.** Stamp a small square around a selected point. Transfer its boundary through a nonlinear map and superimpose the parallelogram predicted by the Jacobian. Shrink the stamp while a magnifier holds its apparent size. Select each input edge to reveal one column.

**Mathematical contract.** Use F(x,y) = (x,y+x²), J = [[1,0],[2x,1]]. Anchor the prediction at F(p). Compare exact and linearised displacements before zoom. Include F(x,y) = (x,y²) at y = 0 to show rank loss. Interpret |det J| as the local area factor. Connect to invertible density transforms.

**Visual test.** Carry a notch on the right edge through both maps. Halve the radius from 0.5 to 0.25 and compare the vertical gaps at matching notches on a fixed ruler. The true gap falls from 0.25 to 0.0625 while the auto-magnified drawing suggests only a halving. Keep that ruler with the stamp on phones.

**First build.** Start with a square of half-width 0.5 centred at (1,1). Sample the true boundary densely enough to see curved edges. Evaluate the four linearised corners exactly and compare corresponding points, never nearest pixels.

**Design decision from SVD.** Treat the discrepancy as a signed field sampled at matching source locations. Tap a corner to expose its exact image, predicted image and coordinate difference. The residual view should preserve the selected point and units when the stamp shrinks. Reserve a wrapping row outside the stamp for radius and map choices so the narrowest frame still permits selection.

**Small screens and input.** Place “Halve the stamp” by the active control. Keep the matched notches and unscaled error ruler even when switching views. Use an input/output toggle with a common centre and extent. Radius buttons halve or double the stamp. Report corner coordinates and maximum discrepancy.

**Verification and fresh case.** For horizontal offset h the first map’s vertical error is h². Halving h quarters it. Ask whether determinant one means distance is preserved. A horizontal edge at x = 1 stretches locally by √5.

**Implementation sketch.** Compare a global warped grid with matched stamps. The stamps isolate the local error. At phone scale the halved stamp could appear to halve the error. Keep a fixed-scale ruler beside the magnified outlines and keep both matched notches on the same plot.

**Model and implementation review.** The target’s contour uses corresponding points from the input square. At x = 0.5 a fresh right-edge probe gives local stretch √2 and determinant one. At the fold, asking for the vertical column locates its zero prediction at the centre. The SVG rescales the stamp while the separate ruler remains in output coordinates. Independent learner evidence is pending.

## `taylor-and-curvature`

**Taylor series and curvature** · Related maths · [Partial derivatives and gradients](calculus.md#gradients), [Eigenvectors](linear-algebra.md#eigenvectors)

**Study question.** When does a local model stop predicting improvement? An entire family of Taylor curves obscures the particular step being considered.

**First view and interaction.** Pin a contact point on a loss curve. Draw a tangent and a short quadratic tracing over the same interval. Move one proposed endpoint. Three aligned ticks at that x show the linear prediction, quadratic prediction and true loss. Expand the interval until the prediction fails.

**Mathematical contract.** Use f(x) = x³−3x and `f(x)+hf′(x)+h²f″(x)/2`. Show the signed residual h³. Include a convex quadratic where the second-order model is exact and an inflection with vanishing curvature. Label the approximation local. Relate the discrepancy to choosing a training step.

**Visual test.** Start at x = 1 with h = 0.5. Stack the tangent level −2, curvature addition 0.75 and remaining 0.125 at the endpoint. Reverse h and only the remainder changes sign here. Then offer x = 0 as the counterexample where the two predictions coincide. Mark shared ticks explicitly so a hidden curve cannot look like a missing calculation.

**First build.** Implement a single evaluation returning the true value, first-order prediction, second-order prediction and residual for one x and h. Render a vertical connector for each error. Begin with x = 1 and h = 0.5 and retain the same scales during comparison.

**Design decision from Vectors.** Pin the expansion centre and both predictions at one endpoint before changing the step. Tie each gap to its own endpoint. When two estimates coincide, use one tick with two names. Recentring changes every derivative, so discard the old prediction overlay or label its old centre explicitly. Test a step that reverses the predicted sign of improvement.

**Small screens and input.** Place “Move the endpoint” by the active control. Anchor all three ticks and the signed gap to the same proposed step. Give the endpoint a signed numeric control and a ‘Re-centre here’ action. Stack the three readings, retaining the common x.

**Verification and fresh case.** At x = 0 and h = 2 both approximations give −6 while the true value is 2. Ask whether zero second derivative guarantees linearity nearby. Halving h cuts the cubic residual eightfold.

**Implementation sketch.** Compare whole Taylor curves with a three-tick endpoint ladder. The ladder shows which predictions coincide and resolves a small signed cubic remainder at both widths. Keep the curve as the orientation view and put the signed increments in the same reading order.

**Model and implementation review.** The positive and negative half-steps around x = 1 preserve the quadratic update and reverse the remainder. At x = 0.5 with h = 2, a predicted decrease becomes an actual increase. The model test also checks the coincidence of the quadratic prediction and the true value on a quadratic. The detail ruler preserves both ticks at coincidence. Independent learner evidence is pending.

## `gradient-descent-optimisers`

**Gradient descent: momentum and Adam** · Related maths · [Partial derivatives and gradients](calculus.md#gradients), [Taylor series and curvature](calculus.md#taylor-and-curvature)

**Study question.** Why do optimisers at the same point take different next steps? Final paths alone conceal their history.

**First view and interaction.** Release three markers from one point in a narrow quadratic valley. Advance all one update at a time. Inspect one marker’s gradient, stored state and actual displacement as aligned arrows. Provide a ‘Clear history here’ comparison. Independent learning rates start labelled and editable.

**Mathematical contract.** Use f = (x²+20y²)/2. For momentum use v ← βv+g, x ← x−ηv. For Adam track exponential means of g and g², bias-correct both, then divide the first by the square root of the second plus ε per coordinate. Specify indexing and reset every accumulator on restart. Stop runaway paths with a visible reason.

**Visual test.** Fork the selected method immediately before its next step. Keep the location, current gradient and rate identical. Clear memory and the bias-correction clock on one copy only. For momentum with η = 0.05 from (1,1), the first step reaches y = 0. On the next step the stored y component alone carries it to −0.9 while the cleared copy stays at y = 0. Show both displacements from the same origin.

**First build.** Use one pure update per method with an immutable state record. Begin at (1,1), momentum β = 0.9 and Adam β₁ = 0.9, β₂ = 0.999, ε = 10⁻⁸. Show update count and loss separately. Do not infer speed from animation duration.

**Design decision from Self-attention.** Separate a preview from a committed update. Changing one memory term recomputes the proposed displacement without advancing time, redrawing minibatch noise or altering the previous point. Store each complete snapshot before advancing. Rewind to iteration zero under reduced motion and verify the first frame never reads a negative index or a future gradient.

**Small screens and input.** Place “Clear history on one copy” by the active control. Show the two next steps at the shared point before either path continues. Show one selected state breakdown and compact trails. Buttons for single update, bounded batch and rewind replay deterministic inputs.

**Verification and fresh case.** From (1,1) plain descent with η = 0.1 flips y without shrinking it. Adam’s first corrected step is nearly equal in magnitude per nonzero coordinate. Ask which methods can move at zero current gradient after a nonzero history. Momentum and Adam can.

**Implementation sketch.** Compare completed trails with simultaneous next-step previews. Previews preserve the shared origin and show why memory can move a parameter at zero current gradient. Keep the cleared arrow dashed and the true arrow solid. Display signed components below the contour for a phone or an almost coincident fork.

**Model and implementation review.** Starting at (1,1), momentum with rate 0.05 reaches y = 0 then proposes y = −0.9. The cleared copy at the same point proposes y = 0. At zero gradient with stored velocity (2,−4), the same rate still produces (−0.09,0.18). Rate edits replay the deterministic path, and the comparison branch previews the next update without advancing the clock. Independent learner evidence is pending.
