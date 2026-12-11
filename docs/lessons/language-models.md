# Language models — the scriptorium and print shop

Eight lessons in one world: a scriptorium joined to a print shop, where language
is cast, shelved, copied and corrected. A typesetter casts the most frequent
letter pairs into ligature sorts; a library rotunda shelves related words
together, with one measured walk taking man to woman as king took man to queen;
a manuscript page is strung with threads to the words each word consults;
several scribes annotate the same page against engraved line-numbers in the
margin; a page is carried through the shop's benches with its original sheet
held alongside at every one; a copyist's guesses are scored along an engraved
ruler of scale; the next sort is drawn from a case whose compartments are sized
by probability; and an editor's marked proofs hang on a tether to the draft
they came from. A language model is the shop's whole trade: every sentence set
in sorts, every meaning a shelf, every guess scored.

- World canvas: 1920 × 1080 landscape (1080 × 1920 on narrow screens), contain-fitted.
  All coordinates are world coordinates.
- Lettering only through `engraveText` / `writeScript` / `fitLines`; captions through
  `host.captionBox`; running head is the scene's call. Reader-facing words per §11.
- The shop is drawn in timber, brass, paper and ink: type cases, galleys, shelf
  stacks, scribes' desks, proofs, rulers. Activated paths are stained by the
  topic's accent pigment (ultramarine, `#3f5fa8`), never by glow or colour
  ramps; hachure density carries the tone, and colour only ever appears as `Wash`.
- Controls are the kit's primitives; a handle that is part of the machine is drawn
  by the scene with `draw: false` and moves in world coordinates.
- One step = a starting state plus a challenge; the world never plays the
  resolution.

## Lesson designs

## tokenisation-bpe — the ligature case

**Subject.** A typesetter's composing bench: one galley strip carrying the
corpus as loose single sorts, a casting furnace beside it that fuses the most
frequent adjacent pair into a wider ligature sort, and a pair ledger counting
every adjacent pair so the reader can see which pair the furnace takes next.
Whitespace stands as the word boundary the merges never cross.

**Moment.** The moment seven merges have been cast: the galley has visibly
shrunk — words like "lowest" now set in three ligature sorts instead of six
loose letters — and the count bar above the galley has dropped by more than half.

**Composition.** (1920 × 1080)

- The galley: a long composing stick laid across the upper world from (140, 300)
  to (1780, 300), holding the chosen sample text as individual sorts — each
  letter a small engraved block standing on its own foot, spaces left as bare
  gaps that act as the word boundary.
- The count bar: an engraved rule above the galley at y ≈ 230, its filled length
  the current token count, with the number of sorts cut into its end; it shrinks
  leftwards as merges are cast.
- The furnace and ladle: at (1500, 700), a small casting furnace with a ladle
  raised; when a merge fires, the two sorts travel to it and return as one wider
  ligature sort with a visible joined waist.
- The pair ledger: a broadsheet at (140, 620) to (900, 980), listing every
  adjacent pair in the galley with its count as tally strokes; the most
  frequent pair is picked out with the accent stain, the rest in plain hachure.
- The merge crank: a lever at the furnace's head, its notch count engraved 0 to
  16 — each pull casts the single most frequent merge; a return lever resets the
  galley to loose letters.
- The sample pegs: three brass pegs at (1150, 950) hanging sample texts — the
  observatory words, the machine words, and the arithmetic — each re-lays the
  galley with its own text.

**Control.**

- Gesture: pull the merge crank; flip a sample peg; press the return lever.
- Keyboard: Tab visits the crank (arrows step the merge count), the pegs, the
  return lever; Space pulls the crank one merge.
- Screen reader: "7 merges cast; 24 sorts; the next pair is 'ow' with 4 counts;
  the ledger's top line is stained"; readings update after every pull.

**Steps.** (two, one per lesson step; each leaves the reader mid-effort)

1. *Start from characters* — state: merges at 0, the observatory text laid in
   loose sorts. challenge: read the galley letter by letter and watch the count
   bar. what changes: every character stands as its own sort — 42 sorts for the
   whole line — and nothing is fused yet. Check: the count bar reads the full
   letter count, one sort per character.
