"use client";

/**
 * Lesson slug → scene, loaded on demand. Each scene lives in
 * src/viz/<track>/<slug>/Scene.tsx next to its model and model test.
 * Add a lesson's line here when it goes live (the curriculum test checks).
 */
import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import OrbitLoader from "@/components/cosmos/OrbitLoader";

const loading = () => <OrbitLoader />;

const scenes: Record<string, ComponentType> = {
  "distributions-and-sampling": dynamic(() => import("./probability/distributions-and-sampling/Scene"), { ssr: false, loading }),
  "bayes-rule": dynamic(() => import("./probability/bayes-rule/Explorer"), { ssr: false, loading }),
  "lln-and-clt": dynamic(() => import("./probability/lln-and-clt/Scene"), { ssr: false, loading }),
  "entropy-cross-entropy-kl": dynamic(() => import("./probability/entropy-cross-entropy-kl/Scene"), { ssr: false, loading }),
  "maximum-likelihood": dynamic(() => import("./probability/maximum-likelihood/Scene"), { ssr: false, loading }),
  "vectors-and-dot-product": dynamic(() => import("./linear-algebra/vectors-and-dot-product/Explorer"), { ssr: false, loading }),
  "norms-and-projections": dynamic(() => import("./linear-algebra/norms-and-projections/Scene"), { ssr: false, loading }),
  "matrices-as-transformations": dynamic(() => import("./linear-algebra/matrices-as-transformations/Scene"), { ssr: false, loading }),
  "eigenvectors": dynamic(() => import("./linear-algebra/eigenvectors/Scene"), { ssr: false, loading }),
  "svd-low-rank": dynamic(() => import("./linear-algebra/svd-low-rank/Explorer"), { ssr: false, loading }),
  "derivatives": dynamic(() => import("./calculus/derivatives/Scene"), { ssr: false, loading }),
  "gradients": dynamic(() => import("./calculus/gradients/Explorer"), { ssr: false, loading }),
  "chain-rule-computational-graphs": dynamic(() => import("./calculus/chain-rule-computational-graphs/Scene"), { ssr: false, loading }),
  "jacobians": dynamic(() => import("./calculus/jacobians/Scene"), { ssr: false, loading }),
  "taylor-and-curvature": dynamic(() => import("./calculus/taylor-and-curvature/Scene"), { ssr: false, loading }),
  "gradient-descent-optimisers": dynamic(() => import("./calculus/gradient-descent-optimisers/Scene"), { ssr: false, loading }),
  "regression": dynamic(() => import("./classical-ml/regression/Scene"), { ssr: false, loading }),
  "bias-variance-overfitting": dynamic(() => import("./classical-ml/bias-variance-overfitting/Scene"), { ssr: false, loading }),
  "k-nearest-neighbours": dynamic(() => import("./classical-ml/k-nearest-neighbours/Scene"), { ssr: false, loading }),
  "support-vector-machines": dynamic(() => import("./classical-ml/support-vector-machines/Scene"), { ssr: false, loading }),
  "decision-trees": dynamic(() => import("./classical-ml/decision-trees/Scene"), { ssr: false, loading }),
  "random-forests": dynamic(() => import("./classical-ml/random-forests/Scene"), { ssr: false, loading }),
  "universal-approximation": dynamic(() => import("./deep-learning/universal-approximation/Scene"), { ssr: false, loading }),
  "backpropagation": dynamic(() => import("./deep-learning/backpropagation/Scene"), { ssr: false, loading }),
  "convolutions": dynamic(() => import("./deep-learning/convolutions/Scene"), { ssr: false, loading }),
  "rnn-lstm": dynamic(() => import("./deep-learning/rnn-lstm/Scene"), { ssr: false, loading }),
  "residuals-and-normalisation": dynamic(() => import("./deep-learning/residuals-and-normalisation/Scene"), { ssr: false, loading }),
  "autoencoders-vae": dynamic(() => import("./deep-learning/autoencoders-vae/Scene"), { ssr: false, loading }),
  "gans": dynamic(() => import("./deep-learning/gans/Scene"), { ssr: false, loading }),
  "forward-noising": dynamic(() => import("./diffusion/forward-noising/Scene"), { ssr: false, loading }),
  "score-and-denoising": dynamic(() => import("./diffusion/score-and-denoising/Scene"), { ssr: false, loading }),
  "reverse-sampling": dynamic(() => import("./diffusion/reverse-sampling/Scene"), { ssr: false, loading }),
  "guidance": dynamic(() => import("./diffusion/guidance/Scene"), { ssr: false, loading }),
  "training-objective": dynamic(() => import("./diffusion/training-objective/Scene"), { ssr: false, loading }),
  "tokenisation-bpe": dynamic(() => import("./llms/tokenisation-bpe/Scene"), { ssr: false, loading }),
  "embeddings": dynamic(() => import("./llms/embeddings/Scene"), { ssr: false, loading }),
  "self-attention": dynamic(() => import("./llms/self-attention/Explorer"), { ssr: false, loading }),
  "multi-head-positional": dynamic(() => import("./llms/multi-head-positional/Scene"), { ssr: false, loading }),
  "transformer-block": dynamic(() => import("./llms/transformer-block/Scene"), { ssr: false, loading }),
  "next-token-training": dynamic(() => import("./llms/next-token-training/Scene"), { ssr: false, loading }),
  "sampling-and-decoding": dynamic(() => import("./llms/sampling-and-decoding/Scene"), { ssr: false, loading }),
  "rlhf": dynamic(() => import("./llms/rlhf/Scene"), { ssr: false, loading }),
  "landscapes-and-local-search": dynamic(() => import("./optimisation/landscapes-and-local-search/Scene"), { ssr: false, loading }),
  "genetic-algorithm": dynamic(() => import("./optimisation/genetic-algorithm/Scene"), { ssr: false, loading }),
  "particle-swarm": dynamic(() => import("./optimisation/particle-swarm/Scene"), { ssr: false, loading }),
  "simulated-annealing": dynamic(() => import("./optimisation/simulated-annealing/Scene"), { ssr: false, loading }),
};

/** Renders the scene registered for a lesson, or nothing. */
export function LessonScene({ slug }: { slug: string }) {
  const Scene = scenes[slug];
  return Scene ? <Scene /> : null;
}
