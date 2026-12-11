# Diffusion — the glazier's window

Five lessons in one world: a cathedral glazier's workshop, where the art is
damage and undoing it. A rose window weathers to sand on the weathering rack;
spilled sand on the workshop floor is combed by engraved arrows that show which
way every grain would roll back to the panes; a great hourglass runs its noise
backwards into the window's tracery; a painted cartoon lies under the glass and
pulls the pour towards its subject; and an apprentice's row of practice panels,
each damaged by a random amount, teaches the whole trade one guess at a time.
Diffusion is the workshop's whole craft: know how far the sand has strayed, and
which way home.

- World canvas: 1920 × 1080 landscape (1080 × 1920 on narrow screens), contain-fitted.
  All coordinates are world coordinates.
- Lettering only through `engraveText` / `writeScript` / `fitLines`; captions through
  `host.captionBox`; running head is the scene's call. Reader-facing words per §11.
- The workshop is drawn in stone, lead, iron and sand: racks, light tables,
  hourglasses, practice panels. Activated paths are stained by the topic's accent
  pigment (verdigris, `#4f8f80`), never by glow or colour ramps; hachure density
  carries the tone, and glass colour only ever appears as `Wash`.
- Controls are the kit's primitives; a handle that is part of the machine is drawn
  by the scene with `draw: false` and moves in world coordinates.
- One step = a starting state plus a challenge; the world never plays the
  resolution.

## Lesson designs

## forward-noising — the weathering rack

**Subject.** A rose window standing in a glazier's weathering rack, and beneath
it the yard's sample beds — three shapes of packed sand — that weather with it as
the century crank turns: the same slow ruin applied to picture and data at once,
by a schedule engraved on the rack's brass ledger.

**Moment.** The moment the crank stands at mid-century: the window's tracery is
still legible but softening, the sample beds' edges frayed to loose grains, and
six grains wear small brass tags, each trailing its own engraved journey-line.

**Composition.** (1920 × 1080)

- The window: a round rose window in an iron rack, centre-left, its tracery and
  petals drawn as hachure density with colour only as thin Wash; as the crank
  turns, the hachure loosens into scattered grain until the pane reads as static.
- The sample beds: three shallow trays on the bench below — ring, cluster and
  stripe of 26 pinned grains each — the fixed data; every grain keeps one noise
  draw, so sweeping the crank back returns every grain home.
- The crank and dial: at the rack head, a century crank whose shaft carries a
  dial engraved 0 to 1; turning it is a jump, not a run — the world re-settles to
  the new t in one short settle.
- The tracked grains: six grains across the beds wear brass tags; when the tags
  are turned up, each drags its engraved journey-line — the smooth curve from
  data position to its own noise value.
- The ledger: right margin, a brass strip engraved with the ᾱ(t) curves of the
  linear and cosine schedules and a small SNR dial; a selector lever switches
  which schedule the crank follows.

**Control.**

- Gesture: turn the century crank; flip the schedule lever; lift the tag ring to
  show or hide the tracked journeys.
- Keyboard: Tab visits the crank (arrows step t), the schedule lever, the tag
  ring; Space toggles the tags; the world re-settles once per change.
- Screen reader: "t = 0.42, cosine; signal-to-noise 3.1; the beds read as three
  soft shapes"; the ledger curves read on demand.

**Steps.** (five, one per lesson step; each leaves the reader mid-effort)

1. *A pinch of noise* — state: t = 0.08, linear schedule. challenge: look along
   the window's petals and the beds' edges. what changes: everything is still
   crisp, only fuzzier; each grain has moved a little in its own random
   direction. Check: the shapes are still readable at a glance.
2. *Jump straight to any t* — state: t = 0.08. challenge: turn the crank to 0.5
   in one motion, then back to 0. what changes: the world re-sets instantly — no
   run through the middle; each position is the data and one noise draw mixed by
   the ledger's ᾱ weights. Check: returning to 0 restores the exact starting
   grains.
