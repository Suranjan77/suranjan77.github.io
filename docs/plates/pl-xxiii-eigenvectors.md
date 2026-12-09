# Plate XXIII: eigenvectors

Design, 9 December 2026. Lesson `eigenvectors`. Desktop, one landscape layout
(1920 × 1080 world). Read [the build brief](../build-tasks/plate-build-brief.md) first.

## The idea in one line

A **field of needles**: every direction v on a circle carries a needle pointing to
Av. Almost every needle leans off its own spoke; where one lies exactly along it,
a straight line is cut right through the plate and washed: an eigen-direction. A
rotation leaves no such line; repeated pulls drag any needle onto the strongest one.

## Lettering

`PART II · LINEAR ALGEBRA` left, `PL. XXIII.` right; title `EIGENVECTORS.`; italic
subtitle *Which directions does a matrix only stretch?*

## Figures

- **Fig. 2 · The needles** (centre, large; O at about (900, 540), unit circle
  radius 150 px). A hairline unit circle. 48 needles (`sweep`, model.ts): each a
  swelling line from v on the circle to Av, with a small barb at Av. Weight by
  alignment: needles close to their own spoke (|cos(v, Av)| near 1) are cut
  heavier, so the eye finds the eigen-directions before they are named. The
  eigen-lines, when revealed, are ruled through O across the whole figure and
  laid with the track wash; λ written in italic at the line's end (*λ = 3*). A
  negative λ: the needle at that spoke points back through O to the other side.
  The image of the circle (the ellipse through the barbs) is a dotted hairline.
- **Fig. 1 · The matrix** (left margin). The unit square and its image under A,
  as in Plate XXII's Fig. 1 but flat; A written below as an engraved 2 × 2 array.
- **Fig. 3 · One needle, magnified** (right roundel, centre (1565, 470), radius
  185; leader to the probe's tip). The probe v and Av with the angle between them
  as a hatched wedge, which closes to a line at an eigen-direction. Below:
  *cos(v, Av) = 0.71*.

## The pull: six states

Matrices: S = [[2, 1], [1, 2]] (λ 3, 1); F = [[1, 2], [2, 1]] (λ 3, −1); shear
H = [[1, 1], [0, 1]]; rotation R by 40°.

| State | Name | The figure | Challenge (caption) |
| --- | --- | --- | --- |
| I | *the needles* | A = S; all needles cut; no lines yet | Find the needles that do not lean |
| II | *the probe* | pulling I → II turns a heavy probe needle from 0° to 45°; the wedge in Fig. 3 closes; at the station the eigen-line is cut and washed | Turn the probe until its needle lies along its spoke |
| III | *a flip* | burnished and re-cut with A = F: two perpendicular lines, one with λ = −1, its needle pointing back through O | Find the direction the matrix turns inside out |
| IV | *a shear* | A = H: one line only (the x axis); every other needle leans the same way | Count the eigen-lines of a shear |
| V | *a rotation* | A = R: no line at all; the needles swirl; italic note *the eigenvalues are complex* | Look for a needle that does not lean |
| VI | *power iteration* | A = S; a start vector v₀ at 100°; each press of ↷ (or `]`) applies A once and normalises: the iterates are cut as numbered needles 0, 1, 2 … (earlier ones stay, thinner); a readout *v · Av = 2.98* | Apply A until the needle settles on a line |

Between stations: II turns the probe continuously; III–VI are burnished and re-cut
on arrival (no morph between matrices).

## Live notes

- At II: *Av lies along v: only stretched, by 3*.
- At III: *λ = −1: stretched by one and turned around*.
- In VI once within 2° of the line: *it settles on the strongest direction*.

## Checks (`checks.ts`, pure, tested)

I: rest at I. II: rest with |cos(v, Av)| > 0.999. III–V: rest at the station.
VI: at VI with at least three applications and the angle to the λ = 3 line < 3°.

## Equations on the plate

The lesson's three `maths` lines; labels *Definition*, *Characteristic equation*, *Power iteration*.

## Honesty

Codex tag **exact**. Two by two only; an n × n matrix has up to n directions.

## What goes

Old `Scene.tsx`, `form.ts`; "polar lighthouse beam, Fox–Li laser cavity, glow" copy.
