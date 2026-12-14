import type { Lesson } from "../types";

const tex = String.raw;

export const diffusionLessons: readonly Lesson[] = [
  {
    slug: "forward-noising",
    track: "diffusion",
    order: 1,
    title: "Forward noising",
    question: "Which two terms make the selected noisy pixel?",
    summary: "Scaled clean signal and signed Gaussian noise add before the renderer clips the displayed intensity.",
    interaction: "Scrub time at a fixed noise field and follow the signal, noise and sum for one selected pixel.",
    technique: "svg",
    prerequisites: ["lln-and-clt"],
    status: "live",
    phase: 3,
    inAI:
      "The forward process defines what every diffusion model learns to undo; the choice of schedule changes image quality and the number of sampling steps needed.",
    minutes: 7,
    tags: ["diffusion", "noise schedule", "gaussian", "snr", "ddpm"],
    maths: [
      { label: "Cumulative signal", tex: tex`A_t=\prod_{k=1}^t(1-\beta_k)` },
      { label: "Marginal sample", tex: tex`x_t=\sqrt{A_t}\,x_0+\sqrt{1-A_t}\,\epsilon` },
      { label: "Signal-to-noise ratio", tex: tex`\mathrm{SNR}=\frac{A_t}{1-A_t}` },
    ],
    steps: [
      {
        title: "Clean drawing",
        prompt: "Set t to zero.",
        observe: "The signal has full weight and the noise term is zero.",
        claim: "At A = 1 the clean signal coefficient is one and the Gaussian coefficient is zero.",
      },
      {
        title: "Pair the terms",
        prompt: "Scrub to an intermediate time.",
        observe: "The same clean value and noise draw get new scales.",
        claim: "At a fixed noise draw, changing A rescales both the clean and Gaussian terms.",
      },
      {
        title: "Cancellation",
        prompt: "Use t = .5 on the linear schedule with the centre pixel selected.",
        observe: "The positive signal and negative noise have equal magnitudes.",
        claim: "Terms with opposite signs and equal magnitudes add to exactly zero before intensity clipping.",
      },
      {
        title: "Change noise schedule",
        prompt: "Choose the cosine-squared curve for cumulative signal.",
        observe: "The square roots of the two coefficients reflect the new schedule.",
        claim: "A schedule changes when each cumulative signal level is reached, while the marginal formula stays the same.",
      },
      {
        title: "Resample noise",
        prompt: "Choose Resample noise at a fixed time.",
        observe: "The coefficients stay fixed while the Gaussian draw changes.",
        claim: "With the same time and schedule, the coefficients stay fixed for every draw.",
      },
    ],
    codex: [
      "The two amplitudes are square roots of cumulative signal and cumulative noise variance. Their signed contributions can cancel. The display clips intensities for drawing, while the labelled sum uses the model value before clipping.",
      "Keeping the marginal epsilon fixed links the pictures across noise levels. The chain mode instead draws a fresh independent innovation at each knot and shows the previous state’s contribution plus that innovation. Either construction has the same Gaussian marginal at each knot for an ordinary Gaussian field. The centre diagnostic in the fixed-field mode is constructed.",
    ],
    assumptions: [
      "The centre diagnostic uses constructed noise −1 until resampling. The other pixels use seeded standard-normal draws.",
      "Fixed noise couples marginal comparisons across time. The separate Markov view uses fresh innovations at each knot and shows the terms of the last transition.",
    ],
    references: [
      { label: "Ho, Jain & Abbeel, Denoising Diffusion Probabilistic Models (2020)", href: "https://arxiv.org/abs/2006.11239" },
      { label: "Nichol & Dhariwal, Improved Denoising Diffusion Probabilistic Models (2021)", href: "https://arxiv.org/abs/2102.09672" },
    ],
  },
  {
    slug: "score-and-denoising",
    track: "diffusion",
    order: 2,
    title: "Score and denoising",
    question: "Can the denoised mean sit where there was no clean point?",
    summary: "A posterior mean balances plausible clean sources. The observed density’s log slope gives the corresponding displacement.",
    interaction: "Move the noisy observation and compare its location with the posterior mean and the density tangent.",
    technique: "svg",
    prerequisites: ["forward-noising", "gradients"],
    status: "live",
    phase: 3,
    inAI:
      "Diffusion networks are trained to predict noise, which is score estimation; score-based generative models and flow matching are close relatives.",
    minutes: 8,
    tags: ["score", "denoising", "epsilon prediction", "vector field", "tweedie"],
    maths: [
      { label: "Additive observation", tex: tex`y=x+\sigma\epsilon,\quad\epsilon\sim\mathcal N(0,1)` },
      { label: "Posterior mean", tex: tex`\mathbb E[x\mid y]=y+\sigma^2\partial_y\log p(y)` },
    ],
    steps: [
      {
        title: "A point slightly right",
        prompt: "Start near the centre and move y to the right.",
        observe: "The right source receives more posterior weight.",
        claim: "For equally weighted symmetric sources with additive Gaussian noise, positive y favours the positive source.",
      },
      {
        title: "Balance at the midpoint",
        prompt: "Set y to zero at noise scale .6.",
        observe: "The source weights balance above an empty clean location.",
        claim: "With symmetric prior and symmetric noise, the conditional mean at zero lies between the two source locations.",
      },
      {
        title: "A stationary maximum",
        prompt: "Keep y at zero and raise the noise scale to 2.",
        observe: "The score remains zero while the log-density midpoint becomes a maximum.",
        claim: "A zero score identifies stationarity, while curvature distinguishes a local density minimum from a maximum.",
      },
      {
        title: "An extreme observation",
        prompt: "Move y far to the right.",
        observe: "The left log weight remains finite even when its share is very small.",
        claim: "Log-space normalisation can retain evidence for a source whose posterior share is smaller than plot resolution.",
      },
      {
        title: "Change density scale",
        prompt: "Switch between density and log density.",
        observe: "The tangent changes scale while the posterior weights stay fixed.",
        claim: "The log-density derivative is the density derivative divided by density, so the score keeps its definition in both views.",
      },
    ],
    codex: [
      "Multiply each clean source’s prior mass by the likelihood of observing y given that source. Divide by the sum of those weights. This gives two posterior probabilities, and their difference gives the mean when the source values are −1 and +1.",
      "Differentiating the log of the observed mixture gives the posterior mean minus the observation divided by the noise variance. At the midpoint symmetry makes the score zero. Small noise produces two separated peaks. Large noise can make the midpoint the maximum. The mean still need not be a clean sample.",
    ],
    assumptions: [
      "A clean point is equally likely to be −1 or +1. The noise convention is additive with positive standard deviation.",
      "Posterior weights are computed in log space. A positive posterior share below 0.0001% keeps a less-than label even when its plot bar is imperceptible.",
    ],
    references: [
      { label: "Song & Ermon, Generative Modeling by Estimating Gradients of the Data Distribution (2019)", href: "https://arxiv.org/abs/1907.05600" },
      { label: "Efron, Tweedie's Formula and Selection Bias (2011)", href: "https://doi.org/10.1198/jasa.2011.tm11181" },
    ],
  },
  {
    slug: "reverse-sampling",
    track: "diffusion",
    order: 3,
    title: "Reverse sampling",
    question: "How can one noisy point lead to several earlier states?",
    summary: "At each reverse transition, a component lottery chooses a clean source and a Gaussian offset gives one predecessor within that component.",
    interaction: "Fork one observation and replay the within-component offsets independently from the component draw.",
    technique: "svg",
    prerequisites: ["score-and-denoising"],
    status: "live",
    phase: 3,
    inAI:
      "Image, video and audio generators all sample this way; faster samplers and distillation trade steps for quality.",
    minutes: 8,
    tags: ["sampling", "ddpm", "ddim", "langevin", "reverse process"],
    maths: [
      { label: "Posterior variance", tex: tex`\tilde\beta_t=\beta_t\frac{1-A_{t-1}}{1-A_t}` },
      { label: "Posterior component centre", tex: tex`\tilde\mu_t=\frac{\sqrt{A_{t-1}}\beta_t}{1-A_t}x_0+\frac{\sqrt{\alpha_t}(1-A_{t-1})}{1-A_t}x_t` },
    ],
    steps: [
      {
        title: "Shared observation",
        prompt: "Inspect the 16 forks from a single noisy point.",
        observe: "The branches share the same starting value.",
        claim: "Conditioning on one noisy value leaves a distribution of plausible predecessors.",
      },
      {
        title: "Choose a branch",
        prompt: "Select a predecessor.",
        observe: "Its path passes through its chosen component centre.",
        claim: "In the exact toy kernel, sampling a clean component sets the predecessor Gaussian’s mean.",
      },
      {
        title: "Only replay offsets",
        prompt: "Replay Gaussian offsets only.",
        observe: "The component draw stays fixed on each branch.",
        claim: "An independent Gaussian replay changes within-component displacement while the same component lottery remains fixed.",
      },
      {
        title: "Last transition",
        prompt: "Select time 1.",
        observe: "Either clean endpoint can remain plausible with zero variance within each component.",
        claim: "The last reverse kernel can be stochastic over clean components even when its conditional variance within each is zero.",
      },
      {
        title: "Move the observation",
        prompt: "Compare at a nonzero observation.",
        observe: "Posterior component weights depend on the shared noisy value.",
        claim: "Each component’s posterior weight depends on the likelihood of the observation under that component.",
      },
      {
        title: "Take a reverse step",
        prompt: "Move the selected predecessor to the next starting time.",
        observe: "The new reverse transition is conditioned on that predecessor.",
        claim: "A sampled predecessor becomes the observed value for the next reverse transition.",
      },
    ],
    codex: [
      "First use the late observation to compute the two posterior probabilities of the clean sources. Sample one of them, then use the Gaussian conditioning coefficients to carry the selected clean source and the observation into the component’s predecessor mean.",
      "Replaying only the Gaussian innovation varies the predecessor around the same component centre. At time 1 that displacement vanishes exactly, but posterior component uncertainty can still give either clean endpoint. Repeated average-only steps remove this randomness.",
    ],
    assumptions: [
      "The prior places equal mass at −1 and +1. The exact toy posterior uses eight transitions with α = .78.",
      "The Gaussian innovations and component draws are independently seeded and indexed by time and branch.",
    ],
    references: [
      { label: "Ho, Jain & Abbeel, Denoising Diffusion Probabilistic Models (2020)", href: "https://arxiv.org/abs/2006.11239" },
      { label: "Song, Meng & Ermon, Denoising Diffusion Implicit Models (2021)", href: "https://arxiv.org/abs/2010.02502" },
    ],
    featured: true,
  },
  {
    slug: "guidance",
    track: "diffusion",
    order: 4,
    title: "Classifier-free guidance",
    question: "How far does the guided score go beyond the condition?",
    summary: "Classifier-free guidance scales the difference between the conditional and unconditional scores at the same noisy point.",
    interaction: "Extend the score tip along the ruler, then compare guided and unguided batches with the same starting points.",
    technique: "svg",
    prerequisites: ["reverse-sampling", "bayes-rule"],
    status: "live",
    phase: 3,
    inAI:
      "Every text-to-image model exposes a guidance scale; negative prompts and many editing tricks are variations on guidance.",
    minutes: 7,
    tags: ["guidance", "classifier-free guidance", "conditioning", "diversity", "fidelity"],
    maths: [
      { label: "Guidance", tex: tex`s=s_u+g(s_c-s_u)` },
      { label: "Extra-strength convention", tex: tex`s=s_c+w(s_c-s_u),\qquad w=g-1` },
    ],
    steps: [
      {
        title: "Unconditional",
        prompt: "Set g to zero.",
        observe: "The combined tip is the unconditional tip.",
        claim: "Classifier-free guidance with g = 0 uses exactly the unconditional score.",
      },
      {
        title: "Conditional",
        prompt: "Set g to one.",
        observe: "The combined tip reaches the conditional tip.",
        claim: "Classifier-free guidance with g = 1 uses exactly the conditional score.",
      },
      {
        title: "Extrapolate",
        prompt: "Set g to two.",
        observe: "The combined tip extends by the original score interval beyond the conditional tip.",
        claim: "For g > 1, the combined score moves beyond the conditional tip along the conditional-minus-unconditional direction.",
      },
      {
        title: "Coincident tips",
        prompt: "Set class separation to zero.",
        observe: "Every guidance strength produces the same score while the tips coincide.",
        claim: "When the score difference is zero, multiplying it by any finite guidance strength leaves the score unchanged.",
      },
      {
        title: "Compare batches",
        prompt: "Follow one paired start at a large guidance scale.",
        observe: "Its two endpoints share the same initial draw.",
        claim: "Guidance can change a fixed batch’s endpoint spread and coverage independently of how far one probe score extrapolates.",
      },
    ],
    codex: [
      "At the probe, the unconditional score averages the left and right class scores by their posterior weights. The conditional score selects one class. Varying g moves the combined tip along the signed interval between those two scores. When the difference is zero, the entire interval collapses.",
      "The batch repeats the experiment with the same initial draws and Euler time grid. Its endpoint bins and standard deviation measure the resulting distribution in this example. Those measurements describe the full batch, while the ruler describes a single probe.",
    ],
    assumptions: [
      "Two Gaussian classes have equal prior weights and shared variance. The ruler uses variance one at the probe.",
      "The batch uses a finite illustrative Euler score flow. Its fixed-bin counts describe observed endpoints.",
    ],
    references: [
      { label: "Ho & Salimans, Classifier-Free Diffusion Guidance (2022)", href: "https://arxiv.org/abs/2207.12598" },
      { label: "Dhariwal & Nichol, Diffusion Models Beat GANs on Image Synthesis (2021)", href: "https://arxiv.org/abs/2105.05233" },
    ],
  },
  {
    slug: "training-objective",
    track: "diffusion",
    order: 5,
    title: "The diffusion loss",
    question: "Which target does the loss compare with the prediction?",
    summary: "Noise prediction uses the sampled noise from the training tuple as the target. Different targets can accompany the same noisy observation.",
    interaction: "Adjust a scalar predictor and compare one squared residual with the batch loss and signed gradient.",
    technique: "svg",
    prerequisites: ["reverse-sampling", "backpropagation"],
    status: "live",
    phase: 6,
    inAI:
      "This mean-squared-error objective, with weighting across noise levels, trains the diffusion models behind modern image and video generation.",
    minutes: 8,
    tags: ["loss", "epsilon prediction", "training", "mse", "noise level"],
    maths: [
      { label: "Training pair", tex: tex`x_t=\sqrt{A_t}x_0+\sqrt{1-A_t}\,\epsilon` },
      { label: "Sample loss", tex: tex`\ell=(wx_t-\epsilon)^2,\qquad\partial_w\ell=2(wx_t-\epsilon)x_t` },
    ],
    steps: [
      {
        title: "Opposite targets",
        prompt: "Start at w = 0 on the constructed pair.",
        observe: "Equal positive losses send equal and opposite gradients to w.",
        claim: "The mean of squared errors can be positive at a parameter value where the signed gradient contributions cancel.",
      },
      {
        title: "Seeded training tuples",
        prompt: "Switch to the seeded Gaussian batch and choose a row.",
        observe: "The target is the noise that entered that row’s noisy observation.",
        claim: "Noise prediction uses the sampled epsilon from the forward construction, which may differ from the conditional mean at the observed noisy value.",
      },
    ],
    codex: [
      "Each training tuple retains its own noise draw as the supervised target. The scalar prediction depends on the resulting observation and on the weight used at that noise level. Subtract the sampled target before squaring to get a loss, and multiply the signed residual by twice the observation to get the parameter gradient.",
      "Two opposing targets at the same observation have equal nonzero losses at prediction zero and opposite gradients. Repeating one target three times shifts the least-squares prediction to one half. The minimiser is the conditional mean of the targets under the distribution used to sample them.",
    ],
    assumptions: [
      "The scalar predictor uses a separate weight at each of three noise levels. The update averages the current frozen batch at one time.",
      "Constructed tuples isolate the dependence on targets. Seeded tuples use standard-normal noise.",
    ],
    references: [
      { label: "Ho, Jain & Abbeel, Denoising Diffusion Probabilistic Models (2020)", href: "https://arxiv.org/abs/2006.11239" },
    ],
  },
];