3. *Nothing left* — state: anywhere below t = 0.9. challenge: push the crank to 1.
   what changes: the beds are round featureless mounds and the pane is static; no
   trace of ring, cluster or rose survives. Check: the mounds read the same from
   any starting shapes.
4. *Schedules differ* — state: t = 0.5 on the linear crank. challenge: switch the
   ledger to cosine and compare the two engraved curves at the middle of the
   dial. what changes: cosine keeps more signal through the middle and spends
   fewer turns on pure static; the SNR dial's reading climbs. Check: the two
   curves cross once, near the end.
5. *Follow single points* — state: the tags lifted, the six journey-lines drawn.
   challenge: sweep the crank slowly while watching one tagged grain. what
   changes: the grain slides from its data position to its own noise value along
   a smooth engraved curve; signal equals noise exactly where ᾱ crosses one half
   — the ledger's half-mark. Check: the tagged grain crosses the half-mark at
   halfwayTime.

**Honesty.** The model pins `makeCloud`, `noise`, `journey`, `makePicture`,
`noisePicture` and `halfwayTime` from
`src/viz/diffusion/forward-noising/model.ts`, with `alphaBar`, `snr` and the
linear/cosine `Schedule` from `src/viz/kit/math/diffusion.ts`; tests: the beds at
any t equal the pinned mix for the same seed — one noise draw per grain, exactly;
each journey-line equals `journey(x0, eps)`; the half-mark equals
`halfwayTime(schedule)`. Per the lesson's assumptions the data are 26 small
Gaussians in three shapes and the linear schedule is the continuous limit of
DDPM's β from 0.1 to 20, with ᾱ floored at 0.00001.

**Anti-generic check.** Not the stock "photo dissolving into static along a
progress bar" strip; the ruin happens on one physical window in one rack, and the
schedule is a brass ledger the crank physically follows.

## score-and-denoising — the sand floor and its roll-back arrows

**Subject.** Sand spilled across the workshop floor at some noise level, with a
field of hachure arrows combed into the sand itself: every arrow shows which way
a grain at that spot would roll back towards the likelier sand — the score, drawn
as the floor it lives on.

**Moment.** The moment the white probe stands between the beds at mid-noise: its
three posterior rings hang around it at unequal sizes, and the plumb-line of the
denoiser's best guess falls to empty floor between the shapes.

**Composition.** (1920 × 1080)

- The floor: the workshop's stone floor filling the lower three-quarters, the
  noisy sand spread across it as hachured density — the density at the current
  noise level, shapes merged as the level rises.
- The arrow field: strokes combed into the sand on a fine grid, each an engraved
  hachure arrow pointing towards denser sand, its length the score's magnitude;
  at the end of the dial every arrow simply points at the origin's centre-mark.
- The window aloft: the rose window small and high on the far wall — the data's
  home, far above the floor, so the arrows' climb is visible.
- The white probe: a white marble the reader drags anywhere on the floor; around
  it hang the posterior rings — one per shape, each ring's thickness the share of
  that shape that could have produced the probe — and from it drops a plumb-line
  to the denoiser's best guess, x̂₀, which may land on no sand at all.
- The noise lever: a small iron lever by the floor's edge; each pull noises a
  real pane shard from the rack, drops it on the floor, and lays beside it the
  twin arrows — the true noise ε and the predicted noise ε̂.
- The level dial: the t dial at the floor's corner, cosine schedule fixed for
  this lesson.

**Control.**

- Gesture: drag the probe; turn the level dial; pull the noise lever.
- Keyboard: Tab visits the probe (arrows move it in small steps), the dial, the
  lever; Space pulls the lever.
- Screen reader: "probe at (0.4, −0.2), t = 0.5; ring shares: ring 0.7, cluster
  0.3; best guess lands between the beds"; arrows read on demand.

