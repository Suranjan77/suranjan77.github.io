/**
 * Lessons drawn as copperplate plates: their pages use PlateLesson (a plate
 * layout, one codex below), not LessonHud. Server-safe, like hud.ts. Grow this
 * set as each lesson becomes a plate (next-steps.md §3).
 */
const plateLessons: ReadonlySet<string> = new Set(["vectors-and-dot-product", "matrices-as-transformations", "norms-and-projections", "reverse-sampling", "eigenvectors", "svd-low-rank", "distributions-and-sampling", "bayes-rule", "lln-and-clt"]);

export const isPlateLesson = (slug: string): boolean => plateLessons.has(slug);