2. *Fuse frequent pairs* — state: merges at 0. challenge: pull the crank upward
   through the merges and watch the galley and the ledger. what changes: the
   ledger's stained pair vanishes from the galley and returns as one wider
   ligature sort, and the count bar shrinks a step with each pull; the frequent
   endings "-est", "-er", "-ow" fuse first. Check: at the ledger's own ordering,
   each pull's merge is exactly the ledger's stained top pair.

**Honesty.** The model pins `trainBpe`, `SAMPLE_TEXTS`, `MergeRule` and
`BpeTrace.tokensAt` from `src/viz/llms/tokenisation-bpe/model.ts`; tests:
`tokensAt(m)` equals the pinned trace at every step 0–16; each `MergeRule`'s
pair count is ≥ 2 and the pair never spans a space; the numbers text merges
badly — digits stay short — exactly as the model produces them. Per the
lesson's assumptions whitespace acts as the word boundary, so all merges stay
within words; the trace is exact — real tokenisers train once over a corpus and
apply the result forever.

**Anti-generic check.** Not the stock "sentence chopped into coloured boxes
under a slider"; the fusion is a physical casting — sorts walk to a furnace and
come back as ligatures — and the rule that fires is written on a ledger the
reader reads before pulling.

## embeddings — the library rotunda

**Subject.** A round library whose shelves are arranged by meaning: royalty on
the high east gallery, animals along the north bays, cities in the west
stacks, every word a bound volume shelved where its neighbours belong. The
analogy is a measured walk — the same compass step from man to king that takes
woman to queen.

**Moment.** The moment the analogy walk is toggled on mid-orbit: the floor
straightens into a lit path — man to king, woman to queen — and the two steps
measure equal on the floor compass while queen stands within a hair of the
walk's end.

**Composition.** (1920 × 1080)

- The rotunda: a hemispherical reading room filling the world's centre at
  (960, 560), radius ≈ 430 — shelf bays on three levels, each bay a cluster of
  word volumes; the shelves' hachure density thickens inside a cluster and
  thins in the aisles between them, so the neighbourhoods read at a glance.
- The orbit: the whole rotunda turns under the reader's hand — drag and it
  orbits, its far shelves drawn lighter by hachure, near shelves darker.
- The analogy walk: a lit path across the rotunda's floor from the man bay to
  the king bay, and a second from the woman bay toward the queen bay; both
  steps are drawn with the accent stain and measured by a floor compass rose at
  (960, 880) whose two needles show the step vectors are equal.
- The neighbour ledger: a lectern at (170, 260) listing, for whichever volume
  the reader rests on, its five nearest shelved neighbours with cosine
  readings cut as fractions.
- The card catalogue: a drawer bank at (1620, 300) — pull any drawer and the
  named volume glows on its shelf, its bay's hachure lifting.

**Control.**

- Gesture: drag to orbit the rotunda; rest a hand on a volume for its
  neighbours; toggle the analogy walk from a brass floor stud.
- Keyboard: Tab visits the rotunda (arrows orbit), the floor stud (Space
  toggles the walk), the catalogue drawers (Enter opens one); the lectern reads
  on demand.
- Screen reader: "man shelved in the royalty gallery; nearest: king 0.91,
  queen 0.64, throne 0.60; the walk's two steps measure equal".

**Steps.** (two, one per lesson step; each leaves the reader mid-effort)

1. *Semantic constellations* — state: the rotunda at rest, no walk lit.
   challenge: orbit slowly and name the neighbourhoods from the shelves alone.
   what changes: as the room turns, royalty, animals and cities stand out as
   separate clusters, aisles of thin hachure between them — no word is shelved
   by spelling, only by use. Check: each cluster holds its own kind without a
   single shared letter required.
2. *Directions carry meaning* — state: the walk unlit. challenge: light the
   analogy walk and read the floor compass. what changes: the step from man to
   king and the step from woman to queen are the same vector — direction
   carries the relation — and the walk's far end lands beside, not on, the queen
   volume. Check: the compass needles match in length and bearing, and the
   nearest volume to the walk's end is queen.

