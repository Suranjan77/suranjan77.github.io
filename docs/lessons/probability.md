# Probability — the granary and the mill

Five lessons in one world: a working mill and granary yard. Every subject in this topic
is something that moves, pours, sifts or weighs — grain is the honest material for
probability, because randomness is what grain actually does.

- World canvas: 1920 × 1080 landscape (1080 × 1920 on narrow screens), contain-fitted by
  the sheet. All coordinates below are world coordinates.
- Lettering on the plate only through `engraveText` / `writeScript` / `fitLines`; the
  running head is the scene's call; captions go through `host.captionBox`.
- Reader-facing words follow the §11 table — the internal names below (plate, hachure,
  state, pull) never appear on the canvas.
- Each design keeps the lesson object's steps, claims and assumptions
  (`src/content/curriculum/lessons/probability.ts`); only the picture and the controls
  are new.
- Controls are the kit's primitives (`src/viz/plate/controls/`): `createDial`,
  `createHold`, `createChoice`, `createPathHandle`, `createPoint`. A control whose handle
  is part of the picture passes `draw: false` and is drawn by the scene.

---

## bayes-rule — The sieve and the cart

**Subject.** A town plan of a thousand households and a great shaking sieve. The sieve
is the test: its mesh is fine enough to let the ill through nine times in ten, but it is
not fine enough to stop every healthy householder — some of them tumble through too.
Everything that passes lands in the iron cart. The cart is the positives.

**Moment.** The cart is mostly healthy people: fifty well householders against nine
ill ones, all counted by eye, none computed.

**Composition.** (world 1920 × 1080)

- Town plan slab, left two thirds: a stone-cut plan from (140, 170) to (1220, 845),
  a 40 × 25 grid of household lots, each 27 units. Ill lots are cross-hatched by `B.*`
  (the cross-hatch reads as a shuttered door); healthy lots carry one shallow hatch
  stroke each. Lane lines between blocks are cut as fine burin lines at (560, 170)–(560, 845)
  and (980, 170)–(980, 845) so the grid reads as a town, not graph paper. The plan is
  bordered by `borderInk`; its title is engraved above at (680, 140), small caps:
  *A thousand households*.
- Prevalence wheel, top right: `createDial` centre (1470, 265), radius 95, drawn as a
  cast-iron wheel with spoke notches; the rim is engraved with the rate it stands for.
  Dial maps 0.005…0.40 to the wheel's turn, `valueText` engraves the rate as a plain
  fraction ("2 in 100 households are ill"). `draw: false` — the scene draws the wheel.
- Sieve, right centre: a tilted riddle spanning (1400, 470)–(1790, 620), mesh drawn as
  a woven lattice by `Wash` stipple; households that pass fall from its lower lip.
  `createHold` at (1595, 545), r = 130, `draw: false`; the scene draws the sieve and
  shakes it while the hold is down. Rate: a full shake ≈ 4 s.
- Cart, bottom right: an iron cart on wheels, body (1440, 700)–(1770, 905). Passing
  households drop in as little hatched figures; the ill settle at the bottom of the cart
  first (drawn cross-hatched), the healthy stack above them.
- Tally board, right of the cart foot: a planked board (1395, 930)–(1800, 1005) engraved
  with the running count — *ill 9 · well 50 · in the cart 59*. This board replaces the
  old prior/posterior bars; nothing here is a bar chart.
- Second (small) plan inset for the last step: (150, 890)–(700, 1015), the same 59
  households re-laid as a shallow row of 59 lots, used when the positives are tested again.
- Running head: *Bayes' rule* in `FONTS.roman` small caps; the step's prompt sits in
  `host.captionBox` at (140, 995)–(1330, 1045), under the town plan. The second-sieve
  inset appears only in the last step, where the cart's story moves onto the small plan.

**Control.**

- Gesture: hold the sieve to shake it — households run onto the mesh and the sifted
  fraction falls into the cart while held; release to stop. Turn the prevalence wheel to
  re-lay the town at a new rate. In the last step the hold re-shakes the small plan's
  second sieve.
