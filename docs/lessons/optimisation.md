# Optimisation — expeditions and forges

Four lessons in one world: the trade of finding the low places — a climber
sent into a fogbound range of many peaks, a pigeon fancier breeding a flock
towards a show trait, birds working dusk fields for grain, and a smith's slow
cooling that lets the metal's grains settle. Every one is search under a
budget: lantern oil, generations in a breeding season, daylight, and heat
bled away at a measured rate. Nothing here sees the slope ahead — each trade
works from what it has found so far, and the balance it strikes decides
whether it wanders forever or freezes into the first hollow it met.

- World canvas: 1920 × 1080 landscape (1080 × 1920 on narrow screens), contain-fitted.
  All coordinates are world coordinates.
- Lettering only through `engraveText` / `writeScript` / `fitLines`; captions through
  `host.captionBox`; running head is the scene's call. Reader-facing words per §11.
- The world is drawn in rock, canvas, feathers, iron and fire: survey sheets,
  lofts, field hedges, forge rail, furnace. Activated paths are stained by the
  topic's accent pigment (burnt sienna, `#a35a2e`), never by glow or colour
  ramps; hachure density carries the tone — depth and heat alike — and colour
  only ever appears as `Wash`.
- Controls are the kit's primitives; a handle that is part of the machine is drawn
  by the scene with `draw: false` and moves in world coordinates.
- One step = a starting state plus a challenge; the world never plays the
  resolution.

## Lesson designs

## landscapes-and-local-search — the climber in the fog

**Subject.** A fogbound mountain range seen as a survey sheet in relief: a
climber with a lantern walks the contours by feel, taking any step that
lands lower and refusing any step that lands higher — the lantern lights only
the ground within its circle, so the climber never sees the slope ahead, only
the ground underfoot. The range holds several deep basins and one deepest of
all, ringed with a dashed line no expedition has yet marked.

**Moment.** The moment the first expedition's lantern gutters out on a ridge
above a shallow basin: the climber's chalked track spirals tighter and tighter
around the same three contours — every step down, every way out up — while
the second expedition's fresh lantern is still somewhere over the far side of
the range, unsummoned.

**Composition.** (1920 × 1080)

- The survey sheet: a relief map of the range filling the world at (140, 120)
  to (1360, 980) — basins and ridges drawn as contour hachure, the deep
  hollows densest, the fog laid over everything beyond the lanterns as pale
  unworked paper with a soft hachure edge.
- The climber and lantern: a small figure at the head of each expedition's
  track, its lantern a lit disc of cleared fog around it, radius ≈ 90 world
  units; the track behind is chalk marks, each accepted step stained faintly
  with the accent, each refused step a crossed chalk tick.
- The expeditions: one to eight climbers, each starting from its own bivouac
  cross scratched on empty ground; each expedition's track numbered in the
  margin, its own length of chalk distinct from its neighbours'.
- The oil ledger: an engraved ledger at (1420, 200) to (1800, 560) holding the
  whole budget — 180 function evaluations — shown as oil measures, each
  expedition's share cut as a column; spent measures darken as steps are
  taken, and no expedition may overdraw its column.
- The global ring: a dashed ring at the deepest basin, drawn faint from the
  first sheet — the surveyors know it is there; when any lantern light
  enters it, the ring stains and the ledger's bottom line is cut: "found,
  expedition n, measure m of 180".
- The mode lever: a two-position lever at the sheet's foot — the blind
  walk (steps taken without comparing ground, only the final measure counts)
  and the feeling walk (any lower step kept); its notch names cut on the
  lever's plate.

**Control.**

- Gesture: pull the expeditions lever to set the count; throw the mode lever;
  each expedition runs on release — chalk draws itself as the oil is spent.
- Keyboard: Tab visits the expeditions lever (arrows set 1–8), the mode lever
  (Space throws), the oil ledger (reads column by column); the sheet itself
  takes arrows to pan a loupe over any basin.
- Screen reader: "expedition 1 of 1: stuck at depth −1.15 after 47 measures,
  circling contours 12–14; expedition 3 has entered the dashed ring"; the mode
  and budget read with every throw.

