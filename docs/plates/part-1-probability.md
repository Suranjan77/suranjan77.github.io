# Part I · Probability: Plates I–V

Designs, 9 December 2026. Read [README.md](README.md) for the conventions every
design assumes. Pigment: `PIGMENT.probability`. Reuse each lesson's `model.ts`
where it already computes what the plate needs.

---

## PL. I · distributions-and-sampling

Title `DRAWING FROM A DISTRIBUTION.`

**Idea.** The CDF is a **chute**: grains fall evenly down a vertical rule, run
across to the engraved ramp F(x), and drop straight to the floor, where they pile
up as stipple. Where the ramp is steep the grains crowd: the pile *is* the density.

- **Fig. 2 · The chute** (centre). Left: a vertical rule 0–1 (u). The ramp F(x)
  engraved as a heavy swelling curve over an x axis. Each grain: a dot at height u,
  a hairline across to the ramp, a hairline down to the floor, where it lands on a
  pile (stacked dots, one column per bin). At most the last 12 grains keep their
  paths; older ones are just dots in the pile.
- **Fig. 1 · Slope is density** (left). The ramp alone, with a slope triangle at
  one point and *p(x) = F′(x)* written under it.
- **Fig. 3 · Equal drops, unequal landings** (roundel, leader to a steep part of
  the ramp). Five equally spaced u-lines meeting the ramp where it is steep and
  where it is flat: the landing gaps differ.

| State | Name | The figure | Challenge |
| --- | --- | --- | --- |
| I | *the rule* | grains sit evenly on the u rule; nothing has fallen | Look at the grains: every height is as likely as any other |
| II | *falling* | pulling I → II lets grains fall, n from 0 to 2,000 | Watch where the grains crowd as they fall |
| III | *the pile* | n = 2,000; the true density cut over the pile as a hairline, the pile washed | Compare the pile with the density curve |
| IV | *exponential* | burnished and re-cut with the exponential ramp | Find where the steep part of the new ramp sends the grains |
| V | *two humps* | a two-component Gaussian mixture | Find the flat stretch of the ramp, and the gap it leaves |
| VI | *steep is dense* | the roundel's comparison is cut and labelled | Read the roundel: equal drops, unequal landings |

Checks: II: rest with n ≥ 1,000. Honesty: **exact** (inverse-CDF sampling, seeded).

---

## PL. II · bayes-rule

Title `BAYES' RULE.`

**Idea.** **A thousand people**, each a small engraved square in a 40 × 25 grid.
The ill are cross-hatched; a positive test lays the wash. Then everyone without the
wash is burnished out, and what is left is the posterior, counted, not computed.

- **Fig. 2 · The thousand** (centre). Cells 18 px with 4 px gaps. Ill = two hatch
  families; well = one family. Positive = wash (true positives and false positives
  alike). Under the grid: *ill 10 · positive 59 · ill and positive 9*.
- **Fig. 1 · Belief** (left). Two engraved measuring rods: prior and posterior,
  0–100 %, with the current values marked.
- **Fig. 3 · The washed cells, counted** (roundel, leader to the grid). Only the
  washed cells, rearranged in a block: ill ones first. *9 of 59 = 15 %*.

| State | Name | The figure | Challenge |
| --- | --- | --- | --- |
| I | *the population* | prevalence 1 %: 10 cells cross-hatched | Count the ill: how rare is it? |
| II | *the test finds the ill* | sensitivity 90 %: 9 of the 10 washed | Find the one the test missed |
| III | *false alarms* | specificity 95 %: about 50 well cells washed | Compare the washed well cells with the washed ill ones |
| IV | *the posterior* | every unwashed cell burnished out; the roundel counts | Read the chance that a positive person is ill |
| V | *a commoner illness* | pulling IV → V raises the prevalence from 1 % to 20 %; cells re-cut | Watch the posterior climb with the prior |
| VI | *test again* | back to 1 %; the 59 positives are tested again (independent errors): a second grid of 59 | Read the posterior after two positives |

Checks: V: rest with prior ≥ 10 %. Honesty: **exact** counts (expected values,
rounded to whole people; say so).

---

## PL. III · lln-and-clt

Title `THE LAW OF AVERAGES.`

**Idea.** **A pile of means.** Draw n numbers from a lopsided parent, find their
balance point, and drop that one grain onto a pile. Whatever the parent, as n grows
the pile narrows into the same bell.

- **Fig. 2 · The pile** (centre). Top band: the parent density engraved (hatched
  under its curve). Bottom band: the pile of 1,500 means as stipple columns, on the
  same x axis. At n ≥ 5 a hairline normal curve N(μ, σ²/n) over the pile, washed.
