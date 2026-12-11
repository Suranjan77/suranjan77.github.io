# Deep learning — the automaton workshop

Seven lessons in one world: a workshop of thinking machines, all built by hand — a
profile gauge of hinged slats fitted to a stamped curve, a chain of levers and
pulleys whose errors are rung back up the line, a weaver's pattern punch that
learns its motif from small tiles, a music-box drum with a cistern that keeps one
note through a hundred beats, a canal system of locks with a bypass that lets the
tide pass straight through, a sculptor's mould whose narrow gate decides what
survives the press, and a forger and an assayer chasing each other across the
bench. Neural networks are what the workshop builds: layered forms, each part
adjustable, each error traceable — and the whole art is knowing which parts to move.

- World canvas: 1920 × 1080 landscape (1080 × 1920 on narrow screens), contain-fitted.
  All coordinates are world coordinates.
- Lettering only through `engraveText` / `writeScript` / `fitLines`; captions through
  `host.captionBox`; running head is the scene's call. Reader-facing words per §11.
- Machines are drawn as engraved brass and timber: gears, slats, pulleys, punches,
  lock gates, mould halves. Activated paths are stained by the topic's accent
  pigment (deep blue, `#3f4f7a`), never by glow or colour ramps; hachure density
  carries the tone.
- Controls are the kit's primitives; a handle that is part of the machine is drawn
  by the scene with `draw: false` and moves in world coordinates.
- One step = a starting state plus a challenge; the world never plays the
  resolution.

## Lesson designs

## universal-approximation — the slatted gauge

**Subject.** A profile gauge of hinged slats — one continuous adjustable form —
adjusted against a stamped target profile: one bendable curve standing in for the
theorem that any shape can be built from enough hinges.

**Moment.** The moment of fitting: the gauge's polyline lying along the stamped
profile, slat angles settled, the gap column showing where the last slats still
stand proud of the stamp.

**Composition.** (1920 × 1080)

- The stamped target profile: a smooth asymmetric curve across the upper two-thirds,
  engraved as a fine double rule with stamp ticks along it.
- The gauge: a chain of hinged slats below the profile, starting with one; each
  slat a small engraved plank hinged at its kink, the chain's bends tracing the
  piecewise-linear fit.
- A control rail under the gauge carrying the add-a-hinge crank (each press hangs
  one more slat where the gap is largest) and the 200-steps lever of the
  self-acting weighting.
- The gap column: right side, a narrow window of sliver shapes, one per hinge, each
  the gap between gauge and stamp at that point, with the largest reading
  engraved beneath it.
- The hinge ledger: left margin, the slat angles and kink positions as engraved
  numerals that update with every bend.

**Control.**

- Gesture: drag a kink along the gauge to move its hinge; drag the straightedge's
  ends to re-stamp the profile within the world's fixed targets; press the crank
  and pull the lever.
- Keyboard: Tab visits the kink handles one at a time, then the crank, then the
  lever; arrows slide a kink; the gauge re-fits with only the slats' own short
  settling.
- Screen reader: "hinge 3 of 5 at 1.7; largest gap 0.06 at the middle kink"; the
  ledger is read on demand.

**Steps.** (five, one per lesson step; each leaves the reader mid-effort)

1. *One unit is a hinge* — state: the profile stamped, one hinged slat laid flat
   beneath it over a straightedge. challenge: drag the single kink along the rail
   until the bent line follows the profile's main turn. what changes: the slope
   changes exactly once, wherever the kink sits; the gap column shows the rest.
   Check: one kink, one bend.
2. *A layer is a sum of hinges* — state: one hinge fitted. challenge: press the
   add-a-hinge crank a few times. what changes: each new slat hangs where the gap
   is largest; the individual hinges are engraved as faint curves and the accent
   curve is their sum. Check: the slat count equals the kink count.
