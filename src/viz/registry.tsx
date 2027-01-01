"use client";

/**
 * Lesson slug → scene, split per static route with SSR enabled so each exported
 * HTML page includes its pre-rendered SVG and loads only its own explorer chunk.
 * Add a lesson's line here when it goes live (the curriculum test checks).
 */
import dynamic from "next/dynamic";
import { lazy, type ComponentType } from "react";

const scenes: Record<string, ComponentType> = {
  "arrays": dynamic(() => import("@/features/bench/TopicTwo")),
  "counting-work": dynamic(() => import("@/features/bench/TopicOne")),
  "shared-memory": dynamic(() => import("@/features/bench/ThreadSession")),
  "linked-lists": dynamic(() => import("./data-structures/linked-lists/Explorer")),
  "search-trees": dynamic(() => import("./data-structures/search-trees/Explorer")),
  "hash-tables": dynamic(() => import("./data-structures/hash-tables/Explorer")),
  "graphs": dynamic(() => import("./search-algorithms/graphs/Explorer")),
  "sorting": dynamic(() => import("./search-algorithms/sorting/Explorer")),
  "workers": dynamic(() => import("./parallel-computing/workers/Explorer")),
  "pixels": dynamic(() => import("./parallel-computing/pixels/Explorer")),
  "pixel-threads": dynamic(() => import("./parallel-computing/pixel-threads/Explorer")),
  "messages": dynamic(() => import("./parallel-computing/messages/Explorer")),
  "rollouts": dynamic(() => import("./software-systems/rollouts/Explorer")),
  "deadlines": dynamic(() => import("./software-systems/deadlines/Explorer")),
  "distributions-and-sampling": dynamic(() => import("./probability/distributions-and-sampling/Explorer")),
  "bayes-rule": dynamic(() => import("./probability/bayes-rule/Explorer")),
  "lln-and-clt": dynamic(() => import("./probability/lln-and-clt/Explorer")),
  "entropy-cross-entropy-kl": dynamic(() => import("./probability/entropy-cross-entropy-kl/Explorer")),
  "maximum-likelihood": dynamic(() => import("./probability/maximum-likelihood/Explorer")),
  "vectors-and-dot-product": dynamic(() => import("./linear-algebra/vectors-and-dot-product/Explorer")),
  "norms-and-projections": dynamic(() => import("./linear-algebra/norms-and-projections/Explorer")),
  "matrices-as-transformations": dynamic(() => import("./linear-algebra/matrices-as-transformations/Explorer")),
  "eigenvectors": dynamic(() => import("./linear-algebra/eigenvectors/Explorer")),
  "svd-low-rank": dynamic(() => import("./linear-algebra/svd-low-rank/Explorer")),
  "derivatives": dynamic(() => import("./calculus/derivatives/Explorer")),
  "gradients": dynamic(() => import("./calculus/gradients/Explorer")),
  "chain-rule-computational-graphs": dynamic(() => import("./calculus/chain-rule-computational-graphs/Explorer")),
  "jacobians": dynamic(() => import("./calculus/jacobians/Explorer")),
  "taylor-and-curvature": dynamic(() => import("./calculus/taylor-and-curvature/Explorer")),
  "gradient-descent-optimisers": dynamic(() => import("./calculus/gradient-descent-optimisers/Explorer")),
  "regression": dynamic(() => import("./classical-ml/regression/Explorer")),
  "bias-variance-overfitting": dynamic(() => import("./classical-ml/bias-variance-overfitting/Explorer")),
  "k-nearest-neighbours": dynamic(() => import("./classical-ml/k-nearest-neighbours/Explorer")),
  "support-vector-machines": dynamic(() => import("./classical-ml/support-vector-machines/Explorer")),
  "decision-trees": dynamic(() => import("./classical-ml/decision-trees/Explorer")),
  "random-forests": dynamic(() => import("./classical-ml/random-forests/Explorer")),
  "k-means": dynamic(() => import("./classical-ml/k-means/Explorer")),
  "universal-approximation": dynamic(() => import("./deep-learning/universal-approximation/Explorer")),
  "backpropagation": dynamic(() => import("./deep-learning/backpropagation/Explorer")),
  "convolutions": dynamic(() => import("./deep-learning/convolutions/Explorer")),
  "rnn-lstm": dynamic(() => import("./deep-learning/rnn-lstm/Explorer")),
  "residuals-and-normalisation": dynamic(() => import("./deep-learning/residuals-and-normalisation/Explorer")),
  "autoencoders-vae": dynamic(() => import("./deep-learning/autoencoders-vae/Explorer")),
  "gans": dynamic(() => import("./deep-learning/gans/Explorer")),
  "forward-noising": dynamic(() => import("./diffusion/forward-noising/Explorer")),
  "score-and-denoising": dynamic(() => import("./diffusion/score-and-denoising/Explorer")),
  "reverse-sampling": dynamic(() => import("./diffusion/reverse-sampling/Explorer")),
  "guidance": dynamic(() => import("./diffusion/guidance/Explorer")),
  "training-objective": dynamic(() => import("./diffusion/training-objective/Explorer")),
  "tokenisation-bpe": dynamic(() => import("./llms/tokenisation-bpe/Explorer")),
  "embeddings": dynamic(() => import("./llms/embeddings/Explorer")),
  // Preserve server rendering without preloading the nested Tidefall import in Notebook.
  "self-attention": lazy(() => import("./llms/self-attention/Explorer")),
  "multi-head-positional": dynamic(() => import("./llms/multi-head-positional/Explorer")),
  "transformer-block": dynamic(() => import("./llms/transformer-block/Explorer")),
  "next-token-training": dynamic(() => import("./llms/next-token-training/Explorer")),
  "sampling-and-decoding": dynamic(() => import("./llms/sampling-and-decoding/Explorer")),
  "rlhf": dynamic(() => import("./llms/rlhf/Explorer")),
  "landscapes-and-local-search": dynamic(() => import("./optimisation/landscapes-and-local-search/Explorer")),
  "genetic-algorithm": dynamic(() => import("./optimisation/genetic-algorithm/Explorer")),
  "particle-swarm": dynamic(() => import("./optimisation/particle-swarm/Explorer")),
  "simulated-annealing": dynamic(() => import("./optimisation/simulated-annealing/Explorer")),
};

/** Renders the scene registered for a lesson, or nothing. */
export function LessonScene({ slug }: { slug: string }) {
  const Scene = scenes[slug];
  return Scene ? <Scene /> : null;
}
