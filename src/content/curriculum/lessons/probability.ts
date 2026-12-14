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
      "Step through six steps. Evenly spaced grains wait along the vertical u-rule at the left. Hold the hopper gate to pour grain across the carved ramp board F(x) and down into the forty floor bins; hold until at least 1,000 grains have fallen at the second step. Between later steps the board is swapped for an exponential ramp and then a two-hump mixture.",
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
          "Evenly spaced grains rest along the vertical u-rule from 0 to 1, and the floor bins are empty. Every height between 0 and 1 is held with the same weight — the hopper's uniform supply before the gate opens.",
        claim:
          "The grains are evenly spaced on the u rule: every height between 0 and 1 is as likely as any other, and none has fallen yet.",
      },
      {
        title: "Falling",
        prompt: "Hold the gate and watch where the grains crowd as they fall.",
        observe:
          "Hold the slide gate across the hopper's throat to pour: grains cross to the carved ramp board F(x) at their own u-height and drop from its underside into the floor bins. As n climbs toward 2,000, landings crowd under the steepest stretch of the board.",
        claim:
          "The grains crowd where the ramp F(x) is steep: the pile's columns grow tallest under the steepest part of the ramp, because many u-heights map into one narrow stretch of x.",
      },
      {
        title: "The pile",
        prompt: "Compare the pile with the density curve.",
        observe:
          "At n = 2,000 the true density curve p(x) is laid over the shaded columns and the area beneath it is filled. The columns track the curve: tall under the steep shoulder of the board, short under the flat ends.",
        claim:
          "At 2,000 seeded draws the pile follows the density curve column by column: the pile is the density, built up one grain at a time.",
      },
      {
        title: "Exponential",
        prompt: "Find where the steep part of the new board sends the grains.",
        observe:
          "A new ramp board is cut in — steep at the left edge and flattening away to the right. Under the same pour the crowd shifts to the left and the pile thins rightward.",
        claim:
          "On the exponential ramp the steep part is at the left, so the grains crowd at the left and the pile thins away to the right: the crowd follows the slope, not the shape.",
      },
      {
        title: "Two humps",
        prompt: "Find the flat stretch of the board, and the gap it leaves.",
        observe:
          "Swapped again for a mixture board with two climbs and a flat stretch between them. Few grains land under the flat stretch, leaving a visible thin gap between the two humps of the pile.",
        claim:
          "Between the two humps the ramp is flat, so few grains land there: the pile leaves a thin gap under the flat stretch.",
      },
      {
        title: "Steep is dense",
        prompt: "Read the panel: equal drops, unequal landings.",
        observe:
          "The Fig. 3 panel appears at the upper right: five equally spaced drops from a flat u-line meet a steep stretch and a flat stretch of the curve, landing at unequal gaps on the axis below. Equal drops in u become unequal landings in x, and the crowd of landings is the density.",
        claim:
          "Five equally spaced u-lines land at unequal gaps on the x axis: equal drops in u become unequal landings in x, and the crowd of landings is the density.",
      },
    ],
    codex: [
      "The vertical u-rule on the left holds the uniform supply of grains from 0 to 1, released through the hopper's slide gate onto the carved ramp board F(x). Each grain runs across to the board at its own u-height and drops from the board's underside into forty floor bins across the window −4 to 4, stacking into shaded columns. The last twelve grains keep their thin trail paths so you can follow them; at 2,000 grains the true density p(x) is laid over the pile. Fig. 3 at the upper right shows five equally spaced drops meeting a steep and a flat stretch of the curve, with unequal landing gaps below.",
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
    question: "Why can a positive test still leave a low chance of the condition?",
    summary:
      "Bayes' rule turns a prior and a likelihood into a posterior. Filter a population to positive results and compare the affected and unaffected contributions to the denominator.",
    interaction:
      "Keep the positives, pin a comparison and change prevalence at fixed test rates. The count table shows the exact working. Test rates and a repeat test are optional.",
    technique: "canvas",
    prerequisites: ["distributions-and-sampling"],
    status: "live",
    phase: 2,
    inAI:
      "Precision is the fraction of predicted positives that actually belong to the target class. It depends on prevalence as well as the true-positive and false-positive rates.",
    minutes: 7,
    tags: ["prior", "posterior", "likelihood", "base rate", "sensitivity", "specificity"],
    maths: [
      { label: "Bayes' rule", tex: tex`P(H \mid E) = \frac{P(E \mid H)\,P(H)}{P(E)} = \frac{P(E \mid H)\,P(H)}{P(E \mid H)P(H) + P(E \mid \neg H)P(\neg H)}` },
      { label: "In expected counts", tex: tex`P(\text{affected} \mid +) = \frac{\text{affected and positive}}{\text{all positive}} = \frac{9}{58.5} \approx 15.38\%` },
      { label: "A second test", tex: tex`\frac{P(H \mid E_1, E_2)}{P(\neg H \mid E_1, E_2)} = \frac{P(H)}{P(\neg H)} \cdot \frac{P(E_1 \mid H)}{P(E_1 \mid \neg H)} \cdot \frac{P(E_2 \mid H)}{P(E_2 \mid \neg H)}` },
    ],
    steps: [
      {
        title: "The population",
        prompt: "How many observations are affected before the test?",
        observe:
          "At 1% prevalence, 10 of 1,000 expected observations are affected.",
        claim:
          "Before seeing the result, the chance that a randomly chosen observation is affected is 1%.",
      },
      {
        title: "Affected positives",
        prompt: "Keep the positives and look at the affected contribution.",
        observe:
          "The positive group includes 9 of the 10 expected affected observations.",
        claim:
          "Sensitivity of 90% selects nine affected cases out of ten in expectation.",
      },
      {
        title: "False alarms",
        prompt: "Compare the unaffected and affected contributions.",
        observe:
          "Among 990 unaffected observations, a 5% false-positive rate yields an expected 49.5 positives.",
        claim:
          "The much larger unaffected group supplies more positives despite its lower positive rate.",
      },
      {
        title: "The posterior",
        prompt: "What share of all positives is affected?",
        observe:
          "The expected positive total is 58.5, made up of 9 affected and 49.5 unaffected cases.",
        claim:
          "The affected share of positives is 9 divided by 58.5, or about 15.38%.",
      },
      {
        title: "Higher prevalence",
        prompt: "Compare the positive group at higher prevalence.",
        observe:
          "At 20% prevalence, the same rates give 180 affected positives and 40 unaffected positives.",
        claim:
          "Changing the prior to 20% raises the affected share of positives to 180 divided by 220.",
      },
      {
        title: "Test again",
        prompt: "What share of the twice-positive group is affected?",
        observe:
          "With conditional independence and the same test rates, 8.1 affected and 2.475 unaffected cases are expected to test positive twice.",
        claim:
          "The first posterior becomes the prior for the repeat. The affected share becomes 8.1 divided by 10.575.",
      },
    ],
    codex: [
      "Group 1,000 expected observations by true class. Applying the test selects a share of each class: sensitivity selects affected cases, and the false-positive rate selects unaffected cases.",
      "Bayes' rule asks what fraction of the selected group came from the affected class. When prevalence is low, false alarms from the much larger unaffected class can outnumber the true positives. If there are no positives, the conditional probability is undefined.",
      "The counts are expectations, which can be fractional. For a repeat, use the first positive group and apply the same rates under conditional independence.",
    ],
    assumptions: [
      "The observations and rates are synthetic. Counts are expectations in an illustrative population of 1,000.",
      "Sensitivity and the false-positive rate are held fixed as prevalence changes.",
      "The two test results are independent given the true class in the repeat example.",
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
      "Turn the crank beside the weighbridge through four notches — 1, 2, 5, then 30 scoops per sack. Each sack is weighed on the plank bridge and chalked onto the plaster wall as a tally stroke, 1,500 sacks per setting. On the sixth step, pick among the four grain scoops on the shelf (or press [ and ]) — exponential, two kinds mixed, level or a spike — and watch every grain chalk a bell at 30 scoops.",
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
          "Above the weighbridge, the grain bin shows the parent density: an exponential, tall at the left edge and trailing away to the right. Its mean μ is about 0.19 and its spread σ about 0.18. The plaster wall at the right is still blank.",
        claim: "The exponential parent is piled against its left edge with a long tail to the right: nothing about it looks like a bell.",
      },
      {
        title: "n = 1",
        prompt: "Compare the tally with the parent.",
        observe:
          "With the crank at 1 scoop per sack, each sack's weight is a single draw from the bin. All 1,500 sacks chalk their weights onto the wall in 48 columns, and the tally wears the parent's own shape: a cliff at the left, a tail to the right.",
        claim: "The mean of one draw is the draw itself, so the pile at n = 1 is the parent again, lopsided and all.",
      },
      {
        title: "n = 2",
        prompt: "Find the corner that disappeared.",
        observe:
          "Turn the crank to 2 scoops per sack. Landing near zero now needs both scoops to be small, so the tally no longer stands tallest at the left edge: the sharp cliff becomes a rounded rise, and the peak moves inward.",
        claim: "At n = 2 the sharp corner at the left edge is gone: the pile's peak moves away from zero, because landing there needs both draws to be small.",
      },
      {
        title: "n = 5",
        prompt: "Check the tally against the bell.",
        observe:
          "At 5 scoops per sack the tally is nearly symmetric, and the normal curve N(μ, σ²/5) is drawn in red chalk over the shaded columns. The tally follows the curve closely, with only a slight lean to the right.",
        claim: "Five draws per mean already make a pile that follows the normal curve N(μ, σ²/n) closely, with only a slight lean left over from the parent's tail.",
      },
      {
        title: "n = 30",
        prompt: "Read how much narrower the tally is.",
        observe:
          "At 30 scoops per sack the chalk tally is a narrow bell centred on μ. Beneath the wall, σ/√30 ≈ 0.033 is written alongside a spread bar comparing the parent's width with the tally's: about five and a half times (√30) narrower.",
        claim: "At n = 30 the pile's spread matches σ/√30, about 0.033: averaging 30 draws narrows the spread by √30, about five and a half times.",
      },
      {
        title: "Any parent",
        prompt: "Find a grain that does not make a bell.",
        observe:
          "The shelf of four grain scoops is now live: exponential, two kinds mixed, level, or a single spike. At 30 scoops per sack, every grain chalks a bell centred on its own mean — two kinds included; the spike's bell is only very narrow because its parent has very little spread.",
        claim: "Every starting distribution here makes a bell at n = 30, even the two-hump one; only the width changes, as σ/√n. A distribution that never makes a bell would need infinite variance, which nothing on [0, 1] can have.",
      },
    ],
    codex: [
      "The mill's weighbridge and chalk wall. Above, the grain bin shows the starting distribution under its density curve, feeding a scoop wheel. A plank bridge on a stone fulcrum weighs each sack of n scoops and sends its weight up a chute to a plaster wall of 48 columns, where 1,500 sacks are chalked as tally strokes. A geared crank sets n to 1, 2, 5 or 30 scoops. From n = 5, the normal curve N(μ, σ²/n) is drawn in red chalk over the tally, and at n = 30 a comparison bar sets the parent's spread against σ/√30.",
      "Two theorems are at work. The law of large numbers says the mean of n draws settles on the parent's mean μ, so the pile gathers around μ. The central limit theorem says how it gathers: the spread shrinks like σ/√n, and the shape turns into the same bell whatever the parent was, because the lopsided parts of many draws cancel in the sum. Corners and tails survive one draw, soften by two, and are nearly gone by five.",
      "Exact. Every grain is the mean of n seeded draws, so the same seed gives the same pile; the curve is N(μ, σ²/n) from the distribution's own μ and σ, not a fit to the pile. All the distributions live on [0, 1] and so have finite variance, which the central limit theorem needs; one with infinite variance, such as the Cauchy, never makes a bell.",
    ],
    assumptions: [
      "Nothing is approximated. Each sack weight is the mean of n seeded draws, and the red chalk curve is N(μ, σ²/n) computed from the distribution, not fitted to the tally.",
      "Parents live on [0, 1] and are drawn as 32-bin histograms, uniform within each bin, so they always have a finite mean and variance (the central limit theorem needs that).",
      "The chalk wall holds 1,500 sacks; small wiggles in the tally are sampling noise, not failures of the theorem.",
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
    interaction: "Drag the grain sacks — truth on the floor, belief on the mezzanine — and watch the chalk slats price a wrong guess in bits.",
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
        prompt: "Drag the belief sacks on the mezzanine and read what a wrong guess costs under each one.",
        observe: "A sack you priced at ½ costs one bit of surprise, at ¼ two bits, at 1/1024 ten. Confident wrong guesses are expensive.",
        claim: "Halving your belief probability adds exactly 1 bit of surprise: −log₂(q) climbs steeply as q approaches zero.",
      },
      {
        title: "Entropy is the unavoidable part",
        prompt: "Drag the truth sacks toward level grain, then toward one crop brim-full.",
        observe: "The unavoidable slat reads log₂ 5 ≈ 2.32 bits for level grain across five crops, and zero for one certain crop — the floor keeps even that reading finite.",
        claim: "Entropy H(p) peaks at log₂ 5 ≈ 2.32 bits when all five crops are equally likely and falls to 0 bits when one outcome is certain.",
      },
      {
        title: "KL is the price of being wrong",
        prompt: "Turn the transfer wheel to pour the truth into the belief, then nudge one sack away.",
        observe: "The gap slat shuts to zero only when the two rows match — then it reopens on a nudge. Nudge the truth while the belief follows nothing and the gap changes anyway: it is not a distance.",
        claim: "KL divergence D_KL(p ‖ q) = H(p, q) − H(p) is strictly positive whenever q differs from p, and vanishes only when q = p.",
      },
      {
        title: "This is the training loss",
        prompt: "Fill the wheat sack to the brim so the truth is one crop.",
        observe: "With the truth certain, cross-entropy is just the slate under that crop's sack — the loss a language model minimises for every token. Perplexity is 2 to that power.",
        claim: "When the true distribution is one-hot on wheat, cross-entropy collapses to −log₂ q(wheat), the exact per-token negative log-likelihood loss.",
      },
    ],
    codex: [
      "Five crops sit in two rows of grain sacks: the floor row is the true distribution p, and the mezzanine row is your belief q. Below each mezzanine sack hangs a slate showing its individual surprise −log₂ q(x) in bits. On the right, three boards stack unavoidable entropy H(p), the excess KL gap D_KL(p ‖ q), and total paid cross-entropy H(p, q); the transfer wheel pours p directly into q.",
      "Every event x carries surprise −log₂ q(x) bits when encoded with belief q. Averaging those surprises under the true frequencies p gives cross-entropy H(p, q) = H(p) + D_KL(p ‖ q). Because D_KL(p ‖ q) ≥ 0 by Gibbs' inequality, you can never beat the source's own entropy H(p), and every mismatch between belief and truth adds strictly positive extra bits.",
      "Exact in bits (base-2 logarithm), with a probability floor of 0.001 on q so −log₂ q(x) stays finite near zero. Deep-learning frameworks typically use natural logarithms (nats), which rescales every board by a constant factor of ln 2 without changing where the minimum lies.",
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
    interaction:
      "Step through four steps. The carriage slides along the rack's rail to set where the sieve hangs; the wheel chooses among five meshes of coarsening wire. Every heap on the floor sends one stem up to the sieve, and the balance at the rack's foot weighs their product in nats. Drag the star on the ploughed loss field to set both at once, or pump the bellows to roll the estimate downhill one gradient step at a time. The lever adds the stray sack — the outlier — to the day's heaps.",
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
        title: "Each heap votes",
        prompt: "Slide the carriage and watch the stems.",
        observe: "Every heap sends one stem up to the hanging sieve — its length is that heap's chance under the mesh. Slide the carriage and the stems rise and fall together; the balance weighs their product as a sum of logs, in nats. A heap caught in the sieve's tail gets a stub of a stem, and the whole scale tips down: one bad heap can sink the day.",
        claim: "Each data point contributes p(xᵢ | μ, σ) to the joint likelihood; sliding μ towards the sample mean raises the stems together and lowers the negative log-likelihood.",
      },
      {
        title: "Spread is a trade-off",
        prompt: "Change the mesh in and out.",
        observe: "A mesh too coarse spreads the sieve thin: nearly every stem shrinks, while only the far tails fatten to cover their distance. A mesh too fine starves the outskirts — the outermost heaps' stems shrink to a hair. The mesh that keeps every stem alive is the data's own spread.",
        claim: "Too small a σ crushes tail likelihoods while too large a σ flattens the peak; the MLE σ̂ balances both at the sample standard deviation.",
      },
      {
        title: "A landscape of parameters",
        prompt: "Drag the star, or pump the bellows downhill.",
        observe: "The ploughed field at the lower right is the loss: every setting of carriage and mesh has a cost, furrowed every half nat. Drag the star or pump the bellows and the estimate rolls downhill to the carved star — where the arithmetic puts it. The balance weighs the sum of every stem's log, so on a heavier day each wrong setting costs more nats.",
        claim: "Following the negative gradient of average NLL in (μ, σ) space converges directly to the closed-form MLE (μ̂, σ̂).",
      },
      {
        title: "Outliers pull",
        prompt: "Weigh the day's heaps and the stray sack.",
        observe: "Call in the stray sack at 4.6 and every stem is re-weighed across twenty-nine heaps. The centre slides toward the sack and the hung mesh steps coarser to cover it: the spread jumps from 0.69 to 0.92, a third wider, and the carved star moves to meet them. Maximum likelihood trusts every heap it is given — one bad heap drags the whole estimate toward itself.",
        claim: "Because Gaussian NLL penalises squared distance (xᵢ − μ)², a single far outlier pulls both μ̂ and σ̂ noticeably towards it.",
      },
    ],
    codex: [
      "Twenty-eight data heaps sit along the x-axis, each sending a vertical stem up to the Gaussian density curve p(x | μ, σ). Sliding the carriage moves the mean μ and turning the wheel changes the spread σ, while the balance weighs the average negative log-likelihood in nats. At lower right, a contour map of the loss over (μ, σ) marks the exact MLE with a star; the bellows takes one gradient step downhill and the lever brings in an outlier at x = 4.6.",
      "Maximising the product of independent likelihoods ∏ p(xᵢ | μ, σ) is equivalent to minimising the average negative log-likelihood −(1/n) ∑ ln p(xᵢ | μ, σ). For a Gaussian, setting the partial derivatives with respect to μ and σ to zero yields the sample mean μ̂ and sample standard deviation σ̂. Because the log-density falls quadratically in the tails, an extreme outlier incurs a huge penalty unless μ shifts and σ widens to cover it.",
      "Exact for the 28 fixed data points (29 with the outlier). The variance estimate divides by n rather than n − 1, which is the exact MLE and carries the classic (n − 1)/n finite-sample bias. Loss is measured in nats (natural log).",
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