3. *Bends belong where the curve bends* — state: five hinges. challenge: drag the
   kinks yourself and watch the gap column. what changes: kinks bunched in a
   straight stretch pay nothing; kinks under the peaks and troughs drop the largest
   gap. Check: the reader places one kink under a trough by hand.
4. *Gradient descent places the kinks* — state: the hand-fit stands. challenge:
   pull the 200-steps lever. what changes: each kink slides in the direction that
   lowers the squared error; the ledger's angles update as they go. Check: the
   largest-gap reading falls across the run.
5. *Enough hinges approximate anything* — state: the trained fit. challenge: on
   the steepest rise, keep cranking hinges and pulling the lever. what changes:
   several bends pack close together and the residual sinks below the engraver's
   line — but never to zero. Check: the reader states the trade: width buys
   accuracy; the world says nothing about how many hinges you will need.

**Honesty.** The model pins `hingeSum(kinks, x)`, `bestKink(gaps)` for the crank's
placement and the 200-step descent over kink positions, with the output weights
solved exactly by least squares for the chosen kinks (as the lesson assumes);
tests: the accent curve equals the pinned sum at every one of the 121 sample
points; a gradient step never raises the squared error; adding a kink at the
largest gap never raises the best-fit gap. The world shows fitting; the ledger is
the parameters; no proof of the theorem is drawn.

**Anti-generic check.** Not the stock neural-network picture — nodes as glowing dots
in a mesh; here the theorem is a gauge and a stamp, a fitting instrument on a
workbench, not a circuit diagram.

## backpropagation — the lever chain's rung bell

**Subject.** A chain of levers and pulleys between a pair of input cranks and a
single output bell — the little two-hidden-unit machine of the course — where the
bell's miss is rung back up the chain to tell every lever how far to shift.

**Moment.** The moment the bell has just sounded wrong: its clapper hangs off the
strike plate, and the rung-back signal — a train of small raised rings riding the
pulleys — is climbing toward the input cranks, each lever's cam marked with the
direction and size of its own share of the miss.

**Composition.** (1920 × 1080)

- The input cranks: two engraved handles lower-left, labelled with the two input
  coordinates; their lift rods run right into the first pair of levers.
- The hidden units: two lever arms on a mid-station beam, each lever's travel split
  by a cam with its own weight screw (four weight screws: the two crank-to-lever
  pairs); behind them two more cams on the lever-to-bell linkage.
- The output bell: upper-right, struck by a single final lever whose rest position
  is set by a small counterweight screw.
- The rung-back rail: a slim brass rail above the chain along which the error ring
  travels right-to-left; at each cam it deposits a tiny engraved delta beside the
  weight screw.
- The loss plate: left margin, a stamped plate reading the bell's miss against the
  four worked examples (the four XOR corners as stamped brass tags in a tray).

**Control.**

- Gesture: drag a weight screw to turn it (the cam profile changes); pull the crank
  handles to set the example; drag the rung-back ring along the rail to step the
  signal through the chain.
- Keyboard: Tab visits crank handles, four weight screws, the counterweight, the
  rung-back ring; arrows turn screws and pull cranks; Space sounds the bell and
  starts the rung-back.
- Screen reader: "cranks at (0, 1); bell struck 0, target 1; cam 1 share of miss
  −0.32"; the deltas read after the ring passes each cam.

**Steps.** (five, one per lesson step; each leaves the reader mid-effort)

1. *Values flow forward* — state: the chain at its starting screws, the four XOR
   tags in the tray. challenge: pull each crank case in turn and read the numbers
   engraved along the levers and at the bell. what changes: each hidden lever
   swings through its cams — inputs weighed, bias added, squashed — and the bell
   sounds near a coin toss before any training. Check: the bell's reading for
   (1, 0) sits between the two strike marks.
2. *The loss measures the miss* — state: case (1, 1), which should ring softly.
   challenge: sound the bell and read the miss on the loss plate. what changes:
   the plate engraves the miss — a small cut when the bell is nearly right, a deep
   one when it is confidently wrong. Check: the reading is −ln(1 − p) for this tag.
