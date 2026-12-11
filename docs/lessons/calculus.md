# Calculus — the surveyor

Six lessons in one world: a surveyor's season — a road over a pass, a hachured survey
map walked with a compass, a mill's gear train running backwards, a chart of the round
earth, battens and templates in a shipwright's loft, and sledges sent down a foggy
ravine. Calculus is what a surveyor does all day: how fast the ground rises *here*,
which way is steepest uphill, how a nudge at one end of a machine moves the far end,
what a chart does to a small square, how far a straight batten can be trusted, and how
to reach the bottom of a valley you cannot see.

- World canvas: 1920 × 1080 landscape (1080 × 1920 on narrow screens), contain-fitted.
  All coordinates are world coordinates.
- Lettering only through `engraveText` / `writeScript` / `fitLines`; captions through
  `host.captionBox`; running head is the scene's call. Reader-facing words per §11.
- Terrain and surfaces are drawn with the hachure grammar: slope shown as stroke
  direction and weight, never as a colour ramp. The topic's accent pigment is olive
  (`#6f8a3a`), used sparingly for computed traces and readings.
- Controls are the kit's primitives; a handle that is part of the picture uses
  `draw: false` and is drawn by the scene.
- Each design keeps its lesson object's steps, claims and assumptions
  (`src/content/curriculum/lessons/calculus.ts`).

---

## gradients — The hachured survey map and the walker's compass

**Subject.** A hachured survey map of a hill country: every foot of ground marked with
a short chisel stroke that points down the fall line, its weight growing where the
ground is steep. Contours are cut as fine lines joining equal heights. A walker's brass
compass stands on the map at a draggable pin; its needle always points uphill. The
correspondence is exact: hachure direction is −∇f, hachure weight is proportional to
|∇f|, contours are level sets, the needle is ∇f at the walker, and the climb in any
direction u is ∇f · û.

**Moment.** The needle crossing a contour: wherever the pin is walked, the needle meets
every contour it crosses at a right angle, because along a contour the height does not
change — all of the change is across.

**Composition.** (world 1920 × 1080)

- Survey map, left two thirds: the map sheet (140, 150)–(1220, 860), bordered by
  `borderInk`, the hill country drawn entirely in hachure by `B.*` — strokes aligned
  with −∇f, weight ∝ |∇f| — over contours cut at fixed height steps (marching squares
  on the sampled grid). A summit and a pit are marked with carved benchmarks and their
  heights engraved beside them. Title engraved above at (680, 125): *The hill country*.
- Walker's pin and compass: the pin is `createPoint` over the map rect, centre start
  (430, 700), `draw: false` — the scene draws a brass pin with a small compass box
  round its head. The needle inside the box points along ∇f at fixed length (capped);
  its tail is the fall line. The pin's coordinates and the local steepness are
  engraved on the box's face.
- Direction handle: a second ring round the pin — `createDial` centre on the pin,
  radius 90, `draw: false`; the scene draws a sighting arm the reader swings round the
  pin. The climb along the arm, ∇f · û, is engraved at the arm's tip and signed.
- Slice strips, under the map, side by side: (140, 885)–(670, 990) and
  (690, 885)–(1220, 990). The first is the ground cut along the east–west line through
  the pin; the second, along the north–south. Each cut's slope at the pin is engraved
  at its right end — the two partials — and the pin's place on the cut is marked by a
  notch that slides as the pin moves.
- Climb ledger, right: (1300, 150)–(1880, 640). The steepness |∇f| is engraved as a
  pendulum-depth scale (deeper plumb swing = steeper), and the climb along the sighting
  arm as a signed column of chalk figures. A small brass rule beneath reads *along the
  contour: 0 · across it: |∇f|*.
- Contour-crossing witness, right lower: (1300, 680)–(1880, 1035). A magnified inset
  of the map round the pin — the contour and the needle drawn large, the right angle
  between them marked with a carved square, exactly as a surveyor squares a corner.
- Caption: `host.captionBox((140, 1010), 'left')`, under the strips. Running head
  *Uphill*.

**Control.**

- Gesture: drag the pin across the map; swing the sighting arm round the pin.
- Keyboard: Tab order — pin, arm; arrows move the pin in map steps (Shift = coarse),
  arrows swing the arm in 2° steps; `[` `]` swing the arm too. ← → move steps.
