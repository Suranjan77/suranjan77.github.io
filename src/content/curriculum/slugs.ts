/**
 * Every track id and lesson slug, as literal unions, so a typo in a
 * prerequisite fails type-checking instead of shipping a broken link.
 */
export const trackIds = [
  "data-structures",
  "search-algorithms",
  "parallel-computing",
  "software-systems",
  "probability",
  "linear-algebra",
  "calculus",
  "classical-ml",
  "deep-learning",
  "diffusion",
  "llms",
  "optimisation",
] as const;

export type TrackId = (typeof trackIds)[number];

export const lessonSlugs = [
  // Data structures and algorithms
  "arrays",
  "linked-lists",
  "search-trees",
  "hash-tables",
  "counting-work",
  "graphs",
  "sorting",
  // High-performance computing
  "workers",
  "pixels",
  "pixel-threads",
  "shared-memory",
  "messages",
  // Software engineering
  "rollouts",
  "deadlines",
  // Probability
  "distributions-and-sampling",
  "bayes-rule",
  "lln-and-clt",
  "entropy-cross-entropy-kl",
  "maximum-likelihood",
  // Linear algebra
  "vectors-and-dot-product",
  "norms-and-projections",
  "matrices-as-transformations",
  "eigenvectors",
  "svd-low-rank",
  // Calculus for AI
  "derivatives",
  "gradients",
  "chain-rule-computational-graphs",
  "jacobians",
  "taylor-and-curvature",
  "gradient-descent-optimisers",
  // Classical machine learning
  "regression",
  "bias-variance-overfitting",
  "k-nearest-neighbours",
  "support-vector-machines",
  "decision-trees",
  "random-forests",
  "k-means",
  // Deep learning
  "universal-approximation",
  "backpropagation",
  "convolutions",
  "rnn-lstm",
  "residuals-and-normalisation",
  "autoencoders-vae",
  "gans",
  // Diffusion models
  "forward-noising",
  "score-and-denoising",
  "reverse-sampling",
  "guidance",
  "training-objective",
  // Large language models
  "tokenisation-bpe",
  "embeddings",
  "self-attention",
  "multi-head-positional",
  "transformer-block",
  "next-token-training",
  "sampling-and-decoding",
  "rlhf",
  // Optimisation and search
  "landscapes-and-local-search",
  "genetic-algorithm",
  "particle-swarm",
  "simulated-annealing",
] as const;

export type LessonSlug = (typeof lessonSlugs)[number];

export function isTrackId(value: string): value is TrackId {
  return (trackIds as readonly string[]).includes(value);
}

export function isLessonSlug(value: string): value is LessonSlug {
  return (lessonSlugs as readonly string[]).includes(value);
}
