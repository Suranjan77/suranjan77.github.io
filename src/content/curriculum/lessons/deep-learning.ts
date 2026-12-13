import type { Lesson } from "../types";

const tex = String.raw;

export const deepLearningLessons: readonly Lesson[] = [
  {
    slug: "universal-approximation",
    track: "deep-learning",
    order: 1,
    title: "MLPs and universal approximation",
    question: "How can stacking simple pieces draw any curve?",
    summary:
      "A ReLU unit is a hinge. A layer of hinges, weighted and summed, is a piecewise-linear curve that can follow any continuous target as closely as you like, given enough hinges.",
    interaction:
      "Fit a slatted profile gauge against a stamped curve: drag its hinges along the rail, crank in new slats where the gap is widest, and pull the 200-step lever to let gradient descent settle them.",
    technique: "webgl",
    prerequisites: ["regression"],
    status: "live",
    phase: 5,
    inAI:
      "The feed-forward blocks inside every transformer are MLPs; their width and activation (ReLU, GELU, SwiGLU) are design choices with measurable effects.",
    minutes: 8,
    tags: ["mlp", "relu", "universal approximation", "hidden layer", "piecewise linear"],
    maths: [
      { label: "One hidden layer", tex: tex`f(x) = \sum_{k=1}^{K} a_k\,\mathrm{ReLU}(w_k x + \beta_k) + b, \qquad \mathrm{ReLU}(z) = \max(0, z)` },
      { label: "As hinges", tex: tex`f(x) = b + m\,x + \sum_{k} a_k\,\mathrm{ReLU}(x - c_k), \qquad f'(c_k^+) - f'(c_k^-) = a_k` },
      { label: "Universal approximation", tex: tex`\forall\, g \text{ continuous on } [\alpha, \beta],\ \forall\,\varepsilon > 0\ \ \exists\, K, f:\ \max_{x}\,|f(x) - g(x)| < \varepsilon` },
    ],
    steps: [
      {
        title: "One unit is a hinge",
        prompt: "Drag the single kink along the rail until the bent line follows the curve's main turn.",
        observe: "A ReLU unit is flat, then a straight ramp. Added to a line, it makes one bend: the slope changes exactly once, wherever the kink sits, and the gap column shows what is left over.",
      },
      {
        title: "A layer is a sum of hinges",
        prompt: "Press the add-a-hinge crank a few times.",
        observe: "Each new slat hangs where the gap is widest and adds one more bend. The faint curves are the individual hinges; the heavy gauge line is their sum.",
      },
      {
        title: "Bends belong where the curve bends",
        prompt: "Drag the kinks yourself and watch the gap column.",
        observe: "Kinks bunched in a straight stretch pay nothing; kinks placed under the peaks and troughs drop the largest gap. Placing them is the hard part, and the part a network learns.",
      },
      {
        title: "Gradient descent places the kinks",
        prompt: "Pull the 200-steps lever.",
        observe: "Each kink slides in the direction that lowers the squared error while the ledger updates every bend. Training a network is this, in many dimensions at once.",
      },
      {
        title: "Enough hinges approximate anything",
        prompt: "On the steepest rise, keep cranking hinges and pulling the lever.",
        observe: "Several bends pack close together across the step and the largest gap shrinks to a hair — yet never reaches zero. Width buys accuracy, though the theorem says nothing about how many hinges you will need.",
      },
    ],
    assumptions: [
      "One input and one hidden layer, so every function the network can draw is piecewise linear and can be shown whole.",
      "For the kinks you choose, the output layer is solved exactly by least squares; training moves only the kinks. A real network trains every weight together by gradient descent.",
      "Error is measured on 121 evenly spaced points between −3 and 3.",
    ],
    references: [
      { label: "Cybenko, Approximation by superpositions of a sigmoidal function (1989)", href: "https://doi.org/10.1007/BF02551274" },
      { label: "Hornik, Approximation capabilities of multilayer feedforward networks (1991)", href: "https://doi.org/10.1016/0893-6080(91)90009-T" },
      { label: "Nielsen, Neural Networks and Deep Learning, ch. 4", href: "http://neuralnetworksanddeeplearning.com/chap4.html" },
    ],
  },
  {
    slug: "backpropagation",
    track: "deep-learning",
    order: 2,
    title: "Backpropagation",
    question: "How does a network know which weight to blame?",
    summary:
      "Run the network forward, measure the loss, then send derivatives backward along every edge with the chain rule. Each weight gets its share of the blame and moves a little.",
    interaction: "Step a 2-2-1 network through XOR: values flow forward, gradients flow back along the edges, weights update.",
    technique: "webgl",
    prerequisites: ["chain-rule-computational-graphs", "universal-approximation"],
    status: "live",
    phase: 5,
    inAI:
      "Every neural network in use was trained by backpropagation; gradient checkpointing and mixed precision are engineering around its memory cost.",
    minutes: 9,
    tags: ["backpropagation", "chain rule", "gradient", "xor", "training"],
    maths: [
      { label: "Forward", tex: tex`\mathbf z = W\mathbf x + \mathbf b,\quad \mathbf h = \tanh(\mathbf z),\quad s = \mathbf v^\top \mathbf h + c,\quad p = \sigma(s)` },
      { label: "Loss", tex: tex`L = -\big[y \ln p + (1 - y)\ln(1 - p)\big]` },
      { label: "Backward", tex: tex`\frac{\partial L}{\partial s} = p - y,\quad \frac{\partial L}{\partial h_i} = \frac{\partial L}{\partial s}\,v_i,\quad \frac{\partial L}{\partial z_i} = \frac{\partial L}{\partial h_i}\,(1 - h_i^2)` },
      { label: "Weight gradients", tex: tex`\frac{\partial L}{\partial v_i} = \frac{\partial L}{\partial s}\,h_i,\qquad \frac{\partial L}{\partial w_{ij}} = \frac{\partial L}{\partial z_i}\,x_j,\qquad w \leftarrow w - \eta\,\frac{\partial L}{\partial w}` },
    ],
    steps: [
      {
        title: "Values flow forward",
        prompt: "Pick each input case and read the numbers in the nodes.",
        observe: "Each hidden unit weighs the inputs, adds its bias and squashes the result with tanh; the output does the same with a sigmoid. Before training, the network's answers are close to a coin toss.",
      },
      {
        title: "The loss measures the miss",
        prompt: "Look at case (1, 1), whose answer should be 0.",
        observe: "The loss is −ln(1 − p): small when p is near 0, large when the network is confidently wrong. This one number is all the network learns from.",
      },
      {
        title: "Blame flows backward",
        prompt: "Switch to Gradients.",
        observe: "The output's blame is simply p − y. Each hidden unit receives it times its outgoing weight, shrunk by tanh's slope; each weight's gradient is the blame at its far end times the value at its near end. That is the chain rule, applied edge by edge.",
      },
      {
        title: "Every weight moves a little",
        prompt: "Press Update on this case, then check the other cases.",
        observe: "Weights move against their gradients and this case's loss drops. The other cases move too, sometimes the wrong way: one example at a time pulls the network back and forth.",
      },
      {
        title: "Repeat until XOR is solved",
        prompt: "Press Train 100 epochs until all four cases are right.",
        observe: "Averaging the gradients over all four cases and repeating bends the hidden units into two half-planes whose combination is XOR, something no single line can draw.",
      },
    ],
    assumptions: [
      "Two inputs, two tanh hidden units and a sigmoid output: the smallest network that can learn XOR.",
      "Training uses plain full-batch gradient descent with learning rate 1 from a fixed starting point; from other starts, a network this small can get stuck.",
      "Numbers are rounded for display; the maths runs at full precision.",
    ],
    references: [
      { label: "Rumelhart, Hinton & Williams, Learning representations by back-propagating errors (1986)", href: "https://doi.org/10.1038/323533a0" },
      { label: "Goodfellow, Bengio & Courville, Deep Learning, §6.5", href: "https://www.deeplearningbook.org/contents/mlp.html" },
      { label: "Karpathy, micrograd", href: "https://github.com/karpathy/micrograd" },
    ],
  },
  {
    slug: "convolutions",
    track: "deep-learning",
    order: 3,
    title: "Convolutional networks",
    question: "How does a small filter find edges anywhere in an image?",
    summary:
      "A convolution slides one small set of weights over the whole image, so a pattern is detected wherever it appears. Stride and pooling shrink the map; stacking layers grows the receptive field.",
    interaction: "Drag a kernel across an image, edit its weights, change stride and padding, then pool and stack layers to grow the receptive field.",
    technique: "webgl",
    prerequisites: ["backpropagation"],
    status: "live",
    phase: 5,
    inAI:
      "CNNs still power vision on devices; the U-Net denoiser inside many diffusion models is convolutional; vision transformers start from convolution-like patch embeddings.",
    minutes: 8,
    tags: ["convolution", "kernel", "stride", "pooling", "receptive field", "cnn"],
    maths: [
      { label: "Convolution (as libraries compute it)", tex: tex`y_{r,c} = \sum_{i=0}^{2}\sum_{j=0}^{2} K_{i,j}\; x_{\,s r - p + i,\; s c - p + j}` },
      { label: "Output size", tex: tex`n_{\text{out}} = \left\lfloor \frac{n + 2p - k}{s} \right\rfloor + 1` },
      { label: "Receptive field", tex: tex`[a, b] \;\mapsto\; [\,a s - p,\; b s - p + k - 1\,] \quad \text{for each layer, from the top down}` },
    ],
    steps: [
      {
        title: "A filter is a stencil",
        prompt: "Drag the window over the bright square's left and right edges.",
        observe: "The output cell is the sum of the nine weights times the nine pixels under them. The vertical-edge kernel subtracts left from right, so it fires on edges and stays silent on flat regions.",
      },
      {
        title: "The same weights, everywhere",
        prompt: "Drag the window over the disc and the diagonal stroke.",
        observe: "Every output cell uses the same nine weights, so a vertical edge is found wherever it is. A dense layer would need a separate weight for every pixel and every output.",
      },
      {
        title: "Change the filter, change the feature",
        prompt: "Try the horizontal-edge kernel, then edit cells yourself.",
        observe: "Top and bottom edges light up instead. A CNN learns its kernel weights by backpropagation, and early layers typically end up with edge and colour detectors much like these.",
      },
      {
        title: "Stride and pooling shrink the map",
        prompt: "Compare stride 1 and 2, padding same and valid, with pooling on.",
        observe: "Stride 2 skips every other position; valid padding loses the border; max-pooling keeps the strongest response in each 2 × 2 block. The map gets smaller and coarser.",
      },
      {
        title: "Stacking grows the receptive field",
        prompt: "Turn on the second conv layer and watch the highlighted patch.",
        observe: "Each cell of a deeper layer depends on a wider patch of the input: 3 × 3, then 5 × 5, then 8 × 8 with pooling between. Deep layers can respond to whole shapes, not just edges.",
      },
    ],
    assumptions: [
      "One 3 × 3 kernel on a single grey channel; real layers apply dozens of kernels across many channels and add a bias.",
      "Like every deep-learning library, this computes cross-correlation (the kernel is not flipped) and calls it convolution.",
      "A ReLU follows the first convolution when another layer comes after it; the second layer reuses the same kernel to keep the controls simple.",
    ],
    references: [
      { label: "Dumoulin & Visin, A guide to convolution arithmetic for deep learning (2016)", href: "https://arxiv.org/abs/1603.07285" },
      { label: "LeCun et al., Gradient-based learning applied to document recognition (1998)", href: "https://doi.org/10.1109/5.726791" },
      { label: "Goodfellow, Bengio & Courville, Deep Learning, ch. 9", href: "https://www.deeplearningbook.org/contents/convnets.html" },
    ],
  },
  {
    slug: "rnn-lstm",
    track: "deep-learning",
    order: 4,
    title: "RNNs and LSTMs",
    question: "How does a network remember what it has already read?",
    summary:
      "A recurrent network carries a hidden state from step to step. Gradients through many steps multiply the same Jacobian again and again, and vanish or explode; LSTM gates protect a cell state that lets information flow.",
    interaction: "Unroll a sequence, watch the gradient norm shrink through time, then open and close LSTM gates.",
    technique: "webgl",
    prerequisites: ["backpropagation", "jacobians"],
    status: "live",
    phase: 5,
    inAI:
      "Recurrence returned in state-space models and linear-attention architectures that run long contexts in constant memory.",
    minutes: 9,
    tags: ["rnn", "lstm", "hidden state", "vanishing gradient", "gates", "sequence"],
    maths: [
      { label: "RNN", tex: tex`h_t = \tanh(w\,h_{t-1} + u\,x_t)` },
      { label: "Backpropagation through time", tex: tex`\frac{\partial h_T}{\partial h_t} = \prod_{k=t+1}^{T} w\,\big(1 - h_k^2\big) \qquad (\text{a matrix product } \textstyle\prod_k W^\top \mathrm{diag}(\varphi'_k) \text{ in general})` },
      { label: "LSTM cell", tex: tex`c_t = f_t\,c_{t-1} + i_t\,\tanh(u\,x_t + \dots), \qquad h_t = o_t \tanh(c_t)` },
      { label: "The cell path", tex: tex`\frac{\partial c_T}{\partial c_t} = \prod_{k=t+1}^{T} f_k` },
    ],
    steps: [
      {
        title: "A loop through time",
        prompt: "Look at the RNN row: one pulse goes in at step 0.",
        observe: "The same cell runs at every step, passing its state forward. With w = 0.9 the pulse fades a little at each step, and after 24 steps very little of it is left.",
      },
      {
        title: "Gradients shrink step by step",
        prompt: "Drag the marker from the last step back to step 0.",
        observe: "Going back one step multiplies the gradient by w times tanh's slope. Twenty-four such factors below one leave almost nothing, so early inputs barely affect learning: the vanishing gradient.",
      },
      {
        title: "Or they explode",
        prompt: "With no activation and w = 1.5, look at the bars.",
        observe: "Factors above one compound the other way: 1.5²⁴ is about 17,000. Training becomes unstable, which is why gradients get clipped. Only w exactly 1 keeps the signal steady, and that cannot hold in general.",
      },
      {
        title: "The LSTM's protected path",
        prompt: "Compare the LSTM bars with the RNN bars, then slide the forget gate.",
        observe: "The cell state is updated by addition and scaled only by the forget gate, with no squashing in between. With f near 1 both the memory and the gradient survive dozens of steps.",
      },
      {
        title: "Gates decide what to keep",
        prompt: "Close the forget gate towards 0, then set the input gate to 0.",
        observe: "A closed forget gate erases the cell; a closed input gate stops anything being written. In a real LSTM the gates are computed from the input at each step, so the network learns when to remember and when to forget.",
      },
    ],
    assumptions: [
      "Each cell has a single unit, so every Jacobian is a number; with vectors it is a matrix, and its largest singular values play the role of w.",
      "The LSTM's gates are held constant across steps to isolate their effect; in a trained LSTM they depend on the current input and state.",
      "The bars show how the final state responds to each step's state, the factor backpropagation through time multiplies into that step's gradients.",
    ],
    references: [
      { label: "Hochreiter & Schmidhuber, Long short-term memory (1997)", href: "https://doi.org/10.1162/neco.1997.9.8.1735" },
      { label: "Pascanu, Mikolov & Bengio, On the difficulty of training recurrent neural networks (2013)", href: "https://arxiv.org/abs/1211.5063" },
      { label: "Olah, Understanding LSTM Networks (2015)", href: "https://colah.github.io/posts/2015-08-Understanding-LSTMs/" },
    ],
  },
  {
    slug: "residuals-and-normalisation",
    track: "deep-learning",
    order: 5,
    title: "Residual connections and normalisation",
    question: "Why can a hundred-layer network train at all?",
    summary:
      "Without help, signals and gradients shrink or blow up with depth. A residual connection adds a layer's input back to its output; normalisation rescales activations. Together they keep the signal alive.",
    interaction: "Raise the depth and the initial weight scale, and compare how activations and gradients grow or fade with and without residuals and LayerNorm.",
    technique: "webgl",
    prerequisites: ["backpropagation", "jacobians"],
    status: "live",
    phase: 5,
    inAI:
      "Every transformer is a residual stream with pre-normalised blocks; RMSNorm and careful initialisation make very deep models stable.",
    minutes: 8,
    tags: ["residual connection", "layernorm", "batchnorm", "depth", "signal propagation"],
    maths: [
      { label: "One block", tex: tex`\mathbf x_{l+1} = \underbrace{\mathbf x_l}_{\text{residual}} + \varphi\big(W_l\,\mathrm{LN}(\mathbf x_l)\big), \qquad W_l \sim \mathcal N\!\big(0, \tfrac{g^2}{d}\big)` },
      { label: "LayerNorm", tex: tex`\mathrm{LN}(\mathbf x) = \frac{\mathbf x - \mu}{\sqrt{\sigma^2 + \epsilon}}, \qquad \mu, \sigma^2 = \text{mean and variance over the } d \text{ features}` },
      { label: "Plain stack: a product", tex: tex`\frac{\partial \mathbf x_L}{\partial \mathbf x_0} = \prod_{l} J_l \qquad \text{vs. residual:}\quad \prod_{l} \big(I + J_l\big)` },
      { label: "He initialisation (ReLU)", tex: tex`g = \sqrt 2 \;\Rightarrow\; \mathbb E\,\|\mathbf x_{l+1}\|^2 \approx \mathbb E\,\|\mathbf x_l\|^2` },
    ],
    steps: [
      {
        title: "Depth multiplies",
        prompt: "Look at the plain network: 50 tanh layers with small weights.",
        observe: "Each layer shrinks the signal a little, and 50 small shrinks multiply into a factor of about 10⁻⁵. The gradient fades the same way going back, so the first layers barely learn.",
      },
      {
        title: "Initialisation sets the factor",
        prompt: "With ReLU, slide the weight gain from 1 to 2, stopping at 1.41.",
        observe: "At gain 1 ReLU halves the signal's energy at every layer; at 2 it doubles it. He's √2 keeps it roughly level. A small change in scale becomes enormous at depth.",
      },
      {
        title: "Normalisation rescues the forward pass",
        prompt: "Highlight LayerNorm.",
        observe: "Rescaling every layer's input to unit size stops activations fading or exploding. But look at the gradient: dividing by a small σ going forward means multiplying by it coming back, and gradients still blow up.",
      },
      {
        title: "Residuals give the gradient a highway",
        prompt: "Highlight Residual.",
        observe: "Adding the input back means each layer's Jacobian is I + J rather than J. Even when J is small the identity carries the gradient through, so the first layer hears the loss almost as clearly as the last.",
      },
      {
        title: "Together: the transformer recipe",
        prompt: "Highlight Residual + LayerNorm at 100 ReLU layers.",
        observe: "Both lines stay within a factor of about ten across a hundred layers. A residual stream with a normalised input to every block is exactly how transformer layers are stacked.",
      },
    ],
    assumptions: [
      "Random, untrained weights: this shows whether a network can start learning at all, not how it ends up after training.",
      "Each block is a single weight matrix and activation of width 32, run on 16 random inputs; real blocks are wider and have two matrices, a learned scale and shift in the norm, and biases.",
      "LayerNorm is applied to the block's input (pre-norm), as in most modern transformers.",
      "Sizes are root-mean-square values over the batch and features; the gradient is of a fixed random projection of the last layer.",
    ],
    references: [
      { label: "He et al., Deep residual learning for image recognition (2015)", href: "https://arxiv.org/abs/1512.03385" },
      { label: "Ba, Kiros & Hinton, Layer normalization (2016)", href: "https://arxiv.org/abs/1607.06450" },
      { label: "He et al., Delving deep into rectifiers (2015)", href: "https://arxiv.org/abs/1502.01852" },
      { label: "Xiong et al., On layer normalization in the transformer architecture (2020)", href: "https://arxiv.org/abs/2002.04745" },
    ],
  },
  {
    slug: "autoencoders-vae",
    track: "deep-learning",
    order: 6,
    title: "Autoencoders and VAEs",
    question: "How does a network learn a map of everything it has seen?",
    summary:
      "An autoencoder squeezes data through a small latent space and rebuilds it. A variational autoencoder makes that space smooth by encoding distributions and paying a KL penalty, so every point decodes to something plausible.",
    interaction: "Drag through a 2D latent space and watch the decoded image; compare the holes of a plain autoencoder with a VAE's smooth map.",
    technique: "webgl",
    prerequisites: ["backpropagation", "entropy-cross-entropy-kl", "svd-low-rank"],
    status: "live",
    phase: 5,
    inAI:
      "Latent diffusion models run diffusion inside a VAE's latent space; sparse autoencoders are used to interpret language models.",
    minutes: 9,
    tags: ["autoencoder", "vae", "latent space", "kl divergence", "reparameterisation"],
    maths: [
      { label: "Autoencoder", tex: tex`\mathbf z = e_\phi(\mathbf x),\qquad \hat{\mathbf x} = d_\theta(\mathbf z),\qquad \min_{\phi,\theta}\; \sum_{\text{pixels}} \mathrm{BCE}(x, \hat x)` },
      { label: "VAE encoder", tex: tex`q_\phi(\mathbf z \mid \mathbf x) = \mathcal N\big(\boldsymbol\mu_\phi(\mathbf x),\, \mathrm{diag}\,\boldsymbol\sigma^2_\phi(\mathbf x)\big)` },
      { label: "Reparameterisation", tex: tex`\mathbf z = \boldsymbol\mu + \boldsymbol\sigma \odot \boldsymbol\varepsilon,\qquad \boldsymbol\varepsilon \sim \mathcal N(\mathbf 0, I)` },
      { label: "VAE loss (negative ELBO)", tex: tex`\mathcal L = \mathbb E_{q}\big[-\ln p_\theta(\mathbf x \mid \mathbf z)\big] + \mathrm{KL}\big(q_\phi(\mathbf z \mid \mathbf x)\,\|\,\mathcal N(\mathbf 0, I)\big),\quad \mathrm{KL} = \tfrac12\textstyle\sum_j \big(\mu_j^2 + \sigma_j^2 - 1 - \ln \sigma_j^2\big)` },
    ],
    steps: [
      {
        title: "Squeeze through two numbers",
        prompt: "Press Jump to a real code a few times.",
        observe: "The encoder turns each 64-pixel picture into just two numbers, and the decoder rebuilds the picture from them. Each kind of picture forms its own curve of dots, ordered by bar position or ring size.",
      },
      {
        title: "Holes in the map",
        prompt: "Press Find the biggest hole, then drag the probe through the empty space between the clusters.",
        observe: "Nothing trained the decoder there, so it draws smudges unlike any real picture. The plain autoencoder only learned to rebuild its own codes, and spread them wherever was convenient.",
      },
      {
        title: "Encode a cloud, not a point",
        prompt: "Switch to VAE and look at the spread of each code.",
        observe: "The VAE's encoder outputs a mean and a spread, and the decoder must rebuild the picture from a random point in that cloud. Neighbouring clouds overlap, so the space between codes gets trained too.",
      },
      {
        title: "The KL term packs the map",
        prompt: "Drag the probe anywhere inside the dashed circle.",
        observe: "The KL penalty pulls every cloud towards N(0, I), so the codes fill a disc around the origin with few gaps, and most points decode to plausible pictures. The price is slightly blurrier reconstructions.",
      },
      {
        title: "Sample something new",
        prompt: "Press Sample z ~ N(0, I) a few times.",
        observe: "Drawing z from the prior and decoding it generates a picture the model never saw. That is the VAE as a generative model, and the latent space of a VAE is where latent diffusion models do their work.",
      },
    ],
    assumptions: [
      "Both models are tiny (one hidden layer of 24 tanh units each way) and trained here for 800 full-batch Adam steps on 120 synthetic 8 × 8 pictures.",
      "A two-dimensional latent space so it can be drawn; real VAEs use many more dimensions.",
      "Plausibility is measured as the root-mean-square pixel distance to the nearest training picture; 0.15 is used as the line between plausible and not.",
      "The plain autoencoder's map is scaled to fit its codes, which spread much further than the VAE's.",
    ],
    references: [
      { label: "Kingma & Welling, Auto-encoding variational Bayes (2013)", href: "https://arxiv.org/abs/1312.6114" },
      { label: "Hinton & Salakhutdinov, Reducing the dimensionality of data with neural networks (2006)", href: "https://doi.org/10.1126/science.1127647" },
      { label: "Doersch, Tutorial on variational autoencoders (2016)", href: "https://arxiv.org/abs/1606.05908" },
      { label: "Rombach et al., High-resolution image synthesis with latent diffusion models (2022)", href: "https://arxiv.org/abs/2112.10752" },
    ],
  },
  {
    slug: "gans",
    track: "deep-learning",
    order: 7,
    title: "Generative adversarial networks",
    question: "Can two networks teach each other by competing?",
    summary:
      "A generator tries to fool a discriminator that tries to tell real from fake. In one dimension you can watch the generated density chase the data, and see mode collapse when it gives up on part of it.",
    interaction: "Step GAN training in 1D: the generator's density, the discriminator's curve and the moment of mode collapse.",
    technique: "webgl",
    prerequisites: ["autoencoders-vae"],
    status: "live",
    phase: 6,
    inAI:
      "GANs set the standard for image realism before diffusion; adversarial losses still sharpen the decoders of image and audio models.",
    minutes: 8,
    tags: ["gan", "generator", "discriminator", "mode collapse", "adversarial"],
    maths: [
      { label: "Minimax game", tex: tex`\min_G \max_D \; \mathbb{E}_{x\sim p_{\text{data}}}[\log D(x)] + \mathbb{E}_{z\sim p_z}[\log(1 - D(G(z)))]` },
      { label: "Optimal discriminator", tex: tex`D^*(x) = \frac{p_{\text{data}}(x)}{p_{\text{data}}(x) + p_g(x)}` },
    ],
    steps: [
      {
        title: "Chasing the two peaks",
        prompt: "Press Train with Mode collapse at 0.",
        observe: "The amber generator splits to cover both cyan data peaks while the white discriminator flattens onto D(x) = 0.5.",
      },
      {
        title: "Mode collapse",
        prompt: "Raise Mode collapse to 1.0.",
        observe: "The generator piles all its mass onto one peak; the discriminator stays near 1.0 over the abandoned peak.",
      },
    ],
    assumptions: ["1D bimodal target with analytic Bayes-optimal discriminator D*(x)."],
    references: [
      { label: "Goodfellow et al., Generative Adversarial Nets (2014)", href: "https://arxiv.org/abs/1406.2661" },
    ],
  },
];