**Steps.** (five, one per lesson step; each leaves the reader mid-effort)

1. *Arrows towards the data* — state: t = 0.15, the three beds crisp on the
   floor. challenge: comb the eye along the arrows just outside each bed. what
   changes: every arrow leans towards likelier sand, strongest at the beds'
   flanks and weakest in the empty country. Check: no arrow points away from the
   sand.
2. *Blur with noise* — state: t = 0.15. challenge: raise the dial to the end.
   what changes: the beds spread and merge, the field smooths, and at the dial's
   end every arrow points at the origin's centre-mark — pure noise knows only
   "back to the middle". Check: the arrows at the end are radial.
3. *Where did this point come from?* — state: the probe parked between the beds.
   challenge: drag the probe from between the ring and the cluster to inside the
   ring. what changes: the rings' thicknesses trade places — the shares of
   responsibility, exact from the closed-form mixture. Check: the shares sum to
   one wherever the probe stands.
4. *The best guess is an average* — state: the probe between the shapes, noise
   raised to 0.8. challenge: watch the plumb-line as the dial climbs. what
   changes: the best guess is the weighted average of all the sources, so at high
   noise it settles between the shapes, on no sand at all. Check: the plumb-line's
   foot moves with the weighted mean.
5. *Predicting noise is the same thing* — state: the dial at 0.5. challenge: pull
   the noise lever a few times. what changes: each shard's true ε and predicted
   ε̂ lie side by side — close, never exact; ε̂ is the best guess on average, and
   that average is the score. Check: the twin arrows' gap shrinks as the noise
   falls.

**Honesty.** The model pins `arrowGrid`, `responsibilities`, `classPosterior`,
`probe`, `noisyExample` and `idealLoss` from
`src/viz/diffusion/score-and-denoising/model.ts`, with `scoreAt`, `epsHat` and
`denoised` from `src/viz/kit/math/diffusion.ts`; tests: the arrow field equals
`arrowGrid` at the dial's t; the rings' thicknesses equal `responsibilities`;
the plumb-line equals `denoised`; each twin-arrow pair is (true ε, `epsHat`). Per
the lesson's assumptions the scores are exact — a real model learns them with a
network — and the cosine schedule is used throughout.

**Anti-generic check.** Not the stock "quiver plot of arrows over a density
heatmap"; the arrows are combed into the sand of one floor, and the probe is a
marble that rolls, not a cursor.

## reverse-sampling — the hourglass and the rose window

**Subject.** Four thousand grains of noise in a great hourglass beside the rose
window; drag the glass's slide and the grains run backwards out of the top bulb,
along the exact flow, and settle onto the window's tracery in the pattern's own
proportions.

**Moment.** The moment the slide stands at the third notch — the exact flow's
home — and the tally slate under the window shows the grains shared out between
rings, petals and roundels as the tracery itself does.

**Composition.** (1920 × 1080)

- The window: the great rose window centre-right, its tracery given as 3,000
  data points, drawn as fine hachure with colour only as Wash; the grains land on
  it and are counted there.
- The hourglass: a great glass standing left of the window, its upper bulb full
  of 4,000 grains at the start; the slide riding its brass rod is the journey
  itself — the slide's height is the noise level, not a progress bar — notched at
  six marks: the static, half way, home, one step, a few steps, fresh noise.
- The grains: each grain a small engraved dot; on the exact-flow notch every
  grain follows one smooth precomputed path onto the tracery; on the sampler
  notches the grains re-guess from wherever the last step left them.
- The step collar: a collar on the hourglass's neck carrying a − and + dial and
  the sampler switch (DDIM / DDPM), live on the notches that use them; the count
  cycles 1, 2, 3, 5, 8, 13, 21, 34.
- The tally slate: a slate beneath the window, three columns — rings, petals,
  roundels — each counting the grains that lie within 0.06 of the tracery, with
  the pattern's own proportions engraved at the slate's head for comparison.
