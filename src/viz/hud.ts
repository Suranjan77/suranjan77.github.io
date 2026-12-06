/**
 * Lessons drawn by the field: their pages use LessonHud, and their scenes
 * render with HudSceneLayout. Server-safe (no "use client"), so the lesson
 * page can choose its layout at build time.
 */
const hudLessons: ReadonlySet<string> = new Set([
  // Linear algebra
  "vectors-and-dot-product",
  "norms-and-projections",
  "matrices-as-transformations",
  "eigenvectors",
  "svd-low-rank",
  // Calculus
  "derivatives",
  "gradients",
  "chain-rule-computational-graphs",
  "jacobians",
  "taylor-and-curvature",
  "gradient-descent-optimisers",
  // Probability
  "distributions-and-sampling",
  "bayes-rule",
  "lln-and-clt",
  "entropy-cross-entropy-kl",
  "maximum-likelihood",
  // Classical ML
  "regression",
  "bias-variance-overfitting",
  "k-nearest-neighbours",
  "support-vector-machines",
  "decision-trees",
  "random-forests",
  // Deep learning
  "universal-approximation",
  "backpropagation",
  "convolutions",
  "rnn-lstm",
  "residuals-and-normalisation",
  "autoencoders-vae",
  "gans",
  // Diffusion
  "forward-noising",
  "score-and-denoising",
  "reverse-sampling",
  "guidance",
  "training-objective",
  // LLMs
  "tokenisation-bpe",
  "embeddings",
  "self-attention",
  "multi-head-positional",
  "transformer-block",
  "next-token-training",
  "sampling-and-decoding",
  "rlhf",
  // Optimisation
  "landscapes-and-local-search",
  "genetic-algorithm",
  "particle-swarm",
  "simulated-annealing",
]);

export const isHudLesson = (slug: string): boolean => hudLessons.has(slug);
