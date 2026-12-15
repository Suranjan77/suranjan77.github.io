/**
 * Context-aware spontaneous thoughts, micro-jokes, facts, and doodle glyphs
 * so Pip's autonomous behaviour fits whichever part of the site you're on.
 */

const GLYPHS: Record<string, readonly string[]> = {
  probability: ["P", "σ", "μ", "H", "KL"],
  "linear-algebra": ["·", "λ", "θ", "‖v‖", "Σ"],
  calculus: ["∇", "∂", "∫", "dx", "≈"],
  "classical-ml": ["ŷ", "k", "R²", "±"],
  "deep-learning": ["σ", "⊕", "⊗", "W"],
  diffusion: ["ε", "t", "∇p", "𝒩"],
  llms: ["Q", "K", "V", "T", "β"],
  optimisation: ["x*", "ΔE", "T", "★"],
  home: ["π", "≈", "∑", "ŷ"],
  default: ["π", "∑", "∫", "∇", "∞", "≈"],
};

const MUSINGS: Record<string, readonly string[]> = {
  probability: [
    "A Bayesian and a frequentist walk into a margin… I already had a prior on who’d trip first.",
    "Fun thought: a Cauchy average never actually settles down, no matter how many draws you take.",
    "Even a tiny false-positive rate adds up fast when a condition is rare.",
    "Entropy is just average surprise—which makes me very high-entropy when tilted.",
  ],
  "linear-algebra": [
    "Doubling one nonzero vector doubles the dot product. The angle stays put.",
    "An eigenvector can come back pointing the other way along the same line.",
    "Why was the matrix so calm under pressure? A very steady determinant.",
    "Every matrix just moves the unit arrows and drags the rest of space along for the ride.",
  ],
  calculus: [
    "Why did gradient descent leave the local minimum? Nowhere left to go.",
    "Zoom in close enough on a smooth curve and it pretends to be a straight line.",
    "The gradient points steepest uphill. My feet usually prefer the opposite direction.",
    "A Taylor curve is just a local promise that fades the further you walk.",
  ],
  "classical-ml": [
    "An overfitted polynomial only tells jokes that worked on the training crowd.",
    "Too simple misses the shape; too wiggly memorises the noise.",
    "Sometimes the widest margin is the calmest place to stand.",
    "One tree can be opinionated; a forest of different trees tends to calm down.",
  ],
  "deep-learning": [
    "Enough ReLU hinges can bend a straight wire into almost any curve.",
    "Backprop is just passing credit—and blame—back through the graph.",
    "Residual joins are like keeping a photocopy of your draft before editing.",
    "A forget gate is handy. I still remember every time I slipped off a line.",
  ],
  diffusion: [
    "Turn up the static enough and every picture forgets where it started.",
    "Denoising is just following the score back towards the plausible.",
    "One blurred footprint can still belong to several different shoes.",
    "Guidance is just leaning a little harder towards the route you asked for.",
  ],
  llms: [
    "Why do transformers never lose their place? Multi-head attention.",
    "Raise the temperature and the rare tokens suddenly get brave.",
    "Two embeddings can look identical in 2D and live miles apart in full dimensions.",
    "Byte pair encoding is just a typesetter making stamps for favourite letter pairs.",
  ],
  optimisation: [
    "Sometimes you have to climb a small ridge to find a deeper valley.",
    "A bit of randomness keeps a search from settling on the very first ledge.",
    "Inertia helps you cross a flat spot—and occasionally overshoot the target.",
    "Simulated annealing is bolder when it’s warm and pickier as it cools.",
  ],
  home: [
    "Every line is just a guess until you measure the gap.",
    "Tilt the line too far and I’ll demonstrate gravity again.",
    "A smaller error would be nice. A handrail would be even nicer.",
  ],
  atlas: [
    "Forty-six experiments and not a single pop quiz.",
    "So many margins, so little ink.",
    "Pick any card—I’ll meet you in the margins.",
  ],
  about: [
    "Nothing tracked, nothing sent—just me and my spectacles.",
    "Handwritten notes, local memory if you want it, zero cookies.",
  ],
};

function bucket(path: string): string {
  const clean = path.replace(/\/$/, "") || "/";
  if (clean === "/") return "home";
  if (clean === "/atlas") return "atlas";
  if (clean === "/about") return "about";
  const parts = clean.split("/");
  if (parts[1] === "atlas" && parts[2] && parts[2] in MUSINGS) return parts[2];
  return "home";
}

export function pickGlyph(path: string): string {
  const list = GLYPHS[bucket(path)] ?? GLYPHS.default;
  return list[Math.floor(Math.random() * list.length)];
}

export function pickMusing(path: string): string {
  const key = bucket(path);
  // On probability pages, Pip occasionally flips an imaginary coin spontaneously.
  if (key === "probability" && Math.random() < 0.25) {
    const side = Math.random() < 0.5 ? "Heads" : "Tails";
    return `Just flipped a mental coin. ${side}—fair odds, questionable catch.`;
  }
  const list = MUSINGS[key] ?? MUSINGS.home;
  return list[Math.floor(Math.random() * list.length)];
}
