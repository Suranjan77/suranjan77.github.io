import type { Lesson } from "../types";

const tex = String.raw;

export const llmLessons: readonly Lesson[] = [
  {
    slug: "tokenisation-bpe",
    track: "llms",
    order: 1,
    title: "Tokenisation with BPE",
    question: "What does a language model actually read?",
    summary:
      "Byte-pair encoding starts from characters and repeatedly merges the most frequent adjacent pair. The merges become a vocabulary of word pieces, which is why models can stumble on spelling, numbers and less common languages.",
    interaction:
      "Pull the merge crank beside the casting furnace to fuse the ledger's most frequent adjacent pair into wider ligature sorts on the galley, or flip a sample peg to try another line.",
    technique: "webgl",
    prerequisites: [],
    status: "live",
    phase: 6,
    inAI:
      "Every LLM's context length, price and quirks are measured in tokens; tokenisation explains odd failures with arithmetic and character counting.",
    minutes: 7,
    tags: ["tokenisation", "bpe", "vocabulary", "subword", "merges"],
    maths: [
      { label: "Greedy merge rule", tex: tex`(a^*, b^*) = \arg\max_{(a,b)} \operatorname{count}(a, b)` },
    ],
    steps: [
      {
        title: "Start from characters",
        prompt: "Press the return lever or flip a sample peg with merges at 0 to inspect the galley letter by letter.",
        observe:
          "Every character stands on its own foot as a single loose sort — 42 sorts for the whole line — and the count bar spans its full length.",
        claim: "At zero merges, every character is its own token: the vocabulary is tiny, but the sequence is maximally long.",
      },
      {
        title: "Fuse frequent pairs",
        prompt: "Pull the merge crank upward through the merges and watch the galley and the ledger.",
        observe:
          "Each pull casts the ledger's top pair in the furnace into one wider ligature sort with a joined waist, shortening the count bar above the galley.",
        claim: "Each greedy BPE merge fuses the single most frequent adjacent pair, shortening the sequence while growing the vocabulary by one.",
      },
      {
        title: "Subwords generalise",
        prompt: "Inspect the neural-network sample with merges cast and watch how common stems and endings assemble.",
        observe:
          "Frequent substrings fuse into reusable word pieces, while rarer words split into smaller pieces rather than collapsing to an unknown token.",
        claim: "Subword vocabularies compress common morphemes into single tokens while still representing any unseen word from smaller pieces.",
      },
      {
        title: "Why numbers fracture",
        prompt: "Inspect the arithmetic sample and see how multi-digit numbers split unevenly across tokens.",
        observe:
          "Digits do not share the regular letter-pair statistics of prose, so adjacent numbers break at arbitrary digit boundaries.",
        claim: "Because BPE merges purely by pair frequency, multi-digit numbers split inconsistently — explaining why LLMs struggle with digit alignment and spelling.",
      },
    ],
    codex: [
      "The composing galley lays out a line of text as individual metal sorts under a sequence-length bar. Below left, the pair ledger tallies every adjacent pair of sorts; pulling the merge crank casts the highest-frequency pair in the furnace into one wider joined-waist ligature sort everywhere on the galley. Three pegs swap between prose, technical text, and arithmetic.",
      "Byte-pair encoding (BPE) starts from single characters and greedily repeats one rule: find the most frequent adjacent pair (a*, b*) and merge every occurrence into a new symbol. That single loop trades sequence length for vocabulary size, discovering common stems, prefixes, and endings automatically without hand-written grammar rules.",
      "Exact greedy BPE trained per sample line with whitespace held as a word boundary. Production tokenisers (GPT, Llama, Gemini) train the same merge table over billions of bytes of mixed text and code, producing 32,000 to 256,000 tokens.",
    ],
    assumptions: ["Whitespace acts as a word boundary so merges stay within words."],
    references: [{ label: "Sennrich et al., Neural Machine Translation of Rare Words with Subword Units (2016)", href: "https://arxiv.org/abs/1508.07909" }],
  },
  {
    slug: "embeddings",
    track: "llms",
    order: 2,
    title: "Embeddings",
    question: "How does a token become a point in space?",
    summary:
      "An embedding table gives every token a learned vector. Training arranges the space so that tokens used alike sit close together, and some directions carry meaning.",
    interaction: "Orbit a 3D semantic star-dome, inspect cosine neighbours and see vector-arithmetic analogies.",
    technique: "webgl",
    prerequisites: ["tokenisation-bpe", "vectors-and-dot-product"],
    status: "live",
    phase: 6,
    inAI:
      "Embeddings feed every transformer and power semantic search, clustering and retrieval-augmented generation.",
    minutes: 7,
    tags: ["embedding", "lookup table", "cosine similarity", "word vectors", "semantic space"],
    maths: [
      { label: "Cosine similarity", tex: tex`\cos(\mathbf u, \mathbf v) = \frac{\mathbf u \cdot \mathbf v}{\lVert \mathbf u \rVert \lVert \mathbf v \rVert}` },
      { label: "Analogy", tex: tex`\mathbf e_{\text{king}} - \mathbf e_{\text{man}} + \mathbf e_{\text{woman}} \approx \mathbf e_{\text{queen}}` },
    ],
    steps: [
      { title: "Semantic constellations", prompt: "Orbit the 3D star-dome.", observe: "Royalty, animals and cities cluster into separate luminous neighbourhoods." },
      { title: "Directions carry meaning", prompt: "Toggle the analogy arrow.", observe: "The vector from man to king matches the vector from woman to queen." },
    ],
    assumptions: ["3D semantic vectors illustrate properties that hold in 768–12,288 dimensions in real models."],
    references: [{ label: "Mikolov et al., Distributed Representations of Words and Phrases (2013)", href: "https://arxiv.org/abs/1310.4546" }],
  },
  {
    slug: "self-attention",
    track: "llms",
    order: 3,
    title: "Self-attention",
    question: "How does each word decide which other words matter?",
    summary:
      "Each token forms a query, compares it with every token's key by dot product, scales and softmaxes the scores, and takes the weighted average of their values.",
    interaction: "Choose a query. Move one value and compare its effect with changing the key or masking future tokens.",
    technique: "webgl",
    prerequisites: ["embeddings", "matrices-as-transformations"],
    status: "live",
    phase: 6,
    inAI:
      "Attention is the core operation of transformers in language, vision, audio and protein models; its quadratic cost drives work on long context.",
    minutes: 9,
    tags: ["attention", "query", "key", "value", "softmax", "transformer"],
    featured: true,
    maths: [
      { label: "Scaled dot-product attention", tex: tex`\operatorname{Attn}(Q, K, V) = \operatorname{softmax}\!\left(\frac{QK^\top}{\sqrt{d_k}}\right) V` },
    ],
    steps: [
      { title: "Aim a query", prompt: "Click different words around the arc.", observe: "Each query lights up the keys it matches best; photons carry those Values back to the query." },
      { title: "Causal masking", prompt: "Switch on Causal mask.", observe: "Future tokens go dark so generation can never peek ahead." },
    ],
    assumptions: ["4D semantic Q/K vectors over a 7-token sentence."],
    references: [{ label: "Vaswani et al., Attention Is All You Need (2017)", href: "https://arxiv.org/abs/1706.03762" }],
  },
  {
    slug: "multi-head-positional",
    track: "llms",
    order: 4,
    title: "Multi-head attention and positional encoding",
    question: "How does attention know word order, and why many heads?",
    summary:
      "Attention by itself ignores order, so positions are added or rotated into the vectors. Several heads attend in parallel, each free to track a different relationship.",
    interaction: "Spin rotary RoPE frequency dials for positions m and n and inspect three parallel attention heads.",
    technique: "webgl",
    prerequisites: ["self-attention"],
    status: "live",
    phase: 6,
    inAI:
      "Rotary position embeddings (RoPE) are used by most open LLMs; context-length extension tricks modify how positions are encoded.",
    minutes: 8,
    tags: ["multi-head attention", "positional encoding", "rope", "sinusoidal"],
    maths: [
      { label: "RoPE relative phase", tex: tex`\langle R_m q, R_n k \rangle = q^\top R_{n - m} k` },
    ],
    steps: [
      { title: "Clockwork RoPE dials", prompt: "Shift both m and n by the same amount.", observe: "The angle between amber (m) and cyan (n) hands stays fixed on every dial: RoPE encodes relative distance." },
      { title: "Parallel heads", prompt: "Switch between individual heads and All 3.", observe: "Different heads specialise in previous-token, syntactic and semantic arcs simultaneously." },
    ],
    assumptions: ["4 geometric RoPE frequency pairs illustrating multi-scale relative phase."],
    references: [{ label: "Su et al., RoFormer: Enhanced Transformer with Rotary Position Embedding (2021)", href: "https://arxiv.org/abs/2104.09864" }],
  },
  {
    slug: "transformer-block",
    track: "llms",
    order: 5,
    title: "The transformer block",
    question: "What happens to a token on its way through one layer?",
    summary:
      "A token's vector is normalised, mixes with earlier tokens through causal attention, is added back to the residual stream, then passes through an MLP and is added back again. Stack dozens of these blocks.",
    interaction: "Follow four vertical token streams through cross-token attention bridges and isolated per-token MLP vaults.",
    technique: "webgl",
    prerequisites: ["multi-head-positional", "residuals-and-normalisation"],
    status: "live",
    phase: 6,
    inAI:
      "This block, repeated, is GPT, Llama, Claude and Gemini. Interpretability research reads the residual stream that runs through it.",
    minutes: 9,
    tags: ["transformer", "residual stream", "causal mask", "mlp", "layernorm"],
    maths: [
      { label: "Pre-norm block", tex: tex`x' = x + \operatorname{Attn}(\operatorname{LN}(x)),\qquad x'' = x' + \operatorname{MLP}(\operatorname{LN}(x'))` },
    ],
    steps: [
      { title: "Attention mixes across tokens", prompt: "Toggle Causal mask in the Attention band.", observe: "Information flows across columns only here, and only left-to-right when causal." },
      { title: "MLP thinks in isolation", prompt: "Focus on MLP vaults.", observe: "Each token updates inside its own box with zero cross-talk, then writes back to the vertical residual highway." },
    ],
    assumptions: ["Four-token pre-LayerNorm block matching modern decoder-only LLMs."],
    references: [{ label: "Elhage et al., A Mathematical Framework for Transformer Circuits (2021)", href: "https://transformer-circuits.pub/2021/framework/index.html" }],
  },
  {
    slug: "next-token-training",
    track: "llms",
    order: 6,
    title: "The training objective and scaling",
    question: "What is a language model trained to do?",
    summary:
      "At every position the model predicts the next token and pays the cross-entropy of the true one. Loss falls smoothly, and predictably, as models, data and compute grow.",
    interaction: "Slide training progress to watch parallel teacher-forcing probabilities rise, and move along the log-log scaling ray.",
    technique: "webgl",
    prerequisites: ["transformer-block", "maximum-likelihood"],
    status: "live",
    phase: 6,
    inAI:
      "Pre-training, perplexity and scaling laws that guide how big a model to train on how much data all come from this one objective.",
    minutes: 9,
    tags: ["next-token prediction", "cross-entropy", "teacher forcing", "scaling laws", "pre-training"],
    maths: [
      { label: "Next-token loss", tex: tex`\mathcal{L} = -\frac{1}{T}\sum_{t=1}^{T} \log p_\theta(x_t \mid x_{<t})` },
      { label: "Power-law scaling", tex: tex`L(C) = L_\infty + \left(\frac{C_0}{C}\right)^\alpha` },
    ],
    steps: [
      { title: "Parallel teacher forcing", prompt: "Slide Training from 0% to 100%.", observe: "Every position trains in parallel, raising the true next token's probability and dropping perplexity." },
      { title: "Predictable scaling", prompt: "Slide Compute across 7 orders of magnitude.", observe: "Loss descends along a smooth power-law ray toward the irreducible entropy floor." },
    ],
    assumptions: ["Chinchilla-like power law with α = 0.095 and irreducible floor L_∞ = 1.69."],
    references: [{ label: "Hoffmann et al., Training Compute-Optimal Large Language Models (2022)", href: "https://arxiv.org/abs/2203.15556" }],
  },
  {
    slug: "sampling-and-decoding",
    track: "llms",
    order: 7,
    title: "Sampling and decoding",
    question: "How does a probability distribution become a sentence?",
    summary:
      "The model gives a distribution over the next token; decoding picks one. Temperature sharpens or flattens it, top-k and top-p cut the long tail, and greedy decoding can loop.",
    interaction: "Dial temperature, top-k and top-p to watch the 10-beam token fan sharpen, widen and shutter out tail tokens.",
    technique: "webgl",
    prerequisites: ["next-token-training", "entropy-cross-entropy-kl"],
    status: "live",
    phase: 6,
    inAI:
      "Every chat interface exposes these settings; speculative decoding and constrained generation are built on the same distribution.",
    minutes: 7,
    tags: ["sampling", "temperature", "top-k", "top-p", "decoding"],
    maths: [
      { label: "Temperature softmax", tex: tex`p_i = \frac{\exp(z_i / T)}{\sum_j \exp(z_j / T)}` },
    ],
    steps: [
      { title: "Temperature sharpens or melts", prompt: "Slide Temperature from 0.1 to 2.0.", observe: "Near 0.1 all light collapses into the top token; near 2.0 the fan spreads evenly across every candidate." },
      { title: "Shuttering the tail", prompt: "Lower Top-k or Top-p.", observe: "Low-probability tail beams extinguish and their photon power re-concentrates into the surviving nucleus." },
    ],
    assumptions: ["Ten ranked candidate tokens with fixed pre-softmax logits."],
    references: [{ label: "Holtzman et al., The Curious Case of Neural Text Degeneration (2020)", href: "https://arxiv.org/abs/1904.09751" }],
  },
  {
    slug: "rlhf",
    track: "llms",
    order: 8,
    title: "RLHF and preferences",
    question: "How do people's preferences reshape a model?",
    summary:
      "People compare pairs of answers; a reward model learns those preferences; the policy is nudged towards higher reward while a KL penalty keeps it close to where it started.",
    interaction: "Vary the KL penalty β to see the policy chase higher reward and risk reward hacking when the tether loosens.",
    technique: "webgl",
    prerequisites: ["sampling-and-decoding"],
    status: "live",
    phase: 6,
    inAI:
      "Instruction-tuned assistants are trained with preference methods such as RLHF and DPO.",
    minutes: 8,
    tags: ["rlhf", "reward model", "preferences", "kl penalty", "dpo"],
    maths: [
      { label: "KL-regularised objective", tex: tex`\max_\pi \; \mathbb{E}_{y\sim\pi}[r(x,y)] - \beta\,\operatorname{KL}(\pi \Vert \pi_{\text{ref}})` },
      { label: "Optimal policy", tex: tex`\pi^*(y \mid x) \propto \pi_{\text{ref}}(y \mid x)\,\exp\!\left(\frac{r(x,y)}{\beta}\right)` },
    ],
    steps: [
      { title: "Strong KL tether", prompt: "Set β near 4.0.", observe: "The amber policy stays close to the cyan reference distribution." },
      { title: "Reward hacking", prompt: "Lower β toward 0.15.", observe: "Probability floods into the highest-reward 'hacked' answer as KL tension skyrockets." },
    ],
    assumptions: ["Exact closed-form Gibbs solution π* over five candidate response styles."],
    references: [{ label: "Rafailov et al., Direct Preference Optimization (2023)", href: "https://arxiv.org/abs/2305.18290" }],
  },
];