- Keyboard: Tab reaches the wheel, then the sieve; arrow keys turn the wheel in its step,
  hold Space/Enter on the sieve to shake. The ← → page keys still move steps.
- Screen reader: the wheel is a slider ("how common the sickness is, 1 in 100 households
  to 40 in 100"); the sieve is a button-like hold ("shake the sieve to run the test over
  the town"); the tally board text is live so the count is announced as it grows.
- Step changes reset the shake; the wheel keeps its value across steps (the story needs
  it to).

**Steps.** (each is a starting state + a challenge; the moment is never played for them)

1. *The population* — state: town at 1 in 100 ill; ten cross-hatched lots, wheel set at
   the bottom of its travel. Challenge: "Count the ill: how rare is it?" What changes:
   nothing until the wheel is turned. Check: the ten shuttered lots are findable by eye;
   the wheel reads 1 in 100.
2. *The test finds the ill* — state: as above, sieve still. Challenge: "Shake the sieve
   and find the ill house the mesh let stay." What changes: holding the sieve sifts the
   town; 9 of the 10 ill fall into the cart, one ill lot keeps its place on the plan
   (the false negative, visible as the one unshaken shutter). Check: the cart holds 9
   figures, all cross-hatched.
3. *False alarms* — state: 9 ill in the cart, town not yet fully sifted. Challenge:
   "Keep shaking. Compare the healthy figures in the cart with the ill ones." What
   changes: the sift completes; ~50 healthy households tumble through, the cart's stack
   now mostly plain-hatched; the tally board climbs to *ill 9 · well 50*. Check: the
   healthy outnumber the ill in the cart more than five to one, by eye.
4. *The posterior* — state: sift complete. Challenge: "Read the chance that a household
   in the cart is ill." What changes: the ill are drawn to the cart's floor, the tally
   board engraves *9 of 59 — about 1 in 7*. Counted, not computed. Check: the reader can
   state 9 of 59 from the board alone.
5. *A commoner illness* — state: cart full at prevalence 1%. Challenge: "Turn the wheel
   up until the sickness is common, and watch what happens to the cart." What changes:
   turning the wheel past ~1 in 5 re-lays the town (200 ill lots), the cart empties and
   refills as the shake runs again; 180 of 220 in the cart are ill; the board reads
   *about 4 in 5*. Check: the reader stops the step with the wheel at 1 in 5 or more.
6. *Test again* — state: back at 1% prevalence, the 59 cart households re-laid on the
   small inset plan. Challenge: "Shake the small sieve. How many who test positive twice
   are ill?" What changes: the second shake sifts the 59 (errors independent of the
   first): ~8 ill and ~3 well remain; the board reads *8 of 11 — the first answer became
   the second question*. Check: 8 of 11 is legible on the board.

**Honesty.** Exact where it counts: every figure is a seeded expected count
(`town(prevalence, n = 1000, seed)`, `sift(households, sensitivity = 0.9,
specificity = 0.95, seed)`, so `posterior(0.01, 0.9, 0.95) ≈ 0.1538` = 9/59), rounded
to whole households so the groups add up — the rounding moves the posterior by a few
percent at most. Sensitivity and specificity are treated as known exactly; real tests
carry uncertainty. The second test's errors are independent of the first given the state
of health; real repeat tests are correlated, which would make a second positive worth
less. The picture says "counted", and it is.

**Anti-generic check.** The stock pictures for Bayes are a 2×2 confusion grid and a bar
of priors. This is neither: the counts live as households on a town plan, the test is a
physical sieve you shake, and the posterior is a stack of people in a cart with a carved
tally board — you read a proportion by looking into a cart, not by dividing cells or
reading a bar's height. No cell, no bar, no 2×2 anywhere on the plate.

---

## distributions-and-sampling — The hopper and the ramp board

**Subject.** A mill's grain chute. Evenly spaced grains are held in a vertical u-rule
(the supply of uniform draws), released by a hopper gate, run across a carved ramp board
(the cumulative distribution F) and dropped from the board's underside into bins on the
mill floor, where they pile up. Swap the board and the same grain makes a different
distribution.

