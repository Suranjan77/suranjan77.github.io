/**
 * Lessons drawn as copperplate plates: their pages use PlateLesson (a plate
 * layout, one codex below), not LessonHud. Server-safe, like hud.ts. Grow this
 * set as each lesson is drawn in the new style (docs/superpowers/plans/2026-12-10-lesson-compositions.md).
 */
const plateLessons: ReadonlySet<string> = new Set(["vectors-and-dot-product", "matrices-as-transformations", "norms-and-projections", "reverse-sampling", "eigenvectors", "svd-low-rank", "distributions-and-sampling", "bayes-rule", "lln-and-clt", "landscapes-and-local-search", "gradients", "genetic-algorithm", "forward-noising", "tokenisation-bpe", "self-attention", "universal-approximation", "derivatives", "regression", "entropy-cross-entropy-kl", "maximum-likelihood", "particle-swarm", "simulated-annealing"]);

export const isPlateLesson = (slug: string): boolean => plateLessons.has(slug);
