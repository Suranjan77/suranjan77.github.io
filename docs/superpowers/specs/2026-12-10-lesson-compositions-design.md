# Every lesson its own picture: design

Written 10 December 2026, from a conversation with the user. This design replaces the
fixed plate template for all 46 lessons, including the nine already built.

## Intent and why

The user: "every visualisation has left, mid and right figure, with the circle at the
right, I do not think this fits well with all topics. Each topic demands a separate visual
to better portray. Art is not art if it is applied everywhere mechanically." They also said
the visuals "should not be generic like everyone else has done already, it should be
unique like the one used in reverse sampling diffusion".

When asked what feels mechanical, they answered: all of it. That covers the three-figure
layout, the magnifying circle on the right, the six-stop slider along the bottom, and the
fixed slots for the title and the equations.

Reverse sampling is the reference for the bar. It doesn't chart diffusion. The data *is* a
rose window, which exists only as where four thousand grains land. Its payoff is a
surprise you can feel: take the steps away and every grain collapses into the window's
empty centre.

## Goals

- Every lesson portrays its idea through a **real subject** (an object, a place, a craft),
  and the maths lives inside that subject. The picture *is* the idea, not an illustration
  placed next to it.
- Every lesson builds to **one moment that lands**: a surprise the reader causes and feels.
- Each topic has its own **visual world** (below). Lessons in a topic feel related, topics
  feel clearly different, and no two lessons share a composition.
- Each lesson's **composition, control, number of steps and placement of words** come from
  its idea.
- The nine built lessons are redesigned to this bar too.

## Non-goals

- Changing the medium. The engraving look stays: paper, swelling lines, hatching, a wash
  of colour only on the thing taught, nothing fading or sliding (plates-direction.md §2,
  §5, §10).
- Changing how lettering inside the visualisations is set: the typefaces (Bodoni Moda, EB
  Garamond, Pinyon Script) and the engraved way text is cut stay (decided 10 Dec: "a work of
  art"). The *words* drawn on a sheet do change with each redesign.
- Phones and tablets (desktop first, decided 9 Dec).
- Changing the site pages, the explanations panel, or the reader-facing wording rule
  (plates-direction.md §11).

## Anti-goals (a lesson fails if any of these is true, however well it works)

- It uses a **stock picture** of the field: a bell curve on axes, the Swiss roll, two moons,
  a purple or rainbow loss landscape, node-and-arrow network diagrams, heatmap grids, a 2D
  scatter with a line through it, a 3Blue1Brown-style arrow on a grid. If it appears on every
  ML blog, it's out. A real subject may *contain* a curve or a scatter (a pile of grain has a
  shape), but the curve is never the subject.
- Its composition could be swapped onto another lesson by changing the figures.
- It is a chart with engraving texture applied.
- The control is a generic slider when the idea suggests a gesture (pour, turn, sift, press,
  wind, breed).
- Its subject is a decorative metaphor the maths doesn't actually follow. The subject has
  to behave exactly as the maths says (the rose window really is the data set; the grains
  really follow the sampler).

## What stays common

Only the medium, and the plumbing readers rely on:

- The engraving medium and the anti-slop checklist (plates-direction.md §2, §5, §10). One
  pigment per topic, plus at most one quieter second.
- The title and the lesson's question are on the sheet somewhere legible. Where they go is
  part of the composition.
- The equations are available on the sheet (`host.legend`), placed where the composition
  leaves room. They are not fixed to the bottom-left corner.
- Steps exist and are linkable (`?step=N`). What a step means is set below
  (Steps and controls). The keyboard moves between them (← →), every
  control works from the keyboard, the screen-reader description stays current, and every
  claim drawn on the sheet is also in the lesson text.
- The explanations panel, the back link and the full-screen lesson page.
- Desktop landscape, 1920 × 1080 world.
- Exact or approximate honesty, said in the lesson's text.

## What goes

- Fixed positions for Fig. 1, Fig. 2 and the circle. "Fig." labels are optional; a lesson
  can have one figure or five.
- The magnifying circle as a default. It's allowed only where magnifying *is* the idea
  (derivatives).
- The six-stop ruler along the bottom as the universal control. A lesson has as many steps
  as its idea needs (expect 3 to 8), and its own control.
- The fixed running head. The topic name may appear wherever it fits, or not at all on the
  sheet (the back link already names the topic).

