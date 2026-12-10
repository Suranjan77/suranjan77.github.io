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
    interaction:
      "Drag the slider through six steps. Between the first and the second, grains fall from the u scale, run across to the curve F(x) and drop to the floor, where they pile up; at the fourth and fifth the curve is swapped for an exponential and then a two-hump mixture. Stop at the second step once at least 1,000 grains have fallen.",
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
        title: "The rule",
        prompt: "Look at the grains: every height is as likely as any other.",
        observe:
          "The grains sit evenly spaced along the vertical u rule, from 0 to 1, and nothing has fallen. The rule is the chute's supply: every height between 0 and 1 is held with the same weight, which is what a uniform draw means.",
        claim:
          "The grains are evenly spaced on the u rule: every height between 0 and 1 is as likely as any other, and none has fallen yet.",
      },
      {
        title: "Falling",
        prompt: "Watch where the grains crowd as they fall.",
        observe:
          "Moving from the first to the second step lets the grains fall: each runs across to the curve F(x) at its own height and drops straight to the floor, where it stacks into a pile. n climbs from 0 towards 2,000 while you hold the step, and the landings crowd together where the curve is steep.",
        claim:
          "The grains crowd where the ramp F(x) is steep: the pile's columns grow tallest under the steepest part of the ramp, because many u-heights map into one narrow stretch of x.",
      },
      {
        title: "The pile",
        prompt: "Compare the pile with the density curve.",
        observe:
          "At n = 2,000 the true density is drawn over the pile and the pile is shaded. The columns follow the curve closely: tall under the steep parts of F(x), short under the flat parts.",
        claim:
          "At 2,000 seeded draws the pile follows the density curve column by column: the pile is the density, built up one grain at a time.",
      },
      {
        title: "Exponential",
        prompt: "Find where the steep part of the new ramp sends the grains.",
        observe:
          "The curve is swapped for the exponential: steep at the left, flattening out to the right. The grains now crowd at the left and thin out to the right. Same method, different distribution.",
        claim:
          "On the exponential ramp the steep part is at the left, so the grains crowd at the left and the pile thins away to the right: the crowd follows the slope, not the shape.",
      },
      {
        title: "Two humps",
        prompt: "Find the flat stretch of the ramp, and the gap it leaves.",
        observe:
          "Swapped again, this time for a mixture of two Gaussians. Its curve climbs twice, with a flat stretch between the humps; few grains land in the gap, so the pile is thin there.",
        claim:
          "Between the two humps the ramp is flat, so few grains land there: the pile leaves a thin gap under the flat stretch.",
      },
      {
        title: "Steep is dense",
        prompt: "Read Fig. 3: equal drops, unequal landings.",
        observe:
          "Fig. 3 appears: five equally spaced u-lines meet the curve where it is steep and where it is flat. Where it is steep, the landing points sit close together on the x axis; where it is flat, they spread out. Equal drops, unequal landings.",
        claim:
          "Five equally spaced u-lines land at unequal gaps on the x axis: equal drops in u become unequal landings in x, and the crowd of landings is the density.",
      },
    ],
    codex: [
      "The vertical scale on the left holds u, the uniform draw, with its grains evenly spaced; the curve is the cumulative distribution F(x). Each grain runs across to the curve at its own height and drops straight to the floor, where it stacks into a pile, one column per bin. The last twelve grains keep their paths so you can follow them; older grains are just dots in the pile. Fig. 1 shows the curve on its own with a slope triangle at one point, with p(x) = F′(x) written underneath; Fig. 3 zooms in on five equally spaced u-lines meeting the curve where it is steep and where it is flat.",
      "Inverse-transform sampling. A height u on the rule is a chance; the ramp answers with the x whose cumulative probability is u — F⁻¹(u). Where the ramp is steep, many heights map into a narrow stretch of x, so grains crowd there; where it is flat, the same heights spread over a wide stretch. The pile's height is therefore the ramp's slope, the density p(x): the chute converts equal chances in u into unequal landings in x, and the crowd of landings traces the density exactly.",
      "Exact. Every grain is a seeded inverse-CDF draw, so the same seed gives the same pile, and the density curve is the distribution's own p(x), not a fit to the pile. The pile is a sample of 2,000 draws, so it wobbles around the curve by the usual sampling error; that wobble is expected, not a bug.",
    ],
    assumptions: [
      "Nothing is approximated. Every grain is a seeded inverse-CDF draw, so the same seed gives the same pile, and the curve is the distribution's own p(x), not a fit.",
      "Distributions are drawn on a bounded window (−4 to 4); tails beyond it are clipped from the picture but included in the CDF. The two-hump shape is a mixture of two Gaussians whose inverse CDF is found numerically by bisection.",
      "The pile is a sample of 2,000 draws: it wobbles about the true density by the sampling error, which Fig. 3 explains.",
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
    interaction:
      "Drag the slider through six steps. A thousand people sit in a 40 by 25 grid of squares: the ill ones are cross-hatched, and a positive test shades a square. At the fourth step every negative square is cleared away and the circle on the right counts what is left; moving from the fourth to the fifth step raises the prevalence from 1% to 20%, and at the sixth the positives are tested again. Stop at the fifth step with the prevalence at 10% or more.",
    technique: "webgl",
    prerequisites: ["distributions-and-sampling"],
    status: "live",
    phase: 2,
    inAI:
      "Classifier outputs are posteriors; spam filters are naive Bayes; classifier-free guidance in diffusion is Bayes' rule on scores; calibration asks whether a model's posteriors can be trusted.",
    minutes: 7,
    tags: ["prior", "posterior", "likelihood", "base rate", "sensitivity", "specificity"],
    maths: [
      { label: "Bayes' rule", tex: tex`P(H \mid E) = \frac{P(E \mid H)\,P(H)}{P(E)} = \frac{P(E \mid H)\,P(H)}{P(E \mid H)P(H) + P(E \mid \neg H)P(\neg H)}` },
      { label: "In counts", tex: tex`P(\text{ill} \mid +) = \frac{\text{ill and positive}}{\text{all positive}} = \frac{9}{59} \approx 15\%` },
      { label: "A second test", tex: tex`\frac{P(H \mid E_1, E_2)}{P(\neg H \mid E_1, E_2)} = \frac{P(H)}{P(\neg H)} \cdot \frac{P(E_1 \mid H)}{P(E_1 \mid \neg H)} \cdot \frac{P(E_2 \mid H)}{P(E_2 \mid \neg H)}` },
    ],
    steps: [
      {
        title: "The population",
        prompt: "Count the ill: how rare is it?",
        observe:
          "A thousand people, each a small square in a 40 by 25 grid. At a prevalence of 1%, ten of them are ill and are cross-hatched; the other 990 have single hatching. The prior bar in Fig. 1 is marked at 1%.",
        claim: "Ten squares of a thousand are cross-hatched: before any test, the chance that a person is ill is 1%.",
      },
      {
        title: "The test finds the ill",
        prompt: "Find the one the test missed.",
        observe:
          "The test has a sensitivity of 90%, so nine of the ten ill squares are shaded: they tested positive. One ill square stays unshaded. That is the false negative.",
        claim: "Nine of the ten ill squares are shaded and one is not: a sensitivity of 90% finds nine ill people in ten and misses the tenth.",
      },
      {
        title: "False alarms",
        prompt: "Compare the shaded healthy squares with the shaded ill ones.",
        observe:
          "The specificity is 95%, so 5% of the 990 healthy people test positive too. About fifty single-hatched squares are shaded, scattered through the grid. The tally under the grid reads ill 10, positive 59, ill and positive 9.",
        claim: "Fifty healthy squares are shaded against nine ill ones: when the illness is rare, false alarms outnumber true positives more than five to one.",
      },
      {
        title: "The posterior",
        prompt: "Read the chance that a positive person is ill.",
        observe:
          "Every negative square is cleared away. What remains is everyone who tested positive. The circle gathers the 59 positives into one block, ill ones first: 9 of 59. The posterior bar in Fig. 1 is marked at 15%.",
        claim: "Of the 59 people who test positive, 9 are ill: the chance that a positive person is ill is 9 of 59, about 15%, counted rather than computed.",
      },
      {
        title: "A commoner illness",
        prompt: "Watch the posterior climb with the prior.",
        observe:
          "Moving from the fourth to the fifth step raises the prevalence from 1% to 20%, and the grid is redrawn at each new value. At 20%, 200 squares are ill and 180 of them test positive, against 40 false alarms: 180 of 220 positives are ill. The posterior bar climbs past 80%.",
        claim: "With the same test, a prevalence of 20% makes 180 of 220 positives ill, about 82%: the evidence did not change, the prior did, and the posterior followed it.",
      },
      {
        title: "Test again",
        prompt: "Read the posterior after two positives.",
        observe:
          "Back at 1%, the 59 positives are tested again, with errors independent of the first test. A second, smaller grid holds those 59: about 8 of the 9 ill test positive again, and about 3 of the 50 well. 8 of 11 are ill.",
        claim: "After two positive tests, 8 of the 11 who remain are ill, about 73%: the first posterior became the second test's prior.",
      },
    ],
    codex: [
      "A thousand people, each a small square in a 40 by 25 grid. The ill are cross-hatched; the healthy have single hatching. A positive test shades a square, whether the person is ill or not. Fig. 1 has two bars, prior and posterior, from 0 to 100%; Fig. 3, the circle, gathers only the positives into one block, ill ones first, so you can read the posterior as a count.",
      "Bayes' rule is a count of the people who are left. A positive result rules out everyone who tested negative; the chance of being ill is then the ill share of those who remain: ill and positive over all positive. When the illness is rare, the few true positives are swamped by false alarms from the many well people, so a good test still gives a modest posterior. Raise the prior and the same test becomes convincing; test the positives again and the first posterior becomes the next prior.",
      "Exact, in counts. Every number shown is an expected count, rounded to whole people so the groups still add up (to 1,000, or to 59 for the second test); 9 of 59 is 15.3%, where the formula gives 15.4%, and 8 of 11 is 73%, where it gives 76%. The second test assumes its errors are independent of the first.",
    ],
    assumptions: [
      "The squares are expected counts, rounded to whole people so the groups still add up. The rounding moves the posteriors by a few percent at most.",
      "Sensitivity (90%) and specificity (95%) are treated as known exactly; real tests report them with uncertainty.",
      "The second test's errors are independent of the first's, given whether the person is ill. Real repeat tests are often correlated, which makes a second positive worth less.",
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
    interaction:
      "Drag the slider through six steps. Each grain in the pile is the mean of n draws from the distribution shown above it; at each step the pile of 1,500 means is redrawn for a larger n: 1, 2, 5, then 30. At the sixth step, the buttons (or keys [ and ]) choose the starting distribution: exponential, two humps, uniform or a spike. Stop at the sixth step after trying at least two distributions.",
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
        title: "The parent",
        prompt: "Look how lopsided the parent is.",
        observe:
          "The top band holds the parent density, hatched under its curve: an exponential, tall at the left edge and trailing away to the right. Its mean μ is about 0.19 and its spread σ about 0.18. The pile below is empty.",
        claim: "The exponential parent is piled against its left edge with a long tail to the right: nothing about it looks like a bell.",
      },
      {
        title: "n = 1",
        prompt: "Compare the pile with the parent.",
        observe:
          "With n = 1 each grain is the mean of a single draw, which is just the draw. The pile of 1,500 grains takes the parent's own shape: a cliff at the left, a tail to the right.",
        claim: "The mean of one draw is the draw itself, so the pile at n = 1 is the parent again, lopsided and all.",
      },
      {
        title: "n = 2",
        prompt: "Find the corner that disappeared.",
        observe:
          "Each grain is now the balance point of two draws. Two small draws are needed to land near zero, so the pile no longer stands tallest at the left edge: the cliff has become a rounded rise, and the peak has moved inward.",
        claim: "At n = 2 the sharp corner at the left edge is gone: the pile's peak moves away from zero, because landing there needs both draws to be small.",
      },
      {
        title: "n = 5",
        prompt: "Check the pile against the bell.",
        observe:
          "At n = 5 the pile is nearly symmetric, and the normal curve N(μ, σ²/5) is drawn over it, with the pile shaded. The pile follows the curve closely; a slight lean to the right is all that is left of the tail.",
        claim: "Five draws per mean already make a pile that follows the normal curve N(μ, σ²/n) closely, with only a slight lean left over from the parent's tail.",
      },
      {
        title: "n = 30",
        prompt: "Read how much narrower the pile is.",
        observe:
          "At n = 30 the pile is a narrow bell centred on μ. Fig. 3 compares the spread of the pile with σ/√30, about 0.033: the means are about five and a half times (√30) narrower than the parent.",
        claim: "At n = 30 the pile's spread matches σ/√30, about 0.033: averaging 30 draws narrows the spread by √30, about five and a half times.",
      },
      {
        title: "Any parent",
        prompt: "Find a parent that does not make a bell.",
        observe:
          "The buttons choose the starting distribution: exponential, two humps, uniform or a spike. At n = 30 each pile is a bell centred on its own parent's mean, two humps included; the spike's bell is only very narrow, because its parent has very little spread.",
        claim: "Every starting distribution here makes a bell at n = 30, even the two-hump one; only the width changes, as σ/√n. A distribution that never makes a bell would need infinite variance, which nothing on [0, 1] can have.",
      },
    ],
    codex: [
      "A pile of means. The top band shows the starting distribution, hatched under its curve; the bottom band, on the same x axis, holds 1,500 grains, each the mean of n draws from it, stacked in columns. Fig. 1 shows a single draw of n: the n dots on a line and a pivot under their balance point. From n = 5 the normal curve N(μ, σ²/n) is drawn over the pile, and Fig. 3 compares a bar showing the pile's spread with σ/√n.",
      "Two theorems are at work. The law of large numbers says the mean of n draws settles on the parent's mean μ, so the pile gathers around μ. The central limit theorem says how it gathers: the spread shrinks like σ/√n, and the shape turns into the same bell whatever the parent was, because the lopsided parts of many draws cancel in the sum. Corners and tails survive one draw, soften by two, and are nearly gone by five.",
      "Exact. Every grain is the mean of n seeded draws, so the same seed gives the same pile; the curve is N(μ, σ²/n) from the distribution's own μ and σ, not a fit to the pile. All the distributions live on [0, 1] and so have finite variance, which the central limit theorem needs; one with infinite variance, such as the Cauchy, never makes a bell.",
    ],
    assumptions: [
      "Nothing is approximated. Each grain is the mean of n seeded draws, and the curve is N(μ, σ²/n) computed from the distribution, not fitted to the pile.",
      "Parents live on [0, 1] and are drawn as 32-bin histograms, uniform within each bin, so they always have a finite mean and variance (the central limit theorem needs that).",
      "The pile holds 1,500 means; small wiggles in it are sampling noise, not failures of the theorem.",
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
