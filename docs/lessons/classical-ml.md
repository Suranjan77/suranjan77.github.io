# Classical ML — the naturalist's cabinet

Six lessons in one world: a naturalist's season at the cabinet — tree rounds read
against a straightedge, a tailor's patterns fitted to measured sitters, an unknown
shell set into a drawer of labelled shells, the widest lane between two flocks, a
botanist's key that names pressed leaves, and a panel of naturalists whose separate
keys outvote their private errors. Classical machine learning is what the cabinet
does all day: measure, fit, vote, and know how far each answer can be trusted.

- World canvas: 1920 × 1080 landscape (1080 × 1920 on narrow screens), contain-fitted.
  All coordinates are world coordinates.
- Lettering only through `engraveText` / `writeScript` / `fitLines`; captions through
  `host.captionBox`; running head is the scene's call. Reader-facing words per §11.
- Specimens, animals and shells are drawn as engraved forms; class regions are stained
  by hachure density, never by colour ramps. The topic's accent pigment is rust
  (`#c4512f`), used sparingly for computed readings.
- Controls are the kit's primitives; a handle that is part of the picture uses
  `draw: false` and is drawn by the scene.
- Each design keeps its lesson object's steps, claims and assumptions
  (`src/content/curriculum/lessons/classical-ml.ts`).

---

## regression — The bench of tree rounds

**Subject.** A naturalist's inspection bench: tree rounds — discs whose rings count the
years — laid against the bench's rules, girth along the bottom, age up the left. Each
round sits at its own girth and age, rings carved to scale. A brass straightedge — the
fit line — lies across the rounds; every round's miss is drawn as a real square of
inlaid wood standing between the round's centre and the edge, to scale. The squares
pile into a brass weighing pan at the bench's head: the total area is one number, and
least squares is the line that makes the pile smallest. Below the bench, a nest shelf
carries the logistic half: baskets of eggs at their two readings, each basket hatched
or bare; a graded hachure of hatch-likelihood lies over the shelf, the half-probability
line cut heavier, and the weight vector inlaid as a brass arrow whose direction turns
the line and whose length sharpens the climb from none to all. Engraved rings round
each basket carry the surprise, −ln p of the true class.

**Moment.** The far round tilts the whole bench: drag the one highlighted round away
and its square swells with the distance squared until the straightedge leans towards
it — the price of squaring, witnessed on the bench itself.

**Composition.** (world 1920 × 1080)

- Inspection bench, upper left: the bench top (100, 140)–(1180, 620), bordered by
  `borderInk`, rules engraved along its bottom and left ("girth" / "age, rings"). Each
  data point is a `createPoint` over the bench rect with `draw: false`; the scene draws
  a tree round — concentric carved rings, ring count from the age, rust-rimmed for the
  outlier. The straightedge is two `createPoint` handles at its ends (ivory knobs,
  `draw: false`); the scene draws the brass edge with a bevelled face. Residual squares
  stand between each round's centre and the edge, inlaid wood, drawn to scale — both
  axes share one unit. Title engraved above at (640, 115): *The bench of rounds*.
- Weighing pan, right of the bench: (1260, 140)–(1830, 380). A brass pan holding every
  residual square, piled; its total area engraved on the pan's lip, with the edge's
  slope and intercept beneath. Beneath the pan, the descent: a "Step downhill" button
  leaves chalk step-marks along the bench and the edge walks; "Least squares" settles
  it onto the closed-form line in one stroke.
- Outlier witness, right lower: (1260, 420)–(1830, 620). A magnified inset of the
  rust-rimmed round: its square drawn large with its side and area engraved, so the
  squaring is visible as arithmetic, not just as size.
- Nest shelf, lower band: (100, 680)–(1830, 1000). A tiered shelf; each basket is a
  `createPoint` over the shelf rect (`draw: false`), scene-drawn as a nest of eggs —
  hatched or bare per class. Hatch-likelihood is graded hachure over the shelf, density
  following p; the p = ½ boundary is cut as a heavier line. The weight arrow is a
  `createDial`-style handle whose tip the reader drags (`draw: false`): the scene draws
  the brass arrow from the shelf's centroid; its direction turns the boundary, its
  length sets the steepness. Surprise rings — engraved concentric rings round each
  basket, thickness growing with −ln p(true class) — appear with "Best fit".
- Caption: `host.captionBox((100, 1025), 'left')`. Running head *The fit*.

**Control.**

- Gesture: drag either ivory knob to move and tilt the edge; drag the rust-rimmed
  round; drag the arrow's tip to turn it and its shaft to lengthen.
- Keyboard: Tab order — knob, knob, outlier, arrow tip; arrows move the focused handle
  in fine steps (Shift = coarse); arrows on the page still move steps. ← → move steps.
