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
    interaction: "Pull the spark down to let 65,000 grains of a rose window take in their own noise; tap the sky or press S to swap the linear and cosine schedules, and hover to see each grain's path.",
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
      { title: 'This is the picture', prompt: 'Watch the window come into focus, with the spark at the top.', observe: 'Every grain sits on its pane of glass. At this end of time there is no noise at all: x_t is x₀.' },
      { title: 'Let the noise in', prompt: 'Pull the spark a little way down.', observe: 'Each grain carries its own fixed noise draw and lets a little more of it in: x_t = a·x₀ + s·ε, with a² + s² = 1. Nothing is simulated step by step.' },
      { title: 'Full dusk', prompt: 'Pull the spark all the way down.', observe: 'The window is gone: one round glow, a standard Gaussian. Nothing tells one picture from another.' },
      { title: 'Another sunset', prompt: 'Press S (or tap the sky) to switch to the cosine schedule at the halfway point.', observe: 'The same noise, let in at a different pace: cosine keeps more of the picture through the middle, so fewer noise levels are wasted on static.' },
      { title: 'A quarter of an ellipse', prompt: 'Hover over the window part way down.', observe: 'With a = cos φ and s = sin φ, each grain travels x(φ) = cos φ·x₀ + sin φ·ε: a quarter ellipse from its place to its own noise.' },
    ],
    assumptions: [
      "The picture is a rose window built from about 1,000 small Gaussians (σ = 0.019); each grain keeps one noise draw, so sweeping time is reversible.",
      "The spark maps to time as t = (1 − p)^2.85, so the picture holds through the first part of the pull, as it does in log-SNR terms.",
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
    interaction: "Pick up one grain of the static and watch the panes it could have come from light up; drag the bead to change the noise level, and follow the score arrow and the best guess of its origin.",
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
      { title: 'Pick up a grain', prompt: 'Drag the spark anywhere over the static.', observe: 'The ghost window lights up every place this grain could have come from. The blue arrow is the score, pointing towards likelier origins.' },
      { title: 'Less noise, more certainty', prompt: 'Raise the bead on the left until the noise is low.', observe: 'With little noise, only the pane under the grain is possible: the best guess sits right on the glass.' },
      { title: 'Between two panes', prompt: 'Move the grain into the gap between two panes.', observe: 'Two panes are about equally likely, and the lit patch splits between them.' },
      { title: 'The guess may be nowhere', prompt: 'Hold the grain still between the panes and the centre.', observe: "The best guess x̂₀ is a weighted average of the possible origins, so it can land in empty glass, on no data at all." },
      { title: 'More noise, a vaguer guess', prompt: 'Lower the bead until the noise is high.', observe: 'Almost anywhere could be the origin, so the guess retreats towards the middle of everything. Denoising and the score carry the same knowledge.' },
    ],
    assumptions: [
      "Scores are exact, from the closed-form noisy mixture; a real model learns an approximation with a neural network.",
      "The picture is the rose window, a mixture of about 1,000 small Gaussians; the posterior over its components is computed exactly for the one grain each frame.",
      "The bead sets the log signal-to-noise ratio directly, λ = −4 + 10q, so a² = sigmoid(λ).",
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
      "Start from pure noise and repeatedly step along the score while lowering the noise level. Stochastic samplers add fresh noise each step; deterministic ones follow a smooth path, and can take far fewer steps.",
    interaction: "Lift the spark to run 65,000 grains of static backwards into a rose window; drag the bead to choose how many sampling steps, and press D for fresh noise.",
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
      { title: 'Start from static', prompt: 'Look at the field with the spark at the bottom.', observe: 'Every grain begins as a draw from a standard Gaussian, out of focus, with no trace of the picture.' },
      { title: 'Follow the flow home', prompt: 'Lift the spark all the way up, then hover the window to follow grains home.', observe: 'The exact probability-flow ODE carries every grain to its pane: nothing is added, the static was always heading here.' },
      { title: 'Too few steps', prompt: 'Drag the bead on the left down to one step (or press [).', observe: 'One big step can only jump to the best guess, which is the average of where a grain might go: the window collapses to a blur.' },
      { title: 'A few more steps', prompt: 'Raise the bead to about eight steps.', observe: 'Each step re-guesses from closer in, and the panes come back. Deterministic DDIM gets close in a handful of steps.' },
      { title: 'DDPM adds fresh noise', prompt: 'Press D to switch the sampler to DDPM.', observe: 'Fresh noise at every step makes the grains wander, and they still arrive in the right proportions.' },
    ],
    assumptions: [
      "Particles use the exact score of the noisy mixture, so all blur comes from the sampler's step size.",
      "1,500 particles; the cosine schedule; DDPM uses the posterior variance (η = 1), DDIM uses η = 0.",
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
    interaction: "Lift the spark to sample a sky that holds two pictures, a rose window and a crescent moon; drag the bead to set the guidance strength w, and press C to ask for the other picture.",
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
      { title: 'Ask for nothing', prompt: 'Lift the spark with the bead at the bottom (w = −1).', observe: 'At w = −1 only the unconditional score is followed: grains split between the rose and the moon in their natural proportions.' },
      { title: 'Ask for the rose', prompt: 'Raise the bead to w = 0.', observe: 'Following the conditional score alone, every grain becomes rose, and the window keeps its full variety: the true conditional distribution.' },
      { title: 'Push harder', prompt: 'Raise the bead to w = 3.', observe: 'Guidance adds w(s_c − s_u), pushing away from whatever the moon also explains. Grains crowd into the most rose-like places, and the outer ring thins.' },
      { title: 'Too much', prompt: 'Raise the bead to the top (w = 7).', observe: 'The window collapses into a few blazing knots: sharper, brighter and much less varied. It no longer samples the rose\'s own distribution.' },
      { title: 'Ask for the moon', prompt: 'Press C (or tap the sky) to swap the prompt.', observe: 'The same trade-off holds for every prompt. Image generators expose w as the guidance scale.' },
    ],
    assumptions: [
      "Conditional scores are exact (only the chosen picture's components), so w = 0 is already perfect here; in real models guidance also corrects a weak conditional network.",
      "The sky is a mixture of two pictures, the rose window and a crescent moon; 65,000 grains follow the exact guided probability-flow ODE from the same noise.",
      "The bead maps to the guidance scale as w = −1 + 8q².",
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
    interaction: "Pick a point in the static and see every ray of noise that could have led there; aim the guessed ray with the spark and watch the loss ring shrink to a floor it can never pass.",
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
      { title: 'Many rays, one landing point', prompt: 'Look at the probe star and the rays fanning into it.', observe: 'Every point of the picture could have sent its grain here, along its own ray of noise εⱼ = (x − a·x₀ⱼ)/s, weighted by how likely it is.' },
      { title: 'Guess the ray', prompt: 'Drag the spark to aim the arrow at the probe.', observe: 'The network sees only where the grain landed and must guess the ray. The ring around the arrow\'s tail is the squared-error loss of that guess.' },
      { title: 'The best guess is the average', prompt: 'Bring the spark all the way, until the ring stops shrinking.', observe: 'The loss is |ε̂ − ε̄|² + F: the best guess is the average ray ε̄ = E[ε | x], and the spread F of the other rays is a loss no guess can remove.' },
      { title: 'The floor is everywhere', prompt: 'Drag the probe star somewhere else, then bring the arrow back to the average ray.', observe: 'The average ray turns to follow the probe, but the floor stays near 0.57: at this much noise every landing point could have come from many places. A loss that will not reach zero is not a failure.' },
    ],
    assumptions: [
      "The data are 4,096 points of the rose window, each treated as an exact point, so the posterior over origins is exact.",
      "The noise level is fixed at λ = 0.5 (a² = sigmoid(0.5)); the full loss also averages over noise levels and data points.",
    ],
    references: [
      { label: "Ho, Jain & Abbeel, Denoising Diffusion Probabilistic Models (2020)", href: "https://arxiv.org/abs/2006.11239" },
    ],
  },
];