- Screen reader: the pin is a position ("the pin: 400 east, 300 north; steepness
  1.62"); the arm is a slider ("the sighting arm: 35 degrees; the climb along it is
  1.33"); both strips and the ledger are live text.
- The pin and the arm are the kit's primitives with `draw: false`; map, strips,
  ledger and witness are the scene's.

**Steps.** (each is a starting state + a challenge; the moment is never played for them)

1. *Slices give partials* — state: pin on the hill's south shoulder; both strips
   drawn. Challenge: "Walk the pin east, then north, and watch each strip." What
   changes: each strip is the ground cut along one axis through the pin; its engraved
   slope is that axis's partial. Check: the reader names which strip is which axis
   from the notches alone.
2. *Stack them into the needle* — state: pin mid-slope. Challenge: "Move the pin until
   the compass needle points at the summit." What changes: the needle's components are
   the two partials; it grows where hachures bunch and shrinks on gentle ground.
   Check: the reader watched the needle track the hachure weight.
3. *The right angle* — state: pin walking a contour. Challenge: "Walk the pin along a
   contour, then step across it." What changes: along it the height engraving holds
   still; across it, the witness inset's squared corner shows needle and contour at
   90°. Check: the reader states why: along a contour nothing changes.
4. *Climb in any direction* — state: arm live. Challenge: "Swing the arm until the
   climb is as large as it can be, then as negative as it can be." What changes: the
   climb ∇f · û peaks at |∇f| when the arm lines up with the needle, reads 0 along the
   contour, and is most negative straight down the fall line. Check: the reader found
   both extremes by swing, and read |∇f| off the ledger at the peak.
5. *Follow it* — state: pin below the summit. Challenge: "Walk the pin by following
   the needle, then reverse it." What changes: the pin's worn track shows the dashed
   path: following the needle climbs to the summit benchmark, reversing sinks to the
   pit, and every contour crossed on the way is crossed square. Check: the reader
   reached a benchmark by needle-following alone.

**Honesty.** The hill is a smooth closed-form surface with exact gradients — the
hachures, needle, strips and climbs are computed, not sketched. The model is
`f(x, y)` with its analytic `grad(x, y)`, `contourLevels(step)` for the cut lines and
`climb(x, y, u)` for the signed climb along a direction; the tests pin `grad` against
central differences of `f` to 1e-4 at five points, `climb` at u = ∇f equal to |∇f|, and
|∇f| < 1e-6 at the saddle. Contours are cut by
marching squares on a sampled grid, so a contour can waver by less than a grid cell
where the ground bends hard. The needle is drawn at a fixed capped scale: on very
steep ground the needle is shorter than the steepness it stands for, and the engraved
figures carry the true value. The walker's track is short fixed steps along the
normalised gradient and stops short of a summit or pit rather than overshooting it.

**Anti-generic check.** The stock picture for gradients is a rainbow contour plot with
a quiver of arrows floating over it. This is a hachured survey map where the gradient
is the land itself — stroke direction and weight — plus a brass compass you walk about
with, and the right angle is witnessed by a surveyor's square in an inset. No colour
ramp, no arrow field: the hachures *are* the vector field, drawn as land.

## derivatives — The road over the pass

**Subject.** A road crosses a mountain pass, drawn as an engraved section across the
survey sheet: the road line heavy, the ground below it hachured, stations ticked along
the way. A level on a tripod stands at the sheet's foot; two sight staves are planted
on the road, one at the surveyor's station and one a run h further along. The sight
line — through the level's vane and both staff marks — is the average grade of the run
between them. Shorten the run and the sight line swings onto the true grade at the
station. Below, the level book records the grade at every station as the surveyor
walks, tracing out a new line: the profile of slopes.

**Moment.** The road straightens under the sight line as h shrinks — but on the broken
road, the corner at the ridge never does: from the left the grade is one thing, from
the right another, and no sight line serves both.

**Composition.** (world 1920 × 1080)

- Survey sheet, upper: the section (140, 130)–(1780, 700), bordered by `borderInk`;
  the road over the pass engraved as its profile, ground hachured beneath by `B.*`,
  stations ticked every 100 units with chainage engraved. The two staves stand on the
  road line as slim graduated rods; their feet are `createPoint` handles on the road
  (start (620, 430) and (940, 380)), `draw: false` — the scene draws the rods. The
  sight line runs through both staff marks and out to the sheet's left edge, where its
  grade, rise over run, is engraved in chalk. The exact grade at the near station is
  drawn as a fine dashed line from the same foot — the limit the sight line is
  reaching for, computed, never drawn by shrinking.
- Level and tripod, lower left: (160, 740)–(520, 1000). A Y-level on a tripod, its
  vane thread parallel to the sight line; the error between sight grade and true grade
  engraved as a falling chalk column beside it.
- The h rack and the stop: along the sheet's foot rail, a toothed rack (600, 715)–
  (1360, 745) that walks the far staff toward the near one; `createDial` centre
  (980, 900), radius 70, `draw: false` — the scene draws the rack's pawl. The dial
  maps h logarithmically from 2 down to 0.001. At the rack's end a brass tap: a
  `createHold` centre (1360, 900), r = 60; while held, h runs to its least and the
  far staff butts against the near one.
- Level book, lower centre: a ruled book page (560, 780)–(1420, 980) lying open. As
  the near station is dragged along the road, a pencil line traces the grade at each
  station — the profile of slopes — with the book's zero line ruled through it and
  chainages matched to the sheet's ticks.
- Sheet switch, lower right: two sheets hang from brass pins — *the pass* and *the
  broken road* — drawn as overlapping corners of paper at (1470, 760)–(1880, 950);
  `createChoice` centre (1675, 855), r = 90, `draw: false`, the scene draws which
  sheet hangs forward. The broken road is the kinked profile: two straight runs meeting
  at a corner at chainage 900.
- Caption: `host.captionBox((160, 1008), 'left')`. Running head *Grade*.

**Control.**

- Gesture: drag either staff along the road; walk the h rack; hold the tap to run h to
  its least; pull the broken-road sheet forward to switch profiles.
- Keyboard: Tab order — near staff, far staff, rack, tap, sheet switch; arrows move
  the staffs along the road (Shift = coarse), arrows walk the rack in its logarithmic
  step, hold Space/Enter on the tap, arrows choose the sheet. ← → move steps.
- Screen reader: each staff is a position ("the near staff at chainage 620; the far
  staff 320 beyond; the sight grade is 1 stop in 8"); the rack is a slider ("the run:
  0.5, down to 0.001"); the tap is a hold ("run the far staff right up to the near
  one"); the book is live text ("the grade traced so far: rising, then flat at the
  summit").
- Steps 1–5 use one rack setting each as its state; the staves stay live throughout.

**Steps.** (each is a starting state + a challenge; the moment is never played for them)

1. *A sight over two staves* — state: staves a wide run apart on the pass's shoulder.
   Challenge: "Drag either staff along the road." What changes: the sight line swings;
   its engraved grade is the average of the run between the staves, not the grade at
   either. Check: the reader can say the sight answers for the whole run.
2. *Shorter and shorter runs* — state: run 1. Challenge: "Walk the rack in, then tap
   the stop. Watch the sight line and the error column." What changes: the sight line
   swings onto the dashed true grade; the error falls roughly in proportion to h; at
   h = 0.001 the two lines are hard to tell apart. Check: the reader watched the error
   fall with h and the lines meet.
3. *The level book* — state: h tiny, book blank. Challenge: "Drag the near station
   slowly from one end of the pass to the other." What changes: the pencil traces the
   grade at every station — a new line in the book, the profile of slopes, flat where
   the road is level, steep where it climbs. Check: the reader recognises the traced
   line as a curve of its own, not part of the road.
4. *Flat at the turning places* — state: book traced across the summit and the hollow.
   Challenge: "Park the station on the summit, then in the hollow." What changes: the
   sight line lies flat along the road; the pencil crosses the book's zero line at
   both places. Check: the reader points at the zero crossings — where slope vanishes,
   the places optimisers hunt for.
5. *The corner that never straightens* — state: broken-road sheet forward, station at
   the corner. Challenge: "Sight the corner from the left, then from the right." What
   changes: from the left the grade reads 0, from the right 1; no single sight line
   serves the corner; the book's entry at chainage 900 is left blank, with a marginal
   note that in practice the surveyor simply enters 0 and the work goes on. Check: the
   reader states the corner has no single grade, from either side.

**Honesty.** The sight is the forward difference — (f(x+h) − f(x))/h with h > 0 — the
grade looking forward from the near staff; the central difference is more accurate but
hides the idea this lesson is about. The run h moves on a log scale from 2 down to
0.001 and no further: below that, floating-point round-off would eat the digits and
the error would climb again — the rack simply stops. The dashed true grade is the
exact computed limit, not something the sight line becomes by shrinking.

**Anti-generic check.** The stock picture for derivatives is a glowing secant-to-tangent
animation on a neon parabola with a floating slider. This is surveying work: a road
section on a sheet, staves you plant by hand, a level on a tripod, a rack and a tap,
and a level book that traces the grades as you walk. No neon, no parabola glow, no
slider floating over a graph.

## chain-rule-computational-graphs — The gear train and the bell

**Subject.** A mill's gear train runs from the waterwheel shaft to a bell in the
belfry, and every wheel's job is one small operation: the great wheel and its pinion
multiply, an eccentric cam on the layshaft adds the offset, a shaped-face wheel bends
what passes through it, and the last comparison squares the error against the target
weight before the bell rings. The train computes one number after another, each wheel
needing only its own inputs. Run it backwards — take the bell for granted, give its
ratchet a single nudge, and read how far the nudge travels back down every layshaft,
multiplied by each wheel's ratio at every axle. That is the chain rule, and it is all
backpropagation does.

**Moment.** The train reversed: one nudge at the bell arrives at the waterwheel shrunk
to the product of every ratio between — and at the claw clutch, the nudge dies
without a sound.

**Composition.** (world 1920 × 1080)

- Train bed, upper two thirds: (140, 140)–(1880, 700), the train laid out left to
  right on a framed bed. The waterwheel (input w) centre (300, 400), radius 150, its
  crank pin the nudge handle; the pinion pair that multiplies w by the input crank x
  (a second small wheel below at (300, 610)); the eccentric cam (the bias b) on the
  first layshaft at (640, 380); the shaped-face wheel (tanh) at (980, 400), its face
  engraved with the S-curve profile; the comparison lever against the target weight y
  hanging at (1280, 300); the square wheel at (1300, 520); and the bell itself in its
  belfry frame at (1680, 380), its clapper strike the loss L. Every axle carries a
  small value dial; forward, the dials turn in sequence as the train runs.
- Nudge pawls: beneath each axle a escapement pawl — `createHold` centre (700, 780),
  r = 70, `draw: false`; one press advances the train one wheel, the scene drawing the
  pawl clicking. A second lever, the traverse — `createHold` centre (900, 780), r = 70
  — runs the whole train through in one pull.
- Reversing gear, lower centre: a brass quadrant lever (1080, 760)–(1300, 860),
  `createChoice` centre (1190, 810), r = 55, `draw: false`, two lands: *forward* and
  *back*. Reversed, the layshafts' engraved ratios light up one axle at a time from
  the bell backwards, olive hatching thickening along each transmitted edge.
- Wheel switch, lower right: the shaped-face wheel and the claw clutch hang as
  spares on the bed's rail at (1420, 740)–(1880, 880); `createChoice` centre
  (1650, 810), r = 60, `draw: false` — *the shaped wheel* (tanh) or *the claw
  clutch* (kink: ratio 1 engaged, 0 disengaged).
- Trial ledger, lower left: (140, 760)–(620, 1030). Chalk columns for the gradient at
  each input — one column per axle — and beneath them the plumb-bob trial: nudge w by
  a little, measure the bell's change by eye, and the predicted change from the ledger
  beside it. When the two agree to the eye's width, the trial line is ruled.
- Caption: `host.captionBox((140, 1045), 'left')` — out, below the inset; caption at
  (640, 1045)? No — the ledger reaches 1030 and the caption must sit inside inset 44:
  caption box at (140, 1010) would cross the ledger. **Final:** ledger shortened to
  (140, 760)–(620, 960), caption box `host.captionBox((140, 985), 'left')` under it.
  Running head *The train*.

**Control.**

- Gesture: press the pawl to advance one wheel; pull the traverse to run the train
  through; flip the reversing lever; swap the wheel on the rail.
- Keyboard: Tab order — pawl, traverse, reversing lever, wheel switch; hold
  Space/Enter on the pawl and traverse, arrows work the two levers. ← → move steps.
- Screen reader: the pawl is a button-hold ("advance the train one wheel; the sum
  wheel has turned; its dial reads 1.4"); the levers are choice lists ("the train runs
  backwards"; "the claw clutch is fitted"); the ledger is live text ("the gradient at
  the waterwheel: 0.42; the trial agrees").
- Steps carry their own train state; the levers stay live from the step that needs
  them (reversing from step 3, the wheel switch from step 5).

**Steps.** (each is a starting state + a challenge; the moment is never played for them)

1. *The forward pass* — state: train at rest, every dial zero, forward engaged.
   Challenge: "Step the train one wheel at a time until the bell rings." What changes:
   each wheel turns as soon as its own inputs arrive; values flow left to right until
   the loss appears on the bell's dial. Check: the reader can say which dial turns
   next from the inputs alone.
2. *The seed* — state: forward complete, bell rung. Challenge: "Nudge the bell's ratchet
   one tooth and read its own dial." What changes: the bell's dial answers exactly 1 —
   nudge the loss a little and the loss changes by just that much. Check: the reader
   sees the backward pass begin from a 1 that is given, not measured.
3. *Ratios multiply* — state: reversing lever live, train reversed. Challenge: "Follow
   the nudge back through every wheel." What changes: each axle hands the nudge back
   multiplied by its local ratio — twice the error at the square wheel, unchanged at
   the cam, the shaped face's own slope at the tanh wheel; the lit ratios accumulate
   along the layshafts. Check: the reader recites the product along one path from bell
   to wheel.
4. *Every input gets its share* — state: backward complete, ledger blank. Challenge:
   "Read every axle's gradient, then run the plumb-bob trial on the waterwheel." What
   changes: the ledger fills with one gradient per input; the physical nudge moves the
   bell by about what the ledger predicts, and the trial line is ruled where they
   agree. Check: the reader compares gear reading against trial reading.
5. *The stripped gear* — state: claw clutch fitted, the cam set below engagement.
   Challenge: "Reverse this train and follow the nudge past the clutch." What changes:
   the clutch's ratio is 0 while disengaged — the nudge dies at its rim; the
   waterwheel, crank and cam all read nothing, and this wheel cannot learn from this
   example however hard the bell rings. Check: the reader names the disengaged clutch
   as the reason every upstream gradient is zero.

**Honesty.** One input, one weight, one bias and a squared error — the same structure
a real network carries, with vectors and many more wheels. The ratios are exact local
derivatives, not approximations; the trial nudge is a central difference with
h = 0.00001, so its agreement with the ledger is to five places, shown to the eye's
width. What the train does backwards is what backpropagation does: multiply local
slopes along every path.

**Anti-generic check.** The stock picture for backpropagation is a coloured node-link
diagram — circles labelled w, x, b joined by labelled arrows on a dark background.
This is a mill: wooden wheels and layshafts, a bell, pawls you press, a reversing
lever and a plumb-bob trial on a chalk ledger. The graph is real machinery; no circles,
no floating arrows, no dark-background glow.

## jacobians — The chart of the round earth

**Subject.** A map projection table: the round earth's graticule drawn on one side, a
small surveyor's square grid drawn on the other, and between them a projecting frame
that carries the square across — its corners pulled by the map's own scale, so the
square lands as a parallelogram, never as a square. The projecting frame is the
Jacobian: its four arms are the four columns of J, each arm showing what one unit of
east or north does to the square. Turn the frame's cranks and watch the parallelogram
open and close; where its arms cross at a right angle and match, the map is true;
where they shear, the map lies — Greenland lies.

**Moment.** The square's area, read off the parallelogram's sweep, shrinks to nothing
where the projection pinches: the map crushes whole countries flat, and the frame's
det J reads the crushing as a number.

**Composition.** (world 1920 × 1080)

- Earth side, left third: a globe chart (140, 150)–(620, 760) — the visible hemisphere
  with graticule lines cut in fine burin, continents hatched by `B.*`. A small graticule
  square — one degree by one degree — is marked on it with four corner studs; the studs
  are the square's source. Title engraved above at (380, 125): *The round earth*.
- Projecting frame, centre: the frame itself at (700, 200)–(1300, 700) — a brass
  framing square with four crank arms, each arm a `createPoint` handle on a corner of
  the output square, `draw: false`, starting from the unit square corners around
  (1000, 450). The arms are the columns of J: the east arm from the first corner shows
  where one unit east goes, the north arm where one unit north goes. As the cranks
  turn, the scene redraws the square through the frame's arms — a parallelogram whose
  edges are exactly W · [[1.3, 0.7], [−0.5, 1.2]] applied to the square's edges, with
  the offset b = (0.15, −0.1) carried as the frame's seat.
- Flat map side, right third: the projection plate (1380, 150)–(1880, 760) — the flat
  map as the frame leaves it, the same graticule redrawn sheared, Greenland plainly
  swollen at its top. The frame's parallelogram is cast onto the plate in the same
  in the topic's olive pigment, so the two pictures read as one machine.
- Area sweep, below centre: (700, 750)–(1300, 950). The square before projection and
  the parallelogram after, drawn to the same scale, the swept area shaded by short
  parallel strokes; the determinant — the factor by which areas change — engraved
  between them. A second small plate below shows the same sweep for the swirl map
  (det J = 1 everywhere: area kept, shapes changed) and for the squaring map
  (x² + y²: area grown near the corners).
- Crank ledger, lower left: (140, 800)–(620, 1030). The four frame arms' engraved
  lengths and the two shears, as chalk columns; below them the det J reading, and a
  small brass rule: *det J = 0 means the map has crushed the square to a line*.
- Saturation lever, lower right: (1380, 800)–(1880, 1030). A lever on the frame's
  pinion — `createChoice` centre (1630, 915), r = 70, `draw: false` — two lands: *the
  frame's own scale* (the linear map, det J fixed) and *the pinch* (the frame pushed
  toward saturation, the tanh's flattening): under the pinch the cranks stiffen, the
  parallelogram closes toward a line, det J falls toward 0.
- Caption: `host.captionBox((640, 990), 'left')`, under the area sweep. Running head
  *The projection*.

**Control.**

- Gesture: turn any crank arm of the frame; watch its opposite arm answer; pull the
  saturation lever.
- Keyboard: Tab order — four crank arms, lever; arrows move the focused arm's corner
  (Shift = coarse), arrows throw the lever. ← → move steps.
- Screen reader: each arm is a position ("the east arm: 1.3 east, 0.7 north"); the
  ledger is live text ("the parallelogram's sweep is 1.21 times the square's"); the
  lever is a choice list.
- The cranks are `createPoint` handles with `draw: false`; the frame, square, plate,
  sweep and ledger are the scene's.

**Steps.** (each is a starting state + a challenge; the moment is never played for them)

1. *The square and the frame* — state: frame at rest, unit square, both plates drawn.
   Challenge: "Turn one crank arm." What changes: the square shears into a
   parallelogram on the frame and on the flat plate at once — the two pictures move
   together because they are one machine. Check: the reader can point at the arm and
   say which edge of the parallelogram it is.
2. *The two columns* — state: square sheared by the east arm alone, then by the north
   arm alone. Challenge: "Turn each arm on its own, and read the ledger." What changes:
   each arm is one column of J — where one unit east goes, where one unit north goes;
   the ledger's four numbers are the frame, written down. Check: the reader rebuilds
   the sheared square from the ledger's numbers alone.
3. *Areas, not shapes* — state: swirl plate beside the squaring plate. Challenge:
   "Pull the frame through the swirl map, then through the squaring map." What
   changes: under the swirl the sweep reads 1 everywhere — shapes change, areas kept;
   under the squaring the sweep grows near the corners. Check: the reader states which
   map keeps area and which grows it, from the sweep reading alone.
4. *Greenland lies* — state: projection plate forward, graticule square set on
   Greenland. Challenge: "Walk the square up the plate, toward the pole." What changes:
   the square's image swells out of all proportion to its degree — the map's north is
   generous, its equator honest; the det J reading climbs as it goes. Check: the reader
   names Greenland as the place the map lies most, and points at the det J that says so.
5. *The pinch* — state: saturation lever live. Challenge: "Push the frame toward the
   pinch and read the sweep." What changes: the cranks stiffen, the parallelogram
   closes toward a line, det J falls toward 0 — and beyond the pinch the frame cannot
   move at all: the map has crushed that whole region flat, and nothing coming back
   out of it will ever move. Check: the reader connects det J → 0 with the flat, dead
   region of the plate.

**Honesty.** The projecting frame is the affine map with W = [[1.3, 0.7], [−0.5, 1.2]],
b = (0.15, −0.1), drawn through its four corner handles; the parallelogram is exact,
not sketched. The area sweep is computed from 24 points a side of the square pushed
through the map and measured, so it agrees with |det J| to within the sampling. The
swirl and squaring plates are the standard comparison maps, drawn from their
definitions. The pinch is the tanh's saturation — the same flattening that stops
gradients climbing in step 5 of the chain rule, shown here as map-crushing.

**Anti-generic check.** The stock picture for Jacobians is a coloured 2×2 matrix
floating beside a sheared grid with a det formula printed under it. This is a
projection table: a globe chart, a brass frame with crank arms you turn by hand, a
flat plate where Greenland visibly lies, and an area sweep you read off strokes. No
matrix typography, no floating formula, no coloured grid — the Jacobian is the frame.

<!-- APPEND-ANCHOR -->

## taylor-and-curvature — The shipwright's battens

**Subject.** A shipwright lays a batten — a thin springy strip — over the curve of a
hull's rib, so the batten's own spring takes the curve's shape. Set the batten down at
one point on the mould: first it lies as a straightedge (order 0 — the height alone),
then it is whipt to match the slope at that point (order 1 — height and slope), then
whipt again to match the bend (order 2 — height, slope and curvature). Each whippings
is a template; the batten's spring is the model's trust. Along the mould, the
shipwright's marks show how far each template can be trusted before it leaves the
timber: the longer the run, the wilder the whippings. And a saddle bends both ways —
one way up, one way down — so a template that trusts the rise is thrown off by the
fall, and the batten must be sprung stiffer to hold.

**Moment.** The template run past its trust: the order-2 batten leaves the timber in a
long swoop while the order-1 never does — the higher the order, the further it leans on
the curve it cannot see.

**Composition.** (world 1920 × 1080)

- Mould loft, upper two thirds: the mould (140, 140)–(1500, 640) — the rib's curve cut
  into a timber mould, grain hatched beneath by `B.*`, the curve itself a clean burin
  line. A sliding block — `createPoint` centre on the mould, `draw: false`, start
  (520, 380) — is where the batten is laid; the scene draws the block's brass shoe
  gripping the timber. The mould is the 1-D function: a bumpy closed-form curve with a
  known summit and a known saddle-side hollow.
- Battens and whippings, above the mould: three battens hang from brass pegs over the
  mould, (300, 180)–(620, 220), (700, 180)–(1020, 220), (1100, 180)–(1420, 220):
  *the straightedge* (order 0, a flat batten), *the whipt batten* (order 1, whipt to
  the slope at the block), *the double-whipt* (order 2, whipt again to the bend). A
  `createChoice` centre (860, 560), r = 80, `draw: false` — the mould's peg rail —
  chooses which batten is laid on the timber; the scene draws the chosen batten's
  template curve traced along the mould in olive hatch, and the timber showing
  through where it leaves.
- Trust marks, below the mould: (140, 690)–(1500, 800). A ruled strip along the mould
  showing, for the laid batten, how far from the block it holds the timber: inside the
  trust the red template lies on the burin curve; outside it, the gap opens — engraved
  as a widening wedge, the error, with the order's number beside it.
- The step lever, lower left: (140, 840)–(620, 1030). A lever on the block's shoe —
  `createDial` centre (380, 935), radius 70, `draw: false` — the step η the batten is
  sprung by, on a log scale from 0.01 to 2. The scene draws the block sliding along the
  mould by one step of the laid batten's template: the trust marks re-cut as the block
  moves, and at too-large η the block springs past the timber entirely — the swoop,
  the diverging template — with the gap wedge opening wide.
- Curvature plate, lower right: (1380, 760)–(1880, 1030). A small plate of the saddle:
  the mould's hollow shown in section both ways — up the ridge, down the hollow — with
  the two bends engraved, the stiffer (the larger eigenvalue of the curvature) ruling
  the trust rule: *the step must be under 2 over the stiffer bend*. The plate's
  reading is the maximum bend of the whole mould, engraved as λ.
- Caption: `host.captionBox((140, 1045), 'left')`, under the lever. Running head
  *The batten*.

**Control.**

- Gesture: slide the block along the mould; choose a batten on the peg rail; work the
  step lever.
- Keyboard: Tab order — block, peg rail, lever; arrows slide the block (Shift =
  coarse), arrows change batten, arrows scale η in its log step. ← → move steps.
- Screen reader: the block is a position ("the block at station 520; the curve's height
  there 3.1"); the peg rail is a choice list ("the double-whipt batten, order 2"); the
  lever is a slider ("the step: 0.4, under the trust of 0.5"); the trust marks are live
  text.
- Steps carry their own block and batten; the lever is live from step 4.

**Steps.** (each is a starting state + a challenge; the moment is never played for them)

1. *The straightedge* — state: block mid-mould, straightedge laid. Challenge: "Slide
   the block a little, and read the trust marks." What changes: the flat batten holds
   the timber only at the block; a hand's width away the gap wedge is already open —
   the height alone knows nothing of the curve's run. Check: the reader states where
   order 0 stops trusting.
2. *Whipt to the slope* — state: whipt batten laid. Challenge: "Slide the block, and
   compare the two templates' trusts." What changes: the order-1 batten follows the
   curve's slope at the block and holds further — the gap opens later, more slowly.
   Check: the reader sees the wedge open later under order 1 than order 0.
3. *Whipt to the bend* — state: double-whipt laid. Challenge: "Slide the block toward
   the summit." What changes: the order-2 template takes the bend and holds the
   longest; near the summit, where the curve is gentle, it holds almost to the mould's
   end; where the curve is hard, the wedge still opens — the higher order buys trust,
   never infinite trust. Check: the reader names the places where even order 2 leaves
   the timber.
4. *The sprung step* — state: block below the summit, lever live, η small. Challenge:
   "Spring the block up the mould by the template's word, then grow η past the trust."
   What changes: at small η the block lands on the timber; at η past 2 over the stiffer
   bend it springs past — the swoop — and lands far from where the curve goes; the
   trust marks re-cut wider each time. Check: the reader found the step size that
   breaks the batten, by lever alone.
5. *The saddle's two bends* — state: curvature plate forward, block in the hollow.
   Challenge: "Read the two bends, then set the step by the stiffer." What changes: the
   hollow bends up one way and down the other; the template must trust the stiffer
   bend, or it is thrown off by the gentler; the plate's λ rules the whole loft's
   trust. Check: the reader states why one number — the stiffer bend — governs every
   step on the whole mould.

**Honesty.** The mould is a closed-form 1-D curve with exact derivatives to order 2;
the templates are the Taylor polynomials computed from them, not drawn by eye. The
trust marks are measured: the gap between template and curve at each station, engraved
where it exceeds the eye's width. The step lever is the gradient-descent step on a 1-D
full-batch curve; the trust rule 1 − ηλ and its break at 2/λ come from the curvature
plate's λ, the maximum bend — the same λ an optimiser lesson will meet on a whole
surface.

**Anti-generic check.** The stock picture for Taylor series is a polynomial curve
chasing another polynomial curve on axes, with the error area shaded in a colour ramp.
This is a shipwright's loft: a timber mould, springy battens whipt to slope and bend,
a peg rail, trust marks cut as wedges along the timber, and a saddle plate that rules
the step. No axes, no shaded error area, no curve-chasing animation.

<!-- APPEND-ANCHOR -->

## gradient-descent-optimisers — The sledge and the foggy ravine

**Subject.** A ravine runs through the hills, its floor a narrow trough — steep walls,
gentle fall along the bottom. A sledge stands at the ravine's head with a rider who
cannot see the floor through the fog. Three journeys down, three ways of riding: the
first rides straight down the steepest slope at every moment — and the ravine's walls
throw it side to side, a zigzag that crosses the trough a dozen times for every foot
gained; the second hangs a weight on the traces — momentum — and the weight carries
the sledge across the trough's crossings, damping the zigzag to a run; the third gives
each runner its own pace — a per-direction memory of the ground's steepness — and the
sledge runs straight down the trough. The last journey is not a ravine at all but a
saddle pass and a fog so thick the ground itself seems to move under the runners.

**Moment.** The third journey's trace: one clean line down the trough's floor, where
the first journey's trace is a braid of a dozen crossings — the same hill, the same
start, the same fog.

**Composition.** (world 1920 × 1080)

- The hill, left two thirds: the ground drawn as a hachured survey — the ravine a deep
  trough cut through it, hachure weight showing the walls' steepness, the floor's
  gentle fall traced as a faint line the fog will hide. The hill is the standard
  ravine function, 12× steeper across the trough than along it; a saddle pass sits at
  its far end for the last journey. The sledge is `createPoint`, `draw: false`,
  start (300, 300) on the hill's shoulder; the scene draws the sledge and its traces.
- Three trace plates, right column: (1300, 150)–(1880, 420), (1300, 450)–(1880, 720),
  (1300, 750)–(1880, 1020). Each plate is the hill seen from above, its trace engraved
  as a cut line: *the plain journey* (a braid), *the weighted journey* (a run with
  small waves), *the paced journey* (one line down the trough). The plates fill as
  each journey runs; a fourth small plate below the saddle's shows the foggy journey's
  trace as a scatter of short strokes — the noise, and where the paced journey still
  holds.
- Journey levers, lower centre: (620, 880)–(1300, 1030). A brass lever box —
  `createChoice` centre (960, 955), r = 80, `draw: false` — three lands: *the plain
  traces*, *the weighted traces*, *the paced traces*. Beside it the pace dial —
  `createDial` centre (700, 955), radius 60, `draw: false` — the learning rate, two
  engraved settings: *the short stride* and *the long stride*; and the fog lever —
  `createHold` centre (1180, 955), r = 60 — while held, the fog thickens and the
  ground under the sledge seems to move: seeded Gaussian noise on the slope readings,
  the same seed every time.
- The fog, drawn: the hill's far half is veiled by a fog hatch — fine horizontal burin
  strokes whose weight grows toward the far end — and the rider's sight line is a
  dashed line that stops at the fog's edge. The sledge runs on what its traces read,
  not on what the eye can see.
- Trace ledger, lower left: (140, 880)–(600, 1030). Chalk columns: the journey's
  crossing count — how many times the trace crosses the trough — and its feet gained
  per stride. The plain journey's crossing count is engraved high; the paced's, low.
- Caption: `host.captionBox((620, 1045), 'left')`, under the lever box. Running head
  *The ravine*.

**Control.**

- Gesture: throw the journey lever; set the pace dial; hold the fog lever; drag the
  sledge to a new start.
- Keyboard: Tab order — sledge, lever, dial, fog; arrows move the sledge (Shift =
  coarse), arrows change journey and pace, hold Space/Enter for the fog. ← → move
  steps.
- Screen reader: the sledge is a position ("the sledge at 300 east, 300 north"); the
  lever is a choice list ("the paced traces"); the dial is a slider ("the short
  stride"); the ledger is live text ("the plain journey crossed the trough 11 times;
  the paced, once").
- Steps carry their own journey and start; the dial and fog are live from step 2, the
  saddle's ground from step 5.

**Steps.** (each is a starting state + a challenge; the moment is never played for them)

1. *The plain ride* — state: sledge at the shoulder, plain traces, short stride, fog
   light. Challenge: "Send the sledge down." What changes: the sledge rides the
   steepest slope at every moment — and the trough's walls throw it side to side: a
   braid of a dozen crossings, the trace plate filling as it goes, the ledger's
   crossing count climbing. Check: the reader counts crossings on the plate and sees
   why the ride is slow — every crossing spends the stride.
2. *The weighted traces* — state: same start, weighted traces. Challenge: "Send it
   again, then stretch the stride on the dial." What changes: the weight on the traces
   carries the sledge across the crossings — a run with small waves instead of a
   braid; at the long stride the waves grow and the ride nears its stride's edge —
   overshoot, the trace plate showing the sledge thrown past the floor and back.
   Check: the reader states what the weight fixed (the crossings) and what the long
   stride broke (the ride's edge).
3. *The paced traces* — state: same start, paced traces, short stride. Challenge:
   "Send it, and read the ledger against the first journey's." What changes: each
   runner keeps its own memory of the ground's steepness — across the trough the
   ground reads steep, so that runner slows; along it, gentle, so it speeds — and the
   sledge runs one line down the floor. The ledger's crossings: one. Check: the reader
   compares the two trace plates side by side.
4. *Two strides, two weathers* — state: paced traces, the pace dial and fog lever
   live. Challenge: "Run the long stride in clear weather, then the short stride in
   thick fog." What changes: the long stride in clear weather still runs the floor but
   bounces at the walls; the short stride in fog holds the floor though the fog lever
   shakes the readings — the noise scatters the trace's edges but the paced traces
   average it out; the same seed, every time. Check: the reader names which setting
   survives which weather.
5. *The saddle pass* — state: the hill switched to the saddle's ground, fog thick.
   Challenge: "Send each journey across the pass." What changes: on the saddle there
   is no trough to run down — the plain and weighted traces stall near the pass's
   crown, the flat place where the slope reads nothing; the paced traces, with their
   per-runner memory, feel the ground's faint run and slip off the crown toward the
   far side — though the fog shakes them, and the trace shows it. Check: the reader
   states why the flat place stops two journeys and not the third.

**Honesty.** The ravine is the standard 12×-steep test function; the saddle's ground
is the standard saddle with noise; the journeys are gradient descent with momentum,
RMSProp and Adam — β = 0.9, ρ = 0.9, β₂ = 0.999 — run for 400 steps at the engraved
learning rates, the noise seeded so every reader's fog is the same fog. The traces are
the sledges' actual positions, plotted, not animated for show: the scene draws where
they went, and the ledger counts what the trace shows. The fog lever's noise is added
to the slope readings each step — the same thing stochastic gradients do to a real
training run.

**Anti-generic check.** The stock picture for optimisers is a 3-D loss surface with
three coloured balls rolling down it, or a contour plot with arrows. This is a sledge
in fog on a hachured hill: traces cut into plates as you watch, a lever box you throw,
a pace dial, a fog lever you hold, and a ledger that counts crossings. No 3-D surface,
no coloured balls, no arrows on contours.

<!-- END -->