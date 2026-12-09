# Plate XXI: norms and projections

Design, 9 December 2026. Lesson `norms-and-projections`. Desktop, one landscape
layout (1920 × 1080 world). Read [the build brief](../build-tasks/plate-build-brief.md) first.

## The idea in one line

"Closest" is found by **cutting rings**: contour rings of equal distance are cut
outward from a point, one after another, until a ring first touches a line. Change
the norm and every ring is burnished and re-cut in a new shape (circle, diamond,
square), and the first touch moves: to the foot of a right angle, or onto a corner.

## Lettering

`PART II · LINEAR ALGEBRA` left, `PL. XXI.` right; title `NORMS AND PROJECTIONS.`;
italic subtitle *What is the closest point, and what does close mean?*

## Figures

- **Fig. 2 · The rings** (centre, large; 1 unit = 120 px). States I–III: a point b
  (a small engraved ring with a dot) and a straight line ℓ crossing the figure at a
  slant (a ruled line, the "shore"). Rings of the current norm round b, radius
  0.25, 0.5, … cut outward in order (the engraver's order: one ring at a time),
  thin hairlines, until the **touching ring**: that one is cut heavy, and its
  contact point on ℓ gets a dot and the track wash (a small washed spot). The
  rings stop there: no ring crosses ℓ. In L2, the residual from b to the contact
  is drawn with a right-angle mark at the contact. States IV–VI: burnished and
  re-cut as axes through an origin O (ruled, with unit ticks) and a constraint
  line n·w = c; the rings grow from **O** instead of b, and the contact point is
  the smallest-norm w on the line (`minNormOnLine`, model.ts). When the contact
  lies on an axis, that axis is washed from O to the contact: a sparse answer, one
  weight exactly zero.
- **Fig. 1 · Three unit balls** (left margin). The diamond (p = 1), circle (p = 2)
  and square (p = ∞) of radius one, nested and cut once, each labelled in italic;
  the current norm's ball is cut heavier. A small engraved readout below:
  *‖b − contact‖₁ = …, ‖·‖₂ = …, ‖·‖∞ = …* in states I–III.
- **Fig. 3 · The touch, magnified** (right roundel, centre (1565, 470), radius
  185; leader to the contact point). The touching ring and ℓ, magnified: at p = 2 a
  smooth tangent with the right-angle mark; at p = 1 or ∞ the ring's corner resting
  on the line. Italic line below names what is seen (*a right angle* / *a corner*).

## The pull: six states

| State | Name | The figure | Challenge (caption) |
| --- | --- | --- | --- |
| I | *L2* | p = 2: circles; contact at the foot of the perpendicular | Find where the first circle touches the line: at a right angle |
| II | *L1* | pulling I → II moves p from 2 to 1 continuously (rings re-cut as the mark moves); diamonds; the contact slides onto a corner | Watch the touching point move as the circles turn into diamonds |
| III | *L∞* | pulling II → III moves p from 1 to ∞ through 2 (map the pull so ∞ is reached at the station); squares | Find the touch with squares |
| IV | *smallest weights, L2* | axes, O, constraint line; circles from O; contact off the axes: both weights non-zero | Read both weights at the touch |
| V | *smallest weights, L1* | p = 1: diamonds from O; the contact is a corner on an axis; that axis washed | Find which weight became exactly zero |
| VI | *turn the line* | p = 1; the constraint line turns with ↶ ↷ (`[` `]`, 12° steps); a tally under Fig. 2: *on an axis: 5 of 6 turns* | Turn the line and count the touches that land on an axis |

## Live notes

- At I: *the residual meets the line at a right angle: least squares*.
- In V: *a corner touched first: one weight is zero*.
- In VI when the contact jumps axes: *it jumps from one axis to the other, never between*.

## Checks (`checks.ts`, pure, tested)

I–V: rest at the station. VI: at VI with at least three turns made.

## Equations on the plate (`host.legend`, bottom left)

The lesson's three `maths` lines; labels *The p-norm*, *Projection*, *Smallest norm on a line*.

## Honesty

Codex tag **exact**: rings, contacts and norms are computed (`lpNorm`, `nearestOnLine`,
`minNormOnLine`). Two dimensions only; in high dimensions the L1 ball has far more
corners, so sparse answers are even more likely.

## What goes

Old `Scene.tsx`, `form.ts`; "optical wavefront media, contact flashes" copy.