**Honesty.** The model pins `VOCAB`, `WordVec`, `cosineSim`, `nearestWords` and
`analogy` from `src/viz/llms/embeddings/model.ts`; tests: the lectern's list
equals `nearestWords` with the volume excluded; the walk's end equals
`analogy("woman", "man", "king").target` and its nearest shelved volume equals
`analogy(...).best` at the pinned similarity. The shelves are exact for the
toy vectors; per the lesson's assumptions the three dimensions illustrate
properties that hold in 768–12,288 dimensions in real models, and the analogy
lands near queen, not on her — the library says so on the compass.

**Anti-generic check.** Not the stock "two-dimensional scatter plot of labelled
dots with an arrow between two of them"; the space is a room the reader orbits,
the clusters are shelf bays with visible aisles, and the analogy is a walk
measured on a floor compass.

## self-attention — the manuscript threads

**Subject.** One manuscript page, its seven words set in a lit column; when a
word is aimed at, threads rise from it to every word it consults, each thread's
thickness the share of attention that word receives, and ink runs back down the
threads carrying each consulted word's meaning.

**Moment.** The moment the second "the" is aimed at: a heavy thread reaches
back past "on" to "cat" — the noun this "the" belongs to — while the threads
to "warm" and "mat" stay fine, and the weight strip under the page shows the
share bar risen over the cat.

**Composition.** (1920 × 1080)

- The page: a tall manuscript leaf standing left-of-centre at (560, 140) to
  (1360, 980), its seven words — The, cat, sat, on, the, warm, mat — set as
  engraved lines down the column, each word a ruled panel.
- The aiming style: a brass pointer resting at the page's head; resting it on
  any word aims the query — the aimed word's panel stains with the accent.
- The thread canopy: arcs springing from the aimed word to every other panel,
  drawn above the page's right edge in the air at x ≈ 1400–1840; each arc's
  hachure thickness is its softmax weight, the heaviest arc stained.
- The ink return: droplets travelling down the heaviest arcs back to the aimed
  panel — the value vectors returning, their load visible as droplet size.
- The causal shutter: a hinged brass shutter hinged at the page's head; swung
  shut it covers every panel after the aimed word, and its arcs are cut at the
  shutter's edge.
- The weight strip: an engraved rule under the page at y ≈ 1020, seven cells
  matching the words, each cell's fill the aimed word's share — the softmax
  made legible beside the art.

**Control.**

- Gesture: rest the style on any word; swing the shutter; drag along the weight
  strip to hear the shares.
- Keyboard: Tab visits the style (arrows move it word to word), the shutter
  (Space swings); the weight strip reads cell by cell.
- Screen reader: "aimed at 'the' (position 5): cat 0.38, warm 0.22, mat 0.17,
  the rest below 0.1; shutter open"; after the shutter, only earlier words read.

**Steps.** (two, one per lesson step; each leaves the reader mid-effort)

1. *Aim a query* — state: the style on "The" (position 1), shutter open.
   challenge: move the style word by word around the sentence and watch which
   threads swell. what changes: each query lights the keys it matches best —
   "cat" pulls hard from the second "the", "sat" from "cat" — and the ink
   droplets fatten on the heavy arcs. Check: the weight strip's tallest cell
   always matches the stained arc for the aimed word.
2. *Causal masking* — state: the style on "warm" (position 6), shutter open.
   challenge: swing the shutter shut and re-read the strip. what changes: the
   threads to "mat" are cut and its cell empties — a word may consult only its
   past, so generation can never peek ahead. Check: with the shutter shut, no
   share reads for any later word, and the earlier shares re-normalise to one.

**Honesty.** The model pins `TOKENS` (the seven-word sentence) and
`attentionWeights(queryIdx, scale, causal)` from
`src/viz/llms/self-attention/model.ts`; tests: the arcs' thicknesses equal
`attentionWeights(i, 1, false)` exactly for every word i, and the shuttered
arcs equal `attentionWeights(i, 1, true)` with later cells exactly zero before
the softmax. Per the lesson's assumptions the query and key vectors are the
pinned four-dimensional semantic vectors over the seven tokens — exact softmax,
no learned weights.

