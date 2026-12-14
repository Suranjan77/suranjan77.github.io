import type { Lesson } from "../types";

const tex = String.raw;

export const optimisationLessons: readonly Lesson[] = [
  {
    slug: "landscapes-and-local-search",
    track: "optimisation",
    order: 1,
    title: "Landscapes and local search",
    question: "How do you search when you cannot see the slope?",
    summary:
      "Random search samples blindly; hill climbing keeps any step that improves. On a bumpy landscape hill climbers get stuck in local optima, and restarts are the simplest cure.",
    interaction:
      "Send one to eight lantern expeditions across a fogbound relief survey under a shared 180-measure oil ledger, comparing the blind walk against the feeling walk.",
    technique: "webgl",
    prerequisites: ["gradients"],
    status: "live",
    phase: 4,
    inAI:
      "Hyperparameter search, neural architecture search and prompt optimisation often work without gradients.",
    minutes: 6,
    tags: ["search", "hill climbing", "local optimum", "random search", "landscape"],
    maths: [
      { label: "Greedy acceptance", tex: tex`x_{k+1} = \begin{cases} x' & \text{if } f(x') < f(x_k) \\ x_k & \text{otherwise} \end{cases}` },
    ],
    steps: [
      {
        title: "One climber gets trapped",
        prompt: "Send the single climber and follow its chalk.",
        observe:
          "Every accepted step lands lower, so the chalk track only deepens until the nearest shallow basin holds it; every way out is a refused uphill step, and the ledger spends the rest of the 180 oil measures circling its floor.",
        claim: "A single greedy hill climber accepts only downhill steps and gets trapped in the nearest local optimum.",
      },
      {
        title: "Restarts find the global pit",
        prompt: "Raise the expeditions lever to 8 and send them.",
        observe:
          "The 180 oil measures divide eight ways — shorter tracks from separate bivouacs — until one lantern crosses into the dashed ring at the deepest basin and the ledger records that expedition and measure.",
        claim: "Splitting a fixed evaluation budget across multiple random restarts lets at least one climber start inside the global basin.",
      },
      {
        title: "Blind search vs feeling walk",
        prompt: "Flip the mode lever to random search and send 8 expeditions.",
        observe:
          "Blind sampling scatters lanterns across the whole map without following slopes: it never gets trapped, but rarely descends cleanly to the bottom of a narrow valley.",
        claim: "Pure random search avoids traps by sampling uniformly, but wastes budget compared to local hill climbing inside a basin.",
      },
      {
        title: "Budget trade-off",
        prompt: "Return to hill climbing with 4 restarts and compare the oil spent per expedition.",
        observe:
          "Each restart shares the same 180-measure oil budget: too few restarts risk missing the deep valley, while too many leave each climber too little oil to reach the floor.",
        claim: "Under a fixed evaluation budget, restart count trades off coverage across basins against convergence depth within each basin.",
      },
    ],
    codex: [
      "A fogbound relief survey hides several shallow basins and one deep global pit marked by a dashed ring. One to eight lantern expeditions share a fixed budget of 180 oil measures; a lever switches between greedy hill climbing (the feeling walk) and uniform random search (the blind walk), while the right ledger logs every expedition's best elevation.",
      "Without gradients, a local searcher can only test a nearby candidate x' and accept it when f(x') < f(x). Because it refuses every uphill move, its final answer depends completely on which basin of attraction it starts in. Multi-start hill climbing fixes this by partitioning the same evaluation budget across independent starting points.",
      "Exact deterministic runs on a fixed 2D multi-modal test landscape with a strict 180-evaluation budget split evenly across restarts.",
    ],
    assumptions: ["Fixed budget of 180 function evaluations split evenly across restarts."],
    references: [{ label: "Russell & Norvig, Artificial Intelligence: A Modern Approach, ch. 4", href: "https://aima.cs.berkeley.edu/" }],
  },
  {
    slug: "genetic-algorithm",
    track: "optimisation",
    order: 2,
    title: "Genetic algorithms",
    question: "Can selection and mutation find good solutions?",
    summary:
      "A population of candidates competes; the fitter ones are selected, crossed over and mutated. Too little mutation and the population stalls; too much and it forgets what it found.",
    interaction:
      "Crank seasons on a breeding chart of thirty-two stars, weaving the four best lines on the pedigree loom and turning the scatter wheel while watching the diversity glass settle.",
    technique: "webgl",
    prerequisites: ["landscapes-and-local-search"],
    status: "live",
    phase: 4,
    inAI:
      "Evolution strategies train policies in parallel; evolutionary search has been used to discover architectures and to evolve prompts and programs.",
    minutes: 7,
    tags: ["genetic algorithm", "selection", "crossover", "mutation", "population"],
    maths: [
      { label: "Offspring update", tex: tex`x_{\text{child}} = \operatorname{crossover}(x_{p_1}, x_{p_2}) + \mathcal{N}(0, \sigma^2 I)` },
    ],
    steps: [
      {
        title: "Selection pulls toward deep basins",
        prompt: "Crank twelve seasons and follow the ringed four.",
        observe:
          "Each season only the top lines breed on the pedigree loom — one parent's easting woven with the other's northing — pulling the brightest stars into the deepest hollow while struck poor lines gather as ghosts in the margin.",
        claim: "Elitist selection and crossover concentrate the population into the deepest basin over twelve generations.",
      },
      {
        title: "Too little vs too much mutation",
        prompt: "Turn σ to 0.02 and run eight seasons; then turn σ to 0.85 and run eight.",
        observe:
          "At 0.02 hatchlings hang within a hair of their parents and the diversity glass runs nearly empty; at 0.85 the shake overwhelms the weave and scatters the flock across the whole chart, while 0.25 holds between the two.",
        claim: "Too little mutation collapses diversity prematurely; too much mutation destroys selection's progress and turns search into noise.",
      },
      {
        title: "Crossover recombines good coordinates",
        prompt: "Set σ back to 0.25 and step through seasons 1 to 6 while watching the pedigree loom.",
        observe:
          "Each offspring inherits one coordinate from each elite parent before mutation, allowing separate discoveries along x and y to combine in one generation.",
        claim: "Coordinate crossover combines strong traits from different parents faster than independent random walks.",
      },
      {
        title: "The exploration–exploitation balance",
        prompt: "Compare the diversity glass at season 12 under moderate mutation (σ ≈ 0.25).",
        observe:
          "At moderate σ, the elite cluster tightens around the optimum while the glass retains enough spread to keep probing the rim of the hollow.",
        claim: "Effective evolutionary search balances selection pressure (exploitation) against mutation scale σ (exploration).",
      },
    ],
    codex: [
      "Thirty-two candidate stars scatter across a multi-basin night chart. Each season, the top 25% breed on the pedigree loom — crossing one parent's easting with another's northing — and receive Gaussian mutation noise σ controlled by the scatter wheel. The diversity glass tracks population spread while struck candidates appear in the margin.",
      "A genetic algorithm replaces a single trajectory with a population that evolves by selection, crossover, and mutation: x_child = crossover(x_p1, x_p2) + N(0, σ²I). Selection discards weak regions, crossover recombines promising coordinates, and mutation supplies the variation needed to escape local hollows.",
      "Exact seeded 32-individual population with top-25% elitist selection, coordinate crossover, and isotropic Gaussian mutation.",
    ],
    assumptions: ["Top 25% elitist selection with coordinate crossover and isotropic Gaussian mutation."],
    references: [{ label: "Holland, Adaptation in Natural and Artificial Systems (1975)", href: "https://mitpress.mit.edu/9780262581110/" }],
  },
  {
    slug: "particle-swarm",
    track: "optimisation",
    order: 3,
    title: "Particle swarm optimisation",
    question: "How does a flock find the lowest valley?",
    summary:
      "Each particle remembers its own best position and hears the swarm's best. Inertia keeps it moving; the two pulls bend its path. The balance decides whether the swarm explores or collapses too early.",
    interaction:
      "Guide twenty-four birds across dusk fields of grain. Each bird plants a personal flag at its own richest find while the steeple lantern lights the whole flock's best find. Slide the momentum lever, wind the call horn, advance sixty flights, and watch the sweep ledger settle.",
    technique: "webgl",
    prerequisites: ["landscapes-and-local-search"],
    status: "live",
    phase: 4,
    inAI:
      "Swarm and population methods tune hyperparameters and controllers where gradients are unavailable or unreliable.",
    minutes: 7,
    tags: ["particle swarm", "swarm intelligence", "inertia", "exploration", "exploitation"],
    maths: [
      { label: "PSO velocity", tex: tex`v_i \leftarrow w v_i + c_1 r_1 (p_i - x_i) + c_2 r_2 (g - x_i)` },
    ],
    steps: [
      {
        title: "Flock convergence",
        prompt: "Fly sixty flights and follow the lantern and the tails.",
        observe:
          "With momentum at 0.72 and the call horn at 1.4, the birds sweep wide across the hedged fields at first. As the flock's best deepens, the horn funnels the sweep into the deepest hollow, the tails shorten, and every bird's flag gathers around the steeple lantern.",
        claim: "Balanced inertia (w = 0.72) and social pull (c₂ = 1.4) let the swarm explore broadly before converging on the global minimum.",
      },
      {
        title: "Premature collapse",
        prompt: "Drop the momentum lever to 0.2, wind the call horn to 2.8, and fly again.",
        observe:
          "With little momentum and a loud horn, each flight snaps toward whichever hollow the first sweep lit. The flags cluster on that shallow field, the sweep ledger flattens early, and the deepest hollow stays unfound.",
        claim: "Low inertia and excessive social pull cause premature collapse into the first shallow local optimum discovered.",
      },
      {
        title: "Overshooting with high inertia",
        prompt: "Raise momentum w above 1.0 with a modest horn and advance 40 flights.",
        observe:
          "When inertia exceeds 1, birds carry too much speed past the lantern, swinging wide in long tails instead of settling inside the valley.",
        claim: "Excessive inertia prevents velocity damping, causing particles to overshoot and orbit around good basins.",
      },
      {
        title: "Personal memory vs flock lantern",
        prompt: "Compare each bird's planted flag (pᵢ) with the steeple lantern (g) mid-flight.",
        observe:
          "Personal flags anchor birds to their own best discoveries while the steeple lantern shares the flock's best; balancing both lets scouts pull the swarm out of shallow basins.",
        claim: "PSO combines cognitive memory c₁(pᵢ − xᵢ) with social attraction c₂(g − xᵢ) to coordinate distributed search.",
      },
    ],
    codex: [
      "Twenty-four birds sweep across a multi-valley landscape. Each bird plants a flag at its own personal best pᵢ, while the steeple lantern marks the flock's global best g. The momentum lever sets inertia w, the call horn sets social pull c₂, and the flight track advances up to 60 synchronous updates.",
      "At every step, each particle updates velocity via vᵢ ← w·vᵢ + c₁r₁(pᵢ − xᵢ) + c₂r₂(g − xᵢ) and moves to xᵢ + vᵢ. Inertia keeps birds gliding across ridges, cognitive pull remembers personal finds, and social pull draws the flock together. Too much social pull with too little inertia collapses the swarm onto the first local basin; too much inertia keeps it overshooting.",
      "Exact 24-particle deterministic PSO trace with velocity magnitude clamped to 0.65 and fixed cognitive weight c₁ = 1.2.",
    ],
    assumptions: ["24 particles with clamped velocity magnitude 0.65 and fixed cognitive pull c₁ = 1.2."],
    references: [{ label: "Kennedy & Eberhart, Particle Swarm Optimization (1995)", href: "https://doi.org/10.1109/ICNN.1995.488968" }],
  },
  {
    slug: "simulated-annealing",
    track: "optimisation",
    order: 4,
    title: "Simulated annealing",
    question: "Why accept a step that makes things worse?",
    summary:
      "Annealing sometimes accepts uphill moves, with a probability that shrinks as the temperature cools. Early on it explores; later it settles.",
    interaction:
      "Work the smith's cooling bench. Set the furnace dial, strike the iron rail with the small hammer to propose one step at a time, or start the water drip wheel to cool the glowing billet along the double-well groove while the brass acceptance scale weighs every uphill climb.",
    technique: "webgl",
    prerequisites: ["landscapes-and-local-search"],
    status: "live",
    phase: 6,
    inAI:
      "The temperature in annealing is the same idea as sampling temperature in language models and noise schedules in diffusion.",
    minutes: 6,
    tags: ["simulated annealing", "temperature", "acceptance probability", "metropolis"],
    maths: [
      { label: "Metropolis acceptance", tex: tex`P(\text{accept}) = \min\!\left(1,\, \exp\!\left(-\frac{\Delta E}{T}\right)\right)` },
      { label: "Boltzmann equilibrium", tex: tex`p_T(x) \propto \exp\!\left(-\frac{E(x)}{T}\right)` },
    ],
    steps: [
      {
        title: "Frozen in the shallow trap",
        prompt: "Strike the hammer twenty times at heat 0.1 and watch the acceptance scale.",
        observe:
          "With the furnace dial at 0.1, the acceptance scale barely twitches on any uphill climb. Refused climbs pile up as chips in the tray, and the cold billet stays trapped in the shallow left hollow.",
        claim: "At low temperature T = 0.1, exp(−ΔE/T) is near zero, so uphill proposals are rejected and the search stays trapped locally.",
      },
      {
        title: "Vaulting the barrier",
        prompt: "Raise the furnace dial to 1.6, start the drip wheel, and let the schedule run to the end.",
        observe:
          "White-hot, the billet takes uphill climbs the scale allows — vaulting the ridge into the deep right hollow and back again. As the drip wheel dims the heat, allowed climbs narrow until the billet settles for good in the deep right hollow.",
        claim: "Starting hot lets Metropolis moves cross energy barriers, while gradual cooling locks the billet into the deeper global minimum.",
      },
      {
        title: "Too hot never settles",
        prompt: "Set the furnace to 1.6 and strike the hammer manually without cooling.",
        observe:
          "When temperature stays high, exp(−ΔE/T) remains large even for big uphill jumps, so the billet keeps bouncing back out of the deep valley.",
        claim: "Without cooling, high temperature explores freely but cannot concentrate probability mass in the global minimum.",
      },
      {
        title: "The Metropolis rule",
        prompt: "Watch the brass acceptance scale as ΔE and T change together.",
        observe:
          "Every downhill step (ΔE ≤ 0) is accepted with probability 1; uphill steps are accepted with probability exp(−ΔE/T), which depends only on the ratio of barrier height to temperature.",
        claim: "Metropolis acceptance P = min(1, exp(−ΔE/T)) smoothly interpolates between random exploration (high T) and greedy descent (T → 0).",
      },
    ],
    codex: [
      "A glowing iron billet rests on a double-well energy rail: a shallow trap on the left and a deeper global hollow on the right, separated by an energy ridge. The furnace dial sets starting temperature T₀, the hammer proposes single random moves, the water drip wheel runs exponential cooling, and the brass acceptance scale displays exp(−ΔE/T) while rejected moves collect as chips.",
      "Simulated annealing accepts every improving move (ΔE ≤ 0) and accepts worsening moves with Metropolis probability exp(−ΔE/T). At high temperature, the billet can climb over energy barriers; as T cools slowly, the Boltzmann equilibrium distribution p_T(x) ∝ exp(−E(x)/T) concentrates sharply in the lowest-energy valley.",
      "Exact seeded 1D double-well Metropolis chain of 120 steps with exponential cooling T_k = T₀ · r^k.",
    ],
    assumptions: ["1D double-well energy potential with exponential cooling T_k = T₀ · r^k."],
    references: [{ label: "Kirkpatrick, Gelatt & Vecchi, Optimization by Simulated Annealing (1983)", href: "https://doi.org/10.1126/science.220.4598.671" }],
  },
];