- The empty oculus: the window's blank centre circle, where every grain lands
  when the journey is taken in a single step.

**Control.**

- Gesture: drag the slide along its rod; turn the collar's − and +; flip the
  sampler switch.
- Keyboard: Tab visits the slide (arrows move it; Home/End jump the notches), the
  step dial, the sampler switch; `[` and `]` turn the dial; `D` flips the
  sampler.
- Screen reader: "slide at the home notch; 3,812 of 4,000 grains home; rings
  1,610 of 1,700"; the slate reads on demand and after every move.

**Steps.** (six, one per lesson step; each leaves the reader mid-effort)

1. *The static* — state: the slide at the first notch, the bulb full. challenge:
   drag the slide a little way and bring it back. what changes: nothing in the
   noise hints at a window — every grain is a draw from the standard Gaussian,
   and the slide's return restores the same grains. Check: the slate reads zero
   home at the first notch.
2. *Half way* — state: the slide between notches one and two. challenge: stop the
   slide between the first and third notches and look for the window in the blur.
   what changes: the coarse rings and petals are already there, out of focus —
   the slide's height is the noise level itself, so the coarse shape forms first
   and the fine detail last. Check: the slate's counts climb fastest in the
   outer rings.
3. *Home* — state: the slide at the third notch. challenge: read the tally slate.
   what changes: the exact flow has carried every grain onto the tracery, shared
   out as the pattern does; nothing was added on the way — the noise was always
   heading here. Check: the counts match the engraved proportions closely.
4. *One step* — state: the slide at the fourth notch, one step. challenge: read
   where the grains landed. what changes: every grain lands on the same best
   guess — the average of the window — crowded in the empty oculus; a single step
   can only jump to the mean. Check: the slate reads zero home and the oculus
   column swells.
5. *A few steps* — state: the slide at the fifth notch. challenge: turn the − and
   + dial and find how few steps bring the panes back. what changes: each extra
   step re-guesses from a lower noise level; with about a dozen DDIM steps most
   grains are home again. Check: the slate near the full count at 13 steps.
6. *Fresh noise* — state: the slide at the last notch, 34 steps. challenge: flip
   the sampler switch between DDPM and DDIM and compare the tallies. what
   changes: DDPM's grains wander on broken paths, fresh noise at every step, yet
   the tally still matches the pattern's proportions. Check: both tallies agree
   within the noise of 4,000 draws.

**Honesty.** The model pins `N_GRAINS` (4,000), `M_DATA` (3,000), `ODE_STEPS`
(72), `STATIONS`, `STEP_COUNTS`, `DEFAULTS`, `odeGrid`, `samplerGrid`,
`noiseAt`, `frameAt`, `stationOf` and `nextCount` from
`src/viz/diffusion/reverse-sampling/model.ts`; tests: the exact-flow paths equal
the pinned `odeGrid` integration; the notch mapping equals `stationOf`; each
sampler notch's grains equal `samplerGrid(K)` for its `STEP_COUNTS` entry; a
grain counts home within 0.06 of the tracery, as the slate claims. Per the
lesson's assumptions nothing is learned — the guess is the exact denoised mean of
the 3,000-point data set — DDPM uses the posterior variance (η = 1) and DDIM
η = 0, so any blur is the step size, not a network.

**Anti-generic check.** Not the stock "slider from noisy square to clean photo"
strip; the journey is the sand of one physical hourglass, the slide is the noise
level itself, and the verdict is a glazier's tally slate.

## guidance — the cartoon under the glass

**Subject.** A full-size painted cartoon pinned under a sheet of glass on the
glazier's light table: the pour of sand above obeys the cartoon's subject, and
the guidance crank pushes the pour harder than the cartoon alone would — past it,
into caricature.

**Moment.** The moment the crank stands past 8 and the settled pour has crowded
into one corner of the ring and spilled past the cartoon's line onto bare glass —
fidelity to the prompt won, everything else lost.

