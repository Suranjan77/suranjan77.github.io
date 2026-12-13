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
    interaction:
      "Tilt the brass straightedge across the tree rounds, pile their squared misses in the weighing pan, and drag the far round away; below, turn and lengthen the brass arrow on the nest shelf.",
    technique: "webgl",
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
        title: "Misses are squares",
        prompt: "Drag the two knobs and tilt the edge across the rounds.",
        observe: "Each round's miss stands as a real wooden square between its centre and the straightedge. Tilting the edge shrinks some squares and grows others; the weighing pan totals their area.",
      },
      {
        title: "The smallest pile",
        prompt: "Press Step downhill a few times, then Least squares.",
        observe: "The chalk walk and the closed-form stroke arrive at the same straightedge: it passes through the rounds' mean point, and no other line makes the pile in the pan smaller.",
      },
      {
        title: "The far round",
        prompt: "Drag the highlighted round away from the line, further and further.",
        observe: "Its square grows with the distance squared, as the inset shows in arithmetic, so one far round leans the whole bench towards it. That is the price of squaring.",
      },
      {
        title: "Half and back to none",
        prompt: "Drag the arrow's tip to turn the boundary, then lengthen it.",
        observe: "On the nest shelf, the heavier line is where the hatch chance is one half. Turning the brass arrow rotates the boundary about the centre, and lengthening it sharpens the climb from bare to hatched.",
      },
      {
        title: "Surprise rings",
        prompt: "Press Step downhill, then Best fit, and watch the rings.",
        observe: "Rings grow with each basket's surprise, −ln p of its true class. A confident mistake wears far more ring than a hesitant one, and the best fit balances them rather than only counting wrongs.",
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
    technique: "webgl",
    prerequisites: ["regression", "lln-and-clt"],
    status: "live",
    phase: 4,
    inAI:
      "Held-out validation, early stopping, weight decay and dropout all fight overfitting; double descent in large networks revisits the classical U-curve.",
    minutes: 8,
    tags: ["overfitting", "bias", "variance", "regularisation", "generalisation"],
    maths: [
      { label: "The data", tex: tex`y = f(x) + \varepsilon, \qquad \varepsilon \sim \mathcal N(0, \sigma^2)` },
      { label: "Ridge-penalised polynomial fit", tex: tex`\hat f_{\mathcal D} = \arg\min_{\deg p \le d}\; \frac1n \sum_{i} \big(y_i - p(x_i)\big)^2 + \lambda \sum_{k \ge 1} w_k^2` },
      { label: "Bias and variance at a point", tex: tex`\operatorname{bias}(x) = \mathbb E_{\mathcal D}\big[\hat f_{\mathcal D}(x)\big] - f(x), \qquad \operatorname{var}(x) = \mathbb E_{\mathcal D}\Big[\big(\hat f_{\mathcal D}(x) - \mathbb E_{\mathcal D}[\hat f_{\mathcal D}(x)]\big)^2\Big]` },
      { label: "The decomposition", tex: tex`\mathbb E_{\mathcal D,\,\varepsilon}\Big[\big(y - \hat f_{\mathcal D}(x)\big)^2\Big] = \operatorname{bias}(x)^2 + \operatorname{var}(x) + \sigma^2` },
    ],
    steps: [
      {
        title: "A flexible model chases the noise",
        prompt: "Raise the polynomial degree from 1 to 12.",
        observe: "The curve bends to pass nearer every point, and the training error falls each time. By degree 12 it swings wildly between the points, following noise that will not be there next time.",
      },
      {
        title: "Test error is U-shaped",
        prompt: "Slide the degree again and watch the lower chart.",
        observe: "Training error keeps falling, but the error on fresh data falls to a minimum around degree 3 or 4 and then climbs. Neither curve can go below the noise floor σ² for long without overfitting.",
      },
      {
        title: "Bias: wrong on average",
        prompt: "With 24 training sets shown at degree 1, press New data a few times.",
        observe: "The straight lines agree closely with each other, yet their average (the bold curve) misses the true curve in the same way every time. That systematic gap is bias, and no amount of extra data removes it.",
      },
      {
        title: "Variance: different every time",
        prompt: "Look at the 24 fits at degree 12, then step the degree down to 3.",
        observe: "At degree 12 the average is close to the truth but each fit swings far from it; the spread is variance. The expected test error is exactly bias² plus variance plus the noise, and degree 3 has the smallest total.",
      },
      {
        title: "Regularise, or get more data",
        prompt: "Slide the penalty λ, then raise the number of training points.",
        observe: "A small penalty calms the degree-12 fits and the variance drops; too large a penalty flattens them and bias returns. More points also shrink the variance, which moves the best degree upwards.",
      },
    ],
    assumptions: [
      "The true curve is f(x) = sin(2.8x + 0.5) on [−1, 1] and the noise has σ = 0.35; both are the same for every training set.",
      "Each training set places one x uniformly at random in each of n equal slices of [−1, 1], so no set leaves a large gap at the edges.",
      "Test error is computed exactly for x uniform on [−1, 1]: the squared gap to the true curve, averaged over a fine grid, plus σ².",
      "Bias² and variance are measured over 24 training sets, so they are estimates of the true expectations; the decomposition holds exactly for those 24.",
      "Polynomials are built from Legendre polynomials for numerical stability; the constant term is not penalised.",
    ],
    references: [
      { label: "Hastie, Tibshirani & Friedman, The Elements of Statistical Learning, §7.2–7.3", href: "https://hastie.su.domains/ElemStatLearn/" },
      { label: "Bishop, Pattern Recognition and Machine Learning, §3.2", href: "https://www.microsoft.com/en-us/research/publication/pattern-recognition-machine-learning/" },
      { label: "Geman, Bienenstock & Doursat (1992), Neural networks and the bias/variance dilemma", href: "https://doi.org/10.1162/neco.1992.4.1.1" },
      { label: "Belkin, Hsu, Ma & Mandal (2019), Reconciling modern machine-learning practice and the bias–variance trade-off", href: "https://doi.org/10.1073/pnas.1903070116" },
    ],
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
    technique: "webgl",
    prerequisites: ["norms-and-projections"],
    status: "live",
    phase: 4,
    inAI:
      "Vector databases and retrieval-augmented generation are nearest-neighbour search over embeddings; kNN-LM mixes a neighbour vote into a language model.",
    minutes: 6,
    tags: ["knn", "nearest neighbours", "distance", "decision boundary", "lazy learning"],
    maths: [
      { label: "Distances", tex: tex`d_2(\mathbf a, \mathbf b) = \sqrt{\textstyle\sum_j (a_j - b_j)^2}, \qquad d_1 = \textstyle\sum_j |a_j - b_j|, \qquad d_\infty = \max_j |a_j - b_j|` },
      { label: "The neighbourhood", tex: tex`N_k(\mathbf x) = \text{the } k \text{ training points closest to } \mathbf x` },
      { label: "The vote", tex: tex`\hat y(\mathbf x) = \arg\max_{c}\; \big|\{\, i \in N_k(\mathbf x) : y_i = c \,\}\big|` },
      { label: "As a probability", tex: tex`\hat P(y = c \mid \mathbf x) = \frac1k \sum_{i \in N_k(\mathbf x)} [\,y_i = c\,]` },
    ],
    steps: [
      {
        title: "Ask the nearest neighbour",
        prompt: "Drag the query point around the plane.",
        observe: "With k = 1 the query simply copies the label of the single closest training point, ringed in white. There is no training at all: the data is the model.",
      },
      {
        title: "k = 1 follows every wrinkle",
        prompt: "Look at the decision regions, then turn on the unseen test points.",
        observe: "Every stray training point carves out its own island. Training accuracy is a perfect 100%, because each point is its own nearest neighbour, but on unseen points the islands are mostly wrong.",
      },
      {
        title: "A larger k smooths the map",
        prompt: "Slide k up to around 15 and watch the chart below the plane.",
        observe: "The islands vanish and the boundaries straighten, because one stray point is now outvoted. Accuracy on unseen points climbs while training accuracy drops below 100%: the same trade-off as overfitting in regression.",
      },
      {
        title: "Too large, and the local picture is lost",
        prompt: "Push k to its maximum of 75.",
        observe: "Each query now polls most of the data set, so the vote reflects the whole data more than the neighbourhood. The regions blur into broad wedges and unseen accuracy falls again.",
      },
      {
        title: "The distance decides who is near",
        prompt: "Switch between L2, L1 and L∞ and watch the k-ball.",
        observe: "The ball is a circle, a diamond or a square, so different points fall inside it and the boundaries tilt. On real data, scaling the features matters as much as the choice of distance.",
      },
    ],
    assumptions: [
      "Three Gaussian blobs with 30 training points each and the same spread; 300 more points from the same blobs measure accuracy on unseen data.",
      "A tied vote goes to the tied class whose member is nearest the query, which is the same as asking fewer neighbours.",
      "Training accuracy counts each training point as one of its own neighbours, which is why k = 1 is always perfect.",
      "Both features share one scale; with features in different units you would standardise them first.",
    ],
    references: [
      { label: "Cover & Hart (1967), Nearest neighbor pattern classification", href: "https://doi.org/10.1109/TIT.1967.1053964" },
      { label: "Hastie, Tibshirani & Friedman, The Elements of Statistical Learning, §2.3 and §13.3", href: "https://hastie.su.domains/ElemStatLearn/" },
      { label: "Khandelwal et al. (2020), Generalization through memorization: nearest neighbor language models", href: "https://arxiv.org/abs/1911.00172" },
    ],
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
    technique: "webgl",
    prerequisites: ["norms-and-projections", "regression"],
    status: "live",
    phase: 4,
    inAI:
      "Max-margin ideas reappear in contrastive and hinge losses; kernels connect to the neural tangent kernel that describes very wide networks.",
    minutes: 9,
    tags: ["svm", "margin", "support vectors", "kernel trick", "rbf"],
    featured: true,
    maths: [
      { label: "Hard margin", tex: tex`\min_{\mathbf w,\, b}\; \tfrac12 \lVert \mathbf w \rVert^2 \quad \text{s.t.}\quad y_i(\mathbf w^\top \mathbf x_i + b) \ge 1, \qquad \text{street width} = \frac{2}{\lVert \mathbf w \rVert}` },
      { label: "Soft margin", tex: tex`\min_{\mathbf w,\, b}\; \tfrac12 \lVert \mathbf w \rVert^2 + C \sum_i \max\big(0,\; 1 - y_i(\mathbf w^\top \mathbf x_i + b)\big)` },
      { label: "Dual", tex: tex`\max_{\boldsymbol\alpha}\; \sum_i \alpha_i - \tfrac12 \sum_{i,j} \alpha_i \alpha_j y_i y_j K(\mathbf x_i, \mathbf x_j) \quad \text{s.t.}\quad 0 \le \alpha_i \le C,\; \sum_i \alpha_i y_i = 0` },
      { label: "Kernels", tex: tex`f(\mathbf x) = \sum_i \alpha_i y_i K(\mathbf x_i, \mathbf x) + b, \qquad K_{\text{RBF}}(\mathbf a, \mathbf b) = e^{-\gamma \lVert \mathbf a - \mathbf b \rVert^2}, \qquad K_{\text{cubic}} = (\gamma\, \mathbf a^\top \mathbf b + 1)^3` },
    ],
    steps: [
      {
        title: "The widest street",
        prompt: "Drag a few points and watch the boundary and its dashed edges.",
        observe: "Many lines separate the two blobs; the SVM picks the one with the widest empty street around it. The solid line runs down the middle, and the dashed edges touch the nearest points of each class.",
      },
      {
        title: "Only support vectors matter",
        prompt: "Drag a point that is not ringed, then drag a ringed one.",
        observe: "Moving a point far from the street changes nothing at all: its α is zero. Only the ringed support vectors, the points on or inside the street, hold the boundary in place.",
      },
      {
        title: "A soft margin",
        prompt: "Lower C towards 0.05, then drag a point into the other class.",
        observe: "With a small C, a violation is cheap, so the SVM accepts points inside the street in return for a wider one, and more points become support vectors. A large C insists on separating everything it can.",
      },
      {
        title: "When no line will do",
        prompt: "Look at the two moons with the linear kernel.",
        observe: "No straight street separates interlocking moons, so training accuracy stays well short of 100% however C is set.",
      },
      {
        title: "The kernel trick",
        prompt: "Use the RBF kernel and slide γ up and down.",
        observe: "The boundary now curves around the moons. The SVM only ever computes kernel values between points, which is the same as a linear SVM in a space of infinitely many features. A large γ makes each point's influence tiny and the boundary wraps individual points: overfitting again.",
      },
    ],
    assumptions: [
      "Twenty to twenty-four points, so the dual problem is solved exactly after every drag; SMO stops when every KKT condition holds to within 10⁻⁴.",
      "The cubic kernel uses (γ a·b + 1)³ with the same γ slider as the RBF kernel.",
      "Street width is only shown for the linear kernel; with a kernel the street lives in feature space and its picture in the plane is curved.",
      "Both features share one scale; SVMs are sensitive to feature scaling, as kNN is.",
    ],
    references: [
      { label: "Cortes & Vapnik (1995), Support-vector networks", href: "https://doi.org/10.1007/BF00994018" },
      { label: "Platt (1998), Sequential minimal optimization", href: "https://www.microsoft.com/en-us/research/publication/sequential-minimal-optimization-a-fast-algorithm-for-training-support-vector-machines/" },
      { label: "Hastie, Tibshirani & Friedman, The Elements of Statistical Learning, ch. 12", href: "https://hastie.su.domains/ElemStatLearn/" },
      { label: "Jacot, Gabriel & Hongler (2018), Neural tangent kernel", href: "https://arxiv.org/abs/1806.07572" },
    ],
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
    technique: "webgl",
    prerequisites: ["entropy-cross-entropy-kl"],
    status: "live",
    phase: 4,
    inAI:
      "Gradient-boosted trees still win on tabular data; trees are used to explain and distil black-box models.",
    minutes: 7,
    tags: ["decision tree", "gini", "entropy", "information gain", "partition"],
    maths: [
      { label: "Gini impurity", tex: tex`G(S) = 1 - \sum_c p_c^2` },
      { label: "Information gain", tex: tex`\Delta I = I(S) - \frac{|S_L|}{|S|} I(S_L) - \frac{|S_R|}{|S|} I(S_R)` },
    ],
    steps: [
      {
        title: "One guillotine cut",
        prompt: "Slide Splits from 0 to 1.",
        observe: "The first axis-aligned cut slices the plane where Gini impurity drops the most.",
      },
      {
        title: "Pure stained-glass panes",
        prompt: "Increase Splits up to 10.",
        observe: "Mixed white-washed regions break into saturated single-class rectangles.",
      },
      {
        title: "Gini vs Entropy",
        prompt: "Toggle between Gini and Entropy.",
        observe: "Both criteria agree on nearly all early splits, chasing purity in each leaf.",
      },
    ],
    assumptions: ["Axis-aligned CART splits chosen greedily by maximum weighted impurity decrease."],
    references: [
      { label: "Breiman et al., Classification and Regression Trees (1984)", href: "https://doi.org/10.1201/9781315139470" },
    ],
  },
  {
    slug: "random-forests",
    track: "classical-ml",
    order: 6,
    title: "Random forests",
    question: "Why are many shaky trees better than one careful one?",
    summary:
      "Train each tree on a bootstrap sample with a random subset of features, then let them vote. Individual trees are noisy; their average is not, because their errors are only weakly correlated.",
    interaction: "Watch bootstrap samples grow an ensemble of trees and slide the forest size to see the vote steady.",
    technique: "webgl",
    prerequisites: ["decision-trees", "bias-variance-overfitting"],
    status: "live",
    phase: 4,
    inAI:
      "Ensembling, bagging and model averaging are everywhere: from ensembles of networks for uncertainty to dropout as an implicit ensemble.",
    minutes: 7,
    tags: ["random forest", "bagging", "bootstrap", "ensemble", "variance reduction"],
    maths: [
      { label: "Bagged vote", tex: tex`\hat p(c \mid x) = \frac{1}{B}\sum_{b=1}^{B} \mathbb{1}[T_b(x) = c]` },
      { label: "Variance reduction", tex: tex`\operatorname{Var}(\bar T) = \rho\sigma^2 + \frac{1-\rho}{B}\sigma^2` },
    ],
    steps: [
      {
        title: "One shaky tree",
        prompt: "Set Trees to 1.",
        observe: "A single bootstrap tree draws rigid axis-aligned rectangles that jump when the data changes.",
      },
      {
        title: "Consensus melts the corners",
        prompt: "Slide Trees up to 24.",
        observe: "Averaging many bootstrap trees smooths the jagged boxes into a calm probability field with soft uncertainty along boundaries.",
      },
    ],
    assumptions: ["Each tree is grown on an independent bootstrap sample of size n using Gini splits."],
    references: [
      { label: "Breiman, Random Forests (2001)", href: "https://doi.org/10.1023/A:1010933404324" },
    ],
  },
];
