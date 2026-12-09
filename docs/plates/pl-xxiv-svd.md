# Plate XXIV: SVD and low rank

Design, 9 December 2026. Lesson `svd-low-rank`. Desktop, one landscape layout
(1920 × 1080 world). Read [the build brief](../build-tasks/plate-build-brief.md) first.

## The idea in one line

An engraver draws a picture with **parallel lines that swell and thin**. Here the
picture is a matrix, and the plate is re-engraved from its rank-k approximation:
rank one is a single woven plaid (a column pattern times a row pattern), and each
extra layer adds detail: walls and doors first, arches and round windows last.

## Lettering

`PART II · LINEAR ALGEBRA` left, `PL. XXIV.` right; title `THE SINGULAR VALUE
DECOMPOSITION.`; italic subtitle *How much of a matrix can you throw away?*

## The picture

Replace `observatory()` (star copy, and it fails the anti-slop list) with
`facade(rows = 48, cols = 64)` in model.ts: a church front in values 0..1 (1 = ink):
a rectangular wall, a rectangular door, a gable, a round-headed arch over the door,
a round rose window, two small round side windows, a few horizontal courses of
stone. Tested: values in [0, 1], shape 48 × 64, not rank one.

## Figures

- **Fig. 2 · The proof** (centre, large, about 860 × 645 px). States I–III: a circle
  with two marked perpendicular diameters (v₁ heavy, v₂ light) is taken through Vᵀ,
  Σ and U by the pull (`stagesOf`, `mapAtStage`), ending as the ellipse that is A's
  image, its axes engraved and labelled *σ₁ = 2.6*, *σ₂ = 0.7*. A = [[2, 1], [0.5, 1.2]]
  or similar with clearly different σ. States IV–VI: burnished and re-cut as the
  **line engraving** of A_k: 48 horizontal lines, one per row, each line's width
  along its length set by the value (darker = wider, hair at zero, clamped at the
  ends), cut by the kit's burin so they swell and taper. Under the figure, a tally
  in small capitals: *rank 4 · 452 of 3,072 numbers · 91 % of the ink*.
- **Fig. 1 · The original** (left margin, small). The full-rank facade engraved
  the same way, fixed: what "the picture" means.
- **Fig. 3 · One layer** (right roundel, centre (1565, 470), radius 185; leader to
  the proof). States I–III: the unit square under the current stage. States IV–VI:
  the newest layer σ_k u_k v_kᵀ as a **plaid**: u_k as a column of horizontal
  strokes down the left of the roundel, v_k as a row of vertical strokes along the
  top, and their weave inside (cross-hatching whose weight is the product; negative
  products take the second, quieter wash). Italic line below: *layer 4: a column
  pattern times a row pattern*.

## The pull: six states

| State | Name | The figure | Challenge (caption) |
| --- | --- | --- | --- |
| I | *turn* | pull I → II plays Vᵀ: the marked circle turns until v₁ lies on the x axis | Watch which diameter lands on the axis |
| II | *stretch* | II → III plays Σ: the circle stretches along the axes by σ₁, σ₂ | Read the two stretches |
| III | *turn again* | U turns the result into place: A's ellipse | Check the ellipse's axes are σ₁ and σ₂ |
| IV | *rank one* | the proof as A₁: one plaid, the wall and door only | Find what a single layer can draw |
| V | *a few layers* | k chosen with ↶ ↷ (`[` `]`) from 1, 2, 3, 4, 6, 8, 12, 16, 24, 32, 48; default 4; each change burnishes and re-cuts the proof | Add layers until the arch appears |
| VI | *enough* | default k = 12; same control; the tally shows storage against the full 3,072 | Find the fewest layers that keep 95 % of the ink |

("Ink" here is the Frobenius energy, `energyKept`; the codex says so plainly.)

## Live notes

- At III: *every matrix: turn, stretch, turn*.
- In V when the arch first appears (k ≥ 6): *round shapes need many layers*.
- In VI at 95 %: *most of it is in a few numbers*.

## Checks (`checks.ts`, pure, tested)

I–IV: rest at the station. V: at least two changes of k. VI: k with
`energyKept ≥ 0.95`.

## Equations on the plate

The lesson's three `maths` lines; labels *SVD*, *Best rank k*, *Storage*.

## Honesty

Codex tag **exact**: the SVD is computed in the browser (one-sided Jacobi, `svd`).
No other rank-k matrix is closer in the Frobenius norm (Eckart–Young).

## What goes

Old `Scene.tsx`, `form.ts`, `observatory()` and its test; "star-ring, lamp bank,
observatory" copy.