**Steps.** (two, one per lesson step; each leaves the reader mid-effort)

1. *One climber gets trapped* — state: expeditions at 1, mode on the feeling
   walk, oil full. challenge: send the single climber and follow its chalk.
   what changes: every accepted step lands lower, so the track only ever
   deepens — until the nearest shallow basin holds it, and the remaining oil
   is spent circling its floor; the climber cannot climb out because every
   way out is a refused uphill step. Check: with one expedition the track
   ends in the shallow basin, and the ledger shows its full share spent there.
2. *Restarts find the global pit* — state: expeditions at 1, oil as left.
   challenge: raise the expeditions lever to 8 and send them. what changes:
   the 180 measures divide eight ways — shorter tracks, more bivouacs — and
   separate lanterns light separate basins until one crosses into the dashed
   ring; the deepest find wins whatever the count. Check: the ring stains only
   when a lantern truly enters it, and the ledger names that expedition and
   its measure number.

**Honesty.** The model pins `GLOBAL_MIN`, `ruggedLoss`, `SearchRun` and
`runSearch(mode, restarts, budget, seed)` from
`src/viz/optimisation/landscapes-and-local-search/model.ts`; tests: each
expedition's chalk equals `runSearch("hill", r, 180, seed)`'s path for the
pinned seed, the blind mode equals the `"random"` path, and the ring stains
exactly when a track point's distance to `GLOBAL_MIN` falls inside the
basin; the budget divides as the model does — `max(4, floor(180 / restarts))`
measures per expedition. Per the lesson's assumptions the whole budget is 180
evaluations split evenly; the fog is exact — the climber consults only the
ground underfoot, exactly as the greedy acceptance rule allows.

**Anti-generic check.** Not the stock "contour plot with dots hopping between
them and a legend"; the search is a climber whose lantern shows only nearby
ground, the budget is oil in a ledger, and the global minimum is a dashed
ring the sheet admits exists — found, not drawn in.

## genetic-algorithm — the fancier's pedigree

**Subject.** A pigeon fancier's breeding chart at dusk: thirty-two birds hung
as stars on a night chart over the same range of hollows, each star's
brightness its fitness, its place on the chart its coordinates; the fancier
keeps the four best lines, crosses their coordinates on the pedigree loom —
this bird's easting, that bird's northing — and the loom's scatter wheel
shakes each hatchling's coordinates a little before it is hung.

**Moment.** The moment the scatter wheel stands near its finest setting after
a dozen seasons: the chart's stars have collapsed into one tight amber
cluster on a single hollow, each star hanging within a hair of its
neighbours — the best line found, and no bird anywhere left to discover
anything the loom has not already thought of.

**Composition.** (1920 × 1080)

- The night chart: the breeding chart filling the world at (140, 120) to
  (1380, 960) — the range's hollows engraved beneath the chart as faint
  hachure, thirty-two star positions hung over them; each star a small
  engraved bird, its size and hachure weight its fitness, the four best lines
  ringed in the accent.
- The pedigree loom: at (170, 700) to (760, 940), a breeding bench carrying
  two coordinate cards drawn from the ringed stars; the loom's shuttle takes
  one card's column and the other's row and weaves them into a hatchling
  card, the weave visible as one column stained from each parent.
- The scatter wheel: a brass wheel at the loom's head, engraved σ from 0.02 to
  0.85; turning it shakes the woven coordinates — the hatchling card's pin
  jitters visibly against the wheel's notch before the new star is hung.
- The season crank: a crank at the loom's side, each full turn one season —
  select the four best, cross them, hang the hatchlings, and the two oldest
  unbred stars are struck from the chart.
- The diversity glass: a shallow glass dish at (1620, 620) into which each
  season a measure of chart-spread is poured — the population's spread as a
  settling sand-line; a full dish means the flock still ranges, an empty one
  means every star hangs together.
- The struck ledger: at (1460, 160), the chart's margin keeps each struck
  star's place as a grey ghost — what the season gave up, still readable.

**Control.**

- Gesture: turn the scatter wheel to its notch; crank the season crank; lift
  the diversity glass to read its sand-line.