## Steps and controls (lead's call)

A step is a **starting state plus a challenge**. Arriving at step N, by `?step=N`, ← →
or Back/Next, puts the sheet and its controls in that step's starting state and shows its
challenge. It never performs the moment for the reader: the reader does that with the
control. A step is **met** when the reader's own action reaches the step's goal. `checks.ts`
tests that goal against the control values the scene reports. Each step's starting state
is fixed in the design, so links, the screen-reader description and e2e tests are
deterministic. Moving on keeps nothing from the previous step unless the design says so.

3D is allowed where the subject is solid and the idea has depth (plates-direction.md §8;
matrices already uses `burin3d.js`). Controls on a 3D subject use the same primitives,
with the gesture mapped to the screen (drag a handle along a projected path, turn a dial
drawn on the sheet) and the same keyboard and screen-reader behaviour. Where 3D would only
decorate, the lesson stays 2D.

## Approaches considered

- **A. Design every lesson from scratch.** Maximum freedom, but 46 separate inventions drift
  apart, and later ones borrow from earlier ones anyway. Heavy upfront design. Not chosen.
- **B. A set of composition types to pick from** (map, specimen, crowd, machine, timeline).
  Easy to plan and easy for the build agent, but it swaps one template for six: the
  mechanical feel the user rejected. Dropped.
- **C. A visual world per topic, then a unique design per lesson within it.** Chosen by the
  user. Related within a topic, distinct across topics, and no shared layout.

Proving it on two lessons before rewriting every plan was the lead's recommendation, and
the user chose C with it.

## The topic worlds and a starting subject for every lesson

The user approved the eight worlds as proposed ("Perfect"). The per-lesson subjects below
are the lead's starting points, approved in outline. Each one is refined in its lesson's
design doc (format below), where it may change if a better subject appears. The moment that
lands is noted after the arrow.

### Probability: the granary and the mill
- **Distributions and sampling.** A mill hopper pours evenly spaced grain onto a carved
  ramp board (the CDF); grains drop into bins on the floor. Control: open the hopper gate;
  swap boards. → Where the board is steep, the heap is tall.
- **Bayes' rule.** A town plan of a thousand households, run through a sieve (the test) that
  also lets through false alarms into the cart. Control: shake the sieve, turn the
  prevalence wheel. → The cart is mostly healthy people.
- **LLN and CLT.** The mill's weighbridge: each sack is filled with n scoops, and sack
  weights are chalked on the wall as a tally. Control: a crank sets scoops per sack; swap
  the grain (lumpy, two kinds mixed). → Whatever the grain, the chalk tally becomes the same
  bell.
- **Entropy, cross-entropy and KL.** Sacks of different crops on the granary floor;
  identifying a sample by yes/no questions divides the floor with walls. → Partition for the
  wrong harvest and the extra walls you climb are the KL.
- **Maximum likelihood.** A rack of sieves of different mesh; a sifted heap on the floor.
  Control: slide along the rack. → One mesh makes this heap far more likely than its
  neighbours.

### Linear algebra: the mason's drafting room
- **Vectors and the dot product.** A sundial: the gnomon's shadow on the dial is the
  projection; words carved round a compass dial for the similarity ranking. → Swing past
  the right angle and the shadow falls behind.
- **Norms and projections.** A walled town plan: distance by string (L2), by street paces
  (L1), by the slowest axis (L∞); a plumb line to a wall for the projection. → The L1
  "circle" touches the wall at a corner, on an axis.
- **Matrices as transformations.** A pantograph copying the cathedral floor plan, its arms
  set by the matrix; floor tiles show det as area. → Cross one arm over and the copy comes
  out mirrored.
- **Eigenvectors.** A slab in the mason's press, scored with lines in every direction. →
  Press again and again, and every line swings onto the grain.
- **SVD and low rank.** The church front stays, rebuilt as courses of stone: layer by layer
  from the largest. → Two courses already read as the church.

### Calculus: the surveyor
- **Derivatives.** A road over a pass, measured with a level and staff over shorter and
  shorter runs. → The road straightens under the staff, but the corner at the summit
  never does.
- **Gradients.** A hachured survey map with a walker's compass that points uphill. → The
  needle always crosses the contour at a right angle.
- **Chain rule and computational graphs.** A gear train from a millwheel to a bell: nudge
  the first wheel and the last turns by the product of ratios. → Run it backwards: that's
  backprop.