- Screen reader: the edge is a position pair ("the straightedge: slope 0.42,
  intercept 1.31; total area 214.6"); the outlier is a position ("the far round: 9.2
  girth, 61 years"); the arrow is a dial ("the arrow: 35 degrees, length 1.4;
  half-way where girth is 3.1"). Pan, inset and shelf readouts are live text.
- Knobs, outlier and arrow are kit primitives with `draw: false`; bench, rounds, pan,
  inset, shelf, hachure and rings are the scene's.

**Steps.** (each is a starting state + a challenge; the moment is never played for them)

1. *Misses are squares* — state: edge laid near the rounds' middle, squares standing.
   Challenge: "Drag the two knobs and tilt the edge across the rounds." What changes:
   every miss becomes a real square; tilting shrinks some and grows others. Check: the
   reader watched the pan's total fall, then rise, as the edge swung.
2. *The smallest pile* — state: edge off the least-squares line. Challenge: "Press Step
   downhill a few times, then Least squares." What changes: the chalk-walk and the
   closed-form stroke arrive at the same edge — through the rounds' mean point, and no
   other line has a smaller pile. Check: the reader compared the two arrivals.
3. *The far round* — state: edge settled. Challenge: "Drag the highlighted round away
   from the line, further and further." What changes: its square grows with the
   distance squared; the whole bench leans towards the one round. Check: the reader
   stated why squaring makes one far round louder than many near ones.
4. *Half and back to none* — state: shelf live, arrow at rest. Challenge: "Drag the
   arrow's tip to turn the boundary, then lengthen it." What changes: the line is where
   the chance is a half; turning rotates it about the centroid, lengthening steepens
   the climb from bare to hatched. Check: the reader found the length at which the
   middle band is narrowest.
5. *Surprise rings* — state: shelf fit by counting alone. Challenge: "Press Step
   downhill, then Best fit, and watch the rings." What changes: rings grow with each
   basket's surprise; a confident mistake wears far more ring than a hesitant one, and
   the best fit balances them rather than only counting wrongs. Check: the reader
   pointed at the costliest basket and read its ring against its neighbour's.

**Honesty.** Squares are drawn to scale on equal-unit axes, so area is honest. The
closed-form line is exact (normal equations); the chalk descent is a fixed-step walk
with a pinned seed and stops at the same line within 1e-6. The model is `fitLine`,
`squaredError`, `gdStep`, `sigmoid`, `logisticFit` (adding the tiny λ = 0.01 penalty
so weights stay finite when classes separate; the readouts omit it) and
`crossEntropy`; tests pin that the closed-form line passes through the mean point, the
descent converges to it, `sigmoid(0) = 0.5`, and a confident mistake costs many times
a hesitant one. Linear regression uses one reading, logistic two, as the lesson says.
Surprise rings are drawn at a capped thickness; the engraved figure carries the true
−ln p.

**Anti-generic check.** The stock picture for regression is a grey scatter with a blue
least-squares line and a shaded confidence band. This is an inspection bench where
every point is a carved tree round, every miss a countable wooden square, the error a
weighed pan — and the logistic half is a nest shelf where probability is hachure
density and surprise is an engraved ring. No confidence band, no colour ramp, no
floating line.

## bias-variance-overfitting — The tailor and the thirteenth sitter

**Subject.** A tailor's fitting room: a fitting rail runs along the wall and sitters
stand along it at their measured x, each a small engraved figure with a brass pin at
the measured height. Behind them, the true measure — `f(x) = sin(2.8x + 0.5)` — is
scribed as a fine double line, the shape sitters roughly follow but never exactly,
because each wears σ = 0.35 of their own crookedness. The tailor cuts a cloth pattern
(a polynomial) over the pins; the degree is the number of darts cut into it. A straight
block pattern is honest and wrong on a bent measure; a degree-12 pattern copies every
crease and swings wildly between pins. Below the room, the day's fittings: 24 ghost
patterns on scrap cloth, one per training set, with their bold mean laid over the
measure. At the room's right, a chalk board keeps the record: training miss falling
forever, test miss U-shaped, the σ² floor ruled beneath both. And at the door, the
thirteenth sitter — fresh data — stands where no pin was cut.

**Moment.** The thirteenth sitter walks in: the degree-12 pattern flatters every pin
it was cut for and misses the newcomer badly; degree 3 lands close. One door, and the
whole trade-off walks through it.

**Composition.** (world 1920 × 1080)

- Fitting room, upper left: (110, 130)–(1250, 700), bordered by `borderInk`. The rail
  at y = 560 inside it; x ∈ [−1, 1] mapped across the room's width. Sitters are drawn
  by the scene as engraved figures with pins at their y; the true measure is the fine
  double line. The pattern is a heavy cut line with dart notches along it — one notch
  per degree — swinging between pins at high degree. The 24 ghost fits are thin
  strokes over the room at the current degree, and the bold mean pattern lies heavier
  still. Title engraved above at (680, 105): *The fitting room*.
- Chalk board, right: (1320, 130)–(1860, 700). The U-curve on slate: training miss
  and test miss against degree, the σ² floor a ruled chalk line. Beneath, the ledger:
  three chalk columns — bias², variance, noise — and their sum engraved, exact over
  the 24 fittings.
- Scrap heap, lower left: (110, 750)–(1250, 1000). The day's fittings in a 12 × 2 row
  of small panels, one per training set: each a miniature rail with its sitter pins
  and its own cut, its test miss engraved beneath in small figures. The heap is what
  variance looks like counted out.
- The door, lower right: (1320, 750)–(1860, 1000). A door frame; the thirteenth sitter
  steps through onto a fresh pin at an x no training set occupied; a measuring tag
  hung at the pin shows the pattern's miss on the newcomer, at the current degree.
- Controls, engraved rail beneath the room: the degree slider (dart shears, 1 → 12),
  the penalty λ (the tailor's press, a weight on the cloth), the sitters' count
  (more figures along the rail), and *New data* (a fresh day's fittings).
- Caption: `host.captionBox((110, 1030), 'left')`. Running head *The fit that wasn't*.

**Control.**

- Gesture: slide the degree shears; press the weight down (λ); slide the sitters'
  count; press *New data* for a fresh day.
- Keyboard: Tab order — degree, press, count; arrows adjust each in fine steps
  (Shift = coarse); `n` presses New data; ← → move steps.
- Screen reader: degree is a slider ("the pattern: degree 12, training miss 0.04,
  test miss 0.31"); the press is a slider ("the press: λ 0.20; variance 0.09,
  bias² 0.02"); the board is live text ("the record: test miss falls to 0.11 at
  degree 4, then climbs").
- All four controls are the kit's primitives with plain strokes (the sanctioned
  exception); room, board, heap and door are the scene's.

**Steps.** (each is a starting state + a challenge; the moment is never played for them)

1. *The pattern chases the crease* — state: degree 1, block pattern on the rail.
   Challenge: "Cut more darts — raise the degree from 1 to 12." What changes: the
   cloth bends nearer every pin and the training miss falls with each dart; by 12 it
   swings between sitters, following crookedness that will not be there tomorrow.
   Check: the reader watched the pattern swing between two pins.
2. *The record is a U* — state: degree 12. Challenge: "Slide the degree down and up
   slowly and watch the board." What changes: training falls and keeps falling; test
   falls to a bottom around degree 3 or 4 and then climbs; neither curve rests on the
   σ² floor without overfitting. Check: the reader named the degree where the test
   line turned.
3. *Wrong the same way* — state: degree 1, the heap showing 24 fittings. Challenge:
   "Press *New data* a few times at degree 1." What changes: the ghost patterns huddle
   close to each other, yet their bold mean misses the measure in the same way every
   time; the bias² column will not fall no matter how many days pass. Check: the
   reader stated why more data cannot fix a straight cut on a bent measure.
4. *Different every time* — state: degree 12. Challenge: "Look at the fan of 24 at
   degree 12, then step the degree down to 3." What changes: at 12 the mean lies near
   the truth but every fit swings far — that spread is variance; at 3 the fan is tight
   and the mean close, and the ledger's sum, bias² + variance + noise, is smallest.
   Check: the reader pointed at the fan's width at both degrees and read the ledger's
   minimum.
5. *Press it, or measure more* — state: degree 12, λ = 0. Challenge: "Slide the
   press up, then raise the number of sitters." What changes: a light press calms the
   degree-12 fits and the fan narrows; too much flattens the cut and bias returns;
   more sitters shrink the fan too, and the best degree climbs. Check: the reader
   found a press that narrows the fan without flattening the cloth.

**Honesty.** The measure is `f(x) = sin(2.8x + 0.5)` on [−1, 1] and the noise σ = 0.35,
both pinned and shared by every training set. Each set places one x uniformly at random
in each of n equal slices, so no set leaves a large edge gap; the model is
`makeTrainingSet`, `polyFit` (Legendre basis, constant term unpenalised, ridge
penalty λ), `testError` (exact over a fine grid, plus σ²) and `decompose` over the 24
sets — bias² and variance are estimates of the true expectations, and the decomposition
holds exactly for those 24, which the ledger states as such. Tests pin the
decomposition's arithmetic identity on a pinned set of fits and that degree-1 fits on
noiseless samples recover the line exactly.

**Anti-generic check.** The stock picture for overfitting is a rainbow of polynomial
curves over one noisy scatter with a legend. This is a fitting room where the pattern
is cut cloth with dart notches, variance is 24 fittings counted out on a scrap heap,
the U is chalk on a board, and the lesson's turn is a thirteenth sitter through a
door. No rainbow curves, no shaded bands, no legend.

## k-nearest-neighbours — The shell drawer and the unmarked shell

**Subject.** A shallow cabinet drawer lined with velvet: labelled shells pinned in
three drifts, each drift one colony, each shell wearing a small brass tag with its
kind's plain name. The unmarked shell — the query — is set down anywhere in the drawer.
With k = 1 the drawer simply hands over the tag of the single nearest shell, that shell
ringed with a bone ring; nothing is trained at all, the drawer *is* the model. A brass
compass stands on the query and scribes its k-ball in fine line — a circle on the round
foot, a diamond on the crosswise, a square on the corner — and the shells inside are
lifted, tagged and tallied on the drawer's rim: "3 of 5 spiral, 2 of 5 ridged". The
regions are stitched into the velvet as hachure patches, each colony's territory worked
in its own stroke pattern. The 300 unseen shells lie scattered as faint ghosts, and
two brass balances on the rim card weigh the drawer's own shells against the unseen.
And in one corner of the drawer, a single shell wears the wrong tag.

**Moment.** The mislabelled shell: at k = 1 the query near it takes the wrong name
whole; at k = 7 the honest neighbours outvote it and the name stands. One shell, two
answers.

**Composition.** (world 1920 × 1080)

- The drawer, main plate: (100, 130)–(1230, 760), bordered by `borderInk`, velvet
  ground worked with the hachure patches. Each training shell is a `createPoint` over
  the drawer rect (`draw: false`); the scene draws engraved shells — three drifts, each
  shell's kind by its drawn form, its tag a tiny brass plate. The query is a
  `createPoint` with `draw: false`, scene-drawn as the unmarked shell on a velvet pad;
  the compass scribes the k-ball at the radius of the k-th nearest shell, its foot
  (circle, diamond, square) following the distance choice. Shells inside the ball are
  ringed and lifted; the tally is engraved on the drawer's rim. Unseen ghosts toggle
  on as faint shells. Title engraved above at (665, 105): *The shell drawer*.
- The balances, right: (1300, 130)–(1860, 470). Two brass scales — "the drawer's own"
  (training accuracy) and "the unseen" (test accuracy) — beams tipping as k slides;
  beneath, the k-slide engraved as a row of ballot beads, 1 to 75, the count in large
  figures. The distance choice is stamped into the rim as three feet: round, crosswise,
  corner.
- The mislabelled corner, lower left: (100, 810)–(760, 1010). A magnified inset of the
  drawer's corner where the wrong tag sits: the query, the ringed neighbour, and the
  vote drawn large — at k = 1 the wrong tag wins, at k = 7 it is outvoted; both
  tallies engraved side by side.
- The controls, lower right: (820, 810)–(1860, 1010). The k-slide as the kit's slider
  styled into the rim card; the distance toggle as three stamped chips; *Show the
  unseen* as a small press. The query itself is the drawer's one gesture.
- Caption: `host.captionBox((1300, 510), 'left')`. Running head *The vote*.

**Control.**

- Gesture: drag the unmarked shell about the drawer; slide k; stamp the distance foot.
- Keyboard: Tab order — query, k-slide, foot chips; arrows move the query in fine
  steps (Shift = coarse across the drawer), arrows adjust k by 1 (Shift = 5); `d`
  cycles the foot; ← → move steps.
- Screen reader: the query is a position ("the unmarked shell: 4.2 east, 2.7 north;
  the nearest shell is a spiral, 0.3 away; the vote: 3 spiral to 2 ridged"); k is a
  slider ("k = 15; the drawer's own 88%, the unseen 91%"); the balances are live text.
- Query and slider are kit primitives (query with `draw: false`, scene-drawn shell);
  drawer, shells, compass, balances and inset are the scene's.

**Steps.** (each is a starting state + a challenge; the moment is never played for them)

1. *Ask the nearest* — state: k = 1, query mid-drawer. Challenge: "Drag the unmarked
   shell about the drawer." What changes: it simply copies the tag of the single
   nearest shell, ringed; there is no training anywhere — the data is the model.
   Check: the reader moved the query across a colony's edge and watched the name flip
   at the crossing.
2. *Every wrinkle* — state: k = 1. Challenge: "Look at the stitched regions, then let
   the unseen shells show." What changes: every stray shell stitches its own island;
   the drawer's own shells are named 100% right because each is its own nearest, but
   on the unseen the islands are mostly wrong. Check: the reader counted islands
   inside a single colony's drift.
3. *A larger k smooths the map* — state: k-slide live. Challenge: "Slide k up to
   around 15 and watch the balances." What changes: the islands vanish, the stitched
   boundaries straighten, the unseen balance climbs while the drawer's own dips below
   100% — the same trade-off as the overfitted pattern. Check: the reader named the k
   where the unseen balance peaked.
4. *Too large, the picture is lost* — state: k near its end. Challenge: "Push k to 75,
   its maximum." What changes: each query polls most of the whole drawer, so the vote
   reflects the drawer more than the neighbourhood; regions blur into broad wedges and
   the unseen balance falls again. Check: the reader watched the vote stop being local.
5. *The foot decides who is near* — state: k = 15. Challenge: "Switch the compass foot
   — round, crosswise, corner — and watch the ball." What changes: the ball is a
   circle, a diamond or a square, so different shells fall inside it and the stitched
   boundaries tilt; on real data, scaling the readings matters as much as the foot.
   Check: the reader found a query whose name changed with the foot alone.

**Honesty.** Everything is exact — there is no approximation in a vote. The model is
`blobs(seed)` (three Gaussian colonies, 30 training shells each, same spread, pinned
seed), `knn(query, k, metric)` over L2/L1/L∞, `decisionRegions(k, metric)` (exact vote
per grid cell), `accuracy(...)`, plus 300 unseen shells from the same colonies for the
test balance. A tied vote goes to the tied kind whose member is nearest the query —
the same as asking fewer neighbours. Training accuracy counts each shell as one of its
own neighbours, which is why k = 1 is always perfect, and the rim card says so. Both
readings share one scale. Tests pin: k = 1 training accuracy exactly 1; the tie rule
on a pinned tied query; ball membership under each foot at a pinned query; region
votes matching direct point votes on the same grid.

**Anti-generic check.** The stock picture for k-nearest neighbours is a rainbow
decision-boundary plot with a Voronoi web and a legend. This is a velvet drawer where
the regions are stitched hachure patches, the k-ball is a brass compass on the shell,
the vote is a tally on the rim, and the villain is one mislabelled shell magnified in
a corner. No Voronoi web, no colour rainbow, no legend.

## support-vector-machines — The widest lane between the flocks

**Subject.** A pasture seen from the loft: two flocks graze it — sheep on one side,
goats on the other — every animal an engraved figure at its own spot. Many fences
could divide the pasture; the machine keeps the widest empty lane between the flocks:
a solid fence down the middle, dashed hedgerows on either side, and only the animals
whose muzzles touch a hedge — the branded-eared ones — hold the lane in place. Drag
any animal and the lane re-solves: an animal buried in its own flock moves nothing at
all, while an eared one moves the lane wherever it goes. The price dial — C — is what
a broken rail costs: cheap rails let the lane widen over a stray goat; dear rails
insist on separating everything they can. On a second ground, two crescent pastures
interlock like linked arms, and no straight lane will divide them — only a bent one,
drawn by the kernel, curves around the crescents; γ sets how tightly it wraps each
animal.

**Moment.** The unmoved sheep: drag an animal far from the lane and the lane does not
stir — its α is zero — then drag an eared animal and the whole lane follows it. The
model is only the eared ones.

**Composition.** (world 1920 × 1080)

- The pasture, main plate: (100, 120)–(1250, 720), bordered by `borderInk`, ground
  worked with short dry-grass strokes. Every animal is a `createPoint` over the plate
  (`draw: false`); the scene draws sheep or goats by class, the eared ones ringed with
  a branded ear and a fine circle at the muzzle. The lane: a solid fence line with
  dashed hedgerows either side, width engraved at the lane's mouth; broken rails where
  an animal sits inside the lane at low C. A ground selector is stamped on the rim —
  *the flock ground* / *the moon ground* — swapping the plate's dataset. Title
  engraved above at (675, 95): *The pasture*.
- The solver's plate, right: (1320, 120)–(1860, 430). A brass plate engraved with the
  state of the solve — "solved exactly; every condition held" — the current C, and the
  kernel; the C-dial engraved *the price of a broken rail* (0.05 → 100, log-scaled);
  three kernel chips stamped into the plate: *straight*, *curved*, *bent*, the γ-slide
  rising with *bent*. Beneath, the lane ledger: lane width, count of eared animals,
  count of training mistakes.
- The moon ground, lower left: (100, 770)–(940, 1010). The interlocking crescents at
  smaller scale with their own lane; at *straight* the fence crosses the crescents and
  the mistake count stays high at any C, engraved; at *bent* the lane curves around
  them, wrapping tighter or looser with γ.
- The eared witness, lower right: (1000, 770)–(1860, 1010). A magnified inset of one
  eared animal at the hedge: its α engraved beside it, and beside a buried animal,
  α = 0 — the two kinds of animal, side by side.
- Caption: `host.captionBox((100, 1035), 'left')`. Running head *The lane*.

**Control.**

- Gesture: drag any animal; turn the C-dial; stamp a kernel chip; slide γ.
- Keyboard: Tab order — animals in reading order, C-dial, chips, γ; arrows move the
  focused animal in fine steps (Shift = coarse), arrows turn C in fine steps; `k`
  cycles the chips; ← → move steps.
- Screen reader: an animal is a position ("the goat: 6.1 east, 2.4 north; eared;
  α = 0.42"); C is a slider ("the price of a broken rail: 0.05"); the ledger is live
  text ("the lane: width 1.8; eared 6; mistakes 0").
- Animals are kit primitives with `draw: false`, scene-drawn as flocks; plate, lane,
  ledger, moons and witness are the scene's.

**Steps.** (each is a starting state + a challenge; the moment is never played for them)

1. *The widest lane* — state: flock ground, flocks at rest. Challenge: "Drag a few
   animals about and watch the lane and its dashed hedges." What changes: many fences
   divide the flocks, but the solver keeps the widest empty lane; the hedges touch the
   nearest animal of each class, and the width engraving changes as the herd moves.
   Check: the reader dragged a flock deeper and saw the lane follow only its nearest
   animals.
2. *Only the eared ones* — state: the default herd. Challenge: "Drag an animal far
   from the lane, then drag an eared one." What changes: the far animal moves the lane
   not at all — its α is zero; the eared one holds the lane in place, and dragging it
   bends the whole lane. Check: the reader named which animals would move the lane
   before dragging, and was right.
3. *A cheap rail* — state: C dear. Challenge: "Lower the price of a broken rail
   towards 0.05, then drag an animal into the other flock." What changes: with a cheap
   rail a violation costs little, so the lane accepts points inside it in exchange for
   width, and more animals become eared; raise C again and the machine insists on
   separating everything it can. Check: the reader watched a stray goat sit inside the
   lane while the lane stayed wide.
4. *When no straight lane will do* — state: moon ground, *straight* chip. Challenge:
   "Look at the two moons; slide C anywhere you like." What changes: no straight lane
   divides interlocking crescents, so the mistake count stays well short of none at
   every C — width cannot be bought where no street exists. Check: the reader stated
   why the mistake count refuses to fall.
5. *The bent lane* — state: moons, *bent* chip. Challenge: "Slide γ up and down."
   What changes: the lane curves around the crescents; the machine only ever computes
   values between animals — the same as a straight lane in a space of infinitely many
   features — and a large γ makes each animal's influence tiny until the lane wraps
   individual animals: overfitting again, in a pasture. Check: the reader found the γ
   that wraps one animal alone.

**Honesty.** The solver is a real SMO: twenty to twenty-four points, the dual solved
exactly after every drag, stopping when every KKT condition holds to within 1e-4 — the
plate says so, and the tests assert it. The model is `flocks(seed)`, `moons(seed)`,
`solveSMO(points, C, kernel, γ)` with pinned iteration cap and tolerance, and
`margin(points, solution)`; the cubic kernel is (γ a·b + 1)³ sharing the γ-slide. The
lane width is drawn only for the straight fence — with a kernel the lane lives in
feature space and its picture in the plane is curved, which the ledger states. Both
readings share one scale, as the rim card notes. Tests pin: the solved width against
the geometric hard-margin width to 1e-3 on a separable set; α = 0 for a buried animal
after a drag; all KKT residuals below 1e-4; moons at *straight* strictly worse than at
*bent* with pinned γ.

**Anti-generic check.** The stock picture for support vector machines is a violet
margin diagram with support vectors circled in red and a formula banner. This is a
pasture from the loft: flocks you drag through, a fenced lane whose width is measured
at its mouth, eared animals as the whole model, a price dial for broken rails, and
crescent pastures where the bend is witnessed on real ground. No violet band, no red
circles, no formula banner.

## decision-trees — The key with two questions at every branch

**Subject.** A botanist's pressing table: a field of pressed leaves — two species
scattered through it — each specimen engraved at its own readings, its kind stamped
beside it. Beside the table stands the botanist's key: a true dichotomous key, printed
in couplets, where every branch asks exactly one axis-aligned question — *blade wider
than two inches … turn to 2; narrower … turn to 7* — and the leaves sort down it to a
name. On the table, each cut the key makes is a guillotine slice through the leaf
field; the resulting cells are stained by hachure — a mixed cell worked with light
cross-hatching, a pure cell dense in one direction — and each cell's mixedness is
engraved. The key grows one couplet at a time as the splits rise, each cut chosen as
the one whose mixedness falls most; a gain engraving rides the newest cut's threshold,
peaking exactly where the cut belongs. Two reckonings — Gini and Entropy — stand as
two scoring columns in the key's margin, agreeing on nearly every branch. And a key
cut deep enough gives every specimen a cell of its own: it memorises the herbarium
whole and names nothing new.

**Moment.** The deep key: at full depth every specimen sits alone in its own cell,
the key knows each leaf by heart — and the engraving beside it says what such a key
is worth off the table.

**Composition.** (world 1920 × 1080)

- The pressing table, left: (100, 130)–(940, 900), bordered by `borderInk`. Readings
  engraved along its bottom and left ("blade length" / "blade width"). Each specimen
  is a `createPoint` over the table (`draw: false`), scene-drawn as a pressed leaf,
  species by its drawn form with a stamped tag. Cuts are guillotine lines across the
  field; cells stained by mixedness as above; the newest cut carries a sliding
  threshold handle — `createDial` on the reading rule, `draw: false`, the scene
  drawing the guillotine — with its gain engraved live at the blade. Title engraved
  above at (520, 105): *The pressing table*.
- The key, right: (1000, 130)–(1860, 900). Printed on cream stock: couplets numbered
  and lettered, each branch a line of plain questions with turn-to numbers; the
  current split's couplet underlined in rust; leaf entries stamped with species and
  specimen count; the two reckonings as narrow scoring columns in the margin, each
  cut's two scores engraved side by side. The key grows with the splits.
- The controls band, bottom: (100, 940)–(1860, 1020). The splits slider — 0 → 10,
  engraved as a row of key numbers with the current one ringed; the reckoning toggle
  as two stamped chips, *Gini* and *Entropy*; the training accuracy engraved at the
  band's right, rising with the splits.
- Caption: `host.captionBox((100, 1045), 'left')`. Running head *The key*.

**Control.**

- Gesture: slide the splits; drag the threshold along the newest cut's rule; stamp a
  reckoning chip.
- Keyboard: Tab order — splits, threshold, chips; arrows adjust the splits by 1, slide
  the threshold in fine steps (Shift = coarse), and `g` / `e` stamp the reckonings;
  ← → move steps.
- Screen reader: the threshold is a slider ("the newest cut: blade wider than 2.1
  inches; the fall in mixedness is 0.14 — the largest available"); splits is a slider
  ("the key: 3 branches cut; training accuracy 91%"); the margin columns are live
  text.
- Threshold and splits are kit primitives (threshold with `draw: false`, the guillotine
  scene-drawn); table, cells, key and band are the scene's.

**Steps.** (each is a starting state + a challenge; the moment is never played for them)

1. *One cut* — state: splits 0, the field whole. Challenge: "Slide the splits from 0
   to 1, then drag the threshold back and forth across the field." What changes: the
   first axis-aligned cut lands where the mixedness falls most, and the gain engraving
   peaks exactly there — slide past the peak and watch the gain fall away on either
   side. Check: the reader felt the maximum by the gain's fall, then confirmed it.
2. *Pure panes* — state: splits 1. Challenge: "Raise the splits to 10 and watch both
   halves of the plate." What changes: the light cross-hatched mixed cells break into
   dense single-direction panes, and the key grows a couplet per cut until the panes
   are small and pure — and, at the end, one specimen to a cell. Check: the reader
   counted couplets against panes and found them equal.
3. *Two reckonings* — state: splits 3. Challenge: "Toggle between Gini and Entropy."
   What changes: both chase purity in each cell and agree on nearly every branch —
   the two columns differ only in the fine print, and the key's branches barely move.
   Check: the reader found the one branch where the two reckonings disagree, or
   satisfied themselves there is none at this depth.

**Honesty.** The tree is real CART: axis-aligned splits chosen greedily by maximum
weighted impurity decrease, computed exactly on the pinned specimen set; the threshold
handle slides over the candidate cuts with the gain computed exactly at each position,
so the peak the reader feels is arithmetic, not drawing. The deep-key memorisation is
real — at enough splits every specimen sits alone in its cell, and the training
accuracy engraving reaches 100% honestly. The model is `leaves(seed)` (two pinned
species), `gini(cell)`, `entropy(cell)`, `bestSplit(points, criterion)` returning the
chosen reading and gain, and `growTree(points, maxSplits, criterion)`; training
accuracy is exact. Tests pin: the chosen threshold maximises the gain against a full
grid scan on a pinned set; Gini and Entropy pick the same first split there; a tree at
splits ≥ the specimen count leaves one specimen per cell.

**Anti-generic check.** The stock picture for decision trees is a flowchart of
coloured boxes — green leaves, red leaves, arrows between nodes. This is a botanist's
table where the classifier is a printed dichotomous key in plain questions, the
splits are guillotine cuts staining cells by mixedness, and the overfitting is a key
that has memorised the herbarium. No coloured boxes, no arrows between nodes, no
green-and-red leaves.

## random-forests — The panel of naturalists and one basket each

**Subject.** The cabinet's council chamber: a round table where the naturalists sit,
one chair per naturalist, up to four-and-twenty. Each naturalist has a basket — a
bootstrap sample drawn from the drawer, so some specimens appear twice in the basket
and some not at all — and builds their own key from it, asking questions only from a
random handful of the readings at every branch. In the table's centre the query
specimen lies on a velvet pad; each naturalist's key votes on it, and the votes fall
as ballots into the central box. The great map above the table is the panel's
collective answer: hatchure graded by the share of the panel voting one species, with
a stippled band where the panel is split. One naturalist alone draws rigid rectangles
that jump about; the panel's share does not jump, because their mistakes are only
weakly correlated — each is wrong somewhere, and the panel is right nearly everywhere.

**Moment.** The melting: slide the panel from one naturalist to four-and-twenty and
watch the one jagged rectangle's field calm into a graded map — corners melt as the
chairs fill, and the border where the panel disagrees softens into stipple rather than
cracking.

**Composition.** (world 1920 × 1080)

- The great map, upper left: (100, 120)–(1060, 740), bordered by `borderInk`. The
  drawer seen from above — the specimen drifts engraved as small pinned forms —
  covered by the panel's share: hatchure graded by the vote for one species, the
  stippled band at half-moods. The query specimen is a `createPoint` over the map
  (`draw: false`), scene-drawn on a velvet pad; each naturalist's own rectangle shows
  faintly under the grade at low tree counts. Title engraved above at (580, 95):
  *The council of naturalists*.
- The panel ring, right: (1130, 120)–(1860, 740). A grid of place-cards, one per
  naturalist, filling as the panel grows: each card a thumbnail of the drawer with
  that naturalist's rigid rectangles, their basket noted (a specimen drawn twice wears
  a double ring), and their vote on the query stamped at the card's foot — species or
  abstain. The cards are the ensemble, counted.
- The central box and ballots, below the map: (100, 780)–(1060, 880). The ballot box
  with the vote tally engraved — "17 of 24 spiral" — the ballots drawn as falling
  tokens when the query moves.
- The chairs band, lower: (100, 910)–(1860, 990). The tree slider as a row of chairs
  filling from 1 to 24, the count engraved at its head; beneath one wide vignette,
  *the shaky naturalist*: a single card magnified — one bootstrap key's rectangle over
  the drawer thumbnail and the jagged field it alone would cast.
- Caption: `host.captionBox((1130, 1010), 'left')`. Running head *The panel*.

**Control.**

- Gesture: drag the query specimen across the map; slide the chairs.
- Keyboard: Tab order — query, chairs; arrows move the query in fine steps (Shift =
  coarse), arrows adjust the count by 1 (Shift = 4); ← → move steps.
- Screen reader: the query is a position ("the specimen: 3.4 east, 1.9 north; the
  panel votes 17 of 24 spiral"); the count is a slider ("the panel: 24 naturalists;
  the split band is narrowest at the drifts' edges"). Box and cards are live text.
- Query and slider are kit primitives (query with `draw: false`); map, grade, cards,
  box and vignette are the scene's.

**Steps.** (each is a starting state + a challenge; the moment is never played for them)

1. *One shaky naturalist* — state: the panel at 1. Challenge: "Look at the single
   naturalist's card and the map it casts alone." What changes: one bootstrap key
   draws rigid axis-aligned rectangles; its field is jagged, and wherever the naturalist
   is wrong the whole field is wrong — no softness anywhere, because there is no one
   to differ with. Check: the reader found a region where the single rectangle is
   visibly at odds with the drawer's drifts.
2. *The panel melts the corners* — state: the panel at 1. Challenge: "Slide the chairs
   up to 24 and watch the map, the cards and the box." What changes: each naturalist
   reads a different basket and a random handful of readings, so their rectangles
   differ; the graded map calms, the split band softens into stipple along the
   borders, and the tally steadies as the query moves — the average of shaky keys is
   not shaky. Check: the reader watched a border soften as the chairs filled, and
   pointed at a place where the panel still splits.

**Honesty.** Every tree is real: each grown on an independent bootstrap sample of size
n (seeded — duplicates possible, omissions expected), Gini splits, a random subset of
the readings allowed at each branch, pinned. The probability field is exact — the
fraction of the panel voting each species, computed per grid cell — so the melting is
genuine averaging, never a blur filter; the stipple is the honest half-mood. The model
is `bootstrap(points, seed)`, `growTree(sample, depth, readings)`,
`forestVote(query, trees)` (exact fractions), `forestField(trees)` (grid); tests pin:
bootstrap size exactly n with duplicates drawn at least once on a pinned seed; a
one-tree forest equal to that tree's hard vote everywhere; the vote fractions matching
a manual count on a pinned query; and independence — adding trees never changes an
existing tree's own vote.

**Anti-generic check.** The stock picture for random forests is a green diagram of
tree thumbnails with a "majority vote" arrow into a result box. This is a council
chamber: naturalists with baskets and place-cards, ballots falling into a box, and a
consensus field graded by hachure that visibly melts as the chairs fill — the forest
is a panel of people, each wrong somewhere. No green diagrams, no vote arrow, no
result box.

<!-- APPEND-ANCHOR -->