- Keyboard: Tab visits the wheel (arrows set σ), the crank (Space turns one
  season), the glass (reads on demand); each ringed star's card reads under
  the loupe.
- Screen reader: "season 12: σ 0.25, four elite lines, spread 0.83 — the
  flock still ranges; struck stars kept as ghosts in the margin".

**Steps.** (two, one per lesson step; each leaves the reader mid-effort)

1. *Selection pulls toward deep basins* — state: thirty-two stars scattered
   over the chart, σ at 0.25, no season run. challenge: crank twelve seasons
   and follow the ringed four. what changes: each season the four best lines
   are the only parents — the loom weaves their coordinates and the hatchlings
   hang near their parents' hollow — and the chart's bright stars drain
   towards the deepest valley on the sheet, the ghosts of the struck poor
   thickening behind them. Check: after twelve seasons every ringed star sits
   in the same hollow, and each hatchling's column traces one ringed parent on
   the loom.
2. *Too little vs too much mutation* — state: the flock as step 1 left it, σ
   at 0.25. challenge: turn σ to 0.02 and run eight seasons; reset, turn σ to
   0.85 and run eight. what changes: at 0.02 the hatchlings hang within a
   hair of their parents — the flock freezes on one hollow and the diversity
   glass runs empty; at 0.85 the shake overwhelms the weave — stars scatter
   back across the whole chart and the brightest hollow is abandoned between
   seasons. Check: the glass reads near-empty at σ 0.02 and near-full at
   σ 0.85, and at 0.25 it holds between the two.

**Honesty.** The model pins `Individual`, `GaGeneration` and
`evolveGa(popSize, generations, mutation, seed)` from
`src/viz/optimisation/genetic-algorithm/model.ts`; tests: each season's
hatchlings equal `evolveGa`'s pinned trace at the same seed — coordinate
crossover taking each coordinate from a uniformly drawn elite and isotropic
Gaussian jitter at the wheel's σ; the ringed four are the model's top quartile
(`max(2, floor(popSize × 0.25))`); the diversity glass equals the model's
`diversity` spread exactly. Per the lesson's assumptions elitist top-25%
selection with coordinate crossover — exact for the pinned law; real
breeding programs mix these levers, and the chart shows the balance, not the
bloodline.

**Anti-generic check.** Not the stock "convergence plot of best-so-far over
generations with shaded variance"; the generations are cranked seasons on a
breeding bench, the crossover is a visible loom weaving two parents'
coordinates, and the explore-exploit balance is a glass of settling sand.

## particle-swarm — the flock over the fields

**Subject.** Twenty-four birds working dusk fields for grain, seen from the
steeple: each field's richness engraved as hachure, each bird carrying two
marks — a small flag dropped where that bird itself found its richest mouth,
and the steeple lantern shining wherever the whole flock's best find stands;
each bird's next flight bends between the two, carried forward by its own
momentum. The flock's search is the tug-of-war between remembering and
following.

**Moment.** The moment the call horn is wound to its loudest with the momentum
lever barely cracked: every bird's flight-line snaps towards the steeple
lantern at once — twenty-four straight lines converging on a hollow none of
them had swept past two flights ago — and the flock settles onto the first
field it ever lit.

**Composition.** (1920 × 1080)

- The fields: a patchwork of hedged fields filling the world at (140, 120) to
  (1420, 980), each field's grain depth cut as contour hachure — the deepest
  hollows on the sheet the richest, one of them the flock's eventual prize,
  unmarked.
- The birds: twenty-four comets over the fields, each a bird with a
  flight-line tail — the tail's length and stain the bird's speed, clamped at
  the sheet's speed rule engraved along the top edge; no bird may fly faster
  than the rule allows.
- The personal flags: at each bird's own richest find so far, a small flag
  planted — twenty-four flags, each tied to one bird by a fine line; a bird
  that finds deeper ground replants its own flag, and no one else's.
- The steeple lantern: at (1600, 200) a steeple with a lantern whose beam
  falls wherever the flock's best find stands; wherever any bird beats the
  flock's record, the lantern's light moves there that instant, and a brass
  bell above it rings once — struck in the engraving as a radiating notch.