- **Jacobians.** A map projection of the globe; a small square on the globe becomes a
  parallelogram on the chart. → Near the pole the chart swells, so Greenland lies.
- **Taylor and curvature.** A shipwright fitting battens to a hull: a straight batten
  (tangent), then a bent template (quadratic). → At the saddle the template has to bend
  both ways at once.
- **Gradient descent: momentum and Adam.** A sledge down a ravine in fog: plain steps
  zigzag wall to wall; a heavy sledge (momentum) runs the floor; Adam shortens the stride
  where the walls are steep. → Same ravine, three journeys.

### Classical machine learning: the naturalist's cabinet
- **Linear and logistic regression.** Tree rounds (rings for age) set out by girth;
  logistic as eggs that do or don't hatch at each nest temperature. → The line through
  the rounds predicts a tree nobody has cut.
- **Bias, variance and overfitting.** A tailor's patterns fitted to a dozen sitters: a stiff
  block versus one copying every crease. → A thirteenth sitter walks in.
- **k-nearest neighbours.** An unknown shell set into a drawer of labelled shells; its
  nearest k vote. → A single mislabelled shell flips k = 1, and k = 7 ignores it.
- **Support vector machines.** Sheep and goats in a pasture, and the widest lane between the
  flocks, fenced at the animals that touch it. → Move any animal off the fence: nothing
  changes.
- **Decision trees.** A botanist's identification key (a dichotomous key, which really is a
  decision tree), with leaves sorted down it. → A deep key memorises the herbarium.
- **Random forests.** A panel of naturalists, each with a key built from a different basket.
  → Each is wrong somewhere; their vote isn't.

### Deep learning: the automaton workshop
- **MLPs and universal approximation.** A profile gauge of hinged slats (ReLU hinges)
  shaping a carved skyline. → With enough hinges it traces any coast.
- **Backpropagation.** A chain of levers and pulleys; a miss at the end sends a tug back
  through every joint, scaled by its ratio. → The joint that moved the most gets the most
  blame.
- **Convolutions.** A weaver's pattern punch rolled across a tapestry, marking where the
  motif appears. → The same punch finds the motif anywhere.
- **RNNs and LSTMs.** A music-box drum carrying a tune, with a cistern and three valves for
  memory. → Without the cistern, the first note is gone by the chorus.
- **Residuals and normalisation.** A flight of canal locks with a bypass channel and weirs. →
  Without the bypass, the deep flight runs dry.
- **Autoencoders and VAEs.** A sculptor's mould with a narrow gate; the VAE casts from a cloud
  of slightly different moulds. → Walking between casts makes forms nobody sculpted.
- **GANs.** A forger striking coins and an assayer testing them. → The forger finds one coin
  that passes and mints only that (mode collapse).

### Diffusion: the glazier's window
- **Forward noising.** The rose window weathering to sand over centuries. → At the end the
  sand says nothing of the window.
- **Score and denoising.** Sand on the workshop floor, with hachures showing which way each
  grain would roll back to the panes. → The arrows are the window, before it exists.
- **Reverse sampling.** Keep the rose window and the grains; recompose it and replace the
  ruler with a control native to the idea (an hourglass or a dial of noise). → Keep the
  collapse into the empty centre.
- **Classifier-free guidance.** The glazier's full-size cartoon laid under the glass, pulling
  the grains towards its subject. → Turn it up too far and the window becomes a caricature.
- **The training objective.** An apprentice's practice panels, each damaged by a random
  amount, guessing the damage. → Every level of damage counts in the lesson.

### Language models: the scriptorium and print shop
- **Tokenisation with BPE.** A typesetter casting the most frequent letter pairs into
  ligature sorts, one merge at a time. → A new word is set from ligatures it never saw whole.
- **Embeddings.** A library's shelving where related words shelve together. → Walk from king
  to queen and the same step takes man to woman.
- **Self-attention.** A manuscript page with threads from each word to the words it consults.
  → "It" reaches back to the right noun.
- **Multi-head attention and positional encoding.** Several scribes annotating the same page
  for different things; ruled line numbers for position. → Shuffle the words without the
  rules, and every scribe reads the same.
- **The transformer block.** A page passing through the shop's stations, with the original
  carried alongside each one. → Remove the carried original and the page is lost by the end.
