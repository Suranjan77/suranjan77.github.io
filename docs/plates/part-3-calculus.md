# Part III · Calculus: Plates XI–XVI

Designs, 9 December 2026. Conventions in [README.md](README.md). Pigment:
`PIGMENT.calculus`. The landscape hero (`sketches/plates/landscape.html`) is the
visual reference for XII and XVI: contours, and hachures that run downhill.

---

## PL. XI · derivatives

Title `THE DERIVATIVE.`

**Idea.** **Magnify until it is straight.** A secant through x and x + h turns
into the tangent as h shrinks, and the roundel magnifies the curve at x until it
is indistinguishable from a straight engraved line. A corner never straightens.

- **Fig. 2 · The secant** (centre). f(x) = sin x + 0.3x engraved over a ruled axis.
  The secant through (x, f(x)) and (x + h, f(x + h)) as a ruled hairline across the
  figure, with the rise and run cut as a small hatched triangle (washed).
- **Fig. 1 · The slope, traced** (left). f′ engraved point by point as x has
  visited it (a growing curve).
- **Fig. 3 · The magnifier** (roundel at the point). The curve at ×1 … ×1,000,
  with the tangent laid over it. Below: *×100: the curve is a line*.

| State | Name | The figure | Challenge |
| --- | --- | --- | --- |
| I | *a secant* | h = 1 | Read the slope of the secant |
| II | *shrinking h* | pulling I → II takes h from 1 to 0.001 | Watch the secant become the tangent |
| III | *magnified* | the roundel steps to ×100 | Find the curve in the magnifier |
| IV | *walk the curve* | turn buttons move x in steps; Fig. 1 traces f′ | Find where the slope is zero |
| V | *the slope's curve* | x swept automatically through the range once; f′ complete | Compare f′ with f's hills |
| VI | *a corner* | burnished and re-cut with f = \|x − 1\| + 0.3x at x = 1 | Magnify the corner: does it straighten? |

Checks: IV: a turn reaching |f′| < 0.05. Honesty: **exact**.

---

## PL. XII · gradients

Title `THE GRADIENT.`

**Idea.** A **survey map**. Contours and hachures (short strokes running downhill,
heavier on steep ground) are how engravers drew slope for centuries; the gradient
is simply the hachure turned uphill and measured.

- **Fig. 2 · The map** (centre). f(x, y) a sum of two hills and a saddle; contours
  every 0.25 as swelling lines; hachures between them. A probe point with the
  gradient arrow (heavy, washed), always perpendicular to the contour through it.
- **Fig. 1 · The hill in profile** (left). The surface as stacked profile lines
  (ten slices, back to front, hidden parts left out), the probe marked.
- **Fig. 3 · Two slices** (roundel, leader to the probe). The profile along x and
  along y through the probe, with their slopes ∂f/∂x and ∂f/∂y written.

| State | Name | The figure | Challenge |
| --- | --- | --- | --- |
| I | *the map* | no probe | Find the steepest ground by the hachures |
| II | *uphill* | probe placed; gradient arrow cut | Check the arrow crosses the contour at a right angle |
| III | *two slices* | roundel shows both partials | Read the arrow's two components in the slices |
| IV | *any direction* | a direction u turned by buttons; ∇f · u written | Turn u until the climb is steepest |
| V | *crowded contours* | turn buttons move the probe along a path | Find where the arrow is longest |
| VI | *flat ground* | probe on the saddle: the arrow vanishes | Find a place with no uphill |

Checks: IV: |angle(u, ∇f)| < 8°. Honesty: **exact**.

---

## PL. XIII · chain-rule-computational-graphs

Title `THE CHAIN RULE.`

**Idea.** A **train of linked gears**: one neuron's squared error drawn as a
chain of nodes; each link carries its local ratio, and a nudge at the input turns
the output by the product of the ratios. A finite nudge, measured, agrees.

- **Fig. 2 · The chain** (centre). Nodes x → z = wx + b → a = σ(z) → L = (a − y)²,
  each an engraved box with its forward value; under each link, its local
  derivative in italic. Backward values (∂L/∂·) written under the nodes in the
  wash colour, cut from right to left.
- **Fig. 1 · The nudge** (left). The measured (L(w + h) − L(w))/h for h = 10⁻⁴
  beside the chain-rule product, to five decimals.
- **Fig. 3 · The sigmoid's slope** (roundel at the σ node). σ engraved with the
  tangent at z: the local derivative σ′(z) as a slope triangle.

| State | Name | The figure | Challenge |
| --- | --- | --- | --- |
| I | *forward* | values cut node by node | Follow the value from x to the loss |
| II | *local slopes* | each link's derivative written | Find the link that shrinks a change the most |
| III | *backward* | ∂L/∂ cut right to left; ∂L/∂w = product | Multiply along the chain to get ∂L/∂w |
| IV | *check it* | Fig. 1 nudge appears | Compare the nudge with the product |
| V | *two paths* | burnished and re-cut: x feeds two branches that rejoin; the two products add | Find why the two paths add |
| VI | *a long chain* | ten sigmoids in a row; link line weight ∝ \|local derivative\| | Watch the change fade along the chain |