3. *Blame flows backward* — state: the bell has just missed. challenge: switch the
   rail to blame and drag the ring from the bell toward the cranks. what changes:
   the output's share is simply p − y; each hidden lever receives it times its
   outgoing weight, shrunk by its cam's slope; each weight deposits a signed delta
   — the chain rule, edge by edge. Check: every cam carries a delta.
4. *Every weight moves a little* — state: the deltas marked. challenge: press
   Update on this case, then sound the other tags. what changes: the screws turn
   against their deltas; this case's miss drops, and another tag sometimes moves
   the wrong way — one example at a time pulls the chain back and forth. Check:
   the updated case's bell rings truer.
5. *Repeat until XOR is solved* — state: one tag served. challenge: press Train
   100 epochs, the ring averaging its deltas over all four tags. what changes: the
   hidden levers bend into two half-planes whose combination is the diagonal
   pattern no single line can draw. Check: all four tags ring within the fine line.

**Honesty.** The model pins the existing `forward(params, x, y)`,
`backward(params, f, y)`, `batchGradient(params)`, `update(params, grads, rate)`
and `XOR` tags from `src/viz/deep-learning/backpropagation/model.ts`; tests: each
cam delta equals the pinned `backward` partial for that weight to 1e-9; the ring's
deposited deltas recompute `batchGradient` exactly; pressing Update lowers the
sounded case's loss; the 100-epoch train drives `batchLoss` below the fine line.
The rung-back is the gradient, not a metaphor for a different one.

**Anti-generic check.** Not the stock "brain circuit" picture of arrows between
glowing circles; the chain is workshop machinery — cranks, cams, screws, a bell —
where the error travels as a physical ring a reader can drag.

## convolutions — the weaver's pattern punch

**Subject.** A weaver's pattern punch — one small brass stencil of nine weighted
pins dragged across a woven tile — reading the same nine threads at every
position, so a motif is found wherever it appears.

**Moment.** The moment the punch stands over the tile's left edge: its nine pins
down in nine threads, the follower band's next cell half-pressed, and the punched
motif's echo not yet risen.

**Composition.** (1920 × 1080)

- The tile: a woven cloth across the left two-thirds, warp and weft drawn as a
  fine grid, its grey motif (a bright square, a disc, a diagonal stroke) woven as
  hachure density in thread weights.
- The punch: a 3 × 3 brass stencil with nine pins, each pin seated on a small
  weight; it rides a gantry above the tile and casts a shadow-grid onto nine
  threads at once.
- The follower band: a strip of blank cells beneath the tile; as the punch is
  dragged cell to cell, each pass presses one cell, its depth the sum of nine
  weights times nine threads, engraved as a raised dot.
- The weight rack: right margin, the punch's nine weights shown as numbered
  sliding seats, plus spare stencil plates on hooks (vertical edge, horizontal
  edge, blur, sharpen, plain).
- The shrinking loom: a second, smaller follower band below, with the feed roller
  (stride), the border curtain (padding) and the 2 × 2 press (pooling) mounted on
  the frame; a highlighted patch on the tile shows the current cell's reach.

**Control.**

- Gesture: drag the punch across the tile; drag its nine weight seats up and down;
  lift a stencil plate off its hook and hang it on the punch; turn the feed roller
  and press the pooling lever.
- Keyboard: Tab visits the punch (arrow keys move it one cell), the nine weight
  seats, the plate hooks, the stride roller, the padding curtain, the press; Enter
  hangs a plate.
- Screen reader: "punch at row 4, column 6; cell reads −0.31; nine weights:
  −1, 0, +1 …"; the highlighted patch read on demand.

**Steps.** (five, one per lesson step; each leaves the reader mid-effort)

