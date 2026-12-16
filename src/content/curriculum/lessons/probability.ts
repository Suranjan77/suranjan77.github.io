import type { Lesson } from "../types";

const tex = String.raw;

export const probabilityLessons: readonly Lesson[] = [
  {
    slug: "distributions-and-sampling",
    track: "probability",
    order: 1,
    title: "Distributions and sampling",
    question: "If you pick one adult at random, how tall will they be?",
    summary: "Line everyone up from shortest to tallest and pick a random place in the line. This is inverse transform sampling, one standard way computers draw a number from a distribution.",
    interaction: "Pick people at random from a line of 1,000 adults sorted by height and watch their heights pile up. Split the line into quarters to see where heights are crowded.",
    technique: "svg",
    prerequisites: [],
    status: "live",
    phase: 1,
    inAI:
      "Every generative model samples. Language models draw the next token from a categorical distribution; diffusion models start from Gaussian noise; dropout and data augmentation are sampling too.",
    minutes: 6,
    tags: ["density", "quantile", "inverse transform sampling", "gaussian", "histogram", "heights"],
    featured: true,
    maths: [
      { label: "Picking a place", tex: tex`X=F^{-1}(U),\quad U\sim\mathrm{Uniform}(0,1)` },
      { label: "Why it works", tex: tex`P(F^{-1}(U)\le x)=P(U\le F(x))=F(x)` },
      { label: "Everyone", tex: tex`p(x)=\tfrac12\,\mathcal N(x;161.2,7.1^2)+\tfrac12\,\mathcal N(x;175.1,7.6^2)` },
    ],
    steps: [
      {
        title: "Pick one person",
        prompt: "Press Pick 1.",
        observe: "A random place in the line picks one person, and their height joins the pile.",
        claim: "A random place gives a random height.",
      },
      {
        title: "Pick 500",
        prompt: "Press Pick 500.",
        observe: "The pile takes the shape of the outline.",
        claim: "Picking random places reproduces the population's shape.",
      },
      {
        title: "Small piles are noisy",
        prompt: "Clear the picks, then press Pick 10.",
        observe: "The bars jump around the outline while the outline stays put.",
        claim: "A bar's wobble shrinks like one over the square root of the number of picks.",
      },
      {
        title: "Equal people, unequal heights",
        prompt: "Split the line into quarters.",
        observe: "The middle quarters span 7.2 and 7.6 cm; the outer quarters span 21.4 and 23.1 cm.",
        claim: "Where heights are crowded, a quarter of the people fits in a narrow range.",
      },
      {
        title: "Women only",
        prompt: "Switch the group to Women.",
        observe: "The outline is narrower and taller than for everyone.",
        claim: "The same line idea samples any shape.",
      },
      {
        title: "The middle person",
        prompt: "Move the place to 50%.",
        observe: "Person 501 of 1,000 is about 167.9 cm.",
        claim: "Half the line is shorter than the median.",
      },
    ],
    codex: [
      "Line everyone up from shortest to tallest and pick a random place in the line. This is inverse transform sampling, one standard way computers draw a number from a distribution.",
      "A random place gives a random height.",
      "Picking random places reproduces the population's shape.",
      "Where heights are crowded, a quarter of the people fits in a narrow range.",
      "Half the line is shorter than the median.",
    ],
    assumptions: [
      "Heights for adults aged 20 and over follow a normal curve for each sex, fitted to CDC NHANES August 2021–August 2023 percentiles. Every published percentile is within 0.41 cm of the curve.",
      "Everyone means equal numbers of women and men.",
      "Picks are seeded, so the same link shows the same pile. A pick chooses one of the 1,000 people, so the tallest possible pick is the tallest person in the line.",
      "When a cumulative curve has a flat stretch (a range nobody has), the first x reaching the place is used, so empty ranges are never picked.",
    ],
    references: [
      { label: "CDC NCHS, Anthropometric Reference Data, Aug 2021–Aug 2023 (Series 3, No. 50), Table 7", href: "https://www.cdc.gov/nchs/data/series/sr_03/sr03-050.pdf" },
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
      "Switch between positive results and affected observations. Pin a comparison and change prevalence at fixed test rates.",
    technique: "svg",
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
    summary: "One running average can settle near the population mean while a distribution of repeated averages narrows. Change sample size and repetition count independently.",
    interaction: "Add draws to every row or add independent rows of the existing size. Follow one row’s mean into the distribution and compare raw and standardised axes.",
    technique: "svg",
    prerequisites: ["distributions-and-sampling"],
    status: "live",
    phase: 2,
    inAI:
      "Mini-batch gradients are sample means; their noise shrinks like 1/√batch. Monte Carlo estimates, evaluation error bars and the Gaussian noise in diffusion all lean on these two theorems.",
    minutes: 7,
    tags: ["expectation", "variance", "law of large numbers", "central limit theorem", "monte carlo"],
    maths: [
      { label: "Expected sample mean", tex: tex`\mathrm E[\bar X]=1` },
      { label: "Standard deviation", tex: tex`\mathrm{SD}(\bar X)=1/\sqrt n` },
      { label: "Standardisation", tex: tex`Z=\sqrt n(\bar X-1)` },
    ],
    steps: [
      {
        title: "One draw per row",
        prompt: "Compare the histogram with the parent density.",
        observe: "Each deposited mean is its row’s only draw.",
        claim: "The n = 1 sampling distribution is the parent.",
      },
      {
        title: "Sixteen draws per row",
        prompt: "Follow a selected row into the distribution of averages.",
        observe: "The row deposits just one mean.",
        claim: "The theoretical row-mean standard deviation is 0.25.",
      },
      {
        title: "Sixty-four draws per row",
        prompt: "Extend each row while retaining its old observations.",
        observe: "The theoretical spread bracket halves on the same raw axis.",
        claim: "The sample size quadruples and the standard deviation halves.",
      },
      {
        title: "Standardise the means",
        prompt: "Change to the standardised x axis.",
        observe: "The centre and spread are expressed in units of mean standard deviations.",
        claim: "The central limit theorem applies to the standardised finite-variance means.",
      },
      {
        title: "Cauchy parent",
        prompt: "Compare the same number of draws from a Cauchy parent.",
        observe: "Some sample means can remain far away regardless of row size.",
        claim: "The finite-variance central limit theorem does not apply.",
      },
      {
        title: "More rows",
        prompt: "Add independent rows at the same sample size.",
        observe: "The selected row’s mean stays fixed.",
        claim: "More repetitions estimate the same sampling distribution.",
      },
    ],
    codex: [
      "One running average can settle near the population mean while a distribution of repeated averages narrows. Change sample size and repetition count independently.",
      "Add draws to every row or add independent rows of the existing size. Follow one row’s mean into the distribution and compare raw and standardised axes.",
      "The n = 1 sampling distribution is the parent.",
      "The theoretical row-mean standard deviation is 0.25.",
    ],
    assumptions: [
      "Exponential draws are independent with rate one, mean one and variance one.",
      "The Cauchy comparison has no population mean or standard deviation. The histogram reports observations outside its fixed axes.",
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
    summary: "Expected surprise is area: the data probability gives a width and the model surprise gives a height.",
    interaction: "Move a divider to reallocate model probability between neighbouring symbols. Compare gained and saved cost areas while the data weights stay fixed.",
    technique: "svg",
    prerequisites: ["distributions-and-sampling"],
    status: "live",
    phase: 2,
    inAI:
      "Cross-entropy is the loss that trains classifiers and language models; KL appears in VAEs, in RLHF's penalty and in knowledge distillation; perplexity is exponentiated cross-entropy.",
    minutes: 8,
    tags: ["entropy", "cross-entropy", "kl divergence", "softmax", "perplexity"],
    maths: [
      { label: "Entropy", tex: tex`H(p)=-\sum_i p_i\log_2p_i` },
      { label: "Cross-entropy", tex: tex`H(p,q)=-\sum_i p_i\log_2q_i` },
      { label: "Relative entropy", tex: tex`D_{\mathrm{KL}}(p\|q)=H(p,q)-H(p)` },
    ],
    steps: [
      {
        title: "Fixed data widths",
        prompt: "Adjust a divider in the three-symbol model.",
        observe: "Only two cost heights move and each width stays fixed.",
        claim: "Expected cost is probability times surprise.",
      },
      {
        title: "Saved and gained",
        prompt: "Compare q = (¾,¼) with the balanced data distribution.",
        observe: "The saving on A and the extra cost on B have opposite signs.",
        claim: "The net extra cost is about 0.208 bits per symbol.",
      },
      {
        title: "Reverse the weighting",
        prompt: "Give the data probabilities (¾,¼) and use a balanced model.",
        observe: "The widths now reflect the new data distribution.",
        claim: "Reversing the arguments changes KL.",
      },
      {
        title: "A missing prediction",
        prompt: "Give a possible outcome zero model probability.",
        observe: "Its cost rectangle continues above the display cap.",
        claim: "A positive data probability and zero model probability make cross-entropy infinite.",
      },
    ],
    codex: [
      "Expected surprise is area: the data probability gives a width and the model surprise gives a height.",
      "Move a divider to reallocate model probability between neighbouring symbols. Compare gained and saved cost areas while the data weights stay fixed.",
      "Expected cost is probability times surprise.",
      "The net extra cost is about 0.208 bits per symbol.",
    ],
    assumptions: [
      "The displayed quantities use bits per symbol. Multiply by ln 2 to express the same values in nats.",
      "A zero data mass contributes zero. A positive data mass with zero model mass gives infinite cross-entropy. The plot height is capped independently of the calculation.",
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
    summary: "Fit a Gaussian to fixed observations. Compare the contribution of each observation and the sum of their log densities.",
    interaction: "Slide the centre and widen the curve. Pin one fit and evaluate both on the same points while adding or removing an outlier.",
    technique: "svg",
    prerequisites: ["bayes-rule", "entropy-cross-entropy-kl"],
    status: "live",
    phase: 2,
    inAI: "Gaussian regression maximises the likelihood of fixed targets under an assumed noise model. With fixed variance this is equivalent to minimising squared error.",
    minutes: 7,
    tags: ["likelihood", "negative log-likelihood", "estimation", "gaussian"],
    maths: [
      { label: "Log likelihood", tex: tex`\ell(\mu,\sigma)=\sum_i\left[-\log\sigma-\tfrac12\log(2\pi)-\frac{(x_i-\mu)^2}{2\sigma^2}\right]` },
      { label: "Gaussian optimum", tex: tex`\hat\mu=\frac1n\sum_i x_i,\quad \hat\sigma^2=\frac1n\sum_i(x_i-\hat\mu)^2` },
    ],
    steps: [
      {
        title: "Point contributions",
        prompt: "Compare pinned and current densities at −1, 0 and 1.",
        observe: "Each point contributes one log-density term.",
        claim: "The variance estimate for these three points is 2/3.",
      },
      {
        title: "Widen the curve",
        prompt: "Widen from σ = 1 to σ = 2 at fixed μ = 0.",
        observe: "With the original points the total log likelihood falls.",
        claim: "Increasing width reduces the average density at these central observations.",
      },
      {
        title: "Add a distant point",
        prompt: "Keep both fits and add a fourth observation at x = 5.",
        observe: "That point gains more log density than the central points lose.",
        claim: "On the expanded data the width-two fit has the larger likelihood.",
      },
      {
        title: "All observations coincide",
        prompt: "Bring the mean to the repeated observation.",
        observe: "A narrower Gaussian can keep increasing likelihood.",
        claim: "No Gaussian with finite positive width attains a maximum for identical points.",
      },
    ],
    codex: [
      "Fit a Gaussian to fixed observations. Compare the contribution of each observation and the sum of their log densities.",
      "Slide the centre and widen the curve. Pin one fit and evaluate both on the same points while adding or removing an outlier.",
      "The variance estimate for these three points is 2/3.",
      "Increasing width reduces the average density at these central observations.",
    ],
    assumptions: [
      "The points are illustrative independent Gaussian observations under the fitted model.",
      "Log likelihood is in nats. The variance maximum likelihood estimate divides by n. When all observations coincide, the fitted density becomes unbounded as σ tends to zero.",
    ],
    references: [
      { label: "Wasserman, All of Statistics, ch. 9", href: "https://doi.org/10.1007/978-0-387-21736-9" },
      { label: "Goodfellow, Bengio & Courville, Deep Learning, §5.5: maximum likelihood estimation", href: "https://www.deeplearningbook.org/contents/ml.html" },
    ],
  },
];
