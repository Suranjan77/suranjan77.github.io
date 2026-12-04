import type { Lesson } from "../types";

export const optimisationLessons: readonly Lesson[] = [
  {
    slug: "landscapes-and-local-search",
    track: "optimisation",
    order: 1,
    title: "Landscapes and local search",
    question: "How do you search when you cannot see the slope?",
    summary:
      "Random search samples blindly; hill climbing keeps any step that improves. On a bumpy landscape hill climbers get stuck in local optima, and restarts are the simplest cure.",
    interaction: "Race random search against hill climbing on rugged landscapes and add restarts.",
    technique: "canvas",
    prerequisites: ["gradients"],
    status: "planned",
    phase: 4,
    inAI:
      "Hyperparameter search, neural architecture search and prompt optimisation often work without gradients.",
    minutes: 6,
    tags: ["search", "hill climbing", "local optimum", "random search", "landscape"],
  },
  {
    slug: "genetic-algorithm",
    track: "optimisation",
    order: 2,
    title: "Genetic algorithms",
    question: "Can selection and mutation find good solutions?",
    summary:
      "A population of candidates competes; the fitter ones are selected, crossed over and mutated. Too little mutation and the population stalls; too much and it forgets what it found.",
    interaction: "Tune selection pressure, crossover and mutation and watch fitness and diversity across generations.",
    technique: "canvas",
    prerequisites: ["landscapes-and-local-search"],
    status: "planned",
    phase: 4,
    inAI:
      "Evolution strategies train policies in parallel; evolutionary search has been used to discover architectures and to evolve prompts and programs.",
    minutes: 7,
    tags: ["genetic algorithm", "selection", "crossover", "mutation", "population"],
  },
  {
    slug: "particle-swarm",
    track: "optimisation",
    order: 3,
    title: "Particle swarm optimisation",
    question: "How does a flock find the lowest valley?",
    summary:
      "Each particle remembers its own best position and hears the swarm's best. Inertia keeps it moving; the two pulls bend its path. The balance decides whether the swarm explores or collapses too early.",
    interaction: "Adjust inertia and the personal and social pulls and watch trails converge, or converge too soon.",
    technique: "canvas",
    prerequisites: ["landscapes-and-local-search"],
    status: "planned",
    phase: 4,
    inAI:
      "Swarm and population methods tune hyperparameters and controllers where gradients are unavailable or unreliable.",
    minutes: 7,
    tags: ["particle swarm", "swarm intelligence", "inertia", "exploration", "exploitation"],
  },
  {
    slug: "simulated-annealing",
    track: "optimisation",
    order: 4,
    title: "Simulated annealing",
    question: "Why accept a step that makes things worse?",
    summary:
      "Annealing sometimes accepts uphill moves, with a probability that shrinks as the temperature cools. Early on it explores; later it settles.",
    interaction: "Cool the temperature on a schedule and watch the acceptance probability and the path.",
    technique: "canvas",
    prerequisites: ["landscapes-and-local-search"],
    status: "planned",
    phase: 6,
    inAI:
      "The temperature in annealing is the same idea as sampling temperature in language models and noise schedules in diffusion.",
    minutes: 6,
    tags: ["simulated annealing", "temperature", "acceptance probability", "metropolis"],
  },
];
