import type { Lesson } from "../types";

const tex = String.raw;

export const diffusionLessons: readonly Lesson[] = [
  {
    slug: "forward-noising",
    track: "diffusion",
    order: 1,
    title: "Forward noising",
    question: "What happens to data when you keep adding noise?",
    summary:
      "The forward process mixes data with Gaussian noise according to a schedule. You can jump straight to any noise level in closed form; at the end, nothing of the data is left.",
    interaction:
      "Turn the century crank to weather the rose window and the sample beds; flip the schedule lever between linear and cosine, and lift the brass tag ring to trace six grains.",
    technique: "webgl",
    prerequisites: ["lln-and-clt"],
    status: "live",
    phase: 3,
    inAI:
      "The forward process defines what every diffusion model learns to undo; the choice of schedule changes image quality and the number of sampling steps needed.",
    minutes: 7,
    tags: ["diffusion", "noise schedule", "gaussian", "snr", "ddpm"],
    maths: [
      { label: "Jump to any time", tex: tex`x_t = \sqrt{\bar\alpha_t}\,x_0 + \sqrt{1-\bar\alpha_t}\,\varepsilon,\quad \varepsilon \sim \mathcal N(0, I)` },
      { label: "Signal-to-noise ratio", tex: tex`\mathrm{SNR}(t) = \bar\alpha_t / (1 - \bar\alpha_t)` },
      { label: "Cosine schedule", tex: tex`\bar\alpha_t = \cos^2\!\Big(\tfrac{t + s}{1 + s}\cdot\tfrac{\pi}{2}\Big) \big/ \cos^2\!\Big(\tfrac{s}{1+s}\cdot\tfrac{\pi}{2}\Big)` },
    ],
    steps: [
      {
        title: "A pinch of noise",
        prompt: "Turn the crank a little and look along the window's petals and the beds' edges.",
        observe: "Everything is still crisp, only fuzzier: each grain has moved a little in its own random direction while the three shapes stay readable at a glance.",
      },
      {
        title: "Jump straight to any t",
        prompt: "Turn the crank to 0.5 in one motion, then back to 0.",
        observe: "No run through the middle is needed: each grain is a weighted mix of its starting place and one noise draw set by the ledger's ᾱ weights, so returning to 0 restores the exact starting grains.",
      },
      {
        title: "Nothing left",
        prompt: "Push the crank to 1.",
        observe: "The sample beds are a round featureless mound and the window pane is static. No trace of ring, cluster, stripe or rose survives.",
      },
      {
        title: "Schedules differ",
        prompt: "Flip the ledger lever to cosine and compare the two curves at the middle of the dial.",
        observe: "Cosine keeps more signal through the middle and spends fewer turns on pure static, so the signal-to-noise dial climbs.",
      },
      {
        title: "Follow single points",
        prompt: "Sweep the crank slowly while watching one tagged grain.",
        observe: "Each tagged grain slides from its starting bed to its own noise value along a smooth curve; signal equals noise exactly where ᾱ crosses one half.",
      },
    ],
    codex: [
      "A rose window stands in a glazier's weathering rack above three sample beds of packed sand — a ring, a stripe and a cluster. Turning the century crank applies the exact same forward noising to both the window pane and the sand beds at once.",
      "Because every grain keeps one fixed Gaussian noise draw, turning the crank jumps straight to any noise level t in closed form without stepping through intermediate times. Sweeping back to 0 returns every grain home; pushing to 1 leaves only a round mound of static.",
      "The brass ledger on the right plots ᾱ(t) for the linear and cosine schedules alongside a signal-to-noise dial. Flipping the lever switches which schedule the crank follows, and lifting the brass tag ring reveals the smooth paths of six grains as they cross the halfway point where signal variance equals noise variance.",
    ],
    assumptions: [
      "Data are a fixed mixture of 26 small Gaussians in three shapes; each point keeps one noise draw so sweeping t is reversible.",
      "The linear schedule is the continuous limit of DDPM's β from 0.1 to 20; ᾱ is floored at 0.00001.",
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
    question: "Which way is back towards the data?",
    summary:
      "The score is the gradient of the log density: an arrow field pointing towards likelier data. Predicting the added noise is the same as estimating the score, and the field blurs as the noise level grows.",
    interaction: "Explore the score field as the noise level changes; drop a noisy sample and see the ideal denoiser's best guess.",
    technique: "webgl",
    prerequisites: ["forward-noising", "gradients"],
    status: "live",
    phase: 3,
    inAI:
      "Diffusion networks are trained to predict noise, which is score estimation; score-based generative models and flow matching are close relatives.",
    minutes: 8,
    tags: ["score", "denoising", "epsilon prediction", "vector field", "tweedie"],
    maths: [
      { label: "Score", tex: tex`s_t(x) = \nabla_x \log p_t(x)` },
      { label: "Noise prediction is the score", tex: tex`\hat\varepsilon(x_t, t) = -\sqrt{1-\bar\alpha_t}\; s_t(x_t)` },
      { label: "Tweedie's formula", tex: tex`\mathbb E[x_0 \mid x_t] = \frac{x_t + (1-\bar\alpha_t)\, s_t(x_t)}{\sqrt{\bar\alpha_t}}` },
    ],
    steps: [
      { title: 'Arrows towards the data', prompt: 'Look at the arrow field at a low noise level.', observe: 'Every arrow points towards likelier data, and the arrows are strongest just outside each shape.' },
      { title: 'Blur with noise', prompt: 'Raise the noise level.', observe: 'The density spreads and merges and the field smooths out until, at the end, it simply points at the origin.' },
      { title: 'Where did this point come from?', prompt: 'Turn on the posterior and drag the white point between the shapes.', observe: 'The blue circles show which parts of the data could have produced this noisy point, and how likely each is.' },
      { title: 'The best guess is an average', prompt: 'Raise the noise with the point between shapes.', observe: "The denoiser's guess x̂₀ is a weighted average of all those sources, so at high noise it lands between shapes, on no data at all." },
      { title: 'Predicting noise is the same thing', prompt: 'Press Noise a real data point a few times.', observe: 'The predicted noise ε̂ is close to the true ε but never exact: it is the best guess on average. Training a network on that error teaches it the score.' },
    ],
    assumptions: [
      "Scores are exact, from the closed-form noisy mixture; a real model learns an approximation with a neural network.",
      "The cosine schedule is used throughout this lesson.",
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
    question: "How does static turn into a picture?",
    summary:
      "Start from pure noise and step along the score while lowering the noise level. Drag the slider through six steps: four thousand grains of noise run backwards into a rose window along the exact flow, collapse to their average when the journey is taken in one step, come back with a few more, and wander under DDPM's fresh noise yet keep the window's proportions.",
    interaction: "Drag the slider; at the sampler steps, choose the number of steps (− and +, or [ and ]) and switch DDIM and DDPM (the button, or D).",
    technique: "webgl",
    prerequisites: ["score-and-denoising"],
    status: "live",
    phase: 3,
    inAI:
      "Image, video and audio generators all sample this way; faster samplers and distillation trade steps for quality.",
    minutes: 8,
    tags: ["sampling", "ddpm", "ddim", "langevin", "reverse process"],
    maths: [
      { label: "Denoised estimate", tex: tex`\hat x_0 = \big(x_t - \sqrt{1-\bar\alpha_t}\,\hat\varepsilon\big)/\sqrt{\bar\alpha_t}` },
      { label: "DDIM step", tex: tex`x_s = \sqrt{\bar\alpha_s}\,\hat x_0 + \sqrt{1-\bar\alpha_s}\,\hat\varepsilon` },
      { label: "DDPM step", tex: tex`x_s = \sqrt{\bar\alpha_s}\,\hat x_0 + \sqrt{1-\bar\alpha_s-\sigma^2}\,\hat\varepsilon + \sigma z` },
    ],
    steps: [
      {
        title: "The static",
        prompt: "Drag the slider a little way, then bring it back to the first step.",
        observe: "Every grain is a draw from a standard Gaussian. Nothing in the noise hints at a window.",
        claim: "At the first step the grains are pure noise, four thousand draws from a standard Gaussian, with no trace of the picture they will become.",
      },
      {
        title: "Half way",
        prompt: "Stop the slider between the first and third steps and look for the window in the blur.",
        observe: "The noise level falls as the slider moves. Half way, the rings and petals are already there, out of focus.",
        claim: "Between the noise and the finished picture, the slider is the noise level itself: the coarse shape of the window forms first, and the fine detail last.",
      },
      {
        title: "Home",
        prompt: "Move to the third step and read the tally under Fig. 2.",
        observe: "The exact flow carries every grain onto the tracery, and the grains share out between rings, petals and roundels as the pattern does.",
        claim: "The probability-flow ODE lands every grain on the window in the pattern's own proportions: nothing is added on the way, so the noise was always heading here.",
      },
      {
        title: "One step",
        prompt: "Move to the fourth step and read where the grains landed.",
        observe: "Taken in one step, the whole journey lands every grain on the same best guess, the average of the window, in the empty oculus.",
        claim: "A single step can only jump to the denoiser's best guess, the average of where a grain might go, so every grain lands between the panes.",
      },
      {
        title: "A few steps",
        prompt: "At the fifth step, change the number of sampler steps with − and + (or [ and ]) and find how few bring the panes back.",
        observe: "Each step guesses again from closer in. With about a dozen DDIM steps most grains are back on the tracery.",
        claim: "Each extra step re-guesses from a lower noise level; DDIM, which adds no noise, needs only a handful of steps to bring most grains home.",
      },
      {
        title: "Fresh noise",
        prompt: "At the last step, switch between DDPM and DDIM (the button, or D) and compare the tallies.",
        observe: "DDPM adds fresh noise at every step: the grain in Fig. 3 wanders on a broken path, yet the tally still matches the pattern.",
        claim: "DDPM draws fresh noise at every step, so each grain wanders, yet with enough steps the grains still land in the pattern's proportions.",
      },
    ],
    codex: [
      "A diffusion model learns to undo noise. Starting from pure noise, it repeatedly guesses the clean picture (the denoised mean) and steps towards it while the noise level falls. Here the picture is a rose window, given as three thousand points on its tracery, and the guess is exact: for a finite data set the best guess is a softmax-weighted average of the data, so nothing here is learned.",
      "Taken with many small steps, the reverse process is the probability-flow ODE, and each grain follows one smooth path home. Taken in one step, every grain lands on the same average. DDIM takes a few large deterministic steps along the same path; DDPM adds fresh noise at every step, so each grain wanders, and the distribution still comes out right.",
      "Exact. The schedule is the cosine schedule, α = cos(πt/2) and σ = sin(πt/2); the samplers are solved in the browser for every grain. The tally counts a grain as home when it lies within 0.06 of the tracery.",
    ],
    assumptions: [
      "Nothing is learned. The grains use the exact denoised mean of the noisy data set, so any blur you see comes from the sampler's step size, not from a learned network.",
      "4,000 grains and 3,000 data points; the flow takes 72 Heun steps; the cosine schedule; DDPM uses the posterior variance (η = 1), DDIM uses η = 0.",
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
    question: "How does a prompt steer the noise?",
    summary:
      "Guidance mixes a conditional and an unconditional score and pushes past the conditional one. A higher guidance scale gives samples that match the condition better but are less diverse, and eventually distorted.",
    interaction: "Raise the guidance scale and watch samples crowd into one labelled mode, then overshoot.",
    technique: "webgl",
    prerequisites: ["reverse-sampling", "bayes-rule"],
    status: "live",
    phase: 3,
    inAI:
      "Every text-to-image model exposes a guidance scale; negative prompts and many editing tricks are variations on guidance.",
    minutes: 7,
    tags: ["guidance", "classifier-free guidance", "conditioning", "diversity", "fidelity"],
    maths: [
      { label: "Guided score", tex: tex`\tilde s(x \mid c) = (1 + w)\, s(x \mid c) - w\, s(x)` },
      { label: "Why it sharpens", tex: tex`\tilde s = s(x) + (1+w)\,\nabla_x \log p(c \mid x)` },
    ],
    steps: [
      { title: 'No prompt', prompt: 'Look at the samples at w = −1.', observe: 'With the prompt ignored, samples spread over all three shapes in their natural proportions.' },
      { title: 'Follow the prompt', prompt: 'Set w = 0.', observe: 'Using only the conditional score, every sample lands on the ring and covers all of it.' },
      { title: 'Push harder', prompt: 'Raise w to 3.', observe: 'Guidance subtracts the unconditional score, pushing samples away from whatever looks like other classes. The ring starts to thin on the side facing them.' },
      { title: 'Too much', prompt: 'Raise w to 8.', observe: 'Samples crowd into one part of the ring and overshoot past it, off the data: high fidelity to the prompt, low diversity, distorted results.' },
      { title: 'Another prompt', prompt: 'Switch the prompt to the cluster.', observe: 'The same trade-off appears for every class. Image generators expose w as the guidance scale.' },
    ],
    assumptions: [
      "Conditional scores are exact (only the chosen class's components), so w = 0 is already perfect here; in real models guidance also corrects a weak conditional network.",
      "700 samples from the same noise with 40 DDIM steps.",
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
    question: "How is a diffusion model trained?",
    summary:
      "Pick a random time, add the matching amount of noise to a data point, and ask the network to predict that noise. Averaged over times and points, this simple regression teaches the whole score field.",
    interaction: "Sample t and ε, predict ε, and watch the loss curve fall and the learned field converge.",
    technique: "webgl",
    prerequisites: ["reverse-sampling", "backpropagation"],
    status: "live",
    phase: 6,
    inAI:
      "This mean-squared-error objective, with weighting across noise levels, trains the diffusion models behind modern image and video generation.",
    minutes: 8,
    tags: ["loss", "epsilon prediction", "training", "mse", "noise level"],
    maths: [
      { label: "Noise prediction loss", tex: tex`\mathcal{L}(\theta) = \mathbb{E}_{t, x_0, \varepsilon}\!\left[\lVert \varepsilon - \varepsilon_\theta(\sqrt{\bar\alpha_t} x_0 + \sqrt{1 - \bar\alpha_t}\varepsilon, t) \rVert^2\right]` },
      { label: "Bayes-optimal predictor", tex: tex`\varepsilon^*(x_t, t) = \mathbb{E}[\varepsilon \mid x_t] = -\sqrt{1 - \bar\alpha_t}\,\nabla \log p_t(x_t)` },
    ],
    steps: [
      {
        title: "Many origins hit the same x_t",
        prompt: "Drag x_t between two data clusters at t = 0.5.",
        observe: "Multiple clean points could have been corrupted into x_t, producing conflicting cyan noise arrows εᵢ.",
      },
      {
        title: "MSE averages the conflict",
        prompt: "Watch the amber arrow and dashed variance halo.",
        observe: "The squared-error loss is minimised by the posterior average ε̂, leaving a nonzero irreducible variance whenever origins disagree.",
      },
    ],
    assumptions: ["Exact Gaussian-mixture posterior responsibilities over the 2D dataset."],
    references: [
      { label: "Ho, Jain & Abbeel, Denoising Diffusion Probabilistic Models (2020)", href: "https://arxiv.org/abs/2006.11239" },
    ],
  },
];