- **Fig. 1 · One draw of n** (left). n dots on a line and the mean marked by an
  engraved fulcrum (a small triangle): *the balance point*.
- **Fig. 3 · The spread** (roundel, leader to the pile's width). A measuring bar of
  the pile's standard deviation against σ/√n.

| State | Name | The figure | Challenge |
| --- | --- | --- | --- |
| I | *the parent* | an exponential parent; no pile yet | Look how lopsided the parent is |
| II | *n = 1* | the pile is the parent again | Compare the pile with the parent |
| III | *n = 2* | the pile softens | Find the corner that disappeared |
| IV | *n = 5* | nearly a bell; the curve cut | Check the pile against the bell |
| V | *n = 30* | a narrow bell | Read how much narrower the pile is |
| VI | *any parent* | turn buttons choose the parent: exponential, two humps, uniform, a spike; n = 30 | Find a parent that does not make a bell |

Checks: VI: at least two parents seen. Honesty: **exact** sampling (seeded); the
CLT needs finite variance (the codex says so).

---

## PL. IV · entropy-cross-entropy-kl

Title `ENTROPY.`

**Idea.** **Bits are area.** Eight symbols; each is a column whose width is how
often it occurs, p(x), and whose height is the length of its code, −log₂ q(x). The
area of the ledger is the average message length. Coding with the wrong q adds
area: the extra is the KL divergence, cut in the crossing family and washed.

- **Fig. 2 · The ledger** (centre). Eight columns on a baseline, widths p, heights
  −log₂ q (bits ruled up the left, 0–8). Height −log₂ p is cut in one hatch
  family (the entropy); any extra height up to −log₂ q in the crossing family with
  the wash (KL). Totals beneath: *H(p) = 2.41 bits · H(p, q) = 2.97 · KL = 0.56*.
- **Fig. 1 · The code** (left). A binary code tree engraved for q (codeword
  lengths ⌈−log₂ q⌉), each leaf labelled with its symbol.
- **Fig. 3 · One column** (roundel, leader to the tallest column). Width p, height
  −log₂ q, with both dimensions written.

| State | Name | The figure | Challenge |
| --- | --- | --- | --- |
| I | *fair* | p uniform, q = p: every column 3 bits | Read the area: three bits a symbol |
| II | *lopsided* | p skewed, q = p: common symbols get short codes; area shrinks | Find why the area got smaller |
| III | *wrong code* | p skewed, q uniform: extra area washed | Read the price of the wrong belief |
| IV | *learning* | pulling III → IV moves q towards p; the wash burnishes away | Watch the extra area vanish |
| V | *never expected* | q gives one symbol 0.5 % that p gives 12 %: its column shoots up | Find the column that costs the most |
| VI | *not symmetric* | a swap button (`S`) exchanges p and q | Swap them: is the extra area the same? |

Checks: VI: swap used at least once. Honesty: **exact**.

---

## PL. V · maximum-likelihood

Title `MAXIMUM LIKELIHOOD.`

**Idea.** **Each data point casts a vote of surprise.** Over a fitted bell, every
point stands on a stalk as tall as the density at it; −log of that height is its
surprise, stacked into a column at the side. Fitting is making that column as
short as possible.

- **Fig. 2 · The stalks** (centre). Twelve data points on an x axis (seeded), the
  Gaussian N(μ, σ²) engraved over them, a hairline stalk from each point up to the
  curve. At right of the figure, a tall column built from twelve hatched blocks,
  one per point, each −log p(xᵢ) high: *total surprise (NLL) = 21.4*.
- **Fig. 1 · Surprise against μ** (left). NLL as a function of μ (σ fixed),
  engraved, with the current μ marked.
- **Fig. 3 · The surface** (roundel, leader to the column). NLL contours over
  (μ, σ) as a small survey map, the current (μ, σ) a dot, the minimum washed.

| State | Name | The figure | Challenge |
| --- | --- | --- | --- |
| I | *off target* | μ far left, σ = 1 | Find the points that are most surprised |
| II | *centring* | pulling I → II moves μ to the sample mean; the column shrinks | Watch the column as the bell moves |
| III | *too narrow* | σ = 0.3: outer stalks nearly vanish, their blocks shoot up | Find what a too-confident model pays for |
| IV | *too wide* | σ = 3: every stalk short | Compare with the narrow bell |
| V | *the best fit* | μ = mean, σ = the MLE standard deviation; the minimum washed in Fig. 3 | Check the dot sits on the lowest contour |
| VI | *an outlier* | turn buttons move one point outward in steps | Push one point out and watch the fit follow |

Checks: VI: at least two turns. Honesty: **exact**.