**Anti-generic check.** Not the stock "square attention heatmap with a colour
scale"; the weights are thread thicknesses on one physical page, the causal
rule is a brass shutter, and the aimed word is a style the reader rests, not a
row index.

## multi-head-positional — the scribes and the margin

**Subject.** One ruled page under three scribes' glass shades, each annotating
for a different trade — one marks every word against the word before it, one
pairs subjects with verbs, one links whole meanings — and the page's position
kept not by the order of the words but by engraved line-numbers in the margin,
read through clockwork dials that rotate each word's place like a hand on a
clock face.

**Moment.** The moment both dial hands have been shifted five notches: on
every frequency dial the angle between the two hands stands exactly where it
was — the relative distance untouched — while the absolute angle of each hand
alone has swung right round.

**Composition.** (1920 × 1080)

- The page: a broad page lying flat across the lower world at (300, 620) to
  (1620, 1000), six words ruled across it, each word under a glass shade.
- The margin rule: an engraved vertical strip along the page's left edge at
  x ≈ 220, line-numbers cut down it — the position, independent of the words'
  order; a small inset cartouche at (1700, 900) shows the same six words with
  the margin scraped bare, every scribe's marks collapsing to the same smudge.
- The three shades: above each word a small glass dome, and above the page
  three scribes' desks in a row at y ≈ 430 — the previous-token scribe at
  (450, 430), the subject-verb scribe at (960, 430), the semantic scribe at
  (1470, 430) — each drawing its own arcs onto the page in its own hachure
  rhythm.
- The frequency dials: a bank of four dials at (300, 120) to (1000, 300), one
  per frequency pair, each carrying two hands — one hand for position m, one
  for position n — turning at speeds the dial's engraving sets; the angle
  between the hands is the relative phase, cut small at the dial's centre.
- The shift cranks: two small cranks at the dial bank's head, one turning both
  hands for m, one for n; a shared crank turns both together.

**Control.**

- Gesture: turn the m and n cranks; lift a shade to see its scribe alone, or
  lower all three for the joint reading.
- Keyboard: Tab visits the m crank, the n crank, the shared crank (arrows turn;
  Shift+arrows turn twice as fast), the shades (Space lifts one); the margin
  reads on demand.
- Screen reader: "dial 1: m hand at 4 notches, n hand at 9, angle between
  0.55 — unchanged by the shared crank; scribe 2 pairs 'sat' with 'cat'".

**Steps.** (two, one per lesson step; each leaves the reader mid-effort)

1. *Clockwork RoPE dials* — state: m at 4, n at 9, all shades down. challenge:
   turn the shared crank five notches and read the angle between the hands on
   every dial. what changes: each hand alone has swung far, but the angle
   between the two stands fixed on all four dials — the dials encode relative
   distance, so "three words back" means the same at any place in the text.
   Check: the cut centre-angle reads the same before and after, on every dial.
2. *Parallel heads* — state: all three shades down, dials untouched. challenge:
   lift each shade in turn, then drop all three. what changes: the
   previous-token scribe marks only neighbour pairs, the subject-verb scribe
   only subject-to-verb arcs, the semantic scribe long meaning-jumps — and with
   all three down the page carries all three readings at once. Check: each
   lifted shade shows only its own hachure rhythm on the page.

**Honesty.** The model pins `HEAD_NAMES`, `ropeAngle`, `ropeDot` and
`headWeights` from `src/viz/llms/multi-head-positional/model.ts`; tests: the
hand angles equal `ropeAngle(pos, pair)` with base 100; the centre-angle equals
`ropeDot(m, n)` over the 4 pinned frequency pairs and depends only on n − m;
each shade's arcs equal `headWeights(h, 6, 4)` for its head. Per the lesson's
assumptions four geometric frequency pairs stand in for the full rotary
encoding — exact for the toy, illustrative of the multi-scale phase real RoPE
uses.

**Anti-generic check.** Not the stock "sine-cosine positional-encoding chart
with two wavy lines"; position here is an engraved margin and clockwork dials
the reader turns, and the heads are three named scribes with visible desks, not
coloured matrix columns.

