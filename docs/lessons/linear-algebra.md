# Linear algebra — the mason's drafting room

Five lessons in one world: a mason's drafting room — drawing boards, compasses,
plumb lines, presses and stone. Linear algebra is what a mason does all day: measure
shadows, strike courses, press stone along the grain, and cut a church front out of
as few courses as will hold it up.

- World canvas: 1920 × 1080 landscape (1080 × 1920 on narrow screens), contain-fitted.
  All coordinates are world coordinates.
- Lettering only through `engraveText` / `writeScript` / `fitLines`; captions through
  `host.captionBox`; running head is the scene's call. Reader-facing words per §11.
- The matrices lesson is the one place 3D appears: volume, orientation and a solid
  turned inside out need a third axis (the lesson's own assumption says so), drawn
  with the kit's `burin3d.js` hachured-solid burin — the same hachure grammar as the
  flat plates.
- Controls are the kit's primitives; a handle that is part of the picture uses
  `draw: false` and is drawn by the scene.
- Each design keeps its lesson object's steps, claims and assumptions
  (`src/content/curriculum/lessons/linear-algebra.ts`).

---

## vectors-and-dot-product — The sundial and the word-rose

**Subject.** A brass sundial on the drafting-room wall. A bronze rod `a` stands on the
gnomon's pivot; the east–west hour line carries the fixed rod `b = (2, 0)`. The shadow
of `a` along `b`'s line is the projection, and the inlaid marble panel under it —
shadow times |b| — is the dot product, counted by geometry. Beside the dial, a second
brass rose: ten word-rods radiating from a pivot, and a query rod the reader turns; a
slate ledger ranks the words by their dot product with the query.

**Moment.** Swing `a` past the right angle and the shadow falls behind the pivot — the
panel flips to cross-hatching, and the dot product goes negative.

**Composition.** (world 1920 × 1080)

- Sundial, left half: dial face centred (620, 560), radius 330, carved with hour lines
  every 15° and a compass star at the pivot. `b` lies along the 3-o'clock hour line
  with its tip at (905, 560) — |b| = 2 units at 142.5 units per unit — engraved *b*.
  Rod `a` stands from the pivot, draggable by its tip, 30° to start, length 2 units.
- Shadow and panel: a plumb scratch from `a`'s tip to `b`'s line marks the shadow's end;
  the panel from the pivot to the shadow's end, extended to |b|, is inlaid marble
  (pale `Wash`), area = shadow × |b|. Beyond 90° the shadow falls behind the pivot and
  the panel is cross-hatched in the second pigment (oxide red), area negative.
- Component strip, under the dial: the same area cut as two strips, a₁b₁ and a₂b₂
  stacked end to end along a ruled bar at (300, 950)–(940, 990), each strip's length
  its product, engraved *a₁b₁ + a₂b₂*. The panel and the strip are the two counts of
  one number; the current value is engraved at (620, 1010), *3.12* at the start.
- Word-rose, right: rose centred (1450, 330), radius 210; ten word-rods of differing
  lengths at hand-placed toy angles, each word engraved at its tip in small caps
  (*stone, arch, plumb, chord, course, mortar, joint, level, square, line*). The query
  rod turns from the same pivot, longer and brighter.
- Ledger, right below the rose: a slate (1240, 620)–(1860, 960) ranking the ten words
  by dot product with the query, each row *word — value*, leader's row ruled heavier.
  A toggle plate under it (1450, 1000): *by reach* / *by direction* — the second sets
  every rod to unit length (cosine ranking).
- Caption: the step's prompt sits in `host.captionBox` at (1180, 990)–(1880, 1040),
  under the ledger toggle; running head *Vectors*.

**Control.**

- Gesture: drag `a`'s tip around the dial (angle and length both free); turn the query
  rod by its handle; flip the toggle plate to compare by direction alone.
- Keyboard: Tab order — rod `a`, query rod, toggle. On `a`, arrows swing it in 5° steps
  and hold Shift+arrows to change its length in half-unit notches (reaching exactly
  double at step 4); on the query, arrows turn it in 5° steps, `[` `]` also; the toggle
  flips with Space. ← → move steps.
- Screen reader: `a` announces "the rod: 30 degrees, twice as long as b"; the query
  announces its angle; the slate is live text so a re-rank is heard.
- Rod `a` uses `createPoint` (x locked nowhere — free 2D on the face), `draw: false`;
  the query rod is a `createDial` (0…360°, detents off), `draw: false`; the toggle is a
  `createChoice` with two options.

**Steps.**

1. *Two arrows* — state: `a` at 30°, b fixed, panel pale, strip cut. Challenge:
   "Compare the two ways of counting the area: the panel and the strip." What changes:
   dragging `a` moves both counts together. Check: at 30° the reader sees panel = strip
   = 3.12, one quantity counted twice.
2. *Edge on* — state: as above. Challenge: "Swing `a` until it casts no shadow on `b`."
   What changes: at 90° the plumb lands on the pivot, the panel empties. Check: the
   reader finds the zero and reads *0* engraved.
3. *Behind* — state: `a` just past 90°. Challenge: "Find where the area turns
   negative." What changes: the shadow falls behind the pivot; the panel flips to
   cross-hatched red. Check: the reader names the angle where the flip happened.
4. *Twice as long* — state: `a` back near 30°, unit length. Challenge: "Double `a` and
   read the numbers." What changes: panel and value double; the engraved *cos* reading
   beside the dial does not move. Check: the reader sees length cancel out of the
   cosine.
5. *The words* — state: toggle at *by reach*. Challenge: "Turn the query until a
   different word leads the ledger." What changes: rows re-rank live; the leader's row
   re-ruled. Check: two different leaders produced by hand.
6. *Cosine* — state: toggle available. Challenge: "Set every rod to unit length and
   find a query where length changed the order." What changes: rods shrink to the rim;
   for some queries the direction-leader differs from the reach-leader. Check: the
   reader finds one such query, or proves the leaders agree everywhere they tried.

**Honesty.** Exact: dot products, shadows and cosines are computed from the rods drawn,
never measured off the plate. Two dimensions only, so they can be drawn — every formula
works unchanged in any dimension. The word vectors are hand-placed toy embeddings chosen
to make the geometry visible, not learned from text; the slate says *toy words* in its
foot rule.

**Anti-generic check.** The stock picture is two arrows from an origin with a shaded
parallelogram and the formula a·b = |a||b|cos θ typeset beside them. This is a sundial:
the dot product is the shadow's marble panel and a strip of component rods you can hold
side by side, and the algebra of similarity is a ranking ledger of word-rods that re-sorts
as you turn a query. No parallelogram formula plate, no free-floating equation.

---

## norms-and-projections — The walled town and the plumb line

**Subject.** A walled town seen from above, drawn on the drafting board. "Close" has
three measured meanings here: by string (L2, a chalk circle), by street paces (L1, a
diamond — you walk along streets, not over rooftops), and by the slowest axis (L∞, a
square). Rings are stricken outward from a point until one first touches the town wall;
where it touches is the closest point, and a plumb line dropped from the touch meets
the wall at a right angle — least squares.

**Moment.** The L1 diamond's first touch lands on a corner that sits on an axis — one
weight comes out exactly zero, and turning the wall never lets that happen any more.

**Composition.** (world 1920 × 1080)

- Town plan, left two thirds: a walled town drawn in plan from (140, 150) to (1160, 940)
  — curtain walls, block hatching, a river cut as a wavy band. The constraint is one
  straight street, the wall line n·w = c, ruled heavy from (330, 860) to (1080, 260)
  at the default turn.
- The point b: a surveyor's peg at (600, 430), engraved *b*.
- Rings: stricken from the peg outward — chalk circles (L2), street-pace diamonds (L1,
  sides along the plan's axes, so a pace-ring is a diamond with corners on the axes),
  squares (L∞, sides parallel to the plan edges). Rings are drawn as fine scratch lines
  by `B.*`, the first to touch the wall drawn heavy; the touch is marked with a chisel
  nick and its distance engraved beside it (1.58 / 1.74 / 1.20 at the default).
- Plumb line: from the touch, a plumb scratch perpendicular to the wall (L2 only —
  the other norms touch at corners, and the plate notes *no plumb here*).
- Origin story, right half: the plan's corner O at (1330, 250) becomes the origin of a
  second small plan (1280, 180)–(1880, 700) where rings grow from O until they touch
  the same street; the touch reads the weights — w = (1.56, 0.90) for circles, and for
  diamonds a corner exactly on an axis, w = (2.08, 0), the axis ruled from O to the
  contact in the second pigment.
- Turn dial and tally: below the small plan, a wall-turn dial `createDial` centre
  (1420, 830), radius 75, stepping the street's direction in 12° turns; a tally board
  (1600, 780)–(1880, 900) engraves *touches on an axis: n of n*.
- Norm selector, bottom left: three measuring tools laid on a shelf — a chalk line
  (L2), a pace-count rod (L1), a square (L∞) — at (240, 1000), (480, 1000), (720, 1000);
  this is `createChoice`, r = 200, `draw: false`.
- Caption: `host.captionBox((900, 1000), 'left')`; running head *Distance*.

**Control.**

- Gesture: pick a measuring tool from the shelf; drag the ring's radius out from the
  peg along a `createPathHandle` rail (0…max, the first touching ring snaps heavy and
  stops there); turn the wall dial to rotate the street and re-count.
- Keyboard: Tab order — shelf, ring rail, wall dial; arrows move the rail and turn the
  dial; `[` `]` pick tools as a shortcut. ← → move steps.
- Screen reader: the shelf is a radiogroup ("measure by string, by paces, by the slowest
  axis"); the rail announces "ring radius 1.2, first touch at 1.58, by string"; the dial
  a slider ("street direction, 36 degrees"); the tally is live text.
- The ring rail is `createPathHandle` (no snaps — the touch is found by the ring, not
  by notches), `draw: false`; the shelf is `createChoice`; the dial is `createDial`.

**Steps.**

1. *By string* — state: tool at L2, rings wound in. Challenge: "Find where the first
   circle touches the street: at a right angle." What changes: dragging the rail grows
   circles; the first touch draws heavy and the plumb meets the street square. Check:
   the reader sees the right angle and reads 1.58.
2. *By paces* — state: tool still L2. Challenge: "Watch the touch slide as the circles
   turn into diamonds." What changes: switching to L1 rounds the rings into street
   diamonds; the first touch lands on a corner straight above the peg's street, at 1.74
   — a different closest point. Check: three touches, one street, named.
3. *By the slowest axis* — state: tool at L2 again. Challenge: "Find the touch with
   squares." What changes: L∞ squares grow; the first square rests a corner on the
   street, nearer than either other — 1.20. Check: the reader states that the three
   norms name three different closest points.
4. *Smallest weights, by string* — state: attention moves to the small plan; rings now
   grow from O. Challenge: "Read both weights at the touch." What changes: the L2 touch
   lies off both axes: w = (1.56, 0.90), both weights alive. Check: neither weight
   reads zero on the plan.
5. *Smallest weights, by paces* — state: as above. Challenge: "Find which weight
   became exactly zero." What changes: the diamond's first touch is a corner on an
   axis; the axis rules from O to the contact; w = (2.08, 0). Check: the reader names
   the zero weight and the word *sparse* appears in the caption.
6. *Turn the street* — state: L1, wall dial live. Challenge: "Turn the street and
   count the touches that land on an axis." What changes: each 12° turn re-touches;
   the diamond's corner stays on an axis every time, jumping between axes past 45°;
   the tally climbs. Check: every turn counted, none between axes.

**Honesty.** Exact: rings, contacts and norms are computed, not drawn by eye; the
engraved distances are the true minima. Everything is in two dimensions — in higher
dimensions the L1 ball's corners multiply, making sparsity even more likely, and the
plate's foot rule says so. The sparsity picture is the constrained form of a penalised
fit: minimising the norm subject to fitting exactly — the plate calls it *the smallest
weight that still fits*.

**Anti-generic check.** The stock pictures are a contour family of nested unit balls
(circle/diamond/square) floating on white, or a scatter plot with a regression line.
This is a town: the norms are ways of walking (string, streets, slowest axis), the
touch is a chisel nick on a wall, and the sparsity result is an axis ruled on a plan.
The rings never float free of the town they are stricken across.

---

## matrices-as-transformations — The cutter's bench

**Subject.** A block of ashlar on the mason's stone-cutting bench, carved with a fixed
number of parallel chisel strokes — the hachure — that never changes count from step to
step. The bench's head turns (the solid rotates under a fixed camera), and each of the
six settings is a different rule the block is put through: rigid, sheared, stretched,
flattened to a slab, composed in one order, then the other. When the rule turns the
solid inside out, the faces that were the block's far side come to the front, marked in
oxide red.

**Moment.** The flattened slab: the chisel strokes crowd together and the block
darkens, and no turning of the bench can find the depth that was taken away.

**Composition.** (world 1920 × 1080)

- Bench and block, left two thirds: a heavy timber bench (200, 640)–(1180, 960) with
  its swan-neck head at (640, 560); the block stands on the head, drawn by the kit's
  3D burin (`src/viz/plate/burin3d.js`), hachured with a fixed stroke count and
  spacing ∝ 1/|det A|. Camera elevation fixed; the solid turns at most 50° either way
  so no face is hidden for good.
- The six settings: engraved on a brass strip along the bench's front rail,
  (240, 985)–(1140, 1030): *rigid · shear · stretch · flatten · turn-then-shear ·
  shear-then-turn* — the current setting's word ruled under. det A engraved beside it
  at (1180, 1005): *det A = 1.00*, lightening the stroke-work when it rises, crowding
  it when it falls, oxide-red hatching when it goes below zero.
- Order swap plate, right of the bench: a hinged brass plate (1330, 620)–(1620, 720),
  engraved *A·B ⇄ B·A*, the two lands shown as two small carved solids side by side —
  the landing places of the block under the two orders, each in its own shallow
  cradle.
- Inside-out study, right: when det A < 0, the turned solid is drawn in oxide red and
  a small plan (1330, 800)–(1660, 980) shows the far side's footprint — the reversal
  counted, not just coloured.
- Caption: `host.captionBox((1300, 1010), 'left')`; running head *Space*.

**Control.**

- Gesture: drag the picture (or the bench rail) to turn the solid within ±50°; flip
  the order plate at the composition setting.
- Keyboard: Tab order — the turn rail, the order plate; arrows turn the solid in 5°
  steps (`[` `]` as shortcuts); Space flips the plate. ← → move steps.
- Screen reader: the rail is a slider ("the bench turns, 50 degrees either way"); the
  plate is a button ("swap the order of the two rules"); the det engraving is live text.
- The turn rail is a `createPathHandle` along an arc under the bench, `draw: false` —
  the bench's own head is the handle's picture.

**Steps.** (each is a starting state + a challenge; the moment is never played for them)

1. *One mark moves all of space* — state: rigid block, strokes at rest spacing.
   Challenge: "Turn the bench a little way, then bring it back." What changes: the
   whole block turns with the handle and rests again. Check: the reader saw every face
   move together — one rule for every point, not for the block alone.
2. *A shear keeps the volume* — state: shear setting. Challenge: "Turn the block and
   judge the strokes: are they denser from the side?" What changes: layers slide over
   each other; stroke density reads equal from every allowed angle. Check: the reader
   says the volume did not change, det A = 1.00 engraved.
3. *Volume is the determinant* — state: stretch setting. Challenge: "Compare the
   strokes with the shear's." What changes: the same strokes spread over twice the
   space; the block looks lighter. Check: det A = 2.00 read beside the strip.
4. *Flat loses information* — state: flatten setting (det A = 0.02). Challenge:
   "Turn the slab and look for the lost depth." What changes: strokes crowd, the sheet
   darkens; no angle recovers a thickness. Check: the reader names what no turning can
   bring back.
5. *Order matters* — state: turn-then-shear, both cradles shown. Challenge: "Flip the
   plate and compare where the two solids land." What changes: the second cradle's
   solid lies in a different place, same volume. Check: the reader states the two land
   differently although det(AB) = det A · det B either way.
6. *Inside out* — state: det A < 0 setting. Challenge: "Turn the solid to see its far
   side." What changes: oxide-red faces come round; the plan shows the reversed
   footprint. Check: the reader names orientation as what turned over.

**Honesty.** Exact: the matrices, det A and the stroke density (∝ 1/|det A|) are
computed, not drawn by eye. Shown in three dimensions because volume, orientation and
a solid turned inside out need a third axis; the 2×2 case is one face of this cube.
The camera stays at a fixed elevation and the solid turns at most 50° either way, so
no face is hidden for good.

**Anti-generic check.** The stock pictures for this lesson are a warping 2D grid with
arrows on its axes, or a glossy 3D cube morphing between rainbow-shaded positions.
This is a stone block on a bench: the honest signal is the chisel strokes' density
against a fixed count, the two orders are two solids in two cradles, and inside-out is
a red far side with its footprint counted on a plan. No warped grid, no rainbow cube.

---

## eigenvectors — The scribing board and the voussoir

**Subject.** A great circular scribing board laid flat on the drafting room's floor.
Forty-eight spokes are struck from the hub to the rim, one per sample direction, and
from each spoke's tip a needle is drawn to where the rule sends it. Almost every
needle leans off its own spoke; the two that lie exactly along it are struck heavier.
A single heavy probe needle swings round the hub on a brass quadrant, and beside the
board a voussoir — the wedge-shaped stone of an arch — is bedded between the probe's
spoke and its image: when the wedge closes, the needle does not lean.

**Moment.** The probe reaches 45°: the voussoir's joint pinches to a line, the cos
climbs to 1, and the eigen-line is struck through the hub in oxide red.

**Composition.** (world 1920 × 1080)

- Scribing board, left: the board's rim from (180, 180) to (1180, 940), centre
  (680, 560), radius 440. Forty-eight spokes struck fine by `B.*`; from each tip a
  needle runs to its image point under the current rule — leaning needles fine, the
  near-eigen ones heavy. Degree marks every 15° on the rim; the hub a compass rose.
- Probe and quadrant: the heavy probe needle on the hub, its tip dragged round the
  rim; a brass quadrant inlay along the board's upper rim, engraved 0°…90°. The probe
  is `createDial` centre (680, 560), radius 440 — the rim itself is the dial,
  `draw: false`.
- Voussoir inset, upper right: (1280, 170)–(1700, 470). The wedge between v and Av
  bedded as a voussoir in a small arch course; its joint gap is the angle, hatched;
  cos(v, Av) engraved beneath, climbing 0.71 → 1.00 as the probe turns. At cos = 1 the
  joint closes and the line through O is struck on the board.
- Rule board, right: three slate plaques stacked (1300, 540)–(1860, 800), engraved
  with the rules this lesson turns through — [[2,1],[1,2]] and [[1,2],[2,1]] and the
  shear and the rotation — the active plaque's border ruled heavy. (The plaque is a
  legend of the step's rule, not a control; steps carry the rule.)
- Power-iteration ledger, lower right: (1300, 850)–(1860, 990). Numbered needles
  v₀…v₄ accumulate here as thin-to-thick rods, and the readout *v · Av* climbs in
  chalk beside them (1.66 → 3.00 over four applications).
- The ram: at the last step only, a stamp-ram above the ledger, (1580, 830); each
  press applies the rule once. `createHold` centre (1580, 860), r = 110, rate one
  application per 0.6 s while held; `draw: false` — the scene draws the ram falling.
- Caption: `host.captionBox((1280, 1020), 'left')`; running head *Directions*.

**Control.**

- Gesture: drag the probe round the rim (its whole travel 0°…90°); at the last step,
  hold the ram to apply the rule again and again.
- Keyboard: Tab order — probe, ram; arrows turn the probe in 1° steps (`[` `]` as
  shortcuts); hold Space/Enter on the ram. ← → move steps.
- Screen reader: the probe is a slider ("the probe: 45 degrees; the joint is closed,
  cos is 1"); the ram is a hold ("hold to apply the rule again"); the ledger is live
  text ("four applications; v · Av has risen to 3.00").
- Steps 1–5 have no ram (it is drawn chalked-out until step 6); the probe stays live.

**Steps.**

1. *The needles* — state: rule [[2,1],[1,2]], forty-eight needles, two heavy.
   Challenge: "Find the needles that do not lean." What changes: nothing until the
   probe moves; the two heavy needles sit at 45° and −45°. Check: the reader spots
   them by weight before any line is named.
2. *The probe* — state: probe at 0°. Challenge: "Turn the probe until its needle lies
   along its spoke." What changes: the voussoir's joint closes, cos climbs to 1, the
   eigen-line is struck. Check: the reader stops at 45° and reads cos = 1.
3. *A flip* — state: rule [[1,2],[2,1]]. Challenge: "Find the direction the rule turns
   inside out." What changes: two eigen-lines appear; on one the needle points back
   through the hub — λ = −1. Check: the reader names the turned-around direction.
4. *A shear* — state: the shear rule. Challenge: "Count the eigen-lines." What
   changes: only the x axis; every other needle leans the same way however far round
   it starts. Check: one line counted, not two.
5. *A rotation* — state: rotation by 40°. Challenge: "Look for a needle that does not
   lean." What changes: needles swirl; none lies along its spoke; the italic note
   reads *the eigenvalues are complex*. Check: the reader performed the search and
   found nothing.
6. *Power iteration* — state: v₀ at 100°, ram live. Challenge: "Apply the rule until
   the needle settles on a line." What changes: each press adds a thinner numbered
   needle and climbs v · Av; within four applications the needle is a degree from the
   45° line. Check: the ledger shows the settle and the climb.

**Honesty.** Exact: the needles, wedges, eigen-lines and readouts are computed from
the matrices shown. The forty-eight needles are sampled directions, so the heaviest
lie *near* an eigen-direction rather than exactly on it; the struck lines and the
readouts are exact. Two by two only — an n × n matrix has up to n eigen-directions and
may have fewer real ones: a rotation by any angle has none.

**Anti-generic check.** The stock picture for eigenvectors is a purple-and-red
"eigenvector visualization" — two ellipses with crossing arrows over a gradient
background. This is a scribing board: directions are spokes you inspect by eye for
lean, the eigen-answer is a joint that physically closes, and power iteration is a ram
you hold while numbered needles thin out in a ledger. No gradient fill, no ellipses,
no arrows floating on colour.

---

## svd-low-rank — The lathe and the facade relief

**Subject.** A church facade carved in relief on a stone slab — the generated 48 × 64
front: wall, door, gable, arch and two round windows. Beside it, the stone-cutting
lathe: a disc scribed with a heavy diameter v₁ and a lighter v₂, perpendicular. The
first three settings are the lathe's three passes on that disc — turn (Vᵀ), stretch
along the axes (Σ), turn into place (U) — and the disc becomes the ellipse that is the
rule's own image of the unit circle. From the fourth setting the slab itself is
rebuilt from k layers of the rule: each layer a column pattern woven against a row
pattern, like plaid.

**Moment.** The arch: rectangles alone cannot draw a round head — it takes k ≥ 6
layers, many straight weavings summed, before the curve appears.

**Composition.** (world 1920 × 1080)

- Facade slab, left: the relief panel (170, 150)–(830, 950), carved as value relief —
  dark stone where the facade is deep, light where shallow; the current k's
  reconstruction drawn over it as a woven pattern, the unrecovered detail left ghosted
  in fine scratch lines. Engraved beneath: *the facade, 48 × 64*.
- Lathe disc, centre: the disc centred (1180, 420), radius 260, mounted on the lathe's
  headstock; its marked diameters drawn heavy (v₁ at 35.4°) and fine (v₂). The three
  passes read left to right along the bed: *turn · stretch · turn into place*, each a
  small station on the bed with its own engraved plate; the active pass's station is
  ruled heavy.
- Ellipse witness, centre right: after U, the disc's ellipse (semi-axes σ₁ = 2.47,
  σ₂ = 0.77) is traced in oxide red over the lathe's own image of the unit circle —
  the two coincide exactly, which is the claim.
- Rank gauge, below the slab: a chisel gauge (200, 990)–(800, 1045) with notches
  1…8; `createDial` centre (500, 1015), radius 40, `draw: false`, the scene draws the
  gauge's finger. Live from step 4; chalked-out before.
- Tally board, bottom right: (1240, 850)–(1880, 1000), planked: *numbers stored
  k(m + n + 1) = 226 of 3,072* at k = 2, and beside it the energy kept — *97 per
  cent* — engraved as a falling scale beam, the beam's tip chasing the share of detail
  kept. Eckart–Young's line engraved at the board's foot: *no rank-2 cut is closer*.
- Caption: `host.captionBox((1240, 1020), 'left')`; running head *Cutting back*.

**Control.**

- Gesture: step 1 — turn the disc until the heavy diameter lands on the bed's axis;
  step 2 — draw the fine diameter's tip out to the stretch; step 3 — turn the ellipse
  into the traced position; steps 4–6 — set the rank gauge and watch the slab rebuild.
- Keyboard: Tab order — disc handle, gauge; arrows turn and notch; `[` `]` step the
  rank by one. ← → move steps.
- Screen reader: the disc handle is a slider ("turning the disc, 35 degrees to the
  axis"); the gauge a slider ("layers kept: 2 of 8"); the tally is live text ("226 of
  3,072 numbers; 97 per cent of the detail").
- The disc handle and the gauge are `createDial`s with `draw: false`; the slab and
  lathe are the scene's.

**Steps.**

1. *Turn* — state: disc at its marked angle, v₁ off-axis. Challenge: "Turn the disc
   until the heavy diameter lies on the bed's axis." What changes: v₂ lands on the
   cross-axis with it — perpendicular diameters, perpendicular axes. Check: the reader
   landed v₁ on the axis and saw v₂ follow.
2. *Stretch* — state: disc axis-aligned. Challenge: "Draw the diameters out to the
   two stretches." What changes: the circle becomes the ellipse, semi-axes 2.47 and
   0.77 engraved at the tips; their product 1.9 = |det A| on the bed's plate. Check:
   both stretches read from the engraving.
3. *Turn again* — state: ellipse unpointed. Challenge: "Turn the ellipse into the
   traced position." What changes: U points the axes without changing their lengths;
   the red trace and the lathe's image coincide. Check: the reader saw the axes stay
   σ₁ and σ₂ through a turn.
4. *Rank one* — state: gauge live, k = 1. Challenge: "Look at what one layer can
   draw." What changes: the wall and door survive as rectangles; gable, arch and round
   windows stay ghosted. Check: the reader names what one layer cannot draw.
5. *A few layers* — state: k = 1. Challenge: "Add layers until the arch appears."
   What changes: rectangles first, then the arch arrives at k ≥ 6. Check: the reader
   reached k ≥ 6 by hand.
6. *Enough* — state: k = 6. Challenge: "Find the fewest layers that keep most of the
   detail." What changes: dropping to k = 2 keeps 97 per cent for 226 of 3,072
   numbers; the beam settles. Check: the reader quotes the tally, not the picture.

**Honesty.** The facade is generated at 48 × 64 for this lesson; a photograph has more
detail and needs more layers to keep the same share of its energy. The measure of
detail is the Frobenius energy — the sum of squared values — and the tally counts
numbers stored, k(m + n + 1), against the whole matrix's mn. The cut is computed in
the browser by one-sided Jacobi rotations: accurate, but too slow for large matrices.

**Anti-generic check.** The stock pictures for SVD/low-rank are a matrix heatmap with
colour-bar and arrows, or PCA scatter ellipses on a gradient. This is a workshop: the
rule is a lathe that turns and stretches a marked disc, and the approximation is a
carved facade rebuilt layer by layer — rectangles first, arch last — with a tally
board counting stored numbers against kept detail. No heatmap, no colour bar.

<!-- END -->