**Composition.** (1920 × 1080)

- The light table: a tilted lit table centre-left under a sheet of glass; the
  cartoon lies beneath it, its subject drawn in red chalk. Three cartoons hang on
  pegs at the table's side — the ring, the cluster, the stripe — and the reader
  hangs one under the glass: the prompt.
- The pour: 700 grains of sample sand falling from a hopper above the table,
  steered by the guided score; where each lands on the glass it leaves a mark, so
  the settled pour is readable as a picture of its own.
- The crank: the guidance crank at the table head, its scale engraved −1 to 8.
  At −1 the cartoon is shuttered out and the pour obeys the yard's natural
  proportions; at 0 the cartoon alone steers; beyond 0 the crank subtracts the
  yard's own pull, pushing the pour away from anything like the other cartoons.
- The twin fields: two faint score fields engraved on the table's apron — the
  unconditional (all three subjects) and the conditional (the hung cartoon's
  subject) — their difference stained with the accent pigment and added to the
  pour's steering.
- The trade dial: a small dial beside the table with two needles — match, how
  tightly the pour hugs the cartoon, and variety, how widely it covers it — the
  trade-off made visible as the crank turns.

**Control.**

- Gesture: hang a cartoon under the glass; turn the guidance crank; read the
  trade dial.
- Keyboard: Tab visits the cartoon pegs (Enter hangs one), the crank (arrows turn
  it), the dial; Space swaps cartoons.
- Screen reader: "w = 3, ring cartoon; match needle 0.8, variety 0.4; the pour
  thins on the side facing the cluster"; readings update after every pull.

**Steps.** (five, one per lesson step; each leaves the reader mid-effort)

1. *No prompt* — state: the ring cartoon hung, crank at −1. challenge: look at
   the settled pour. what changes: with the cartoon shuttered out, the grains
   spread over all three shapes in their natural proportions — the yard's own
   distribution. Check: marks appear on all three subjects' ground.
2. *Follow the prompt* — state: crank at −1. challenge: turn the crank to 0. what
   changes: the conditional score alone steers; every grain lands on the ring and
   covers all of it — perfect obedience, because here the conditional is exact.
   Check: no marks off the ring.
3. *Push harder* — state: w = 0. challenge: raise the crank to 3. what changes:
   the guided score subtracts the unconditional pull, pushing grains away from
   whatever looks like the other cartoons; the ring thins on the side facing the
   cluster, and the match needle climbs. Check: the marks' density tilts away
   from the cluster's ground.
4. *Too much* — state: w = 3. challenge: raise the crank to 8. what changes: the
   pour crowds into one part of the ring and overshoots past the cartoon's line
   onto bare glass — high fidelity, low variety, and distorted; the variety
   needle sinks. Check: marks past the chalk line and the oculus left empty.
5. *Another prompt* — state: w = 8 on the ring. challenge: hang the cluster
   cartoon and repeat the crank's climb. what changes: the same trade-off
   appears for every subject — this is exactly the dial image generators expose
   as the guidance scale. Check: the trade dial's story repeats.

**Honesty.** The model pins `noiseStarts`, `guidedSamples`, `stats` and `STEPS`
(40) from `src/viz/diffusion/guidance/model.ts`, with `guidedScore` from
`src/viz/kit/math/diffusion.ts`; tests: the pour equals `guidedSamples` from the
same 700 fixed noise starts; both needles equal `stats(points, cls)`; the twin
fields are the pinned unconditional and conditional scores, and their stained
difference is exactly the guided score at w. Per the lesson's assumptions the
conditional scores are exact — only the chosen class's components — so w = 0 is
already perfect here, where real models also use guidance to correct a weak
conditional network.

**Anti-generic check.** Not the stock "prompt text-box with a slider and four
output thumbnails"; the prompt is a painted cartoon pinned under real glass, and
the trade-off is two needles a glazier reads at a glance.

