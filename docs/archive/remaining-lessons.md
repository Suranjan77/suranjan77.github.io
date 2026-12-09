# Remaining lessons

Lessons still marked `status: "planned"` in `src/content/curriculum/lessons/`.
Each one needs, like the live lessons:

- `src/viz/<track>/<slug>/model.ts`: the maths, pure and seeded.
- `model.test.ts` next to it.
- `Scene.tsx` next to it, built on `SceneLayout`.
- A line for the scene in `src/viz/registry.tsx`.
- In the lesson file: `status: "live"`, plus `maths`, `steps`, `assumptions` and `references`.

Use the forever-components skill before writing any decorative or animated UI (loaders, flourishes and so on). Port any tile it finds, with a credit comment at the top of the file.

Tick a lesson off when it is live and lint, the unit tests and the build pass.

## Phase 4: classical ML and optimisation

### Classical machine learning

- [x] `bias-variance-overfitting`: Overfitting and the bias–variance trade-off
- [ ] `k-nearest-neighbours`: k-nearest neighbours
- [ ] `support-vector-machines`: Support vector machines
- [ ] `decision-trees`: Decision trees
- [ ] `random-forests`: Random forests (needs decision trees and bias–variance first)

### Optimisation and search

- [ ] `landscapes-and-local-search`: Landscapes and local search
- [ ] `genetic-algorithm`: Genetic algorithms
- [ ] `particle-swarm`: Particle swarm optimisation

## Phase 6: generative models, LLMs and the rest

### Deep learning and diffusion

- [ ] `training-objective`: The diffusion loss
- [ ] `gans`: Generative adversarial networks

### Large language models

- [ ] `tokenisation-bpe`: Tokenisation with BPE
- [ ] `embeddings`: Embeddings
- [ ] `self-attention`: Self-attention
- [ ] `multi-head-positional`: Multi-head attention and positional encoding
- [ ] `transformer-block`: The transformer block
- [ ] `next-token-training`: The training objective and scaling
- [ ] `sampling-and-decoding`: Sampling and decoding
- [ ] `rlhf`: RLHF and preferences

### Optimisation and search (continued)

- [ ] `simulated-annealing`: Simulated annealing

19 lessons in all: 8 in phase 4 and 11 in phase 6. Done: 1.
