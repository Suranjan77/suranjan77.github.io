# Part IV · Classical machine learning: Plates XVII–XXII

Designs, 9 December 2026. Conventions in [README.md](README.md). Pigment:
`PIGMENT["classical-ml"]`; the second class takes the quieter second wash. Two
classes are always marked twice: by wash **and** by mark (filled dot vs open
ring), so the plate reads without colour.

---

## PL. XVII · regression

Title `FITTING A LINE.`

**Idea.** **Error is ink.** Each residual is the side of a real square, hatched;
least squares is the line that uses the least ink. Then the line becomes a soft
boundary: logistic regression as graded hatching across the plane.

- **Fig. 2 · The squares** (centre). Twelve points, the line, and each point's
  residual square hatched (wash on the largest). Tally: *ink: 14.2 square units*.
- **Fig. 1 · Ink against the intercept** (left). The total ink as a function of the
  intercept (slope fixed), a parabola with the current value marked.
- **Fig. 3 · One square** (roundel, leader to the largest square). Its side = the
  residual, written.

| State | Name | The figure | Challenge |
| --- | --- | --- | --- |
| I | *a bad line* | a flat line | Find the point that costs the most ink |
| II | *settling* | pulling I → II moves the line to least squares; squares shrink | Watch the total ink fall |
| III | *the bottom* | Fig. 1's parabola at its minimum | Check the line sits at the bottom of the parabola |
| IV | *an outlier* | turn buttons move one point up in steps; the fit is re-cut | Watch one big square drag the line |
| V | *two classes* | burnished and re-cut: two classes on a plane, the logistic probability as graded hatching (denser = surer), the 0.5 contour cut | Find where the model is unsure |
| VI | *turn the weights* | turn buttons rotate w | Turn w until the boundary separates the classes best |

