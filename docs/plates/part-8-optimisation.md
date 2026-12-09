# Part VIII · Optimisation and search: Plates XLIII–XLVI

Designs, 9 December 2026. Conventions in [README.md](README.md). Pigment:
`PIGMENT.optimisation`. One shared terrain for the Part: a rugged landscape engraved
as a **section** (1-D, a mountain profile hatched below the line) for XLIII and
XLVI, and as a **survey map** with contours and hachures (2-D) for XLIV and XLV.
The global minimum's basin is always the washed region.

---

## PL. XLIII · landscapes-and-local-search

Title `SEARCHING BLIND.`

**Idea.** A walker who can only feel the ground underfoot. Random probes fall as
stipple; a hill-climber's steps are footprints along the section, and it stops in
the nearest hollow. Restarts drop new walkers.

- **Fig. 2 · The section** (centre). The rugged profile, hatched below; probes and
  footprints; the best found marked with a small engraved flag.
- **Fig. 1 · Best found against evaluations** (left). Random vs restarts.
- **Fig. 3 · A hollow** (roundel). The walker stuck: both neighbours higher.

| State | Name | The figure | Challenge |
| --- | --- | --- | --- |
| I | *the ground* | the section | Find the deepest hollow by eye |
| II | *random probes* | pulling I → II drops 0 → 100 probes | Watch where the best probe lands |
| III | *one walker* | hill-climbing from one start | Find why it stopped |
| IV | *restarts* | five walkers | Find the walker that won |
| V | *many restarts* | pulling IV → V: 5 → 40 | Watch the best fall |
| VI | *same budget* | Fig. 1 complete | Find which method wins with 200 evaluations |

Honesty: **exact** (seeded).

---

## PL. XLIV · genetic-algorithm

Title `SELECTION.`

**Idea.** A **population** of 32 marks on the survey map, generation by
generation: survivors ringed, parents joined by a hairline, children cut where
crossover and mutation put them. The generations are states of the plate.

- **Fig. 2 · The map and the population** (centre).
- **Fig. 1 · Fitness by generation** (left). Best and mean.
- **Fig. 3 · One family** (roundel). Two parents, their child, the mutation as a
  short hachure.

| State | Name | The figure | Challenge |
| --- | --- | --- | --- |
| I | *random* | generation 0 | Find the best of the first population |
| II | *selection* | survivors ringed | Find who did not survive |
| III | *children* | crossover and mutation | Find a child better than both parents |
| IV | *generations* | pulling III → IV: 1 → 30 | Watch the population gather |
| V | *too little mutation* | turn buttons: mutation 0.01 | Find where it gathered too soon |
| VI | *too much* | mutation 0.5 | Find why it never settles |

Honesty: **exact** (seeded).

---

## PL. XLV · particle-swarm

Title `A SWARM.`

**Idea.** Twenty-four marks with **velocity hachures** (short strokes behind
them), each remembering its own best (a small ring) and all pulled towards the
swarm's best (washed).

- **Fig. 2 · The map and the swarm** (centre).
- **Fig. 1 · Best by step** (left).
- **Fig. 3 · One particle's pull** (roundel). Its velocity as the sum of three
  arrows: inertia, own best, swarm best.

| State | Name | The figure | Challenge |
| --- | --- | --- | --- |
| I | *scattered* | step 0 | Find the swarm's best |
| II | *the pulls* | the roundel's three arrows | Find the arrow that dominates |
| III | *flying* | pulling II → III: steps 0 → 60 | Watch the swarm circle and settle |
| IV | *settled* | step 60 | Check it found the deepest basin |
| V | *heavy* | turn buttons: inertia w = 0.95 | Find why it overshoots |
| VI | *herd* | social pull c₂ = 3 | Find where the herd settled too soon |

Honesty: **exact** (seeded).

---

## PL. XLVI · simulated-annealing

Title `ANNEALING.`

**Idea.** A walker on a double-well section, shaken by **temperature**: the heat is
drawn as stipple density over the plate (hot = dense, never a colour), and the
walker's trail as footprints. Cool slowly and it settles in the deep well; quench
and it is trapped in the shallow one.

- **Fig. 2 · The wells** (centre). The section; the trail; the stipple of heat.
- **Fig. 1 · The cooling schedule** (left). T against step, the current step marked.
- **Fig. 3 · Uphill odds** (roundel). exp(−Δ/T) for the current T as an engraved
  curve against Δ, with the barrier's Δ marked.

| State | Name | The figure | Challenge |
| --- | --- | --- | --- |
| I | *hot* | T = 5: the walker roams | Watch it cross the barrier |
| II | *cooling* | pulling I → II: steps 0 → 2,000, slow schedule | Watch the roaming narrow |
| III | *cold* | T ≈ 0: settled in the deep well | Check which well it chose |
| IV | *quenched* | burnished and re-cut: a fast schedule, trapped in the shallow well | Find why it could not climb out |
| V | *the odds* | the roundel at three temperatures | Read the odds of climbing the barrier |
| VI | *many runs* | twenty runs at each schedule: a tally of wells | Compare slow and fast cooling |

Honesty: **exact** (seeded).
