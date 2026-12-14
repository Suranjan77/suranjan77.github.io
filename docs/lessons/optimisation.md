# Optimisation and search

Make the information available to the algorithm explicit. Keep the best observed solution separate from the current candidate. Use objective evaluations as the comparison budget and record random draws for reproducible replay.

[All 46 designs](../PLAN.md#lesson-inventory) · [Shared build and review rules](../PLAN.md#how-to-use-a-topic-plan)

## `landscapes-and-local-search`

**Landscapes and local search** · Related maths · [Partial derivatives and gradients](calculus.md#gradients)

**Study question.** How can a method improve without gradients and still get trapped? A fully visible surface gives the visitor information unavailable to the search.

**First view and interaction.** Open on a mostly concealed grid with one measured location and four legal neighbours. Spend an evaluation to reveal a value. Compare the best improving neighbour with a restart from a distant cell. Reveal the full terrain only as an optional diagnostic, keeping unvisited cells distinct.

**Mathematical contract.** Minimise a fixed table with two basins. Define a strict four-neighbour descent rule, stable tie order, boundary handling and a cache of measured cells. Stop when no neighbour improves. Count new evaluations separately from moves. Connect to discrete hyperparameter search.

**Visual test.** On [0,4,2,3], start over cost 2 with the other cells covered. Spend two probes on the immediate neighbours and show both legal steps climbing. Stop with the distant 0 still concealed. Replay from the same start with a two-cell left probe replacing one of those evaluations. Keep measured cells and the accepted path distinct. Revealing the table afterwards must leave both logs unchanged.

**First build.** Build the one-dimensional trap first, then a small fixed two-dimensional table. Store a query log separate from the hidden objective. A diagnostic reveal must never change the proposals or the charged evaluation count.

**Design decision from Bayes.** Mark measured cells, legal candidates and accepted moves independently. A cell can be known but no longer reachable from the current position. Open a diagnostic view of the whole objective and then close it. The proposal list, best measured cost and number of paid evaluations must be identical. Keep a compact budget counter next to each probe.

**Small screens and input.** Place “Probe a neighbour” by the active control. Keep the incumbent, unmeasured choices and evaluation count together. Use an accessible grid with directional buttons and a list of measured values. Keep budget and incumbent visible while revealing the terrain.

**Verification and fresh case.** On a one-row case [0,4,2,3], starting at cost 2 stops after checking both neighbours without moving. For [0,5,4,2,3] ask whether moves of up to two cells suffice from cost 2. Every reachable alternative is worse. Compare strategies under equal evaluation budgets.

**Prototype review, 14 December 2026.** Compare a fully plotted landscape with a partially measured objective table. The table preserves what the search can know, and the separate diagnostic reveal does not write to the measurement log. Labels and outlines distinguish legal proposals, cache hits and the incumbent without colour. Model tests check both traps, restarting from a cache and counting objective evaluations independently of moves.

## `genetic-algorithm`

**Genetic algorithms** · Related maths · [Landscapes and local search](optimisation.md#landscapes-and-local-search)

**Study question.** What do selection, crossover and mutation each contribute? A rising best-score curve cannot show where a new trait came from.

**First view and interaction.** Start with short binary feature masks and known scores. Pick two parents by a displayed tournament. Slide a cut through aligned strings and trace inherited positions by pattern. Toggle one mutation, evaluate the child and compare replacement with or without one elite. Offer a seeded generation alongside manual breeding.

**Mathematical contract.** Use an explicit toy objective such as matching a target mask minus a per-feature cost. Display the scoring function, tournament size, mutation probability per bit and whether elites bypass mutation. Keep manual interventions separate from automatic trials. Relate the mask to feature selection.

**Visual test.** Use parents 11000000 and 00110000. Cut after bit two and follow the first four ones into one child. Flip bit five, a zero in both parents. Retain the inherited zero under the changed bit and show its separate effect on the score before replacement. Even matching parental bits need identifiable provenance. A colour assigned only by bit value would lose it.

**First build.** Use eight-bit masks and a population of eight. Keep parent IDs, cut, mutation draws and survivor decisions for each generation. Let the user reproduce an offspring from this record before adding multi-generation runs.

**Design decision from SVD.** Register the inherited and mutated child at the same bit positions. Lift a changed bit to show its signed contribution to the objective before deciding survival. Keep a link to both parents when a bit has the same value in each. A mutation can improve a score without changing which offspring survives.

**Small screens and input.** Place “Slide the cut” by the active control. Align both parents over the child at the same bit positions. Use labelled bit buttons, a cut index, two selectable parents and a compact ancestry history. Rewind restores the random stream.

**Verification and fresh case.** Cross 1100 and 0011 after bit two to obtain 1111 and 0000. Verify zero mutation and full mutation. Ask whether crossover can recover a missing allele at a position shared by all parents. Only variation or new entrants can restore it.

**Prototype review, 14 December 2026.** Compare a rising score trace with an aligned mask table. The table preserves where individual bits came from, including identical parental bits. A separate inherited row and a visible asterisk show a mutation without relying on colour. Model tests check both child directions, the 0.85 score increment, zero and full mutation, elitism and seeded replay.

## `particle-swarm`

**Particle swarm optimisation** · Related maths · [Landscapes and local search](optimisation.md#landscapes-and-local-search)

**Study question.** Why might a particle move away from the best point it has seen? A moving swarm conceals the vector sum behind one update.

**First view and interaction.** Freeze a small swarm on a two-basin objective. Select a particle and assemble its next velocity from inertia, its personal best and the shared best as three end-to-end arrows. Mute each contribution while keeping random coefficients fixed. Advance the whole swarm together or restore the snapshot.

**Mathematical contract.** Use v′ = ωv + c₁r₁⊙(p−x) + c₂r₂⊙(g−x), x′ = x+v′. Draw independent random factors per coordinate. Freeze all bests until the generation is evaluated. State the chosen boundary rule, such as clamp and zero outward velocity. Link to black-box parameter search.

**Visual test.** Freeze one horizontal slice with x = 0, both bests at 1 and no boundary nearby. Choose inertia 2 and two attraction terms of 0.5. The composed tip lands at 3, farther from the target than the start. Remove inertia and the same two draws land at 1. Keep the unmuted tip as a tick. A trail after the update cannot recover these contributions.

**First build.** Begin with four particles and two coordinates. Store each particle’s velocity, best, position and both random vectors. Draw the pre-boundary proposal and accepted position separately when clamping occurs. Evaluate every particle before updating the shared record.

**Design decision from Gradients.** Keep an unclipped velocity construction beside the bounded search space. If a proposal crosses a boundary, show the proposed tip, the accepted position and the velocity carried into the next generation as separate marks. Muting inertia should reuse the random factors and the same snapshot of both bests, even when another particle would improve the record.

**Small screens and input.** Place “Mute inertia” by the active control. Keep both proposed tips beside the fixed target. Show one particle’s vector table with contribution toggles and next-generation button. Keep the rest as a faint position summary with a selectable list.

**Verification and fresh case.** With both bests equal to x, only ωv remains. Verify that global best cost never increases. With inertia zero and two attraction terms of 0.8 toward a target one unit away, ask whether overshoot remains possible. The step still goes 0.6 past the target.

**Prototype review, 14 December 2026.** Compare plotted motion trails with a frozen vector construction. Trails hide individual contributions, so the prototype keeps a fixed reference tip next to the current sum. The mute buttons now sit beside the construction on a phone. Accepted positions and carried velocity have separate readings for clamped moves. Model tests check both overshoots, fixed draws, clamp velocity and monotone best costs.

## `simulated-annealing`

**Simulated annealing** · Related maths · [Landscapes and local search](optimisation.md#landscapes-and-local-search)

**Study question.** When is accepting a worse candidate rational? Watching a wandering point alone hides the random decision that allows escape.

**First view and interaction.** Mark a candidate move across a barrier. Lay its acceptance probability beside a fixed uniform draw. Adjust temperature until the decision changes. Commit the proposal, then compare two cooling schedules using the same sequence of proposal offsets and random draws. Track current and best costs separately.

**Mathematical contract.** For symmetric proposals and minimisation, accept downhill or equal moves. For ΔE > 0 use exp(−ΔE/T) with T > 0 and accept when u is smaller. Define a greedy limit at zero. Use self-loops for out-of-range proposals to preserve symmetry. Label finite schedules as heuristics.

**Visual test.** Stretch the acceptance interval beneath a stationary draw at 0.4. For a rise of 2 the endpoint crosses the draw near T = 2.183. At equality the strict rule rejects. Commit just above the crossing and move the current marker uphill while leaving the best marker behind. If replay changes the proposal or draw, the temperature comparison is lost.

**First build.** Use a short discrete cost profile with a visible uphill barrier. Save the schedule, proposal offsets, uniforms and acceptance log. Distinguish replaying a single decision from rerunning the full path after a schedule change.

**Design decision from Self-attention.** Separate replaying a decision from replaying a path. Place one fixed draw against a movable acceptance boundary. After schedules first diverge, mark the fork and pair later steps by proposal offset and draw index. The same offset can lead to different costs at different locations. Keep the best-so-far trace visible when the current state climbs.

**Small screens and input.** Place “Warm this proposal” by the active control. Keep the draw on the moving acceptance interval. Put temperature, proposed cost change and draw on one line of controls. Provide ‘Repeat proposal’ and ‘Next proposal’ with a text decision log.

**Verification and fresh case.** At ΔE = 2 and T = 2 the probability is about 0.368. A draw of 0.4 rejects the move. At the same temperature ask what changing the rise to 1 does. The probability rises to about 0.607 and the same draw accepts.

**Prototype review, 14 December 2026.** Compare continuous wandering with a fixed draw against a variable acceptance interval. The temperature control sits beside the interval, and committed current and best markers remain visible when a move climbs. Paired schedule paths reuse the offset and draw index after divergence. Model tests check the strict equality rule, zero temperature, out-of-range self-loops, paired draws and first divergence.

### Prototype review evidence

The responsive experiments use HTML controls and SVG figures or tables. The model checks are under the corresponding topic folders. Chromium checked all 16 direct example URLs at 390 × 844 and 1366 × 768 with reduced motion. Each topic also had a boundary interaction and reset check after bare embedded entry. Entry and edited-state screenshots were inspected at both sizes. At 360 and 683 CSS pixels, Enter opened both explanation panels and the page stayed within the viewport. Local captures are in `_temp/method-review/`. Engineering review does not supply independent learner evidence. Learner sessions, physical touch devices and assistive technology review are pending.
