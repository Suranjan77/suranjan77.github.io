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
    interaction: "Compare blind random search against multi-restart hill climbing on a rugged multi-well landscape.",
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
      { title: "One climber gets trapped", prompt: "Set Restarts to 1.", observe: "A single greedy climber descends into the nearest local basin and cannot climb out." },
      { title: "Restarts find the global pit", prompt: "Raise Restarts to 8.", observe: "Multiple lantern expeditions cover separate basins until one lands inside the dashed global minimum." },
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
    interaction: "Evolve a 32-star constellation across generations and dial mutation to balance convergence and diversity.",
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
      { title: "Selection pulls toward deep basins", prompt: "Press Evolve with σ = 0.25.", observe: "Elite amber stars splice coordinates and pull the constellation into the deepest valley." },
      { title: "Too little vs too much mutation", prompt: "Try σ = 0.02 then σ = 0.85.", observe: "Tiny σ collapses diversity early; huge σ scatters the population across the whole plane." },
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
    interaction: "Launch a 24-comet flock and tune inertia w and social pull c₂ as particles orbit personal and global bests.",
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
      { title: "Flock convergence", prompt: "Press Fly with w = 0.72, c₂ = 1.4.", observe: "Comets sweep across basins and funnel into the white global beacon." },
      { title: "Premature collapse", prompt: "Lower inertia w to 0.2 and raise c₂ to 2.8.", observe: "The flock snaps instantly onto the first local basin it sees without exploring further." },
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
    interaction: "Cool the thermal bath from T₀ down to 0 and watch the walker vault out of the shallow local trap into the deep global well.",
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
      { title: "Frozen in the shallow trap", prompt: "Set Initial T₀ = 0.1 and press Anneal.", observe: "Uphill moves are almost never accepted, so the walker stays stuck in the shallow left well." },
      { title: "Vaulting the barrier", prompt: "Raise Initial T₀ to 1.6 and press Anneal.", observe: "While hot, uphill Metropolis jumps carry the walker over the ridge; as T cools, the Boltzmann glow settles into the deep right well." },
    ],
    assumptions: ["1D double-well energy potential with exponential cooling T_k = T₀ · r^k."],
    references: [{ label: "Kirkpatrick, Gelatt & Vecchi, Optimization by Simulated Annealing (1983)", href: "https://doi.org/10.1126/science.220.4598.671" }],
  },
];
