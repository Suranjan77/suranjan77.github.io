import type { Lesson } from "../types";

const tex = String.raw;

export const probabilityLessons: readonly Lesson[] = [
  {
    slug: "distributions-and-sampling",
    track: "probability",
    order: 1,
    title: "Distributions and sampling",
    question: "What does it mean to draw a number from a distribution?",
    summary:
      "A distribution assigns probability to ranges of values; its area is probability. Push uniform random numbers through the inverse of the cumulative distribution and you get samples from any shape you like.",
    interaction: "Drop uniform dots through the CDF and watch them pile up into the density.",
    technique: "webgl",
    prerequisites: [],
    status: "live",
    phase: 1,
    inAI:
      "Every generative model samples. Language models draw the next token from a categorical distribution; diffusion models start from Gaussian noise; dropout and data augmentation are sampling too.",
    minutes: 6,
    tags: ["density", "cdf", "inverse transform sampling", "gaussian", "histogram"],
    featured: true,
    maths: [
      { label: "Probability as area", tex: tex`P(a \le X \le b) = \int_a^b p(x)\,dx` },
      { label: "Cumulative distribution", tex: tex`F(x) = P(X \le x) = \int_{-\infty}^{x} p(t)\,dt` },
      { label: "Inverse transform sampling", tex: tex`U \sim \mathcal{U}(0,1) \;\Rightarrow\; F^{-1}(U) \sim p` },
    ],
    steps: [
      {
        title: "Probability is area",
        prompt: "Drag the two edges of the shaded band across the density.",
        observe: "The probability readout is the shaded area. A tall, narrow peak can hold less probability than a low, wide shoulder.",
      },
      {
        title: "The CDF accumulates",
        prompt: "Watch the upper curve while you move the band.",
        observe: "The cumulative curve climbs fastest where the density is tallest. The band's probability is the CDF's rise across it.",
      },
      {
        title: "Sampling runs the CDF backwards",
        prompt: "Press Drop to release uniform dots on the vertical axis.",
        observe: "Each dot travels across to the CDF and down to the x-axis. Steep parts of the CDF catch many dots, so they land where the density is high.",
      },
      {
        title: "Histograms converge",
        prompt: "Drop a few hundred dots, then switch distributions.",
        observe: "With more samples the histogram settles onto the density. Change the shape and the same uniform numbers produce a different crowd.",
      },
    ],
    assumptions: [
      "Distributions are drawn on a bounded window; tails beyond it are clipped from the picture but included in the CDF.",
      "The bimodal shape is a mixture of two Gaussians; its inverse CDF is found numerically by bisection.",
      "Dots use a seeded random generator, so the same seed gives the same sample.",
    ],
    references: [
      { label: "Devroye, Non-Uniform Random Variate Generation (1986), ch. 2", href: "https://luc.devroye.org/rnbookindex.html" },
      { label: "Blitzstein & Hwang, Introduction to Probability, ch. 5", href: "https://projects.iq.harvard.edu/stat110/home" },
    ],
  },
  {
    slug: "bayes-rule",
    track: "probability",
    order: 2,
    title: "Bayes' rule",
    question: "How should a piece of evidence change what you believe?",
    summary:
      "Bayes' rule turns a prior and a likelihood into a posterior. Counting people in a grid makes base rates visible; flipping coins updates a Beta distribution one observation at a time.",
    interaction: "Drag prior, sensitivity and specificity on a 1,000-person grid, then flip coins to update a posterior.",
    technique: "webgl",
    prerequisites: ["distributions-and-sampling"],
    status: "live",
    phase: 2,
    inAI:
      "Classifier outputs are posteriors; spam filters are naive Bayes; classifier-free guidance in diffusion is Bayes' rule on scores; calibration asks whether a model's posteriors can be trusted.",
    minutes: 7,
    tags: ["prior", "posterior", "likelihood", "base rate", "beta distribution"],
    maths: [
      { label: "Bayes' rule", tex: tex`P(H \mid E) = \frac{P(E \mid H)\,P(H)}{P(E)} = \frac{P(E \mid H)\,P(H)}{P(E \mid H)P(H) + P(E \mid \neg H)P(\neg H)}` },
      { label: "In counts", tex: tex`P(\text{has it} \mid +) = \frac{\text{true positives}}{\text{true positives} + \text{false positives}}` },
      { label: "Beta–binomial update", tex: tex`\text{Beta}(\alpha, \beta) \;\xrightarrow{\;h \text{ heads},\, t \text{ tails}\;}\; \text{Beta}(\alpha + h,\ \beta + t)` },
    ],
    steps: [
      {
        title: "Start with the base rate",
        prompt: "Look at the grid: 1,000 people, sorted by whether they have the condition and what the test says.",
        observe: "With a prevalence of 1%, only about ten people have it. Everyone else is healthy, and even a good test makes mistakes on some of them.",
      },
      {
        title: "Condition on a positive test",
        prompt: "Keep only the people who test positive.",
        observe: "Amber squares are real cases, blue ones false alarms. There are far more false alarms, so a positive result means only about a 9% chance of having the condition.",
      },
      {
        title: "Priors matter",
        prompt: "Raise the prevalence, then improve the specificity.",
        observe: "The same test is far more convincing when the condition is common, or when false positives are rarer. The evidence never speaks alone; it updates a prior.",
      },
      {
        title: "Updating one flip at a time",
        prompt: "Switch to coin flips, pick a prior and flip.",
        observe: "Each flip reshapes the belief about the coin's bias. A strong prior needs more evidence to move; with enough flips every prior ends up near the true bias.",
      },
    ],
    assumptions: [
      "Sensitivity and specificity are treated as known exactly; real tests report them with uncertainty.",
      "Grid counts are expected numbers, rounded to whole people so they still total 1,000.",
      "Coin flips are independent and the bias never changes, which is what makes the Beta prior conjugate.",
    ],
    references: [
      { label: "Gigerenzer & Hoffrage, How to improve Bayesian reasoning without instruction: frequency formats (1995)", href: "https://doi.org/10.1037/0033-295X.102.4.684" },
      { label: "Blitzstein & Hwang, Introduction to Probability, ch. 2 and 8", href: "https://projects.iq.harvard.edu/stat110/home" },
      { label: "Gelman et al., Bayesian Data Analysis, ch. 2", href: "http://www.stat.columbia.edu/~gelman/book/" },
    ],
  },
  {
    slug: "lln-and-clt",
    track: "probability",
    order: 3,
    title: "Expectation, the LLN and the CLT",
    question: "Why do averages behave so well, whatever you average?",
    summary:
      "The law of large numbers says sample means converge to the expectation; the central limit theorem says their fluctuations become Gaussian, with a width that shrinks like one over the square root of n.",
    interaction: "Draw any distribution freehand and raise n to watch the mean of n draws turn Gaussian.",
    technique: "webgl",
    prerequisites: ["distributions-and-sampling"],
    status: "live",
    phase: 2,
    inAI:
      "Mini-batch gradients are sample means; their noise shrinks like 1/√batch. Monte Carlo estimates, evaluation error bars and the Gaussian noise in diffusion all lean on these two theorems.",
    minutes: 7,
    tags: ["expectation", "variance", "law of large numbers", "central limit theorem", "monte carlo"],
    maths: [
      { label: "Law of large numbers", tex: tex`\bar X_n = \frac1n \sum_{i=1}^{n} X_i \;\longrightarrow\; \mu = \mathbb{E}[X]` },
      { label: "Spread of the mean", tex: tex`\operatorname{sd}(\bar X_n) = \frac{\sigma}{\sqrt n}` },
      { label: "Central limit theorem", tex: tex`\frac{\sqrt n\,(\bar X_n - \mu)}{\sigma} \;\xrightarrow{d}\; \mathcal N(0, 1)` },
    ],
    steps: [
      {
        title: "One draw keeps its shape",
        prompt: "Pick a lopsided distribution, or paint your own in the top panel.",
        observe: "With n = 1 the bottom histogram is just the distribution itself: skewed, bumpy, whatever you drew.",
      },
      {
        title: "Running means settle down",
        prompt: "Watch the middle panel, and press New random draws a few times.",
        observe: "The running mean wanders early, then stays inside a band that narrows like 2σ/√k around the true mean μ. That is the law of large numbers.",
      },
      {
        title: "Averages turn Gaussian",
        prompt: "Raise n.",
        observe: "The histogram of means narrows and its shape turns into a bell, whatever shape you started with. Its spread matches σ/√n.",
      },
      {
        title: "The same bell every time",
        prompt: "Turn on Rescale and change the distribution.",
        observe: "Shift by μ and stretch by √n/σ and every distribution's means land on the same standard normal curve: the central limit theorem.",
      },
    ],
    assumptions: [
      "Distributions live on [0, 1] and are drawn as 32-bin histograms, uniform within each bin, so they always have a finite mean and variance (the CLT needs that).",
      "Each histogram uses 2,000 means; small wiggles in it are sampling noise, not failures of the theorem.",
    ],
    references: [
      { label: "Blitzstein & Hwang, Introduction to Probability, ch. 10", href: "https://projects.iq.harvard.edu/stat110/home" },
      { label: "Wasserman, All of Statistics, ch. 5", href: "https://doi.org/10.1007/978-0-387-21736-9" },
    ],
  },
  {
    slug: "entropy-cross-entropy-kl",
    track: "probability",
    order: 4,
    title: "Entropy, cross-entropy and KL",
    question: "How many bits does a wrong belief cost you?",
    summary:
      "Entropy measures the surprise of a distribution; cross-entropy measures the surprise when you code with the wrong one; the gap between them is the KL divergence.",
    interaction: "Drag the bars of p and q and watch H(p), H(p, q) and the KL gap in bits.",
    technique: "webgl",
    prerequisites: ["distributions-and-sampling"],
    status: "live",
    phase: 2,
    inAI:
      "Cross-entropy is the loss that trains classifiers and language models; KL appears in VAEs, in RLHF's penalty and in knowledge distillation; perplexity is exponentiated cross-entropy.",
    minutes: 8,
    tags: ["entropy", "cross-entropy", "kl divergence", "softmax", "perplexity"],
    maths: [
      { label: "Entropy", tex: tex`H(p) = -\sum_x p(x)\log_2 p(x)` },
      { label: "Cross-entropy", tex: tex`H(p, q) = -\sum_x p(x)\log_2 q(x) = H(p) + D_{\mathrm{KL}}(p \,\|\, q)` },
      { label: "KL divergence", tex: tex`D_{\mathrm{KL}}(p \,\|\, q) = \sum_x p(x)\log_2\frac{p(x)}{q(x)} \;\ge\; 0` },
    ],
    steps: [
      {
        title: "Surprise is measured in bits",
        prompt: "Drag the model's bars and read −log₂ q under each word.",
        observe: "An outcome the model gave probability ½ costs one bit of surprise, ¼ costs two, 1/1024 costs ten. Confident wrong guesses are expensive.",
      },
      {
        title: "Entropy is the unavoidable part",
        prompt: "Drag the truth p towards uniform, then towards one word.",
        observe: "H(p) is the average surprise of the best possible model. Uniform over five words gives log₂ 5 ≈ 2.32 bits; a certain outcome gives zero.",
      },
      {
        title: "KL is the price of being wrong",
        prompt: "Press Copy p into q, then nudge q away.",
        observe: "Cross-entropy is entropy plus the KL gap, and the gap is zero only when q = p. Swap roles and KL changes: it is not a distance.",
      },
      {
        title: "This is the training loss",
        prompt: "Set p to one-hot on “mat”.",
        observe: "When the truth is a single observed word, cross-entropy is just −log₂ q(mat): the loss a language model minimises for every token. Perplexity is 2 to that power.",
      },
    ],
    assumptions: [
      "Measured in bits (log base 2); deep-learning libraries use natural logs (nats), which only rescales by ln 2.",
      "The model never assigns exactly zero; a probability floor of 0.001 keeps every surprise finite.",
    ],
    references: [
      { label: "Shannon, A mathematical theory of communication (1948)", href: "https://doi.org/10.1002/j.1538-7305.1948.tb01338.x" },
      { label: "Cover & Thomas, Elements of Information Theory, ch. 2", href: "https://doi.org/10.1002/047174882X" },
      { label: "MacKay, Information Theory, Inference, and Learning Algorithms, ch. 2", href: "https://www.inference.org.uk/mackay/itila/" },
    ],
  },
  {
    slug: "maximum-likelihood",
    track: "probability",
    order: 5,
    title: "Maximum likelihood",
    question: "Which parameters make the data least surprising?",
    summary:
      "Maximum likelihood picks the parameters under which the observed data are most probable. Minimising the negative log-likelihood is the same as minimising cross-entropy to the data.",
    interaction: "Drag μ and σ against the data and watch per-point log-likelihoods and the NLL surface.",
    technique: "webgl",
    prerequisites: ["bayes-rule", "entropy-cross-entropy-kl"],
    status: "live",
    phase: 2,
    inAI:
      "Almost every model is trained by maximum likelihood: least squares is MLE under Gaussian noise, logistic regression and LLM pre-training are MLE under categorical outputs.",
    minutes: 7,
    tags: ["likelihood", "negative log-likelihood", "estimation", "gaussian"],
    maths: [
      { label: "Likelihood", tex: tex`L(\mu, \sigma) = \prod_{i=1}^{n} \mathcal N(x_i \mid \mu, \sigma^2)` },
      { label: "Loss: average NLL", tex: tex`\ell(\mu, \sigma) = -\frac1n \sum_i \ln \mathcal N(x_i \mid \mu, \sigma^2) = \ln\sigma + \frac{1}{2n\sigma^2}\sum_i (x_i - \mu)^2 + \tfrac12\ln 2\pi` },
      { label: "Maximum-likelihood estimates", tex: tex`\hat\mu = \frac1n\sum_i x_i, \qquad \hat\sigma^2 = \frac1n\sum_i (x_i - \hat\mu)^2` },
    ],
    steps: [
      {
        title: "Each point votes",
        prompt: "Drag μ along the axis.",
        observe: "Each stem is the model's density at a data point. The likelihood multiplies them all, so a single point in the tails, with a short stem, drags the product down.",
      },
      {
        title: "Spread is a trade-off",
        prompt: "Drag σ in and out.",
        observe: "Too narrow and outer points become very unlikely; too wide and every point gets a thin share. The best σ balances the two, and it is the data's own standard deviation.",
      },
      {
        title: "A landscape of parameters",
        prompt: "Drag the point on the map, or press Step downhill.",
        observe: "Every (μ, σ) has a loss. Gradient steps roll down to the star, the maximum-likelihood estimate. More data makes the valley narrower.",
      },
      {
        title: "Outliers pull",
        prompt: "Add the outlier at 4.6.",
        observe: "The mean shifts and σ widens to cover it. Maximum likelihood trusts the model completely, so one bad point can move it a long way.",
      },
    ],
    assumptions: [
      "The data really do come from one Gaussian (except the optional outlier), so the model is correctly specified.",
      "σ̂ divides by n, not n − 1: maximum likelihood is slightly biased towards small spreads.",
      "The loss is in nats (natural logs), as in most training code.",
    ],
    references: [
      { label: "Wasserman, All of Statistics, ch. 9", href: "https://doi.org/10.1007/978-0-387-21736-9" },
      { label: "Goodfellow, Bengio & Courville, Deep Learning, §5.5: maximum likelihood estimation", href: "https://www.deeplearningbook.org/contents/ml.html" },
    ],
  },
];
