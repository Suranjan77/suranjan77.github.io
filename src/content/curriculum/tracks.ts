import type { TrackId } from "./slugs";
import type { Track } from "./types";

export const tracks: readonly Track[] = [
  {
    id: "data-structures",
    order: 1,
    title: "Data structures",
    tagline: "Where a program keeps things",
    intro: "A watch needs quick access to a reading. An undo history needs easy changes. The way a program organises data decides how much work it takes to use it.",
  },
  {
    id: "search-algorithms",
    order: 2,
    title: "Searching and sorting",
    tagline: "Finding things and putting them in order",
    intro: "Checking for a duplicate and finding a bus route are both searches, and sorting makes many searches quicker. What must the program look at, and what can it safely skip?",
  },
  {
    id: "parallel-computing",
    order: 11,
    title: "Parallel computing",
    tagline: "Many workers on one job",
    intro: "Splitting a job can make it faster. How much faster depends on how the workers share the load, reach memory and talk to each other.",
  },
  {
    id: "software-systems",
    order: 12,
    title: "Software systems",
    tagline: "Keeping programs working while they change",
    intro: "A small change can affect a whole shop, and a waiting job can hold up another. See how software behaves when its parts depend on one another.",
  },
  {
    id: "probability",
    order: 4,
    title: "Probability",
    tagline: "The language of uncertainty",
    intro:
      "Probability describes how likely different outcomes are. See how evidence changes an estimate, why sample averages vary and how a computer makes a random choice.",
    glyph: "bell",
  },
  {
    id: "linear-algebra",
    order: 5,
    title: "Linear algebra",
    tagline: "Space, direction and transformation",
    intro:
      "Computers represent things like images and words with lists of numbers. Treat those lists as arrows to see how a program compares, moves or compresses them.",
    glyph: "basis",
  },
  {
    id: "calculus",
    order: 6,
    title: "Calculus for AI",
    tagline: "How a change ripples through a function",
    intro:
      "A tiny change to one input can change a prediction. Calculus measures the effect and helps a program choose which way to adjust its numbers to reduce error.",
    glyph: "tangent",
  },
  {
    id: "classical-ml",
    order: 7,
    title: "Classical machine learning",
    tagline: "Models you can read",
    intro:
      "A program can predict a value from a line, take a vote among similar examples or ask a sequence of questions. See which observations actually decide the result.",
    glyph: "margin",
  },
  {
    id: "deep-learning",
    order: 8,
    title: "Deep learning",
    tagline: "Learned features, layer by layer",
    intro:
      "A neural network combines simple calculations in layers. Trace how a pattern in an image or an earlier word in a sentence can change the final answer.",
    glyph: "layers",
  },
  {
    id: "diffusion",
    order: 9,
    title: "Diffusion models",
    tagline: "From noise to data, one small step at a time",
    intro:
      "A diffusion model learns from examples with noise added. Follow a pixel as the image gets harder to recognise, then see how the model can build a new image from noise.",
    glyph: "noise",
  },
  {
    id: "llms",
    order: 10,
    title: "Large language models",
    tagline: "Predicting the next token, at scale",
    intro:
      "Language models split text into pieces and estimate which piece might come next. See how earlier words change the choices and why the same opening can produce different endings.",
    glyph: "tokens",
  },
  {
    id: "optimisation",
    order: 3,
    title: "Optimisation and search",
    tagline: "Finding good answers without a gradient",
    intro:
      "When there are too many possible answers to try them all, a program needs a search strategy. Compare ways to find a lower cost and escape a local dead end.",
    glyph: "swarm",
  },
];

const byId = new Map(tracks.map((track) => [track.id, track]));

export function getTrack(id: TrackId): Track {
  const track = byId.get(id);
  if (!track) throw new Error(`Unknown track: ${id}`);
  return track;
}