1. *A filter is a stencil* — state: the vertical-edge plate hung, weights at −1 0
   +1, the punch over flat cloth. challenge: drag the punch over the bright
   square's left and right edges. what changes: the cell reads the sum of nine
   weights times nine threads — silent on flat weave, raised on an edge. Check:
   the two edges press equal dots.
2. *The same weights, everywhere* — state: the punch at the square. challenge:
   carry the punch to the disc and the diagonal stroke. what changes: the same
   nine weights fire wherever a vertical edge sits; no new weights are hung.
   Check: identical edges press identical dots at three places.
3. *Change the filter, change the feature* — state: the vertical plate. challenge:
   hang the horizontal-edge plate, then edit two weights yourself. what changes:
   top and bottom edges light instead; a hand-edited weight dulls or sharpens one
   thread's voice. Check: the lit cells move with the plate.
4. *Stride and pooling shrink the map* — state: full band at stride 1. challenge:
   set stride 2, drop the border curtain, and press the 2 × 2 press. what changes:
   the feed skips every other position, the valid border is lost, the press keeps
   each block's strongest dot; the band grows shorter and coarser. Check: the
   band's cell count matches the output-size rule.
5. *Stacking grows the receptive field* — state: one convolved band. challenge:
   hang a second punch station on the band and watch the highlighted patch on the
   tile. what changes: one cell of the deeper band answers to a wider patch —
   3 × 3, then 5 × 5, then 8 × 8 with the press between — until whole shapes, not
   just edges, fit inside one answer. Check: the patch brackets named in the
   reading.

**Honesty.** The model pins the existing `conv2d(input, kernel, stride, pad)`,
`outputSize`, `maxPool`, `relu`, `layersFor` and `receptiveField` from
`src/viz/deep-learning/convolutions/model.ts`, and the five plates from `kernels`;
tests: a pressed dot equals the pinned `conv2d` cell exactly; the band's length
equals `outputSize(16, 3, stride, pad)` for every stride/padding combination; the
highlighted patch equals `receptiveField` for the stacked pipeline. As the lesson
assumes, the punch computes cross-correlation and calls it convolution.

**Anti-generic check.** Not the stock "layers of grids shrinking with arrows"
diagram of a CNN; here one physical stencil on a gantry does the sliding, and the
band beneath it is a loom's output a weaver can read dot by dot.

## rnn-lstm — the music box and its cistern

**Subject.** A music-box drum of twenty-four stations worked by one comb, whose
carry-bar passes a fading pulse around and around — beside it, a water cistern
with valves that keeps its level by addition, not by squashing.

**Moment.** The moment the marker stands at the last station and the reader drags
it back: the resonance rods behind the drum stand tall at the near stations and
kneel toward step 0, the carry-bar's pulse barely a whisper by the end.

**Composition.** (1920 × 1080)

- The drum: a horizontal cylinder across the upper half with twenty-four stations;
  one engraved comb (the single cell) reaches every station in turn; a carry-bar
  links station to station, its height the carried state.
- The mallet: a small hammer at station 0 that strikes the pulse in.
- The gearing: two cranks by the drum head — the carry crank (w, the fraction each
  station keeps) and the governor lever (tanh squash on or off).
- The rod rack: below the drum, twenty-four resonance rods, one per station; a
  rod's height is how much the final state answers to that station's state — the
  factor backpropagation through time multiplies into that step's gradients.
- The marker: a brass slider on the rod rack, draggable from station 23 back to
  station 0, casting a shadow that dims each rod it passes.
- The cistern: right side, a water tank with three valves on its pipes — the
  forget valve (f) on the drain-and-keep line, the input valve (i) on the feed
  pipe, the output valve (o) on the tap; an addition weir where inflows meet, with
  no squash-wheel anywhere on its lines. Its own short rod rack shows the cell
  path's reach.

**Control.**

- Gesture: drag the marker along the rod rack; turn the carry crank; flip the
  governor; slide the cistern's three valves.
