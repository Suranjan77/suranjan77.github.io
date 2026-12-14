/** Historical framed scenes retained for their model and rendering tests.
 * All live pages now load their standalone explorer through the registry. */
const plateLessons: ReadonlySet<string> = new Set(["vectors-and-dot-product", "matrices-as-transformations", "norms-and-projections", "reverse-sampling", "eigenvectors", "svd-low-rank", "distributions-and-sampling", "bayes-rule", "lln-and-clt", "landscapes-and-local-search", "gradients", "genetic-algorithm", "forward-noising", "tokenisation-bpe", "self-attention", "universal-approximation", "derivatives", "regression", "entropy-cross-entropy-kl", "maximum-likelihood", "particle-swarm", "simulated-annealing"]);

export const isPlateLesson = (slug: string): boolean => plateLessons.has(slug);