Checks: VI: accuracy ≥ 90 %. Honesty: **exact** (closed-form least squares; logistic
fitted by Newton's method, seeded).

---

## PL. XVIII · bias-variance-overfitting

Title `BIAS AND VARIANCE.`

**Idea.** A **sheaf** of twenty fits, each to a fresh sample of the same truth.
The sheaf's width is variance; the gap between its mean (one heavy line) and the
truth (dashed) is bias, hatched.

- **Fig. 2 · The sheaf** (centre). Truth: sin curve dashed. Twenty hairline fits of
  polynomial degree d; their mean heavy; the bias gap hatched and washed.
- **Fig. 1 · The U** (left). Train and test error against degree 1–12, engraved
  curves, current degree marked.
- **Fig. 3 · At one x** (roundel, leader to x = 0.8). The twenty fits' values as
  stipple on a vertical rule; the mean and the truth marked.

| State | Name | The figure | Challenge |
| --- | --- | --- | --- |
| I | *one fit* | d = 3, one sample | Compare one fit with the truth |
| II | *stiff* | d = 1, twenty samples: narrow sheaf, big gap | Find the bias |
| III | *about right* | d = 3 | Find the degree where both are small |
| IV | *wild* | d = 9 | Watch the sheaf spread |
| V | *the U* | pulling IV → V sweeps d through 1 … 12; Fig. 1 marks it | Find the bottom of the test curve |
| VI | *more data* | d = 9; turn buttons: n = 15, 30, 60, 120 | Find how much data tames degree nine |

Checks: VI: n = 120 seen. Honesty: **exact** (seeded samples).

---

## PL. XIX · k-nearest-neighbours

Title `NEAREST NEIGHBOURS.`

**Idea.** A ring is cut outward from the query until it holds k points (the rings
of Plate VII); the vote decides. Sliding k redraws the map of regions.

- **Fig. 2 · The ring** (centre). Sixty points of two classes; the query; its
  k-ring; the regions as two washes with the boundary cut.
- **Fig. 1 · The vote** (left). k tally marks per class.
- **Fig. 3 · The ring, magnified** (roundel).

| State | Name | The figure | Challenge |
| --- | --- | --- | --- |
| I | *the points* | no query | Guess the class of the empty middle |
| II | *one neighbour* | k = 1 | Find the nearest point |
| III | *five* | k = 5 | Read the vote |
| IV | *the map, k = 1* | regions for k = 1: jagged | Find an island made by one point |
| V | *the map, k = 15* | pulling IV → V raises k to 15: smoother | Watch the islands vanish |
| VI | *another distance* | swap (`S`) L2 ⇄ L1: diamonds | Find a point whose class changes |

Honesty: **exact**.

---

## PL. XX · support-vector-machines

Title `THE WIDEST ROAD.`

**Idea.** Of all separating lines, the **widest road** between the classes: two
cut kerbs, the road hatched, the support vectors ringed. Only they hold the road.

- **Fig. 2 · The road** (centre). Two classes; the road; support vectors with a
  double ring. In V–VI the boundary is a curve (kernel), kerbs as contours.
- **Fig. 1 · A sheaf of separators** (left). Eight lines that all separate the
  classes; the SVM's one heavy.
- **Fig. 3 · A support vector** (roundel). One touching the kerb.

| State | Name | The figure | Challenge |
| --- | --- | --- | --- |
| I | *many lines* | Fig. 2 shows the sheaf too | Which separator would you trust? |
| II | *the road* | the maximum-margin road | Find the points that touch the road |
| III | *the rest don't matter* | turn buttons move a far point; the road stays | Move a point that is not on the kerb |
| IV | *soft margin* | pulling III → IV lowers C: points inside the road | Find what a small C allows |
| V | *a curved road* | polynomial kernel, degree 3, on ringed data | Find the curve in the road |
| VI | *islands* | RBF kernel | Find the islands |

Honesty: **exact** (the existing SMO solver).

---

## PL. XXI · decision-trees

Title `TWENTY QUESTIONS.`

**Idea.** Each question is a **cut** across the plane; the tree beside it grows
like a botanical drawing, a branch per question.

- **Fig. 2 · The cuts** (centre). Points of two classes; axis-aligned cuts
  engraved; regions washed by majority.
- **Fig. 1 · The tree** (left). Nodes as small engraved boxes with the question
  (*x < 0.42?*), leaves with the class mark.
- **Fig. 3 · Impurity** (roundel). Gini gain against the threshold for the current
  split, the best marked.

| State | Name | The figure | Challenge |
| --- | --- | --- | --- |
| I | *the points* | no cut | Find a single cut that helps most |
| II | *try a cut* | pulling I → II sweeps the threshold; Fig. 3 traces the gain | Find the threshold with the highest gain |
| III | *the best cut* | best first split | Check the cut sits at the peak |
| IV | *three deep* | depth 3 | Read the tree as questions |
| V | *too deep* | depth 8: tiny boxes round single points | Find a box that holds one point |
| VI | *test points* | twenty new points stippled; accuracy by depth written | Find the depth that does best on new points |

Honesty: **exact**.

---

## PL. XXII · random-forests

Title `A FOREST.`

**Idea.** Many shaky trees, **overlaid**: each tree's cuts as hairlines, and the
vote as hatching density (unanimous = three families, split = one).

- **Fig. 2 · The vote** (centre). The data; all trees' boundaries as hairlines;
  the majority vote as graded hatching, the 0.5 contour cut.
- **Fig. 1 · Error by forest size** (left). Out-of-bag error against trees, 1–100.
- **Fig. 3 · One point's vote** (roundel). Tally marks per class.

| State | Name | The figure | Challenge |
| --- | --- | --- | --- |
| I | *one tree* | 1 tree on a bootstrap sample | Find the blocky corners |
| II | *its sample* | the bootstrap: chosen points heavier, unchosen stippled | Find the points this tree never saw |
| III | *five trees* | 5 | Find where the trees disagree |
| IV | *growing* | pulling III → IV: 5 → 100 trees | Watch the boundary smooth |
| V | *the vote* | 100 trees, the graded hatching | Find the least sure place |
| VI | *the error* | Fig. 1 complete | Find where adding trees stops helping |

Honesty: **exact** (seeded bootstraps).