- Keyboard: Tab visits the marker (arrows slide it one station), the carry crank,
  the governor, each valve; the drum runs its twenty-four strikes as one short
  settle, never a looped animation.
- Screen reader: "marker at station 23; carry 0.90 with squash; rod at station 0
  stands 0.04 tall"; the cistern level read on demand.

**Steps.** (five, one per lesson step; each leaves the reader mid-effort)

1. *A loop through time* — state: the drum at w = 0.9 with squash on, one pulse
   struck at station 0. challenge: watch the carry-bar around all twenty-four
   stations. what changes: the same comb runs at every station; the pulse keeps a
   little of itself each turn, and by station 23 very little is left. Check: the
   carry-bar's height at station 23 reads against the pulse's first height.
2. *Gradients shrink step by step* — state: the rods at their RNN heights.
   challenge: drag the marker from station 23 back to station 0. what changes:
   each station back multiplies the rods by w times the squash slope — twenty-four
   factors below one leave the early rods nearly flat; early inputs barely affect
   learning. Check: rod heights follow the pinned gradient product.
3. *Or they explode* — state: the drum reset. challenge: flip the governor off
   (no squash) and set the carry crank to 1.5, then read the rods. what changes:
   the factors compound the other way — 1.5²⁴ is about 17,000 — the far rods
   tower and the clipping chain must be hung on the line; only w exactly 1 holds
   steady, which cannot hold in general. Check: the tallest rod's reading.
4. *The LSTM's protected path* — state: both rod racks standing. challenge:
   compare the cistern's rods with the drum's, then slide the forget valve toward
   1. what changes: the cell state updates by addition at the weir and is scaled
   only by the valve, with no squash-wheel between; near 1, both memory and
   gradient survive dozens of stations. Check: the cistern's rods stay level
   where the drum's kneel.
5. *Gates decide what to keep* — state: the forget valve near 1. challenge: close
   the forget valve towards 0, then close the input valve. what changes: a closed
   forget valve drains the cistern and erases the cell; a closed input valve stops
   anything being written, though the old level still runs out of the tap. Check:
   the level responds to each valve alone.

**Honesty.** The model pins the existing `pulse`, `rnnStates`, `rnnGradients`,
`lstmStates`, `lstmGradients` and `stepsToFade` from
`src/viz/deep-learning/rnn-lstm/model.ts`; tests: each drum rod equals
`rnnGradients` at that station; each cistern rod equals `lstmGradients(f, T)`;
the carry-bar heights equal `rnnStates` / `lstmStates` exactly; `stepsToFade`
agrees with the rods' crossing of the fine line. Per the lesson's assumptions the
gates are held constant across stations to isolate their effect.

**Anti-generic check.** Not the stock "unfolded chain of boxes with arrows
looping back" diagram of an RNN; the loop is one drum and one comb, and the
protected path is a water cistern a reader can valve by hand.

## residuals-and-normalisation — the lock flight and the bypass

**Subject.** A canal flight of up to a hundred locks through which the signal
water runs downhill, each lock taking a share of the flow — beside it, a bypass
aqueduct over every lock and a measuring weir at every lock head.

**Moment.** The moment the flight stands at fifty tanh locks with small sluices:
the forward line creeps away from the source like a thread, and the gradient
tug's tow back up the flight has gone slack by the third lock.

**Composition.** (1920 × 1080)

- The canal: a flight of lock chambers running left (source) to right (sink)
  across the middle of the world, up to a hundred chambers; each chamber's sluice
  gate is drawn at its set scale.
- The forward line: a traced water-surface line from source to sink showing the
  signal's size at every lock — thread-thin when faded, ragged when exploding.
- The gradient tug: a small boat and towline running sink-to-source along the
  near bank; the load it carries at each lock shows the backward gradient's size
  there.
- The bypass aqueduct: an arched channel over every lock joining each chamber's
  head to its own foot — the residual — with a sluice at its mouth; raised or
  lowered as one piece of machinery.