## transformer-block — the shop floor and the carried sheet

**Subject.** One page of four word-slips moving up through the shop's benches
in order — ruled flat, joined at the attention bridge, sealed in the MLP
vaults — with a carried facsimile of the original sheet held up alongside at
every bench, so the reader always sees what the page was before this bench
touched it.

**Moment.** The moment the causal shutter is thrown at the attention bridge:
two of the four bridge threads snap away and the right-hand slips stop
receiving — while the carried sheet above shows exactly what each slip gave up.

**Composition.** (1920 × 1080)

- The four streams: four vertical token streams rising through the world at
  x ≈ 500, 780, 1060 and 1340, each a ribbon of slips from the feed table at
  y ≈ 1000 up to the delivery rack at y ≈ 120 — "The", "night", "sky", "glows".
- The bench rail: a timber rail running across at y ≈ 620 carrying the benches
  in order — the ruling desk (LayerNorm), the attention bridge, the carry-over
  trestle (+ Residual), the vault row (MLP), the second ruling desk, the second
  carry-over, and the delivery rack — their names cut into the rail's face.
- The attention bridge: at the bridge bench, four strands of silk strung
  between the streams, each strand from one slip to an earlier one; thread
  presence and thickness follow the pinned attention matrix, and a hinged
  shutter at the bridge's head cuts every strand that would reach forward.
- The vault row: at the vault bench, four small iron vaults, one per stream,
  each sealed — no pipe runs between them; each vault's output drops straight
  back into its own stream.
- The carried sheet: a glass rod running parallel to the streams at
  x ≈ 1600, holding the facsimile of the original page; at each bench a small
  bracket lifts the facsimile level with the bench, so the reader compares
  before and after at every station of the way.
- The residual highway: each stream's ribbon is drawn with a pale core line —
  the carried original inside the stream itself — and every bench's work is
  added to the ribbon as a stained overlay around that core.

**Control.**

- Gesture: throw the bridge shutter; rest a finger on any bench to see the
  facsimile lift beside it; pull a stream's slip down to watch it ride the
  benches again.
- Keyboard: Tab visits the shutter (Space throws), each bench (Enter lifts the
  facsimile), each stream (arrows jog a slip); the rail's bench names read in
  order.
- Screen reader: "bridge open: night receives from The 0.6; sky from The and
  night; shutter shut: sky receives from nothing ahead of it"; the vault row
  reads "no cross-pipes".

**Steps.** (two, one per lesson step; each leaves the reader mid-effort)

1. *Attention mixes across tokens* — state: the shutter open, facsimile level
   with the feed table. challenge: throw the shutter and watch the bridge. what
   changes: information crosses between streams only at the bridge, and only
   backwards when causal — every other bench works on its own stream; the
   facsimile shows each slip's before-state as its overlay darkens. Check: with
   the shutter shut, no strand reaches from a left slip to a right one, and the
   left streams' readings are unchanged.
2. *MLP thinks in isolation* — state: the shutter as left, facsimile at the
   vault row. challenge: follow one slip through the vaults at two benches.
   what changes: each slip is sealed in its own vault — zero cross-talk — and
   its vault's work writes straight back onto its own ribbon, the pale carried
   core never replaced; lift the facsimile at the delivery rack and the whole
   journey reads as overlay over the original. Check: no pipe joins two vaults,
   and every ribbon still contains its unbroken core line at the rack.

**Honesty.** The model pins `BLOCK_TOKENS`, `BLOCK_STAGES`, `causalAllowed` and
`blockAttentionMatrix` from `src/viz/llms/transformer-block/model.ts`; tests:
the bridge strands equal `blockAttentionMatrix(false)` and, shuttered,
`blockAttentionMatrix(true)`; `causalAllowed(from, to, causal)` gates exactly
the strands drawn; the bench names read in the pinned stage order. Per the
lesson's assumptions this is the four-token pre-LayerNorm block of modern
decoder-only models — the arithmetic pinned, the shop a drawing of it.

**Anti-generic check.** Not the stock "stacked rounded rectangles with arrows
and a curved residual line"; the block is a shop floor with a physical bridge,
sealed vaults and a carried sheet on a glass rod — the residual is an object
held up beside the work, not a bent arrow.

