import type { Lesson } from "../types";

const tex = String.raw;

export const classicalMlLessons: readonly Lesson[] = [
  {
    slug: "regression",
    track: "classical-ml",
    order: 1,
    title: "Linear and logistic regression",
    question: "What does it mean for a line to fit data?",
    summary:
      "Linear regression minimises the total area of the squared residuals; the closed-form solution and gradient descent agree. Logistic regression squeezes the line through a sigmoid to output a probability and is scored by cross-entropy.",
    interaction: "Drag points and watch residuals drawn as real squares; switch to logistic, turn the weight vector and see the probability field.",
    technique: "canvas",
    prerequisites: ["norms-and-projections", "gradients"],
    status: "live",
    phase: 4,
    inAI:
      "The last layer of a classifier is logistic regression on learned features; linear probes test what a network's representations encode.",
    minutes: 8,
    tags: ["linear regression", "logistic regression", "least squares", "sigmoid", "cross-entropy"],
    maths: [
      { label: "Least squares", tex: tex`\min_{a,\,b}\; \sum_i \big(y_i - (a x_i + b)\big)^2` },
      { label: "Closed form", tex: tex`\hat a = \frac{\sum_i (x_i - \bar x)(y_i - \bar y)}{\sum_i (x_i - \bar x)^2}, \qquad \hat b = \bar y - \hat a\,\bar x` },
      { label: "Logistic model", tex: tex`P(y = 1 \mid \mathbf x) = \sigma(\mathbf w^\top \mathbf x + b), \qquad \sigma(z) = \frac{1}{1 + e^{-z}}` },
      { label: "Cross-entropy loss", tex: tex`L = -\frac1n \sum_i \big[y_i \ln p_i + (1 - y_i)\ln(1 - p_i)\big], \qquad \nabla_{\mathbf w} L = \frac1n \sum_i (p_i - y_i)\,\mathbf x_i` },
    ],
    steps: [
      {
        title: "Residuals are squares",
        prompt: "Drag the two white handles to move the line through the points.",
        observe: "Each point's miss is drawn as a real square. Tilting the line shrinks some squares and grows others; the total area is the number least squares cares about.",
      },
      {
        title: "Least squares is the smallest total area",
        prompt: "Press Step downhill a few times, then Least squares.",
        observe: "Gradient descent on the squared error walks to the same line as the closed-form formula: it passes through the mean point and no other line has less total area.",
      },
      {
        title: "Squares punish outliers",
        prompt: "Drag the orange outlier further from the line.",
        observe: "Its square grows with the distance squared, so one far point can drag the whole least-squares line towards it. That is the price of squaring.",
      },
      {
        title: "Logistic regression outputs a probability",
        prompt: "Drag the arrow tip to turn the boundary, then lengthen it.",
        observe: "The line is now where the probability is one half. The arrow is the weight vector: its direction turns the boundary and its length sets how sharply the probability goes from 0 to 1.",
      },
      {
        title: "Cross-entropy scores the probabilities",
        prompt: "Press Step downhill, then Best fit, and watch the rings.",
        observe: "Rings grow with each point's surprise, −ln p(its class). A confident mistake costs far more than a hesitant one, and the best fit balances them rather than only counting errors.",
      },
    ],
    assumptions: [
      "One input for linear regression and two for logistic regression; real models use many features, with the same formulas in matrix form.",
      "Squares are drawn to scale: the plane uses the same unit on both axes.",
      "The best logistic fit adds a tiny L2 penalty (λ = 0.01) so its weights stay finite when the classes can be separated; the cross-entropy readouts leave it out.",
    ],
    references: [
      { label: "Hastie, Tibshirani & Friedman, The Elements of Statistical Learning, ch. 3–4", href: "https://hastie.su.domains/ElemStatLearn/" },
      { label: "Bishop, Pattern Recognition and Machine Learning, §3.1 and §4.3", href: "https://www.microsoft.com/en-us/research/publication/pattern-recognition-machine-learning/" },
      { label: "Goodfellow, Bengio & Courville, Deep Learning, §5.5 and §6.2", href: "https://www.deeplearningbook.org/" },
    ],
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