- The measuring weir: a comb of levelled notches at each lock head that trims the
  water to unit size before the sluice — LayerNorm — drawn with its own reverse
  notch-marking for the backward pass.
- The gain dial: a single numbered dial on the head house setting every sluice's
  scale, 1 to 2, with a fine mark at √2.
- The two gauges: left margin, a forward gauge at the source and a backward gauge
  at the sink, each reading size against the first lock, with a marked band of
  factor ten.

**Control.**

- Gesture: drag the depth rack to set the number of locks; turn the gain dial;
  raise or lower the bypass and the weir as whole machines; press the trial lever
  to run water and tug once.
- Keyboard: Tab visits the depth rack, the gain dial, the bypass lever, the weir
  lever, the trial lever; arrows set each; Space runs the trial.
- Screen reader: "fifty locks, tanh, gain 1.0, bypass down, weir down; forward at
  sink is 0.00001 of source; tug slack at lock 3"; gauges read on demand.

**Steps.** (five, one per lesson step; each leaves the reader mid-effort)

1. *Depth multiplies* — state: the flight at fifty tanh locks, sluices small,
   bypass and weir down. challenge: run the trial and read both gauges. what
   changes: each lock shrinks the water a little, and fifty small shrinks
   multiply into about 10⁻⁵ at the sink; the tug's tow fades the same way, so the
   head locks barely feel the sink. Check: the forward gauge's reading.
2. *Initialisation sets the factor* — state: the flight switched to ReLU sluices.
   challenge: slide the gain dial from 1 toward 2 and stop it at the fine mark.
   what changes: at 1 every lock halves the water's energy, at 2 it doubles it,
   at √2 the line runs level — a small scale becomes enormous at depth. Check:
   the forward line at the sink for each of the three settings.
3. *Normalisation rescues the forward pass* — state: gain 1, ReLU. challenge:
   raise the measuring weir, run the trial, then follow the tug. what changes:
   the forward line is rescued — every lock head levelled to unit size — but the
   weir's reverse notches mean dividing by a small σ going forward multiplies it
   coming back: the tug's load blows up. Check: forward gauge steady, backward
   gauge runaway.
4. *Residuals give the gradient a highway* — state: weir up, bypass down.
   challenge: raise the bypass aqueduct. what changes: each lock now passes its
   head water straight to its foot — the Jacobian is I + J, not J — so even a
   slack sluice lets the identity carry the tug, and the first lock hears the
   sink almost as clearly as the last. Check: the tug's load at lock 1 against
   lock 50.
5. *Together: the transformer recipe* — state: the full works. challenge: set the
   depth rack to a hundred ReLU locks with weir and bypass both up. what changes:
   both gauges sit inside the marked band of factor ten across the whole flight —
   a residual stream with a levelled head at every lock, exactly how the
   transformer blocks are stacked. Check: both readings inside the band.

**Honesty.** The model pins the existing `makeSetup`, `simulate`, `loss`,
`layerNorm`, `layerNormBackward`, `variants` and `histogram` from
`src/viz/deep-learning/residuals-and-normalisation/model.ts`; tests: the forward
line and tug loads equal `simulate`'s per-layer values for the selected variant;
the variant levers map one-to-one to plain / norm / residual / both; at gain √2
with ReLU the mean energy ratio stays near 1; the weir is applied to the block's
input (pre-norm), as the lesson assumes. Random untrained weights throughout —
this is whether the flight can carry water at all, not where training ends.

**Anti-generic check.** Not the stock "skip connection arrow curving over boxes"
diagram; the residual is a built aqueduct and the normalisation a physical weir,
both raised and lowered by one lever each.

## autoencoders-vae — the sculptor's mould and the relief plate

**Subject.** A two-dial press mould that squeezes each clay tablet down to a pair
of numbers and back again, laid out beside a relief plate that maps every code
the workshop has ever stamped.