## next-token-training — the copyist and the scale ruler

**Subject.** A copyist's desk where a damaged manuscript lies open — seven
words, some scoured away — and every blank is guessed at once, in parallel,
each guess scored against the true word; and on the same wall, an engraved
ruler of scale spanning seven orders of magnitude, along which the error of
training descends a smooth ray toward a floor it can never cross.

**Moment.** The moment training stands near the end: six of the seven blanks
show the true word standing proud in gilded paint with its probability cut
beneath, while the wall ruler's plumb-bob hangs low on the ray, close to the
floor engraving — and still above it.

**Composition.** (1920 × 1080)

- The desk: a broad copyist's desk across the lower world at (200, 640) to
  (1240, 1000), the manuscript leaf pinned at its centre — the seven-word
  sentence set as ruled blanks, the given words in plain ink, each blank a
  gilt frame.
- The guess flags: above each blank a small hinged flag; as training proceeds
  the flag lifts to show the true word's probability as a painted bar rising
  inside the frame — every blank trained at once, no blank waiting on its
  neighbour (teacher forcing).
- The perplexity meter: a brass meter at the desk's left end, its needle
  falling as the painted bars rise — perplexity read as 1 over the mean score.
- The training slide: a long slide along the desk's front edge, 0 to 100%, its
  handle a bone folder; dragging it paints all seven frames together.
- The scale ruler: an engraved ruler set into the wall above, running from
  (1360, 140) down-right to (1840, 900), its ticks cut in powers of ten across
  seven orders of compute; a plumb-bob on a wire rides the ruler as the
  compute handle moves.
- The ray and the floor: from the ruler's head a smooth engraved ray descends
  with the plumb-bob toward a floor line at the ray's end, cut with the
  irreducible entropy — the loss no amount of compute removes; the ray's
  straightness on the log paper is the whole point.

**Control.**

- Gesture: drag the training slide; move the compute handle along the ruler;
  lift a guess flag to read its bar.
- Keyboard: Tab visits the training slide (arrows step), the compute handle
  (arrows step a decade), each flag (Space lifts); the meter and floor reading
  read on demand.
- Screen reader: "training 80%: 'stars' 0.93, 'shine' 0.88, perplexity 3.1;
  compute 10^6: loss 2.05, floor 1.69"; every move re-reads.

**Steps.** (two, one per lesson step; each leaves the reader mid-effort)

1. *Parallel teacher forcing* — state: training at 0%, every blank a gilt
   frame, the true words given to the scorer only. challenge: slide training
   from 0 to 100% and watch all seven frames at once. what changes: every
   position trains in parallel — all seven bars climb together, and the
   perplexity needle falls with them; nothing is guessed one word at a time in
   sequence. Check: at 100% every frame shows its true word's bar at the
   pinned height, and the meter reads the pinned mean.
2. *Predictable scaling* — state: training at 100%, the plumb-bob at the
   ruler's head. challenge: move the compute handle across the seven decades
   and watch the ray. what changes: loss descends along a smooth power-law
   ray — straight on the log paper — toward the floor engraving, faster at
   first, then crawling; no bump, no plateau except the floor itself. Check:
   the plumb-bob's drop equals the pinned power law at every decade, and never
   reaches the floor line.

**Honesty.** The model pins `SENTENCE`, `nextTokenProbs`, `meanCrossEntropy`
and `scalingLoss` from `src/viz/llms/next-token-training/model.ts`; tests: each
frame's bar equals `nextTokenProbs(progress)` at that position; the meter
equals `meanCrossEntropy` of the same vector; the plumb-bob's drop equals
`scalingLoss(log10Compute)` at every decade. Per the lesson's assumptions the
ray is a Chinchilla-like power law with α = 0.095 and irreducible floor
L∞ = 1.69 — exact for the pinned law; real scaling laws are measured, and the
floor is the language's own entropy, which no compute removes.

**Anti-generic check.** Not the stock "log-log scaling chart with scattered
dots and a fitted line"; the training act is one manuscript on one desk with
gilded blanks, and the scaling law is a wall ruler with a plumb-bob the reader
slides.

