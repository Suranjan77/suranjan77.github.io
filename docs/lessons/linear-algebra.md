# Linear algebra

Keep coordinates, lengths and directions comparable between states. Use equal axis scales. Offer a numeric counterpart to every geometric gesture.

[All 46 designs](../PLAN.md#lesson-inventory) · [Shared build and review rules](../PLAN.md#how-to-use-a-topic-plan)

**Engineering review.** The three notebook experiments below were checked in Chromium at 390 × 844 and 1366 × 768. Each of the 18 example links opened at a distinct mathematical state. The point, basis tips and diameter were dragged with a mouse and with emulated touch. Keyboard ranges and reset were checked at both widths. Entry screenshots and selected comparison and extreme states are stored locally in `_temp/geometry-browser/`. Physical touch devices, assistive technology and independent learner sessions remain pending.

## `vectors-and-dot-product`

**Vectors and dot-product similarity**

### Pilot vectors

**Pilot brief.** Someone reading about similarity wants to know why a longer vector can beat a better aligned one. A common mistake is to treat a dot product as pure direction. The case to explain afterwards is a new query for which the longest projection and the closest angle select different words.

| Candidate | Laptop and touch sketch | Reason to choose or discard |
| --- | --- | --- |
| Slide the shadow itself | A horizontal handle moves along a signed ruler. A fixed-length arrow follows on a semicircle. The ruler sits above the formula on a phone. | Easy to hit, but recovering an arrow requires a fixed norm and a branch choice. Directly moving the result obscures what is held constant. |
| Manipulate the arrow | Rotate and stretch a on a graduated half-disc. Its perpendicular drops onto a signed scale. Read the working beside it, below on narrow screens. | Chosen. The input moves first. Native angle and length controls isolate the two effects and give keyboard and tap equivalents. |

The baseline is b = (2, 0), a at 30° with length 1.8. The signed shadow is 1.8 cos 30° and the dot product is twice that. The upper half-plane covers every unsigned angle. Changing the positive length of b scales the dot product while the shadow and cosine stay fixed. At 90° the shadow vanishes, beyond it the sign flips. For zero a the dot product is zero and cosine is undefined. Distinguish the direction setting from a defined angle in that case.

Compare freely, use a preset or reset after a wrong prediction. Open Word search directly for a fixed-length query and ten hand-placed vectors. At 100° arch wins by dot product and line by cosine. Check a fresh direction without hints during review. Verify formulas, URL round trips, input mapping, keyboard, touch, small screens, embeds and zero/endpoint cases before learner review. See the [review protocol](../PLAN.md#review-protocol).

**Visual test.** Preserve the approved diagram. With the result covered, compare b of length 2 and 1 at the pinned angle. The projection alone cannot show the factor of two. Check that the length of b and the multiplier in the working are visible beside the unchanged shadow. In Word search, trace one competing pair back to both their signed projections and their angles before reading the ranking.

#### Prototype review · 13 December 2026

Open `/atlas/linear-algebra/vectors-and-dot-product` directly. The live entry is `Explorer.tsx` and its responsive SVG is `Diagram.tsx`. The earlier canvas source remains as historical work. The page uses native HTML controls and server-rendered KaTeX. The six prior step links are independent examples. The half-disc spans every unsigned angle to b. The separate word example restricts the query to the upper semicircle and shows all ten candidates.

- **Try the comparison.** Pin the initial 30° arrow. Change b from 2 to 1. The shadow stays near 1.56 and the cosine near 0.87 while the dot product halves. Swap and reset. Pass through 90°, then set the length of a to zero.
- **Try the ranking reversal.** Open `?step=6`. The 100° query yields cosine scores of about 0.9990 for line and 0.9958 for arch. Arch has the larger dot product. The initial two-place rendering concealed that distinction. Check the numbers in the leading scores disclosure.
- **Evidence.** Scoped model and curriculum tests, TypeScript, lint, static export and budget. Browser checks in `e2e/vectors.spec.ts` cover six entry links, pointer dragging, keyboard control, reset, saved comparisons, equations, touch and a narrow reduced-motion embed. Reproduce full-page screenshots with `tools/verify-plate.mjs` at 1366×768 and 390×844. The responsive page scrolls vertically and exposes formulas on demand. Earlier fixed footer and frame checks apply to the old host only.
- **Open.** Independent learner evidence is pending. During review use a fresh query, ask which word leads under each score and record the reason without prompting.

**Comparison refinement.** Keep the pinned product directly under the current factors. Changing only b now leaves two identical shadow readings beside different multipliers. A pinned drawing alone cannot identify which factor changed when arrows overlap.

**Owner review.** The direction was received positively. The expanded explanations now pair prose with live working in two columns and stack on phones. Keep this as a reference for readable explanations. Preserve the comparison, copy and reset behaviours when revisiting the pilot.

## `norms-and-projections`

**Norms and projections** · Related maths · [Vectors and dot-product similarity](linear-algebra.md#vectors-and-dot-product)

**Study question.** What makes a point on a line ‘closest’? Dropping a perpendicular silently assumes Euclidean distance.

**First view and interaction.** Set a target at (2,1) and a feasible line y = 0. Grow a distance ball from the target until first contact. Switch between diamond, circle and square without moving the point. Highlight the entire contact set. Tilt the line to see when the optimum moves. Pin the previous outline.

**Mathematical contract.** Use ℓ₁, ℓ₂ and ℓ∞ distances. For a nonzero line direction v through origin, Euclidean projection is `v(v·x)/(v·v)`. Compute other optima by intersecting the line with the corresponding polygon, retaining flat contacts. Explain why least squares uses orthogonal residuals and why changing the norm changes the problem.

**Visual test.** Hold the radius just below 1, then advance to 1 on the original line. Keep the circle’s single contact as a notch while tracing the square’s entire bottom edge. Move a test point along the edge. The largest coordinate gap stays 1 while Euclidean distance grows away from the centre. A single optimum marker would erase the lesson.

**First build.** Implement Euclidean projection first. For polygonal balls solve the one-dimensional convex piecewise-linear distance along the line. Evaluate breakpoints and adjacent equal minima. Use SVG paths for the ball and a distinct heavy stroke for a continuum of solutions.

**Design decision from Gradients.** Mark the two ends of a flat contact separately from the draggable target. For the square, rotate the line just off horizontal in either direction. The chosen contact moves to opposite ends. Keep a short angular scale and report the true contact interval even when endpoints would overlap in pixels. Determine ties from the model before projecting them onto the screen.

**Small screens and input.** Place “Grow to first contact” by the active control. Keep both ends of a flat contact visible. Keep the contact label next to the line. Offer point coordinates, direction angle and a ‘First contact’ button. Read out the interval when solutions tie.

**Verification and fresh case.** Initially ℓ₂ picks (2,0) and ℓ∞ accepts every (t,0) with 1 ≤ t ≤ 3. Test translation of the line. For target (2,2) on the same problem ask how the tied interval changes. It expands to [0,4] on the x axis while the Euclidean contact stays at (2,0).

**Implementation sketch.** Compared a table of candidate distances with an expanding contour. The contour exposes first contact and the table is useful for checking an individual point. Keep the line and square edge together at both widths. At radius just below 1 the strokes can appear to touch at phone scale, so the exact feasible intersection has its own heavy stroke and its endpoints remain labelled in the reading. At a slight tilt retain the dashed Euclidean reference and show the exact max-norm contact separately.

**Model and implementation review.** Analytic support-face contacts match the baseline. From target (1,2), the line y = 0.5x − 0.75 touches the max-norm square at (2.5,0.5) with radius 1.5. Offsetting the line away from the contact changes the radius. The drag handle and coordinate ranges edit the same state. The pinned outline stores its original norm, centre and radius. Independent learner evidence is pending.

## `matrices-as-transformations`

**Matrices as transformations** · Related maths · [Vectors and dot-product similarity](linear-algebra.md#vectors-and-dot-product)

**Study question.** How do four numbers move every point in a drawing? Editing entries alone leaves the meaning of matrix columns implicit.

**First view and interaction.** Use a small asymmetric floor plan on squared paper. Drag the two image basis arrows independently. Every vertex retains its original coefficients. Select one door corner to see its two contributions laid end to end. A second transform can be applied in either order with the same original underneath.

**Mathematical contract.** Use column vectors. The columns are Ae₁ and Ae₂. Show the original unit cell and signed determinant. Absolute determinant scales area and its sign records orientation when nonzero. Allow collapse onto a line and disable the inverse there. Connect to a linear layer before bias.

**Visual test.** Start with a labelled corner at (2,1) and leave its two basis contributions attached. Drag only the first basis tip up by one unit. Two copies of that displacement carry the corner to (2,3), while every point with x = 0 stays put. Even in the phone toggle retain the old corner and these two copies.

**First build.** Build the SVG picture from immutable vertices and a matrix, always transforming the originals. Begin at the identity. Keep both composition orders in a single coordinate system. A flip uses a labelled corner to make orientation visible even for a symmetric shape.

**Design decision from Self-attention.** Give each basis handle a distinct notch. Tap one vertex to show the two scaled column vectors and their joined tip before moving the handle. If the columns collapse together, expose separate column selectors so either can be recovered without dragging an obscured endpoint. Keep the original vertex coefficients visible when changing composition order.

**Small screens and input.** Place “Drag this basis tip” by the active control. Keep the selected corner and its two scaled arrows together. Pair the active arrow with two numeric entries. Switch source and image on the same viewport. Give order changes explicit labels such as ‘Rotate then shear’.

**Verification and fresh case.** Shear (x,y) → (x+y,y) preserves area. Reflection flips orientation. For (1,0), rotate 90° then shear to get (1,1). Reversing gives (0,1). Ask why matching determinants cannot establish equal maps.

**Implementation sketch.** Compare direct manipulation of the image basis with four matrix entries. Keep both routes to the same values, prioritising the tips because they show which image vertex uses each column. On laptop and phone keep the image of the selected vertex and both addition arrows in the same panel. When both columns coincide, the independent ranges recover either column; dashed source geometry and the corner mark remain available even under a flip.

**Model and implementation review.** A column moved up by one sends (2,1) to (2,3) while (0,2) stays fixed. The two composition orders both preserve area and fix the origin. A fresh point (0,2) goes to (−2,0) after rotation then shear, and to (−2,2) in reverse order. Independent column controls recover overlapped tips. Independent learner evidence is pending.

## `eigenvectors`

**Eigenvectors** · Related maths · [Matrices as transformations](linear-algebra.md#matrices-as-transformations)

**Study question.** Which lines survive repeated application of a matrix? A field of many transformed arrows makes small direction changes hard to judge.

**First view and interaction.** Turn one marked diameter through a unit circle. Overlay its image through the same origin. Show the perpendicular miss as a thin segment and the signed parallel component on the diameter. Pin a discovered line, then try a reflection, shear, rotation or scalar matrix. Offer one multiplication at a time.

**Mathematical contract.** For unit v, split Av into `(vᵀAv)v` and the residual. Zero residual identifies an eigenvector. The coefficient is the eigenvalue only then. Include negative and zero eigenvalues. Distinguish a collapsed arrow from a rotation. Explain the dominant-magnitude and starting-component conditions for power iteration in a symmetric example.

**Visual test.** Turn the diameter to vertical and then switch from diag(2,−1) to diag(2,0). The perpendicular miss vanishes in both. Keep the original diameter and an origin marker so the reversed image and the collapsed image remain distinguishable. An alignment indicator alone would make them identical.

**First build.** Start at 25° with diag(2,−1). Use a signed readout along v and a contrasting orthogonal segment. Check the residual relative to the matrix scale, report approximate alignment separately and let users snap to a known exact example.

**Design decision from Gradients.** Draw a signed perpendicular ruler through the projected tip. Turn through an eigenline in small increments. Show which side the image misses on, including misses smaller than a pixel. Exact snap and a manually chosen near-alignment must have different wording. Keep reversal and collapse distinct even though both have zero perpendicular miss.

**Small screens and input.** Place “Turn the diameter” by the active control. Keep the origin, signed image and perpendicular miss in the same crop. Use an angle input over 180° with a signed scale. If Av vanishes, display ‘Mapped to zero’ and prevent normalisation.

**Verification and fresh case.** With diag(2,−1), the vertical eigenvalue is −1. A quarter-turn has no real eigenline. Ask how many lines survive 3I. Every direction does, so a fixed two-marker answer would be misleading.

**Implementation sketch.** Compare one diameter plus a signed perpendicular guide with an eigenvector field. One diameter keeps reversal and collapse distinguishable at both widths. A tiny miss can overlap visually with the projection tip on the phone, so the signed reading retains additional precision. Use successive normalised vectors only after explicitly asking for another multiplication.

**Model and implementation review.** The vertical probe reverses under diag(2,−1) and collapses under diag(2,0). At 45° the signed misses are −1.5 and −1 respectively. At 89.9° and 90.1° the first map’s miss has opposite signs. The browser drawing exposes a ring at the origin for collapse. Independent learner evidence is pending.

## `svd-low-rank`

**SVD and low rank** · Related maths · [Eigenvectors](linear-algebra.md#eigenvectors), [Norms and projections](linear-algebra.md#norms-and-projections)

### Pilot SVD

**Study question.** How much storage buys a recognisable image? A rotating ellipse can explain the factorisation but cannot by itself explain why truncation sometimes works.

**First view and interaction.** Open a small original monochrome drawing and its rank-k reconstruction under a sliding reveal edge. Adjust the scalar budget or k. Isolate the last added layer and pull apart its row and column profiles. Switch to a checker pattern or seeded texture with fixed intensity limits. Reveal the spectrum when the visitor asks which layer helped most.

**Mathematical contract.** Compute a thin SVD locally for each bundled example. Check its factors by reconstruction. For a matrix with m rows and n columns, allow ranks from zero to min(m,n). Add σᵢuᵢvᵢᵀ in descending order. Display squared Frobenius error `Σ_{i>k} σᵢ²` and factor storage k(m+n+1) versus mn at equal precision. Compute metrics before display clipping. Handle zero energy and repeated singular values. Show when storing factors costs more than storing the image. A small reconstruction error for compressed model weights cannot guarantee downstream accuracy.

**Visual test.** Make “Add one layer” the first action. Keep a selected pixel under the reveal edge. Cross its row and column profiles at that pixel and show how their scaled product adds to the previous value, including negative corrections. Beside the increment group 32 + 1 + 32 stored numbers. Step from rank 15 to 16 and show storage crossing 1,024 even as squared error cannot increase. A wipe alone shows quality without cost.

**First build.** Begin with a 32×32 facade at k = 3. Cache factors per image, add layers in floating point and group equal ink shades into SVG paths. For repeated singular values test the reconstructed subspace or error, since the individual vectors need not be unique.

**Small screens and input.** Place “Add one layer” by the active control. Keep the signed pixel correction and added storage next to the rank control. Make the wipe secondary. Use the reveal control to compare the original and reconstruction. Offer last-layer and residual views plus previous and next rank. State the signed residual colour scale.

**Verification and fresh case.** For diag(4,3), rank one retains 16/25 of energy and leaves error norm 3. Full rank reconstructs exactly within tolerance. Ask which of spectra (5,1) and (4,3) retains more at rank one. Compare 25/26 with 16/25.

**Pilot implementation.** The existing Jacobi solver factors three deterministic 32 × 32 matrices locally. The facade has structured detail, checks can finish early and seeded grain spreads energy across many layers. Keep the signed layer separate from the residual. A layer can make an individual pixel worse while reducing total squared error. Only the ink is quantised. The two factors cost 65 numbers per layer including the strength, even for a zero contribution. Recheck layers 0, 15, 16 and 32 and try a pixel under the original-image reveal.