- The momentum lever: a lever at the steeple's foot engraved 0.2 to 1.2 —
  how much of each flight is carried forward — and the call horn beside it,
  its bellows engraved 0.5 to 2.8 — how loudly the flock's best find is
  called; the cognitive pull c₁ stands fixed at 1.2, cut on a small plate the
  lever does not move.
- The sweep ledger: at (1500, 700), a ledger of the flight count against the
  lantern's record depth — each flight a row, the row darkening as the
  lantern settles; the flock's convergence read as the ledger's rows
  flattening.

**Control.**

- Gesture: slide the momentum lever; wind the call horn; rest the loupe on any
  bird to see its own flag-line and its last two flights.
- Keyboard: Tab visits the momentum lever (arrows set w), the horn (arrows set
  c₂), any bird (arrow keys flip through the flock); the ledger reads row by
  row.
- Screen reader: "flight 40: w 0.72, horn 1.4 — lantern at depth −1.7,
  fourteen birds within a wingspan of it; bird 9's flag still in the north
  field"; every slide re-reads.

**Steps.** (two, one per lesson step; each leaves the reader mid-effort)

1. *Flock convergence* — state: w at 0.72, horn at 1.4, the twenty-four
   birds scattered, the lantern on the flock's opening best. challenge: fly
   sixty flights and follow the lantern and the tails. what changes: the
   birds sweep wide at first — momentum carrying them across fields their
   flags have never touched — and as the flock's best deepens, the horn's
   pull funnels the sweep into the deepest basin; the tails shorten as the
   flock settles around the lantern. Check: the lantern's ledger row never
   brightens after the settle, and every bird's flag ends within a few
   wingspans of the lantern.
2. *Premature collapse* — state: a fresh scatter, w still at 0.72. challenge:
   drop w to 0.2 and wind the horn to 2.8, then fly again. what changes: with
   little momentum and a loud horn, each bird's next flight is almost pure
   call — the flock snaps onto whichever basin its first sweep lit, and the
   deeper hollow the birds had already flown over stays unfound; the flags
   cluster on the first field, not the deepest. Check: after the snap the
   lantern's record stops deepening well before the sheet's deepest hollow is
   swept, and the sweep ledger flattens early.

**Honesty.** The model pins `SwarmParticle`, `SwarmState` and
`runPso(n, steps, inertia, c1, c2, seed)` from
`src/viz/optimisation/particle-swarm/model.ts`; tests: the birds' positions
and tails equal `runPso(24, steps, w, 1.2, c2, seed)` at the pinned seed;
the speed rule clamps every tail at magnitude 0.65 exactly; the lantern moves
exactly when a particle's loss beats `gLoss`, and each flag equals its
particle's `pBest`. Per the lesson's assumptions c₁ is fixed at 1.2 and the
clamped speed at 0.65 — the two levers the reader turns are w and c₂, and the
randomness r₁, r₂ is the model's pinned draw.

**Anti-generic check.** Not the stock "scatter plot of particles with arrows
to two attractors and a velocity chart"; the flock is birds over hedged
fields, the two pulls are a planted flag and a steeple lantern, and the
balance is a momentum lever and a call horn the reader works.

## simulated-annealing — the smith's slow cooling

**Subject.** A smith's cooling bench: a long iron rail whose groove is cut as
the double well — a shallow hollow on the left, a deeper one on the right, a
ridge between — and a glowing billet of metal that the smith nudges along the
groove; hot nudges may carry it uphill, and as the bench cools on a measured
schedule the uphill vaults grow rarer until the billet settles wherever the
groove holds it. The heat is the whole lesson: while the iron is white it can
still be moved somewhere worse and back again.

**Moment.** The moment the cooling drip reaches the ridge's shadow with the
dial set high: the billet, hot and jumpy, has vaulted the ridge twice and now
rolls down into the deep right hollow — while on the bench's second rail, the
dial set low, a colder billet lies frozen in the shallow left hollow, its
last uphill vault refused a hundred steps ago.

**Composition.** (1920 × 1080)