**Moment.** Where the board is steep, the heap is tall — the crowd of landings *is* the
density, built one grain at a time.

**Composition.** (world 1920 × 1080)

- U-rule, upper left: a vertical graduated staff from (215, 150) to (215, 760), engraved
  0 at the bottom and 1 at the top, with notches at every 0.1. Grains rest in it as
  evenly spaced dots on the staff line; this is the hopper's supply, `draw: false`
  handles are the grains themselves (they are `Wash` stipple dots, not control art).
- Hopper and gate, top centre: a funnel mouth over the rule's foot at (300, 120)–(560, 260),
  with a slide gate drawn across its throat at (430, 255). The gate *is* the hold
  control: `createHold` at (430, 258), r = 90, `draw: false`; the scene slides the gate
  while held and grains pour from the throat.
- Ramp board, centre: a thick carved board spanning (560, 330)–(1500, 700). Its upper
  surface is the curve F(x) cut in relief: for the uniform-then-exponential-then-mixture
  story the board itself is replaced between steps (see Control). Grains run along the
  surface at their u-height (a grain entering at height u travels to x = F⁻¹(u) on the
  board's shoulder) and drop from the board's underside lip at that x.
- Floor and bins, bottom: bin walls cut as shallow chases in the floor flagging along
  y = 950, from x = 560 to x = 1500, each bin 23.5 units wide (40 bins over the window
  −4…4). Piles grow upward from y = 950 as stippled columns; at step 3 the true density
  p(x) is laid over the piles as an engraved curve and the area under it is shaded with
  `Wash`.
- Fig. 3 inset, upper right: (1560, 150)–(1850, 420) — a small cut panel showing five
  equally spaced drops from a flat u-line meeting a steep and a flat stretch of curve,
  with unequal landing gaps on a little axis below. Engraved, appears at step 6 only.
- Caption: `host.captionBox((560, 1010), 'left')`; running head *Sampling* in small caps.
- The window −4…4 is labelled on the floor edge at (560, 985) and (1500, 985).

**Control.**

- Gesture: hold the gate to pour (n climbs while held, to 2,000 seeds); the board swap
  happens between steps, not by the reader's hand.
- Keyboard: Tab reaches the gate; hold Space/Enter to pour. ← → move steps.
- Screen reader: the gate announces "hold to pour grain; n draws: 0 to 2,000"; the bins'
  counts are not announced per-bin (too many), the caption carries the claim.
- The u-rule grains are decoration of state, not controls; the only live handle is the gate.

**Steps.**

1. *The rule* — state: grains evenly spaced on the u-rule, none fallen. Challenge:
   "Look at the grains: every height is as likely as any other." Check: spacing is
   visibly even along 0…1; the floor is empty.
2. *Falling* — state: as above. Challenge: "Hold the gate and watch where the grains
   crowd as they fall." What changes: grains cross to the board, drop, stack; n climbs
   toward 2,000; landings crowd under the board's steepest stretch. Check: the reader
   holds the step long enough for ≥ 1,000 grains (n readout engraved under the gate).
3. *The pile* — state: n = 2,000. Challenge: "Compare the pile with the density curve."
   What changes: p(x) is engraved over the piles, piles shaded. Check: columns track the
   curve — tall under the steep shoulder, short under the flat.
4. *Exponential* — state: new board cut in (steep at the left, flattening right).
   Challenge: "Find where the steep part of the new board sends the grains." What
   changes: same pour, crowd shifts to the left, pile thins rightward. Check: the reader
   names the steep end before piling.
5. *Two humps* — state: mixture board (two climbs, flat stretch between). Challenge:
   "Find the flat stretch of the board, and the gap it leaves." Check: a visible thin
   gap in the pile under the flat stretch.
6. *Steep is dense* — state: Fig. 3 inset appears. Challenge: "Read the panel: equal
   drops, unequal landings." Check: the reader connects equal u-gaps to unequal x-gaps
   and says the crowd of landings is the density.

**Honesty.** Exact: every grain is a seeded inverse-CDF draw (same seed, same pile) and
the curve is the distribution's own p(x), never fitted. The window is bounded (−4…4):
tails are clipped from the picture but included in the CDF. The two-hump inverse CDF is
found numerically by bisection — an approximation to the picture's smoothness, invisible
at bin width. The pile wobbles about the truth by sampling error; that wobble is the
lesson, not a defect.

**Anti-generic check.** The stock picture for sampling is a row of dice with a bar
histogram beside it, or a "probability distribution" bell with a dartboard. This is
neither: the mechanism is a chute — uniform supply, a carved transfer curve, gravity —
so the density emerges as physical height of grain rather than being drawn first and
sampled second. Nothing here is a dartboard, and the histogram is a pile you watched
build.

---

## lln-and-clt — The weighbridge and the chalk wall

**Subject.** The mill's weighbridge. Each sack is filled from the bin with n scoops and
its weight is chalked on the wall as a tally stroke. The crank sets n; the grain in the
bin can be swapped — lumpy, two kinds mixed, level, or a single spike. Whatever the
grain, the chalk wall becomes the same bell.

**Moment.** Whatever the grain, the chalk tally becomes the same bell — and at n = 30 it
is five and a half times narrower than the parent, exactly √n.

**Composition.** (world 1920 × 1080)

- Parent band, top: the bin's grain shown as a hatched band under its density curve,
  (200, 130)–(1150, 400); the parent's μ and σ are engraved at its right edge
  (*mean 0.19, spread 0.18* at the exponential). The bin's mouth feeds a scoop wheel at
  (1180, 300).
- Weighbridge, centre left: a plank bridge on a stone fulcrum at (420, 620)–(1180, 780),
  beam and counterweight drawn; a sack sits on the platform. Each sack's weight is
  conveyed up a chalk chute to the wall.
- Crank, right of the bridge: `createDial` centre (1330, 700), radius 85, drawn as a
  crank handle on a gear; it sets scoops per sack, values 1, 2, 5, 30 as detent notches
  (step snapped to the four values), engraved *1 · 2 · 5 · 30 scoops*. `draw: false`;
  the scene draws the crank turning.
- Chalk wall, right half: plaster wall (1430, 130)–(1870, 830). Sack weights are chalked
  as tally strokes in 48 columns; at steps 3 and 5 the normal curve N(μ, σ²/n) is drawn
  over the tally in red chalk and the tally shaded, `σ/√n` engraved beneath at step 5.
  1,500 sacks per setting, seeded.
- Grain swap, bottom left: four grain scoops laid on a shelf at (220, 880)–(760, 990) —
  exponential (lumpy, poured to one side), two-kinds mixed, level, spike. This is
  `createChoice` at (490, 935), r = 240, options laid at each scoop's position,
  `draw: false`; the scene draws the scoops and swaps the bin's grain when one is
  picked. Live from step 6 only; earlier steps grey it (drawn chalked-out).
- Caption: `host.captionBox((1180, 1010), 'right')` under the wall; running head
  *Averages*.

**Control.**

- Gesture: turn the crank to set scoops per sack; from step 6, pick a grain scoop.
- Keyboard: Tab reaches the crank then the scoops; arrow keys turn the crank through its
  four detents; ←/→ also pick scoops when the shelf has focus. Bracket keys `[` `]`
  cycle grains as a shortcut while step 6 is open (kept from the lesson object).
- Screen reader: the crank is a slider ("scoops per sack: 1, 2, 5 or 30"); the shelf is a
  radiogroup of grain names; the wall announces "1,500 sacks chalked; spread about 0.03".
- Steps 1–5 change n only through the crank; the grain is fixed at the exponential until
  step 6.

**Steps.**

1. *The parent* — state: exponential parent hatched above an empty wall. Challenge:
   "Look how lopsided the parent is." Check: the cliff-left, tail-right shape is
   unmistakable; μ ≈ 0.19, σ ≈ 0.18 legible.
2. *n = 1* — state: crank at 1. Challenge: "Compare the pile with the parent." What
   changes: 1,500 sacks of one scoop each chalk their weight; the tally wears the
   parent's own shape. Check: the reader sees the cliff returned.
3. *n = 2* — state: crank at 2. Challenge: "Find the corner that disappeared." What
   changes: the cliff becomes a rounded rise, the peak moves inward. Check: the corner's
   absence is visible against memory of step 2.
4. *n = 5* — state: crank at 5. Challenge: "Check the tally against the bell." What
   changes: N(μ, σ²/5) drawn in red chalk over the tally. Check: the tally follows the
   curve, a slight right lean left.
5. *n = 30* — state: crank at 30. Challenge: "Read how much narrower the tally is."
   What changes: narrow bell; σ/√30 ≈ 0.033 engraved; a small ruler compares the parent's
   spread with the tally's, about 5½× narrower. Check: the reader states the √n narrowing.
6. *Any parent* — state: shelf of grains live. Challenge: "Find a grain that does not
   make a bell." What changes: each grain at n = 30 still chalks a bell centred on its
   own mean — two humps included; the spike's bell is only very narrow. Check: the reader
   tries at least two grains and names the one thing that changed: the width, as σ/√n.

**Honesty.** Exact: each grain is the mean of n seeded draws; the red curve is
N(μ, σ²/n) computed from the distribution, not fitted. Parents live on [0, 1] as 32-bin
histograms uniform within a bin, so every parent has finite mean and variance (the CLT
needs it). The 1,500-sack tally wiggles by sampling noise; the step's claim says so
rather than hiding it.

**Anti-generic check.** The stock picture for CLT is a stack of dice histograms marching
toward a bell, usually six little dice icons in a row. This is a weighbridge: weights are
physical sacks chalked on a plaster wall, the mechanism is scoops-per-sack turning a
crank, and the bell appears as tally strokes — no dice, no row of mini-histograms, and
the parent never sits next to its own sample as a pair of charts.

---

## entropy-cross-entropy-kl — The granary floor and the questions

**Subject.** Sacks of five crops stand in a row on the granary floor: the truth p —
which crop a sample actually is. Above them, on a mezzanine along the back wall, a
second row of five sacks holds q: what you believe before you look. Identifying a
sample by yes/no questions divides the floor with low stone walls; the wall layout is
your questions. Partition the floor for the wrong harvest, and the extra wall-climbing
you do is the KL divergence, counted in bits.

**Moment.** The gap between the two chalk slats — unavoidable surprise and the price of
being wrong, side by side, and the gap shutters to zero only when the two rows match.

**Composition.** (world 1920 × 1080)

- Granary floor, lower two thirds: a swept-earth plan from (160, 460) to (1240, 940).
  Five crop sacks stand along it at x = 300, 500, 700, 900, 1100 (wheat, barley, oats,
  rye, beans), each sack's fill level its share of p; crop names engraved on the floor
  in front of each sack. Sack fill is stipple height (`Wash`), the sack mouth an
  ellipse in `B` outline.
- Question walls: low stone walls rising between sacks per q's yes/no questions —
  walls drawn as coursed rubble, their courses hatched; the wall that separates a group
  q believes in heavily from one it doubts is cut heavier. Wall courses appear from
  step 3 on.
- Mezzanine row, top: a plank gallery (200, 120)–(1240, 330) carrying the five q sacks
  at the same x positions, same scale. Each sack's −log₂ q engraved on a small slate
  leaning against it (*1 bit*, *2 bits*, *10 bits*…).
- Chalk slats, right wall: three plaster slats (1380, 160)–(1840, 560) engraved
  *unavoidable* H(p), *paid* H(p, q), and between them the KL gap slat, shaded with
  `Wash`, its height the gap in bits. Numbers live beside each slat.
- Transfer wheel, right of the mezzanine: `createDial` centre (1500, 760), radius 80,
  a brass wheel with a feed-chute drawn beneath it; value 0…1, at 1 the wheel pours p's
  shares into q (the q sacks animate to p) and springs back to 0. `draw: false`.
- Caption: `host.captionBox((1380, 1010), 'right')`; running head *Bits*.

**Control.**

- Gesture: drag a sack's grain up or down to set its share — the other four sacks in
  that row flow to keep the row summing to one (grain conservation is drawn: the moving
  grain visibly transfers). Turn the transfer wheel to copy the truth row into the
  belief row.
- Keyboard: Tab walks the ten sacks (p row then q row), then the wheel; arrow keys raise
  or lower the focused sack; the wheel is turned with arrows like any dial. ← → move steps.
- Screen reader: each sack is a vertical slider named for its crop ("barley, truth: 20
  per cent"); the wheel announces "pour the truth into the belief".
- Sack handles use `createPoint` with x locked (vertical drag only), one per sack,
  `draw: false` — the sacks are the handles' pictures.

**Steps.**

1. *Surprise is measured in bits* — state: q set by hand to a lopsided guess; slates
   show −log₂ q under each sack. Challenge: "Drag the belief sacks and read what a
   wrong guess costs." What changes: an outcome q gave ½ costs 1 bit, ¼ costs 2,
   1/1024 costs 10 — confident wrong guesses are expensive. Check: the reader can quote
   the slate under a sack they moved.
2. *Entropy is the unavoidable part* — state: truth p adjustable. Challenge: "Drag the
   truth toward level, then toward one crop." What changes: uniform over five crops
   gives log₂ 5 ≈ 2.32 bits on the *unavoidable* slat; one certain crop gives zero.
   Check: both extremes reached and read.
3. *KL is the price of being wrong* — state: walls appear. Challenge: "Pour the truth
   into the belief with the wheel, then nudge one belief sack away." What changes: the
   gap slat shuts to zero at match and reopens on the nudge; walls re-courses to q's
   grouping. Check: the reader swaps which row leads (nudge p while q follows nothing)
   and sees the gap change — it is not a distance.
4. *This is the training loss* — state: p dragged to one crop only (the "mat" sack of
   the lesson object, here the wheat sack filled to the brim). Challenge: "With the
   truth certain, read what you pay." What changes: cross-entropy is just −log₂ q(wheat)
   — the slate under the sack; perplexity engraved as 2 to that power on the *paid*
   slat. Check: the reader sees cross-entropy collapse to one slate's number.

**Honesty.** Measured in bits (log base 2); deep-learning libraries use natural logs,
which only rescales by ln 2 — said on the slat's foot, not hidden. The model never
assigns exactly zero: a probability floor of 0.001 keeps every surprise finite, so the
slates never read "∞". The wall picture is a picture of partition cost, exact at the
bit counts; the rubble is illustration, the numbers are the content.

**Anti-generic check.** The stock pictures for this lesson are two stacked bar charts
labelled H(p) and H(p, q), or a Venn diagram of two distributions. This is neither: the
distributions are sacks of visible grain you can drag, the KL gap is a physical
difference between two slats plus extra wall-climbing on the floor, and the training
loss is a single slate's engraving. No bars of probability, no circles.

---

## maximum-likelihood — The sieve rack

**Subject.** A timber rack across the yard holds one hanging sieve at a time: the
carriage's place along the rail is μ, the mesh on the rack's board is σ. Below, the
day's data lie as heaps of grain on the floor axis. Under the hanging sieve, a stem
rises from every heap to the sieve's belly — its length is that heap's chance under the
sieve — and the scale at the rack's foot weighs their product. Slide the carriage and
change the mesh, and the scale tells you how likely this day's heaps are.

**Moment.** One mesh makes this heap far more likely than its neighbours — the scale
tips, and no other setting on the rack comes close.

**Composition.** (world 1920 × 1080)

- Floor axis and heaps, bottom: a ruled floor axis (200, 900)–(1700, 930) engraved
  −4…6. Data heaps are stippled mounds on the axis at the seeded sample's values; the
  optional stray sack (the outlier at 4.6) waits at (1770, 880) off the axis until
  called in.
- Rack, upper two thirds: a racking frame (240, 150)–(1660, 480). Its rail runs at
  y = 300; a carriage rides it at x = μ, carrying the hanging sieve (a bowl of mesh
  drawn as woven lattice, `Wash` stipple at the mesh's fineness). The rack's side board
  (1380, 160)–(1660, 290) holds the spare meshes — five sieves of coarsening mesh —
  and the active one is the one hung.
- Stems: from each heap's crown a slender rod rises to the sieve's belly; rod length ∝
  the density at that point. A heap in the sieve's tail gets a stub of a stem; the
  product of stems is what the scale weighs.
- Scale, right of the rack foot: a balance at (1720, 560)–(1880, 760); its beam tilts
  with the log-likelihood (engraved as the sum of log stems, since a physical product
  would overflow — the beam says *more likely* / *less likely* and the number in nats
  is engraved on its face).
- Furrow map, lower right inset: (1290, 700)–(1880, 990) — the loss surface ploughed
  as a field, furrows as contour lines every 0.5 nats, axes μ (left–right) and σ
  (bottom–top), the maximum-likelihood point marked with a carved star. A point handle
  on the map drives both carriage and mesh.
- Downhill pump: a bellows at (1230, 640), `createHold` — each full press rolls the
  estimate one gradient step down the furrows.
- Data choice, bottom left: a lever plate (240, 980)–(620, 1040), `createChoice`,
  options *the day's heaps* / *the heaps and the stray sack*.
- Caption: `host.captionBox((700, 1010), 'left')`; running head *Likelihood*.

**Control.**

- Gesture: slide the carriage along the rail (μ); turn the mesh wheel — `createDial`
  centre (1560, 225), radius 60 selecting among the rack's five meshes (σ); drag the
  star on the furrow map to set both at once; pump the bellows to step downhill; work
  the lever to add or remove the outlier.
- Keyboard: Tab order — carriage, mesh wheel, map point, bellows, lever; arrows slide
  and turn; Space/Enter on the bellows presses one step; ← → move steps.
- Screen reader: the carriage is a slider ("where the sieve hangs, −4 to 6"); the wheel
  a slider ("mesh fineness, five meshes"); the map point a 2D handle ("centre and
  spread at once"); the lever a radiogroup ("which data to weigh").
- Carriage and map point are the same state seen twice; both `draw: false`, the scene
  draws carriage, star and bellows.

**Steps.**

1. *Each heap votes* — state: carriage mid-rail, correct mesh hung. Challenge: "Slide
   the carriage and watch the stems." What changes: stems lengthen and shorten with the
   sieve's belly; the scale's beam follows the product. Check: the reader sees one stub
   stem in the tail drag the whole scale down — a single point can sink the day.
2. *Spread is a trade-off* — state: as above. Challenge: "Change the mesh in and out."
   What changes: too coarse a mesh and every stem is thin; too fine and the outer heaps'
   stems vanish; the best mesh balances them — the data's own spread. Check: both
   failures performed once each.
3. *A landscape of parameters* — state: furrow map live. Challenge: "Drag the star, or
   pump the bellows downhill." What changes: gradient steps roll the star to the carved
   one; adding more heaps (the lever's second option also adds ten honest heaps) narrows
   the furrow valley. Check: the star rests on the carve.
4. *Outliers pull* — state: the stray sack available. Challenge: "Weigh the day's heaps
   and the stray sack." What changes: the centre slides toward 4.6 and the mesh
   coarsens to cover it; one bad heap moves a trusting estimate a long way. Check: the
   reader names which way each parameter moved and why.

**Honesty.** Exact arithmetic, ideal world: the data come from one Gaussian (except the
optional outlier), so the model is correctly specified and the star is the true
maximum. σ̂ divides by n, not n − 1 — maximum likelihood is slightly biased towards
small spreads, and the plate's number says so at the map's foot. The loss is in nats
(natural logs), as in most training code. The scale weighs log-sums, not the raw
product, which no balance could hold; the beam direction is exact.

**Anti-generic check.** The stock picture is a scatter of dots with a fitted bell curve
drawn through them and a wireframe 3D loss surface beside it. This is a sieve rack: the
parameters are a hanging position and a physical mesh, per-point likelihoods are stems
you watch rise and fall, and the product is weighed on a balance. The loss surface is a
ploughed field with furrows, not a wireframe; and the fit is never drawn as a smooth
curve laid over dots — the stems are the fit.

<!-- END -->