Honesty: **exact**.

---

## PL. XIV · jacobians

Title `THE JACOBIAN.`

**Idea.** **Every smooth warp is a matrix up close.** A ruled grid is warped; the
roundel magnifies one tiny cell, which becomes a parallelogram whose edges are the
Jacobian's columns. As on Plate VIII, the hatching is conserved ink: it crowds
where the warp shrinks area, and det J is the area ratio.

- **Fig. 2 · The warped grid** (centre). The map F(x, y) = (x + 0.3 sin 2y,
  y + 0.3 sin 2x) blended by strength s; each grid cell hatched with a fixed amount
  of ink (so density shows 1/det J).
- **Fig. 1 · Before** (left). The unwarped grid and the probe cell.
- **Fig. 3 · One cell, magnified** (roundel). The cell under F and its
  parallelogram J·cell laid over it, columns J e₁ and J e₂ as arrows;
  *det J = 1.38*.

| State | Name | The figure | Challenge |
| --- | --- | --- | --- |
| I | *the grid* | s = 0 | Look at the ruled grid before the warp |
| II | *warping* | pulling I → II: s from 0 to 1 | Watch straight lines bend |
| III | *up close* | roundel at ×20: cell ≈ parallelogram | Find the curve in the magnified cell |
| IV | *move the point* | turn buttons move the probe | Find a cell that shrinks |
| V | *area* | tally: measured area ratio vs det J | Compare the measured area with det J |
| VI | *a fold* | burnished and re-cut with F(x, y) = (x² − y², 2xy) near the origin: det → 0 | Find where the cells collapse |

Honesty: **exact** (J computed analytically, area measured by polygon).

---

## PL. XV · taylor-and-curvature

Title `TAYLOR AND CURVATURE.`

**Idea.** A curve is hugged by a line, then a parabola. The parabola's curvature
λ sets how big a step can be: below 2/λ the steps zigzag inward, above it they
zigzag out off the plate.

- **Fig. 2 · The fit and the steps** (centre). f engraved; the 0th, 1st and 2nd
  order approximations at x₀ as ruled hairlines (only the current order heavy).
  In IV–VI: the parabola f = ½λx², and the descent path x ← x − ηf′ cut as a
  zigzag of numbered steps.
- **Fig. 1 · The step ruler** (left). η on a ruler with marks at 1/λ and 2/λ.
- **Fig. 3 · The error** (roundel at x₀). f minus the approximation, magnified,
  hatched: the gap shrinks faster with each order.

| State | Name | The figure | Challenge |
| --- | --- | --- | --- |
| I | *a level* | 0th order | See how soon the flat line leaves the curve |
| II | *a tangent* | 1st order | Compare how far the tangent stays close |
| III | *a parabola* | 2nd order | Find where the parabola leaves the curve |
| IV | *small steps* | η = 0.5/λ: smooth approach | Count the steps to the bottom |
| V | *zigzag* | pulling IV → V: η to 1.9/λ: oscillating approach | Watch the steps cross the bottom |
| VI | *too far* | η = 2.2/λ: the zigzag runs away | Find the step size where it fails |

Checks: VI: rest with η > 2/λ. Honesty: **exact**.

---

## PL. XVI · gradient-descent-optimisers

Title `FOUR WAYS DOWN.`

**Idea.** The landscape hero's **plan and section**: a ravine as a survey map with
hachures, four routes down cut in four line characters (SGD a plain swelling line,
momentum a double line, RMSProp a dotted line, Adam a line with ticks), and the
section along the winner beneath.

- **Fig. 2 · The plan** (centre). Contours and hachures of the current landscape;
  the minimum's basin washed. Routes cut step by step (the pull runs time).
- **Fig. 1 · Loss by step** (left). Four engraved curves, the same four characters.
- **Fig. 3 · Section** (roundel, leader to the route's end). Height along the
  current route.

| State | Name | The figure | Challenge |
| --- | --- | --- | --- |
| I | *the ravine* | no routes | Find the floor of the ravine by its hachures |
| II | *SGD* | pulling I → II runs 200 steps of SGD | Watch it zigzag across the ravine |
| III | *momentum* | momentum added | Find where momentum overshoots |
| IV | *RMSProp* | added | Compare the step lengths along the floor |
| V | *Adam* | added; all four visible | Find which arrives first |
| VI | *other ground* | turn buttons: ravine, Rosenbrock, a saddle | Find where the plain gradient gets stuck |

Checks: VI: two landscapes seen. Honesty: **exact** (deterministic, no minibatch
noise; the codex says SGD here has no stochastic part).
