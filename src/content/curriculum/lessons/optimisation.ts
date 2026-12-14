import type { Lesson } from "../types";

const tex = String.raw;

export const optimisationLessons: readonly Lesson[] = [
  {
    slug: "landscapes-and-local-search",
    track: "optimisation",
    order: 1,
    title: "Landscapes and local search",
    question: "Can every permitted move climb uphill while a better location remains hidden?",
    summary: "Local search can stop after checking every permitted neighbour even when the objective table contains a better value.",
    interaction: "Probe a neighbour, move only to a measured improvement and compare a restart or wider probe range.",
    technique: "svg",
    prerequisites: ["gradients"],
    status: "live",
    phase: 4,
    inAI:
      "Hyperparameter search, neural architecture search and prompt optimisation often work without gradients.",
    minutes: 6,
    tags: ["search", "hill climbing", "local optimum", "random search", "landscape"],
    maths: [
      { label: "Greedy move", tex: tex`x'=\arg\min_{u\in N(x)}f(u),\qquad x\leftarrow x'\;\text{if }f(x')<f(x)` },
    ],
    steps: [
      { title: "Probe a neighbour", prompt: "Check both adjacent cells from C in the four-cell trap.", observe: "Both legal moves would raise the cost.", claim: "From C in [0, 4, 2, 3], the adjacent costs are 4 and 3." },
      { title: "At a local stop", prompt: "Reveal the full table without taking another action.", observe: "The hidden zero is visible but the evaluated cells and paid count stay fixed.", claim: "A diagnostic reveal preserves the cost-2 best and the three paid evaluations." },
      { title: "Restart in another basin", prompt: "Probe the grid from the initial cell, then choose a distant restart.", observe: "A restart can enter another basin and uncached starts count as evaluations.", claim: "Restarting at an unmeasured cell costs one evaluation and restarting at a measured cell reuses the cache." },
      { title: "A wider neighbourhood", prompt: "Check every allowed alternative in the five-cell trap.", observe: "Even allowing two-cell moves leaves the best hidden.", claim: "At the cost-2 cell in [0, 5, 4, 2, 3], every move of up to two cells has higher cost." },
    ],
    assumptions: [
      "The start costs one of at most 12 distinct objective evaluations. Probes reuse cached values.",
      "The default neighbourhood has four axis-aligned moves, clipped at the grid edges. Ties prefer earlier row-major order. The two-cell setting allows a longer axis-aligned probe.",
    ],
    codex: [
      "A local search sees only the cells it evaluates. After checking all legal neighbours the greedy step takes the best strictly lower cost, or stops.",
      "A diagnostic reveal changes what the reader sees. It leaves the search log unchanged. Compare restarts and neighbour rules by the number of distinct objective evaluations.",
    ],
    references: [{ label: "Russell & Norvig, Artificial Intelligence: A Modern Approach, ch. 4", href: "https://aima.cs.berkeley.edu/" }],
  },
  {
    slug: "genetic-algorithm",
    track: "optimisation",
    order: 2,
    title: "Genetic algorithms",
    question: "Where did each bit come from, and which operation can introduce a bit both parents lack?",
    summary: "Selection chooses parents, crossover copies their bits and mutation introduces variation.",
    interaction: "Slide the crossover cut through the two masks. Flip a bit and evaluate the new offspring separately.",
    technique: "svg",
    prerequisites: ["landscapes-and-local-search"],
    status: "live",
    phase: 4,
    inAI:
      "Evolution strategies train policies in parallel; evolutionary search has been used to discover architectures and to evolve prompts and programs.",
    minutes: 7,
    tags: ["genetic algorithm", "selection", "crossover", "mutation", "population"],
    maths: [
      { label: "Fitness", tex: tex`F(b)=\sum_{j=1}^8\mathbf1\{b_j=t_j\}-0.15\sum_{j=1}^8 b_j` },
      { label: "Offspring", tex: tex`c_j=b_j^{(1)}\; (j\le k),\qquad c_j=b_j^{(2)}\; (j>k)` },
      { label: "Mutation", tex: tex`c'_j=c_j\oplus\mathbf1\{u_j<p_{\rm mut}\}` },
    ],
    steps: [
      { title: "Trace inheritance", prompt: "Slide the cut through the two aligned parents.", observe: "The inherited child gets the prefix from one parent and the suffix from the other.", claim: "Cutting 11000000 and 00110000 after bit two inherits 11110000." },
      { title: "Introduce a missing bit", prompt: "Compare the inherited and mutated values at bit 5.", observe: "Both parents have zero there. Only the flip introduces a one.", claim: "Flipping bit five adds one match and costs 0.15, for a fitness gain of 0.85." },
      { title: "Inspect replacement", prompt: "Inspect the population after the manual child replaces the weakest member.", observe: "Its score and the elite policy play different roles in the replacement.", claim: "The manual trial leaves the best-ranked incumbent protected while replacing the weakest." },
      { title: "Replay a seeded generation", prompt: "Rewind and advance to inspect the same automatic birth.", observe: "The seed, tournament, cut, draw for each bit and survival decision reproduce the same offspring.", claim: "Rewinding and advancing with the same seed and settings regenerates the same tournament and bit draws." },
    ],
    assumptions: [
      "The fixture has eight eight-bit masks. Fitness counts matches to 11111000 and subtracts 0.15 per selected bit.",
      "Seeded runs use three-candidate tournaments, a single cut, independent bit mutations and an optional unchanged elite.",
    ],
    codex: [
      "Single-cut crossover makes the source of each inherited bit visible. If both parents have the same bit at one position, changing the cut cannot introduce the alternative there.",
      "In the automatic run, a draw below the mutation probability flips the bit. Elitism preserves one previous candidate by replacing the weakest new child.",
    ],
    references: [{ label: "Holland, Adaptation in Natural and Artificial Systems (1975)", href: "https://mitpress.mit.edu/9780262581110/" }],
  },
  {
    slug: "particle-swarm",
    track: "optimisation",
    order: 3,
    title: "Particle swarm optimisation",
    question: "Can these three contributions carry a particle past its shared target?",
    summary: "See inertia, the personal-best pull and the shared-best pull in one frozen velocity update.",
    interaction: "Mute one vector while the random draws stay fixed, then advance the whole swarm.",
    technique: "svg",
    prerequisites: ["landscapes-and-local-search"],
    status: "live",
    phase: 4,
    inAI:
      "Swarm and population methods tune hyperparameters and controllers where gradients are unavailable or unreliable.",
    minutes: 7,
    tags: ["particle swarm", "swarm intelligence", "inertia", "exploration", "exploitation"],
    maths: [
      { label: "Velocity sum", tex: tex`\mathbf v'=\omega\mathbf v+c_1\mathbf r_1\odot(\mathbf p-\mathbf x)+c_2\mathbf r_2\odot(\mathbf g-\mathbf x)` },
      { label: "Proposed position", tex: tex`\mathbf x'=\mathbf x+\mathbf v'` },
    ],
    steps: [
      { title: "One frozen update", prompt: "Select a particle and compare its three terms.", observe: "The arrows add before the position changes.", claim: "A particle with its personal best equal to its current position has a zero personal term." },
      { title: "Inertia overshoot", prompt: "Mute inertia in the first horizontal snapshot.", observe: "The two unchanged pulls land at 1. With inertia the proposal lands at 3.", claim: "Holding both pulls at 0.5 and removing a velocity of 2 moves the proposal from 3 to 1." },
      { title: "Attraction overshoot", prompt: "Inspect both attraction terms with inertia off.", observe: "Two pulls of 0.8 move the particle 1.6 units toward a target one unit away.", claim: "Two positive pulls of 0.8 each overshoot the target at 1 by 0.6." },
      { title: "A bounded move", prompt: "Inspect the proposed and accepted tips at the boundary.", observe: "A crossed coordinate is clamped and outward velocity is zeroed.", claim: "Crossing the upper x bound clamps x to 3 and zeroes the carried x velocity." },
    ],
    assumptions: [
      "The seeded swarm has four particles with unit inertia and attraction multipliers, except where a contribution is muted.",
      "The initial horizontal demonstrations use fixed horizontal draws. Bests update together after all four positions are evaluated.",
      "Positions stay within [−3, 3] on each axis.",
    ],
    codex: [
      "A particle adds its previous velocity and two randomly weighted pulls before moving. The personal and shared bests used in the sum belong to the same frozen generation.",
      "The unclipped proposal and the accepted position can differ. Boundary clamping also changes the velocity carried into the next update.",
    ],
    references: [{ label: "Kennedy & Eberhart, Particle Swarm Optimization (1995)", href: "https://doi.org/10.1109/ICNN.1995.488968" }],
  },
  {
    slug: "simulated-annealing",
    track: "optimisation",
    order: 4,
    title: "Simulated annealing",
    question: "When does a fixed random draw let the search accept a higher cost?",
    summary: "Temperature changes the chance of accepting a cost increase, which allows some paths to leave a local trap.",
    interaction: "Warm a fixed proposal above its acceptance crossing. Then compare cooling schedules using identical offsets and draws.",
    technique: "svg",
    prerequisites: ["landscapes-and-local-search"],
    status: "live",
    phase: 6,
    inAI:
      "The temperature in annealing is the same idea as sampling temperature in language models and noise schedules in diffusion.",
    minutes: 6,
    tags: ["simulated annealing", "temperature", "acceptance probability", "metropolis"],
    maths: [
      { label: "Metropolis acceptance", tex: tex`a(\Delta E,T)=\min(1,e^{-\Delta E/T}),\qquad T>0` },
      { label: "Cooling", tex: tex`T_k=T_0 r^k` },
      { label: "Uphill decision", tex: tex`\mathrm{accept}\iff u<a(\Delta E,T),\qquad \Delta E>0` },
    ],
    steps: [
      { title: "Cold proposal", prompt: "Compare the draw 0.4 with the interval for a rise of 2 at T = 2.", observe: "The probability of about 0.368 is too small to accept.", claim: "For a rise of 2 at temperature 2, exp(−1) is below 0.4." },
      { title: "Warm proposal", prompt: "Commit the warmer fixed proposal and inspect the cost markers.", observe: "The current cost increases and the best cost stays at zero.", claim: "Committing an accepted rise of 2 changes the current cost to 2 and preserves the best cost of 0." },
      { title: "A smaller increase", prompt: "Change the rise to 1 at the same temperature T = 2.", observe: "The probability rises to about 0.607 and the draw accepts.", claim: "For a rise of 1 at temperature 2, exp(−0.5) exceeds 0.4." },
      { title: "A fork between schedules", prompt: "Step through the paired schedules and inspect the first divergent proposal.", observe: "The same random draw and offset can lead to different states after the temperatures differ.", claim: "At any paired proposal index, the two schedules use identical draws and offsets." },
    ],
    assumptions: [
      "The objective is a fixed one-dimensional cost table. Left and right proposals are symmetric and out-of-range proposals are self-loops.",
      "A positive cost increase at zero temperature is rejected. Uphill acceptance uses strict inequality. Paired schedules cool geometrically over 30 illustrative proposals.",
    ],
    codex: [
      "For a fixed proposal and draw, warming increases the acceptance probability for an uphill move. A committed uphill move raises the current cost and leaves the best observed cost behind.",
      "After two paths diverge, pair later proposals by their offset and draw index. The same offset can lead to different cost changes from different starting locations.",
    ],
    references: [{ label: "Kirkpatrick, Gelatt & Vecchi, Optimization by Simulated Annealing (1983)", href: "https://doi.org/10.1126/science.220.4598.671" }],
  },
];