- The cooling rail: an iron rail across the world at (160, 600) to (1760, 780),
  its groove cut in section as the double well — shallow hollow at x ≈ −1.65,
  deep hollow at x ≈ +1.55, the ridge between — the groove's profile drawn in
  hachure, the metal's own depth readable from the section's shading.
- The billet: a glowing ball riding the groove; its heat drawn as hachure
  density in the glow and a shimmer of heat lines above it — white-hot for
  frequent vaults, dull red as the bench cools, black when the schedule ends.
- The heat trail: behind the billet the rail keeps a scored trail — each
  accepted step a scored notch, each refused uphill vault a small crossed
  notch; the trail is the trace, readable flight by flight.
- The furnace dial: at (260, 300) a furnace with its starting-heat dial,
  engraved T₀ from 0.1 to 1.6 — the first heat the billet is raised to before
  the schedule begins.
- The cooling drip: a water drip wheel at (1500, 300) over the rail's head,
  its rate the cooling ratio — each drip dims the groove's heat engraving one
  notch on the schedule's steps, T falling geometrically with every strike.
- The acceptance scale: a small brass scale at (1000, 260) — when the billet
  meets an uphill step, the scale's needle swings to the Metropolis
  probability for that climb at the current heat, and the step is taken if the
  swing lands inside the stained arc; the refused climbs collect as chips in
  a tray beneath.
- The quench card: a pinned card at (1620, 900) with a small drawing — a bar
  plunged straight from white to water, its grains locked around the flaws it
  had at the plunge; the slow cooling's opposite, shown, not argued.

**Control.**

- Gesture: set the furnace dial; start and stop the drip wheel; strike the
  rail with the small hammer to propose one more step by hand.
- Keyboard: Tab visits the dial (arrows set T₀), the drip wheel (Space starts
  and stops the schedule), the hammer (Space proposes one step); the
  acceptance scale and the chips tray read on demand.
- Screen reader: "heat 0.9 and falling: uphill vault taken at probability
  0.34; eleven vaults so far, four refused; billet in the deep hollow"; every
  strike and drip re-reads.

**Steps.** (two, one per lesson step; each leaves the reader mid-effort)

1. *Frozen in the shallow trap* — state: dial at 0.1, drip stopped, the
   billet cold in the shallow left hollow. challenge: strike the hammer twenty
   times and watch the acceptance scale on every uphill propose. what changes:
   at this heat the scale barely twitches — exp(−ΔE/T) is a slit for any real
   climb — so nearly every uphill vault is refused, the chips pile in the
   tray, and the billet stays where the shallow hollow holds it. Check: at
   T₀ = 0.1 no vault over the ridge is taken in twenty strikes.
2. *Vaulting the barrier* — state: billet returned to the shallow hollow,
   cold. challenge: raise the dial to 1.6, start the drip, and let the
   schedule run to the end. what changes: white-hot, the billet takes climb
   after climb the scale once allowed — vaulting the ridge, feeling down into
   the deep hollow, vaulting back — and as the drip dims the heat, the allowed
   climbs narrow until the last vaults settle for good in the deep right
   hollow. Check: the trail shows vaults taken on both sides of the ridge
   while hot, and none after the heat falls below the ridge's climb.

**Honesty.** The model pins `energy`, `metropolisAccept`, `AnnealingTrace` and
`runAnnealing(steps, tStart, cooling, seed)` from
`src/viz/optimisation/simulated-annealing/model.ts`; tests: the groove
profile equals `energy(x)` exactly at every drawn point; the scale's needle
equals `metropolisAccept(ΔE, T)` to the pin; each run's trail equals
`runAnnealing`'s pinned trace at the same seed — proposal step N(0, 0.55),
geometric cooling `T₀·r^k` floored at 0.01, start trapped at the shallow
hollow. Per the lesson's assumptions the well is the pinned one-dimensional
double well; the Metropolis rule is exact — the smithy is the drawing of it.

**Anti-generic check.** Not the stock "acceptance-probability curve against
temperature with a Monte Carlo path charted beneath"; the cooling is a drip
wheel over an iron groove, the uphill vault is a jump the reader watches the
scale allow, and the failure mode — the quench — is a pinned card beside the
bench.

<!-- APPEND-ANCHOR -->