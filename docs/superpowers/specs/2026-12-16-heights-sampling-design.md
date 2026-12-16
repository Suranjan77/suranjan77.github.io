# Distributions and sampling: the heights line (design)

Status: approved 2026-12-16. Page: `/atlas/probability/distributions-and-sampling`.

## Why

The owner found the current page unintuitive. The numbers are correct (see `docs/verification/distributions-and-sampling.md`), but the picture makes the reader do the work. The page has two competing mappings, an unlabelled probability axis, and a density scale that changes on every click. Sampling is never shown happening. The owner asked for a real-world example, and chose people's heights.

## The idea in one sentence

Line 1,000 adults up from shortest to tallest. Drawing a sample means picking a random place in the line and reading that person's height.

This is inverse-transform sampling with no notation. Your place in the line is the percentile u. The line itself is the inverse CDF F⁻¹. The person's height is x = F⁻¹(u).

## What the reader sees (desktop)

```
 ┌──────────────────────────────────────────────────────────────┐
 │  1,000 people, shortest → tallest   (silhouettes, scaled)    │
 │  ▁▁▂▂▃▃▃▄▄▄▄▄▄▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▆▆▆▆▆▆▆▆▆▆▆▆▆▇▇▇▇▇▇██          │
 │  0%        25%        50%        75%       100%  ← place     │
 │                   ▼ picked: 61st percentile                  │
 │                   │                                          │
 │  ─────────────────┼──────────── height (cm) ───────────────  │
 │  145   155   165  │170   175   185   195                     │
 │          ▄▆█▆▄  ▂▄█▇▅▂     ← pile of picked heights          │
 │      (smooth outline = the population's true shape)          │
 └──────────────────────────────────────────────────────────────┘
 [ Pick 1 ]  [ Pick 10 ]  [ Pick 500 ]   [ Split into quarters ]
 Group: (Everyone) (Women) (Men)
```

- **The line.** The silhouette heights are the true quantile function: person i has height F⁻¹((i − ½)/1000). The rising edge of their heads *is* the inverse CDF. The reader never needs to be told that.
- **Pick.** A marker lands on a random place in the line. That person is highlighted, a thread drops from them to their height on the axis below, and one block is added to the pile. For Pick 10 or 500 the draws animate briefly. With reduced motion they appear at once. The reading line says, for example: "Place 61% → 171.8 cm".
- **The pile.** A histogram of the picked heights, drawn as density, with the true population shape as an outline. **The vertical scale is fixed per group**, so a small pile looks lumpy rather than wrong. After 500 picks it hugs the outline.
- **Split into quarters.** Shade the line in four equal groups of 250 people, and the same four colours on the height axis. The middle quarters cover a few cm. The outer quarters cover much wider ranges. *Crowded means narrow* is something you see.
- **Group.** Women, men, or everyone. "Everyone" is an equal mix of the two. It is **not** two-humped: the means are 13.9 cm apart, under twice the spread, so the bells merge into one broad, slightly lopsided hump peaking at 165.3 cm. It is wider and lower than either group. This replaces the old two-interval law as the "shape is not always a textbook bell" case. (Corrected during planning; the draft said "slightly two-humped".)
- Drag the marker along the line to choose a place by hand. "Median person" is at 50%.

## Steps (optional, as now)

1. **Pick one person.** A random place gives a height.
2. **Pick 500.** The pile takes the population's shape.
3. **Small piles are noisy.** Reset and pick 10. The bars wobble, the outline does not.
4. **Split into quarters.** Equal numbers of people, unequal height ranges.
5. **Women only / men only / everyone.** The same line idea works for any shape.
6. **The median person.** Drag to 50%. Half the line is shorter.

Each step's numbers are worked out and proven in an updated verification doc before shipping.

## Numbers and source

- Source: Fryar CD et al., *Anthropometric Reference Data for Children and Adults: United States, August 2021–August 2023*, NCHS Vital and Health Statistics Series 3, No. 50, June 2025, Table 8 (standing height in cm, adults 20 and older): https://www.cdc.gov/nchs/data/series/sr_03/sr03-050.pdf
  - Men: n = 2,690, mean 175.1. Percentiles 5/10/15/25/50/75/85/90/95: 162.2, 165.2, 167.5, 170.0, 175.2, 180.1, 183.0, 184.8, 187.2.
  - Women: n = 3,307, mean 161.2. Percentiles: 149.6, 152.0, 153.9, 156.4, 161.2, 166.1, 168.6, 170.4, 172.5.
- Model: women N(161.2, 7.1²), men N(175.1, 7.6²). The mean is the published one. The SD is the least-squares fit to the nine published percentiles (7.06 and 7.58), rounded to 0.1. Every published percentile is within 0.41 cm of the model's. "Everyone" = ½·women + ½·men.
- Samples are seeded (existing `createRng`), so a shared link reproduces the pile.
- Each figure on the page (quartile cut points, quartile widths in cm, median, example picks) is re-derived in `docs/verification/distributions-and-sampling.md`, with an independent test, as for the current version.

## Approaches considered

1. **The heights line (chosen).** The sorted line makes the inverse CDF a physical object, and sampling becomes "pick a random place". The trade-off: it shows a continuous variable only.
2. **Next word in a sentence.** Ties directly to language models, but it is discrete. The steep/crowded intuition comes out as bar widths, which is weaker. Left for a later lesson (it belongs naturally with language models).
3. **Keep the abstract CDF/density chart and fix its labels and scale.** The cheapest option, but it doesn't address "not intuitive". Rejected.

## Goals, non-goals, anti-goals

- Goal: someone who has never seen "CDF" can explain why random picks pile up in the middle.
- Goal: every number shown is derived and tested.
- Non-goal: the empty-interval and jump edge case of the generalised inverse. It moves to the "Equations & assumptions" panel as text.
- Non-goal: phone layout (desktop first this version).
- Anti-goal: a legend that has to be read before the picture makes sense. Anti-goal: anything that makes noise look like model error.

## Constraints

- Stay in the existing `Explorer.tsx` + Notebook kit, as SVG. No new dependencies. Warm cream and graphite house style.
- Motion only on a learner action, with a reduced-motion equivalent.
- Plain lesson language in all reader-facing text.
- The URL keeps state (group, picks, marker), as `useExperiment` already does.

## Layout call (made during planning)

The pile sits to the **right** of the line, on its side, sharing the line's vertical height scale. This replaces the sketch's pile-below arrangement. The thread then runs straight across from a picked person's head to the same height in the pile, with no change of axis. Quarter colours become horizontal bands across both panels, so thin middle bands and thick outer bands line up with the pile directly.

## Left to the builder

The silhouette drawing (a simple rounded bar with a head is fine at 1,000 people, about 1 px each, so it renders as a skyline). Animation timing. The exact colours of the four quarters within the palette.

## Housekeeping in the same change

- Delete the unused hopper/ramp-board scene (`Scene.tsx`, `draw-*.ts`, `model.ts`, `checks.ts` and their tests). Nothing imports it.
- Rewrite the lesson entry in `src/content/curriculum/lessons/probability.ts` (question, steps, maths, assumptions, references with the CDC citation).