## training-objective — the apprentice's practice panels

**Subject.** A rack of the apprentice's practice panels — small copies of the
window, each damaged by a random amount of sand — and the bench where each
damaged panel is laid and the damage guessed: every level of damage counts in the
lesson, and the squared miss is what teaches the hand.

**Moment.** The moment the claw has just picked a panel damaged at t = 0.5 and
laid it between two shapes on the bench: behind it the origins board fans open
with every clean panel that could have been damaged into this one, its guess
arrows pointing in conflicting directions.

**Composition.** (1920 × 1080)

- The practice rack: a slanted rack across the upper world holding a dozen
  practice panels, each damaged at its own t — some barely scoured, some buried
  in sand — the damage drawn as sand scattered over the pane.
- The claw and dial: a picking claw on a turntable dial (t engraved 0 to 1) at
  the rack's head; each pull of the claw picks one panel at random and lays it on
  the bench. The reader may also drag the laid panel directly to any position.
- The bench: a broad bench across the lower world; the laid panel sits at the
  bench's centre, its damage a scatter of sand around it.
- The origins board: a hinged board behind the bench; fanned open from the laid
  panel, it shows every clean panel whose damage could plausibly have produced
  this one — the posterior sources — each trailing its own true-damage arrow.
- The twin arrows on the bench: the guessed damage — the apprentice's ε̂, an
  accent-stained arrow the panel answers with — laid beside the average of the
  fanned arrows, with a dashed halo ring around it whose size is the disagreement
  the squared loss cannot remove.
- The loss ledger: a strip of engraved readings along the bench front, one cut
  per panel guessed, the curve of the mean-squared miss falling as the run goes
  on.

**Control.**

- Gesture: pull the claw; drag the laid panel across the bench; flip the origins
  board open and shut.
- Keyboard: Tab visits the claw, the dial (arrows set t), the laid panel (arrow
  keys move it), the board; Space pulls the claw.
- Screen reader: "panel damaged at t = 0.5, laid between ring and cluster; 4
  plausible origins; the guess is their average; halo radius 0.31"; the ledger
  reads on demand.

**Steps.** (two, one per lesson step; each leaves the reader mid-effort)

1. *Many origins hit the same x_t* — state: the panel laid between two data
   clusters at t = 0.5, the origins board shut. challenge: drag the panel around
   the space between the clusters and flip the board open. what changes: several
   clean panels could have been damaged into this one, and each trailing arrow —
   its true damage — points a different way; no single arrow is "the" answer.
   Check: the fan holds more than one plausible origin wherever the panel stands
   between shapes.
2. *MSE averages the conflict* — state: the board open, the fan of conflicting
   arrows. challenge: read the apprentice's answer and its halo. what changes:
   the squared miss is minimised by the posterior average of the fanned arrows —
   the accent-stained guess — and the dashed halo's size is the disagreement
   left over: a nonzero floor the loss can never dig below while the origins
   disagree. Check: the guess sits at the weighted centre of the fan, and the
   halo shrinks as the panel is dragged onto a single shape's ground.

**Honesty.** The model pins `data` and `collectOrigins` (with `OriginCandidate`
and `CollectorResult`) from
`src/viz/diffusion/training-objective/model.ts`, over the exact Gaussian-mixture
posterior responsibilities; tests: the fanned origins equal `collectOrigins`'
candidates at the panel's position and t; each trailing arrow is that candidate's
true noise draw; the accent guess is the responsibility-weighted mean of the fan
and the halo equals the residual variance `collectOrigins` reports. Two steps —
the conflict and its average — because that is the whole objective: a regression
against noise that can never be fully known.

**Anti-generic check.** Not the stock "loss-curve graph with a formula beneath";
the training act is one physical panel laid on one bench, with the ambiguity of
the target fanned out on a board behind it.

<!-- APPEND-ANCHOR -->
