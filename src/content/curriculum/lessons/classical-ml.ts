import type { Lesson } from "../types";

export const classicalMlLessons: readonly Lesson[] = [
  {
    slug: "regression",
    track: "classical-ml",
    order: 1,
    title: "Linear and logistic regression",
    question: "What does it mean for a line to fit data?",
    summary:
      "Linear regression minimises the total area of the squared residuals; the closed-form solution and gradient descent agree. Logistic regression squeezes the line through a sigmoid to output a probability and is scored by cross-entropy.",
    interaction: "Drag points and watch residuals drawn as real squares; switch to logistic and see the probability field.",
    technique: "canvas",
    prerequisites: ["norms-and-projections", "gradients"],
    status: "planned",
    phase: 4,
    inAI:
      "The last layer of a classifier is logistic regression on learned features; linear probes test what a network's representations encode.",
    minutes: 8,
    tags: ["linear regression", "logistic regression", "least squares", "sigmoid", "cross-entropy"],
  },
  {
    slug: "bias-variance-overfitting",
    track: "classical-ml",
    order: 2,
    title: "Overfitting and the bias–variance trade-off",
    question: "Why can a more flexible model predict worse?",
    summary:
      "A flexible model can chase the noise in one sample. Resampling the data shows the spread of fits (variance) and their average error (bias); regularisation trades one for the other.",
    interaction: "Raise the polynomial degree to trace the train/test U-curve; resample to see twenty fits and their mean.",
    technique: "canvas",
    prerequisites: ["regression", "lln-and-clt"],
    status: "planned",
    phase: 4,
    inAI:
      "Held-out validation, early stopping, weight decay and dropout all fight overfitting; double descent in large networks revisits the classical U-curve.",
    minutes: 8,
    tags: ["overfitting", "bias", "variance", "regularisation", "generalisation"],
  },
  {
    slug: "k-nearest-neighbours",
    track: "classical-ml",
    order: 3,
    title: "k-nearest neighbours",
    question: "Can you classify a point just by asking its neighbours?",
    summary:
      "kNN labels a query by a vote among the k closest training points. Small k follows every wrinkle; large k smooths the boundary; the distance you choose changes who counts as a neighbour.",
    interaction: "Place a query, grow its k-ball and slide k to smooth the decision regions; switch between L1 and L2 distance.",
    technique: "canvas",
    prerequisites: ["norms-and-projections"],
    status: "planned",
    phase: 4,
    inAI:
      "Vector databases and retrieval-augmented generation are nearest-neighbour search over embeddings; kNN-LM mixes a neighbour vote into a language model.",
    minutes: 6,
    tags: ["knn", "nearest neighbours", "distance", "decision boundary", "lazy learning"],
  },
  {
    slug: "support-vector-machines",
    track: "classical-ml",
    order: 4,
    title: "Support vector machines",
    question: "Of all the lines that separate two classes, which is best?",
    summary:
      "An SVM chooses the boundary with the widest margin; only the points on the margin, the support vectors, decide it. A soft margin tolerates mistakes, and kernels bend the boundary without ever computing the curved features.",
    interaction: "Drag points while a real SMO solver keeps the margin live; slide C and switch between linear, polynomial and RBF kernels.",
    technique: "canvas",
    prerequisites: ["norms-and-projections", "regression"],
    status: "planned",
    phase: 4,
    inAI:
      "Max-margin ideas reappear in contrastive and hinge losses; kernels connect to the neural tangent kernel that describes very wide networks.",
    minutes: 9,
    tags: ["svm", "margin", "support vectors", "kernel trick", "rbf"],
    featured: true,
  },
  {
    slug: "decision-trees",
    track: "classical-ml",
    order: 5,
    title: "Decision trees",
    question: "How do twenty questions become a classifier?",
    summary:
      "A tree splits the space with one axis-aligned question at a time, choosing the split that most reduces impurity. Each leaf is a box with a majority vote.",
    interaction: "Drag a split threshold and watch the impurity gain; grow the tree one split at a time beside its diagram.",
    technique: "canvas",
    prerequisites: ["entropy-cross-entropy-kl"],
    status: "planned",
    phase: 4,
    inAI:
      "Gradient-boosted trees still win on tabular data; trees are used to explain and distil black-box models.",
    minutes: 7,
    tags: ["decision tree", "gini", "entropy", "information gain", "partition"],
  },
  {
    slug: "random-forests",
    track: "classical-ml",
    order: 6,
    title: "Random forests",
    question: "Why are many shaky trees better than one careful one?",
    summary:
      "Train each tree on a bootstrap sample with a random subset of features, then let them vote. Individual trees are noisy; their average is not, because their errors are only weakly correlated.",
    interaction: "Watch bootstrap samples grow nine small trees, then slide the number of trees to see the vote steady.",
    technique: "canvas",
    prerequisites: ["decision-trees", "bias-variance-overfitting"],
    status: "planned",
    phase: 4,
    inAI:
      "Ensembling, bagging and model averaging are everywhere: from ensembles of networks for uncertainty to dropout as an implicit ensemble.",
    minutes: 7,
    tags: ["random forest", "bagging", "bootstrap", "ensemble", "variance reduction"],
  },
];