**Moment.** The moment the probe stylus stands in the empty country between two
stamped curves and the viewing box beside the press shows the smudge it decodes
to — a picture that is unlike any tablet in the tray.

**Composition.** (1920 × 1080)

- The press: a screw press at the left with the mould's two halves; the gate is
  two sliding brass dials (the two-number code) that set the channel's width; the
  viewing box beside it shows the pressed tablet.
- The tablet tray: beneath the press, 120 engraved clay tablets — three kinds of
  8 × 8 pictures (horizontal bar, vertical bar, ring), stacked in three rows.
- The relief plate: a large horizontal plate filling the right two-thirds — the
  code plane; every training tablet's code stands as a pin-pricked point, the
  kinds forming their own curves, ordered by bar position and ring size.
- The probe stylus: a draggable stylus on the plate; wherever it stands, the
  press decodes that point into the viewing box.
- The cloud compass: a divider that, in the variational mode, draws each code's
  spread as a fine engraved circle around its stamp.
- The prior drum and ticket lever: a drum at the plate's head marked with a
  dashed circle about the origin; its lever pulls one random point from the drum.
- The packing springs: slim springs from each stamped cloud towards the origin's
  circle, with a tension dial — the packing price — engraved at the dial's rim.

**Control.**

- Gesture: drag the two gate dials; drag the probe stylus across the plate; pull
  the ticket lever; turn the packing dial; flip the mode lever between plain
  press and variational press.
- Keyboard: Tab visits the dials, the probe (arrow keys move it), the ticket
  lever, the packing dial, the mode lever; Space pulls a ticket.
- Screen reader: "probe at (−0.4, 1.2); distance to nearest tablet 0.31 — not a
  likeness"; clouds and curves read on demand.

**Steps.** (five, one per lesson step; each leaves the reader mid-effort)

1. *Squeeze through two numbers* — state: the plain press, tray full. challenge:
   press Jump to a real code a few times and read the dials. what changes: each
   tablet is squeezed to two numbers and rebuilt beside the press; on the plate,
   each kind lies along its own curve of stamps, ordered by bar position or ring
   size. Check: a jumped-to stamp's rebuild matches its tablet.
2. *Holes in the map* — state: the stamped curves. challenge: press Find the
   biggest hole, then drag the probe through the empty country between curves.
   what changes: nothing trained the press there, so the viewing box draws
   smudges unlike any real tablet — the plain press only learned to rebuild its
   own codes. Check: the probe's distance reading crosses the likeness line.
3. *Encode a cloud, not a point* — state: the plain plate. challenge: flip the
   mode lever to the variational press and look at each stamp. what changes: the
   encoder now stamps a mean with a spread — the cloud compass circles every
   code — and the decoder must rebuild from a random point in that cloud;
   neighbouring clouds overlap, so the gaps get trained too. Check: two
   overlapping circles between the curves.
4. *The KL term packs the map* — state: the clouds loose. challenge: turn the
   packing dial up and drag the probe anywhere inside the dashed circle. what
   changes: the springs pull every cloud towards the drum's circle; the codes
   fill a disc with few gaps, most points decoding to plausible pictures — at a
   price: the rebuilds turn slightly softer. Check: probe distances inside the
   disc against the plain mode's.
5. *Sample something new* — state: the packed disc. challenge: pull the ticket
   lever a few times. what changes: each ticket is a point drawn from the drum,
   and its rebuild is a picture the workshop never pressed — the mould as a
   maker, and the disc as the country where the great picture-makers work. Check:
   two tickets give two different new tablets.

**Honesty.** The model pins the existing `render`, `makeData`, `encode`,
`decodeOne`, `lossAndGrads`, `objective`, `codes`, `nearestDistance`,
`biggestHole` and `mapQuality` from
`src/viz/deep-learning/autoencoders-vae/model.ts`, trained by the pinned
`createTrainer` (800 full-batch steps, 120 tablets, two-dimensional code, as the
lesson assumes). Tests: the viewing box equals `decodeOne` at the probe exactly;
the marked hole equals `biggestHole`; the likeness line is `nearestDistance`
against 0.15; the packing dial is `objective`'s β over `lossAndGrads`' parts.