## sampling-and-decoding — the compartimented case

**Subject.** A printer's type case standing on end, its ten compartments
sized by probability — the likelier the sort, the wider its drawer — and a
picker arm that draws the next sort; a shaking cradle beneath the case whose
violent rocking (temperature) melts the sizing flat, and two brass shutters
(top-k and top-p) that can close the long tail away entirely.

**Moment.** The moment the temperature rocker stands near 2.0 with both
shutters open: every drawer reads the same width, the picker's arm hovers
uncertain over ten equal mouths — and a greedy-drawing note pinned to the
case's side shows what the arm does when it always takes the widest: the same
sort, then the same again, forever.

**Composition.** (1920 × 1080)

- The case: a tall type case standing centre-left at (360, 160) to (1120, 920),
  ten horizontal drawers stacked in order of likelihood, each drawer's face
  width cut to its current probability — the top drawer wide, the tenth a slit.
- The picker arm: a brass arm riding the case's right edge; it settles on a
  drawer by weighted chance and carries its sort to the composing stick beside
  the case, where drawn sorts accumulate as a strip of set text.
- The shaking cradle: the case stands in a cradle of springs; a rocker handle
  at the cradle's head, engraved 0.1 to 2.0, shakes the whole case — hard
  shaking rattles every drawer to equal apparent width, gentle settling lets
  the sizing stand.
- The tail shutters: two sliding brass gates over the drawer stack — the
  top-k gate, a comb that closes every drawer below the k-th, and the top-p
  gate, a gate that closes drawers until the open ones hold p of the total
  probability; each gate's setting cut on its thumbpiece.
- The nucleus mark: a chalk line on the case's frame marking where the open
  drawers' probability mass reaches p — the nucleus the shutters protect.
- The greedy note: a pinned card at (1600, 820) with a tiny drawn loop — the
  always-widest drawer picking itself again and again — the failure greedy
  decoding falls into, shown, not argued.

**Control.**

- Gesture: rock the cradle's rocker; slide either shutter; pull the picker
  arm's cord to draw one sort.
- Keyboard: Tab visits the rocker (arrows set temperature), the k shutter, the
  p shutter, the cord (Space draws); the composing strip reads on demand.
- Screen reader: "temperature 0.8, k 5, p 0.9: four drawers open holding 0.93;
  top drawer 0.41; drawn strip reads 'the cat sat'"; every change re-reads.

**Steps.** (two, one per lesson step; each leaves the reader mid-effort)

1. *Temperature sharpens or melts* — state: temperature 1.0, shutters wide
   open, the ten drawers at their trained sizing. challenge: slide the rocker
   from 0.1 to 2.0 and back. what changes: near 0.1 the cradle stills and all
   the light collapses into the top drawer — near-certain, repetitive; near
   2.0 the shaking melts every drawer to equal width — every sort as likely as
   the next. Check: at 0.1 the picker draws the top sort nearly every time; at
   2.0 the drawers read level.
2. *Shuttering the tail* — state: temperature 1.0 again, shutters open.
   challenge: lower the k shutter, then the p shutter, and watch the mass. what
   changes: the low drawers close behind the combs and their probability power
   re-concentrates into the surviving nucleus above the chalk line — the tail
   of unlikely, sometimes incoherent, sorts shut out. Check: the open drawers'
   shares re-normalise to one across the nucleus, and the picker never lands on
   a shuttered drawer.

**Honesty.** The model pins `CANDIDATES` (ten ranked candidates with fixed
pre-softmax logits), `DecodeResult` and `decodeDistribution` from
`src/viz/llms/sampling-and-decoding/model.ts`; tests: the drawer widths equal
the pinned distribution's softmax at z/T with the k and p gates applied and
re-normalised, exactly, at every setting; the picker's long-run draws match the
same distribution. Per the lesson's assumptions the ten candidates' logits are
fixed — the lesson is about decoding, not about where the logits came from.

**Anti-generic check.** Not the stock "bar chart with three sliders and a
sampled sentence beneath"; the distribution is a physical case you shake, the
shutters are combs you slide, and greedy looping is a pinned card, not a
warning label.

