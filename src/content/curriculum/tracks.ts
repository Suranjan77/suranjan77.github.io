import type { TrackId } from "./slugs";
import type { Track } from "./types";

export const tracks: readonly Track[] = [
  {
    id: "probability",
    order: 1,
    title: "Probability",
    tagline: "The language of uncertainty",
    intro:
      "Every model that predicts is a model of uncertainty. Distributions, Bayes' rule, the laws of large numbers and the information measures here are what classifiers, language models and diffusion models are made of.",
    glyph: "bell",
  },
  {
    id: "linear-algebra",
    order: 2,
    title: "Linear algebra",
    tagline: "Space, direction and transformation",
    intro:
      "Data, weights and embeddings are vectors; layers are matrices. Seeing a matrix as a transformation of space makes attention, low-rank adapters and the geometry of embeddings readable.",
    glyph: "basis",
  },
  {
    id: "calculus",
    order: 3,
    title: "Calculus for AI",
    tagline: "How a change ripples through a function",
    intro:
      "Training is calculus: a derivative says which way is downhill, the chain rule carries it back through a network, and curvature decides how big a step you can take.",
    glyph: "tangent",
  },
  {
    id: "classical-ml",
    order: 4,
    title: "Classical machine learning",
    tagline: "Models you can read",
    intro:
      "Regression, nearest neighbours, support vector machines, decision trees and random forests: compact models whose decisions you can draw, and the bias–variance trade-off that governs them all.",
    glyph: "margin",
  },
  {
    id: "deep-learning",
    order: 5,
    title: "Deep learning",
    tagline: "Learned features, layer by layer",
    intro:
      "From a sum of hinges to convolutions, recurrence, residual streams and latent spaces: the architectures that let networks learn their own features, and the gradient flow that trains them.",
    glyph: "layers",
  },
  {
    id: "diffusion",
    order: 6,
    title: "Diffusion models",
    tagline: "From noise to data, one small step at a time",
    intro:
      "Add noise until nothing is left, then learn to walk back. The score, the noise schedule and guidance turn Gaussian static into images, audio and molecules.",
    glyph: "noise",
  },
  {
    id: "llms",
    order: 7,
    title: "Large language models",
    tagline: "Predicting the next token, at scale",
    intro:
      "Tokens, embeddings, attention and the transformer block, trained to predict the next token and then sampled. Every piece is small; the scale is what is new.",
    glyph: "tokens",
  },
  {
    id: "optimisation",
    order: 8,
    title: "Optimisation and search",
    tagline: "Finding good answers without a gradient",
    intro:
      "When there is no gradient to follow, populations and randomness search instead: landscapes, genetic algorithms, particle swarms and annealing.",
    glyph: "swarm",
  },
];

const byId = new Map(tracks.map((track) => [track.id, track]));

export function getTrack(id: TrackId): Track {
  const track = byId.get(id);
  if (!track) throw new Error(`Unknown track: ${id}`);
  return track;
}
