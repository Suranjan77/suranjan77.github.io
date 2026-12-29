import { entries } from "./library";

function to(slug: string, why: string) {
  const target = entries.find(lesson => lesson.slug === slug);
  if (!target) throw new Error("Missing related lesson " + slug);
  return { target, why };
}

/** A close connection to the actual example takes precedence over the wider topic. */
export const followUp: Partial<Record<string, ReturnType<typeof to>>> = {
  "lln-and-clt": to("bias-variance-overfitting", "Each group of customers produced a different average. See how changing the examples used to train a model can also change its prediction."),
};

/** One specific reason to cross a topic boundary. */
export const related: Record<string, ReturnType<typeof to>> = {
  "data-structures": to("pixels", "An array tells a computer where a value lives. The order in which it reads neighbouring values can save trips to memory."),
  "search-algorithms": to("landscapes-and-local-search", "A route search can explore several branches. See what happens when a search can only move to a better neighbour."),
  "software-systems": to("shared-memory", "Two jobs can both see the last available seat. Trace the order of their updates to see how a double booking happens."),
  "parallel-computing": to("convolutions", "A thread editing one pixel may need the pixels around it. Follow a filter as it reads the same pattern of neighbours across an image."),
  probability: to("sampling-and-decoding", "A model gives each possible next word a probability. See how a random draw turns those chances into text."),
  "linear-algebra": to("embeddings", "A word can be represented by a vector. See which words become neighbours when you measure the distance between them."),
  calculus: to("backpropagation", "A network uses the chain rule to trace an error across many calculations and find the effect of each weight."),
  optimisation: to("graphs", "A short route between stops is one kind of optimum. Compare the routes two different searches find on the same map."),
  "classical-ml": to("search-trees", "A decision tree tests a feature at each fork. A search tree uses the same branching shape to find an exact value."),
  "deep-learning": to("pixel-threads", "A filter repeats the same operation at many positions. See how a graphics processor groups the workers that perform those operations."),
  llms: to("arrays", "Every token has a position in a sequence. See how numbered slots let a program read a value directly."),
  diffusion: to("distributions-and-sampling", "A diffusion model starts with random values. Trace how a computer draws a value from a chosen distribution."),
};
