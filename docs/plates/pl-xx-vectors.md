# Plate XX: vectors and the dot product

Design, 9 December 2026. Lesson `vectors-and-dot-product`. Desktop, one landscape
layout (1920 × 1080 world). Built like Plates XXII and XXXII: read
[the build brief](../build-tasks/plate-build-brief.md) first.

## The idea in one line

The dot product is an **amount of ink**: a's shadow on b, times b's length, is a
hatched rectangle under the rod, and the same ink counted by components (a₁b₁ +
a₂b₂) is the same rectangle cut in two pieces. Behind the origin the ink is
counter-hatched: negative.

## Lettering

`PART II · LINEAR ALGEBRA` left, `PL. XX.` right; title `THE DOT PRODUCT.`;
italic subtitle *How can one number say how alike two arrows are?*

## Figures

- **Fig. 2 · The shadow** (centre, large; origin O at about (820, 560), 1 unit =
  150 px). b is a horizontal measuring rod from O, engraved as a ruled bar with a
  tick each unit (b = (2, 0) in states I–IV). a is a swelling arrow from O. From
  a's tip a hairline plumb drops to the rod's line, with a small right-angle mark
  at its foot. The **shadow** is the stretch of the rod's line from O to that foot,
  cut as a heavy line. Under the rod hangs the **ink rectangle**: width = the
  shadow (signed), height = |b| (so its area is a·b), hatched in one family and
  laid with the track wash. When the shadow falls behind O the rectangle hangs on
  the other side of O, is hatched in the crossing family and takes the second,
  quieter wash: negative. Beneath, engraved: *a · b = 2.31* (two decimals).
- **Fig. 1 · By components** (left margin, small grid, 1 unit = 55 px). The same a
  and b on a ruled grid, and beside them the two component rectangles a₁ × b₁ and
  a₂ × b₂, hatched and washed the same way (signed), set end to end as one strip.
  Under it: *a₁b₁ + a₂b₂ = 2.31*, the same number as Fig. 2. In states I–IV
  b₂ = 0, so the second piece is bare paper; say so in Fig. 1's italic line
  (*b has no second component here*). In V–VI Fig. 1 shows the query and the top
  word.
- **Fig. 3 · The angle** (right roundel, centre (1565, 470), radius 185; leader to
  the angle arc at O). A protractor half-dial engraved round O, scale marked in
  cosines (1, ½, 0, −½, −1) rather than degrees, with a needle at θ. Below the
  roundel: *cos θ = 0.82*. The needle does not move when only a's length changes:
  that is the lesson of state IV.

## The pull: six states

| State | Name | The figure | Challenge (caption, the step's `prompt`) |
| --- | --- | --- | --- |
| I | *two arrows* | a = 1.8 at 30°, b = (2, 0); rectangle and strip cut | Compare the two counts of the ink: the rectangle and the strip |
| II | *edge on* | pulling I → II swings a from 30° to 90°; at 90° the shadow and the rectangle are burnished out: bare paper | Swing a until it casts no shadow on b |
| III | *behind* | swings on to 140°; the rectangle hangs behind O, counter-hatched, second wash | Find where the ink turns negative |
| IV | *twice as long* | back at 30°, a's length grows from 1.8 to 3.6 along the pull; the rectangle doubles; the needle stays | Double a and read the dial |
| V | *the words* | Fig. 2 is burnished and re-cut: ten word rods from `words` (model.ts) in italic script at their tips; a is the query, a heavier rod. Below Fig. 2, an engraved **ledger**: one hatched bar per word, length = dot product with the query, sorted, the top three washed | Turn the query (↶ ↷) until a different word leads the ledger |
| VI | *cosine* | the word rods are burnished to unit length and re-cut; the ledger re-sorts by cosine; a short line beside each bar shows the rank it had by dot product | Find a query where length changed the order |

Between stations the figure follows the mark continuously (angle in I–III, length
in IV). V and VI are stations only; the query turns with two buttons (`.plate-turns`,
as in Plate XXXII) and the keys `[` and `]`, in 15° steps.

## Live notes

- Resting with the shadow under 0.05: *edge on: no shadow, no ink*.
- In IV after the length changed: *twice the ink, the same angle*.
- In VI when the leader differs from V's: *length no longer counts: only direction*.

## Checks (`checks.ts`, pure, tested)

- I: rest at station I.
- II: rest with |cos θ| < 0.03.
- III: rest with a·b < 0.
- IV: rest at IV with |a| ≥ 3.5 and |cos θ − cos 30°| < 1e-6.
- V: at V, the ledger's leader has changed at least once since arriving.
- VI: at VI, the current query's top word by cosine differs from its top word by
  dot product (test that such a query exists among the 24 turns).

## Equations on the plate (`host.legend`, bottom left)

The lesson's four `maths` lines, labels shortened to fit: *By components*,
*By geometry*, *Projection*, *Cosine*.

## Honesty

Codex tag **exact**: every number is computed from the arrows shown. The words are
hand-placed two-dimensional toys; real embeddings have hundreds of dimensions and
are learned, but the ranking geometry is the same.

## What goes

The lesson's old `Scene.tsx` and `form.ts`; the "collimated beam, solar vane,
lamp" copy in `interaction` and the steps (copy pass: no light, beam or lamp words).