**Anti-generic check.** Not the stock "two bar charts funnelled into an hourglass
diagram" of an autoencoder; the squeeze is a physical mould with two dials, and
the latent space is a relief plate a probe can be dragged across.

## gans — the forger and the assayer

**Subject.** A forger pouring his own ore along an assay bench beside two mounds
of genuine sample, and an assayer whose verdict line rides above the bench,
naming what is real — a two-hander played out in one dimension.

**Moment.** The moment the training crank has just been pulled: the forger's
poured pile straddles both genuine mounds and the assayer's verdict line is
flattening towards the middle — neither can quite win.

**Composition.** (1920 × 1080)

- The assay bench: a graduated rail across the lower half of the world, the value
  axis marked from −3 to 3 with assay ticks.
- The genuine mounds: two hachured heaps of real sample standing on the bench,
  the bimodal target, their heights the data density.
- The forger's crucible: a small furnace and pouring arm at the bench's left end;
  it pours the forged density along the bench as a second, accent-stained mound;
  a slide on its throat sets how much of the pour goes to each side — the collapse
  slide, 0 to 1.
- The assayer's carriage: a loupe-mounted carriage that rides the rail above the
  samples and drops a verdict line where it passes — the discriminator's curve,
  pale and fine, its height the chance a sample is called genuine.
- The training crank: one heavy crank at the bench head; each pull runs one round
  of the game — the forger re-pours where the verdict was weakest, the assayer
  sharpens where the pour was thickest.
- The divergence gauge: a small dial at the bench foot reading the distance
  between genuine and forged mounds.

**Control.**

- Gesture: pull the crank; slide the collapse slide along the crucible's throat;
  drag the assayer's carriage to inspect any point by hand.
- Keyboard: Tab visits the crank, the collapse slide, the carriage (arrows move it
  along the bench); Space pulls the crank one round.
- Screen reader: "verdict at −1.4 is 0.52; forged mound covers 0.6 of the left
  heap; gauge reads 0.18"; readings update after each pull.

**Steps.** (two, one per lesson step; each leaves the reader mid-effort)

1. *Chasing the two peaks* — state: the collapse slide at 0, the game unplayed.
   challenge: pull the crank repeatedly and watch both mounds. what changes: the
   forger's poured pile splits and climbs towards covering both genuine heaps,
   while the assayer's verdict line flattens towards a coin toss — a fair verdict
   means the forgeries are indistinguishable. Check: the gauge falls as the verdict
   flattens.
2. *Mode collapse* — state: the game running fairly. challenge: push the collapse
   slide to 1.0 and pull the crank again. what changes: the forger, finding one
   heap easier to fool, pours everything onto it and abandons the other; the
   assayer's verdict stays near certain-genuine over the deserted heap, where
   nothing is ever forged. Check: the forged mound's mass on the empty heap reads
   zero while the verdict above it stays high.

**Honesty.** The model pins the existing `realDensity`, `genDensity`,
`discriminator` and `jsDivergence` from `src/viz/deep-learning/gans/model.ts`,
with the analytic Bayes-optimal verdict D*(x) = p_data / (p_data + p_g) as the
lesson assumes; tests: the assayer's curve equals `discriminator` at every bench
tick; the gauge equals `jsDivergence` over its 160 fixed samples; the collapse
slide maps into the generator state so `genDensity`'s mass migrates exactly as
poured. One dimension, one collapse lever — the world shows the game's shape,
not its full training dynamics.

**Anti-generic check.** Not the stock "two networks as mirrored robot faces with
a versus sign"; the contest is a forger's pour and an assayer's verdict on one
bench, and mode collapse is a slide the reader pushes with their own hand.