- **The training objective and scaling.** A copyist restoring a damaged manuscript, every
  guess scored. → More manuscripts, fewer errors, along a straight line on a log ruler.
- **Sampling and decoding.** Drawing the next sort from a case whose compartments are sized
  by probability; temperature shakes the case. → Greedy drawing repeats itself.
- **RLHF.** An editor's marked proofs: two drafts, one preferred. → Push too hard and the
  drafts flatter the editor.

### Optimisation and search: expeditions and forges
- **Landscapes and local search.** A climber in fog on a range of many peaks. → The first
  summit reached is rarely the highest.
- **Genetic algorithm.** A pigeon fancier's pedigree, bred towards a show trait. → Crossing
  two good lines finds what neither had.
- **Particle swarm.** A flock searching fields for grain, each bird pulled to its own and the
  flock's best find. → The flock settles on the field no single bird found.
- **Simulated annealing.** The blacksmith's slow cooling: grains in the metal settle. →
  Quench it and the flaws lock in.

## The lesson design doc (replaces the fixed design format)

Each lesson's design (in `docs/lessons/<topic>.md`, one section per lesson) has:

1. **Subject.** What is drawn, and why that subject *is* the idea, with the precise
   correspondence (which part of the subject is which quantity).
2. **The moment.** What the reader does, what they see, and why it surprises.
3. **Composition.** A text sketch of the sheet at 1920 × 1080 with real coordinates for
   every element: the subject, any secondary figures, the title and question, the equations,
   captions and notes. It must be designed for this lesson, not adapted from another.
4. **Control.** The gesture, its keyboard equivalent, and its screen-reader wording.
5. **Steps.** As many as the idea needs, each with its challenge (the step's `prompt`), what
   changes on the sheet, and the check that marks it met.
6. **Honesty.** Exact or approximate, and why.
7. **Anti-generic check.** Name the stock picture this lesson could have been, and say how
   it isn't.

The design doc uses internal words. Lesson text and anything drawn follows the
reader-facing wording rule (plates-direction.md §11).

## The kit change (before any lesson is built)

Today `PlateStage` makes the pull (the ruler of stations) the step control, and
`toIndex/toState` assume it. The change:

- Separate **steps** from the **pull**. The stage owns the lesson's step index, any number
  of steps, `?step=N`, ← → and the screen-reader description.
- A scene registers its own **controls**. The kit provides a small set of reusable,
  accessible primitives (drag a handle along any path, drag a point in a region, a dial,
  discrete choices, press-and-hold), each with keyboard support and a value text. The ruler
  becomes one primitive among several, not the default.
- `host.legend` takes a position from the scene.
- The running head is the scene's call; the kit no longer draws or expects one.

The redesigned lessons and the existing tests (`e2e/plate.spec.ts` and the per-lesson
`checks.test.ts`) are updated to the new step counts.

## Order of work

The build follows [the plan](../plans/2026-12-10-lesson-compositions.md): the local Qwen
agent (8-bit, 64k context) writes the code one card at a time; the lead designs and reviews.

1. **Kit change**, with tests. The nine built lessons keep working on the ruler
   primitive until they're redesigned.
2. **Two proof lessons**, designed by the lead: **Bayes' rule** (a redesign) and
   **gradients** (new). Stop for the user's review. If the bar isn't met, revise the
   approach before going further.
3. **Rewrite the designs:** plates-direction.md §6 and §7 (layout rules out, the bar and
   the worlds in), and every lesson's design in the new format in `docs/lessons/`.
   **Review (the user's choice): all 46 designs at once.** Once every lesson's design
   is rewritten, stop. The user reads them all together, with the two built proof lessons
   as the reference, before anything else is built or redesigned. Revisions from that review
   land in the designs first.
4. **Build and redesign the rest.** The other eight built lessons (distributions, LLN and
   CLT, vectors, norms, matrices, eigenvectors, SVD and reverse sampling) are redesigned, and
   the 36 unbuilt ones left after gradients are built from their new designs. No lesson stays
   on the old template, so once the last redesign lands the ruler is just one primitive among
   several. Each one is reviewed against the bar
   and the anti-goals.

## Left to the builder

- Exact coordinates, line weights, and the timing of each moment, within the design.
- Which kit primitive serves a gesture, provided keyboard and screen-reader behaviour match
  the design.
- Small changes to a subject's correspondence when the maths demands it. A change of
  subject goes back to the lead.