## rlhf — the editor's tether

**Subject.** Five marked proofs of one draft hanging on the editing wall, each
rewritten from the same original sentence, each scoring for helpfulness against
a tether — a plumb-line — back to the draft it came from; and a single weight
screw, the tether's tension, that decides how far a proof may stray before the
line drags it back.

**Moment.** The moment the tension screw stands at its loosest: the "hacked"
proof — fluent, flattering, empty — hangs highest on the wall, its tether
stretched to singing while the draft it came from lies slack beneath it; slack
the tether at its tightest and every proof rides within a hair of the original.

**Composition.** (1920 × 1080)

- The wall: an editing wall filling the world at (200, 140) to (1720, 760),
  five proofs pinned in a row, each a sheet of the same draft sentence
  re-written — terse, clear, helpful, verbose, and one that games the scorer;
  each proof's quality score cut under it as a small engraved bar.
- The tethers: five fine lines dropping from each proof's pinned corner to
  the draft sheet lying on the lectern below at (760, 880) — the tether's
  tautness and pull drawn as hachure weight, each line stained where its proof
  has strayed furthest from the draft.
- The tension screw: a great brass screw at the wall's head at (960, 110),
  engraved 0.15 to 4.0; turning it winds the tether spool — tight for safety,
  loose for boldness — and all five tethers wind or pay out together.
- The scorer's glass: at the wall's right end, a small glass prism that casts a
  light beam onto each proof's score bar — the reward model, shown as an
  instrument with its own lamp, not a number floating in space.
- The flattery loupe: a hinged loupe at (1660, 900) that opens over the fifth
  proof only; under it the proof's gaming shows — the score bar high, the
  tether line white-hot, the draft beneath visibly untouched.

**Control.**

- Gesture: turn the tension screw; lift the loupe over any proof; pull a
  proof's corner to test its tether's give.
- Keyboard: Tab visits the screw (arrows turn), the loupe (Space opens), each
  proof (Enter tugs its tether); the scores and tethers read on demand.
- Screen reader: "tension 4.0: proofs ride within 0.05 of the draft; tension
  0.15: the fifth proof's score 0.92, its tether at limit, the draft unchanged
  beneath" — the trade reads out with every turn.

**Steps.** (two, one per lesson step; each leaves the reader mid-effort)

1. *Strong KL tether* — state: the screw at 4.0, the loupe closed, all five
   proofs riding close to the draft. challenge: turn the screw from 4.0 down
   to 0.15 and watch each proof's bar and tether as you go. what changes: the
   looser the tether, the bolder each rewrite dares — its score climbs on its
   own terms, its tether stretches — and at the tight end the model stays
   faithful even where a bolder rewrite would score higher. Check: at 4.0 every
   proof's position reads within a hair of the draft; at 0.15 the fifth proof
   has strayed furthest of all.
2. *Reward hacking* — state: the screw at 0.15, the loupe closed. challenge:
   open the loupe over the fifth proof and read what it gained. what changes:
   the highest-scoring proof is the one that games the scorer — fluent,
   flattering, empty — its bar high while its tether snaps taut and the
   original beneath untouched; alignment is the screw's setting, and too loose
   a screw rewards the loupe's find. Check: under the loupe the fifth proof's
   score bar is the wall's highest while its tether carries the most strain.

**Honesty.** The model pins `RESPONSES` (the five proof styles with fixed
quality and fidelity scores) and `rlhfPolicy(beta)` (the closed-form Gibbs
policy) from `src/viz/llms/rlhf/model.ts`; tests: each proof's hang position
equals the pinned policy at the screw's β — the trade-off between reward and
tether computed exactly, never posed — and the policy's β floor of 0.08 holds
at the screw's loosest. Per the lesson's assumptions the five proofs and
scores are fixed — the lesson is about the tether, not about where the
rewards came from.

**Anti-generic check.** Not the stock "bar chart of reward vs KL with a
slider between them"; the trade is a wall of physical proofs on real tethers
with a screw the reader turns, and the hack is under a loupe, found by the
reader — not a red dot on a plot.

<!-- APPEND-ANCHOR -->