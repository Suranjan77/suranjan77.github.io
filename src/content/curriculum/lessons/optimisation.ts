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
      },
      {
        title: "Restarts find the global pit",
        prompt: "Raise the expeditions lever to 8 and send them.",
        observe:
          "The 180 oil measures divide eight ways — shorter tracks from separate bivouacs — until one lantern crosses into the dashed ring at the deepest basin and the ledger records that expedition and measure.",
      },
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
      },
      {
        title: "Too little vs too much mutation",
        prompt: "Turn σ to 0.02 and run eight seasons; then turn σ to 0.85 and run eight.",
        observe:
          "At 0.02 hatchlings hang within a hair of their parents and the diversity glass runs nearly empty; at 0.85 the shake overwhelms the weave and scatters the flock across the whole chart, while 0.25 holds between the two.",
      },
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
      },
      {
        title: "Premature collapse",
        prompt: "Drop the momentum lever to 0.2, wind the call horn to 2.8, and fly again.",
        observe:
          "With little momentum and a loud horn, each flight snaps toward whichever hollow the first sweep lit. The flags cluster on that shallow field, the sweep ledger flattens early, and the deepest hollow stays unfound.",
      },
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
      },
      {
        title: "Vaulting the barrier",
        prompt: "Raise the furnace dial to 1.6, start the drip wheel, and let the schedule run to the end.",
        observe:
          "White-hot, the billet takes uphill climbs the scale allows — vaulting the ridge into the deep right hollow and back again. As the drip wheel dims the heat, allowed climbs narrow until the billet settles for good in the deep right hollow.",
      },
    ],
    assumptions: ["1D double-well energy potential with exponential cooling T_k = T₀ · r^k."],
    references: [{ label: "Kirkpatrick, Gelatt & Vecchi, Optimization by Simulated Annealing (1983)", href: "https://doi.org/10.1126/science.220.4598.671" }],
  },
];
