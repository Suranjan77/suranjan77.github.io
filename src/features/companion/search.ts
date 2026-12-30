import { findLesson, lessons, tracks, type Lesson, type LessonSlug, type Track } from "@/content/curriculum";
import { notes } from "./notes";

const STOPWORDS = new Set([
  "a", "about", "ai", "an", "analogy", "analogies", "and", "another", "any", "anything",
  "are", "as", "at", "be", "between", "by", "can", "compare", "could", "difference",
  "differences", "do", "does", "example", "experiment", "explain", "explanation", "find",
  "five", "for", "from", "give", "go", "got", "have", "help", "here", "hint", "how",
  "i", "im", "in", "into", "is", "it", "its", "know", "learn", "lesson", "lessons",
  "like", "line", "look", "matter", "me", "meaning", "metaphor", "more", "my", "need",
  "of", "on", "one", "open", "or", "page", "pip", "please", "point", "see", "should",
  "show", "simpler", "something", "summary", "summarise", "summarize", "take", "tell",
  "terms", "that", "the", "there", "this", "to", "topic", "try", "understand", "up",
  "us", "use", "used", "useful", "uses", "versus", "visualisation", "visualization",
  "vs", "want", "we", "what", "whats", "where", "which", "who", "why", "with", "work",
  "works", "would", "you", "your",
]);

/** Direct acronym, phrase, and synonym hints mapped to lesson slugs. */
const ALIASES: Record<string, LessonSlug> = {
  "probability distribution": "distributions-and-sampling",
  "density": "distributions-and-sampling",
  "pdf": "distributions-and-sampling",
  "cdf": "distributions-and-sampling",
  "quantile": "distributions-and-sampling",
  "inverse transform": "distributions-and-sampling",
  "sampling a distribution": "distributions-and-sampling",
  "bayes": "bayes-rule",
  "bayesian": "bayes-rule",
  "posterior": "bayes-rule",
  "prior": "bayes-rule",
  "false positive": "bayes-rule",
  "clt": "lln-and-clt",
  "lln": "lln-and-clt",
  "central limit": "lln-and-clt",
  "law of large numbers": "lln-and-clt",
  "cauchy": "lln-and-clt",
  "kl": "entropy-cross-entropy-kl",
  "kl divergence": "entropy-cross-entropy-kl",
  "cross entropy": "entropy-cross-entropy-kl",
  "crossentropy": "entropy-cross-entropy-kl",
  "shannon": "entropy-cross-entropy-kl",
  "mle": "maximum-likelihood",
  "log likelihood": "maximum-likelihood",
  "dot product": "vectors-and-dot-product",
  "cosine": "vectors-and-dot-product",
  "cosine similarity": "vectors-and-dot-product",
  "inner product": "vectors-and-dot-product",
  "l1": "norms-and-projections",
  "l2": "norms-and-projections",
  "manhattan": "norms-and-projections",
  "euclidean": "norms-and-projections",
  "lasso": "norms-and-projections",
  "ridge": "norms-and-projections",
  "weight decay": "norms-and-projections",
  "matrix": "matrices-as-transformations",
  "matrices": "matrices-as-transformations",
  "linear transformation": "matrices-as-transformations",
  "shear": "matrices-as-transformations",
  "determinant": "matrices-as-transformations",
  "eigen": "eigenvectors",
  "eigenvalue": "eigenvectors",
  "eigenvalues": "eigenvectors",
  "eigenvector": "eigenvectors",
  "svd": "svd-low-rank",
  "pca": "svd-low-rank",
  "low rank": "svd-low-rank",
  "lora": "svd-low-rank",
  "singular value": "svd-low-rank",
  "derivative": "derivatives",
  "slope": "derivatives",
  "tangent": "derivatives",
  "gradient": "gradients",
  "directional derivative": "gradients",
  "chain rule": "chain-rule-computational-graphs",
  "computational graph": "chain-rule-computational-graphs",
  "autograd": "chain-rule-computational-graphs",
  "jacobian": "jacobians",
  "taylor": "taylor-and-curvature",
  "hessian": "taylor-and-curvature",
  "curvature": "taylor-and-curvature",
  "gradient descent": "gradient-descent-optimisers",
  "sgd": "gradient-descent-optimisers",
  "adam": "gradient-descent-optimisers",
  "momentum": "gradient-descent-optimisers",
  "optimiser": "gradient-descent-optimisers",
  "optimizer": "gradient-descent-optimisers",
  "learning rate": "gradient-descent-optimisers",
  "linear regression": "regression",
  "logistic regression": "regression",
  "sigmoid": "regression",
  "overfitting": "bias-variance-overfitting",
  "underfitting": "bias-variance-overfitting",
  "bias variance": "bias-variance-overfitting",
  "knn": "k-nearest-neighbours",
  "nearest neighbour": "k-nearest-neighbours",
  "nearest neighbor": "k-nearest-neighbours",
  "svm": "support-vector-machines",
  "support vector": "support-vector-machines",
  "margin": "support-vector-machines",
  "decision tree": "decision-trees",
  "gini": "decision-trees",
  "clustering": "k-means",
  "kmeans": "k-means",
  "hashing": "hash-tables",
  "hash map": "hash-tables",
  "dictionary": "hash-tables",
  "insertion sort": "sorting",
  "bubble sort": "sorting",
  "selection sort": "sorting",
  "random forest": "random-forests",
  "bagging": "random-forests",
  "ensemble": "random-forests",
  "relu": "universal-approximation",
  "mlp": "universal-approximation",
  "neural network": "universal-approximation",
  "neural net": "universal-approximation",
  "perceptron": "universal-approximation",
  "backprop": "backpropagation",
  "backpropagation": "backpropagation",
  "cnn": "convolutions",
  "conv": "convolutions",
  "convnet": "convolutions",
  "convolution": "convolutions",
  "kernel": "convolutions",
  "rnn": "rnn-lstm",
  "lstm": "rnn-lstm",
  "gru": "rnn-lstm",
  "recurrent": "rnn-lstm",
  "forget gate": "rnn-lstm",
  "residual": "residuals-and-normalisation",
  "skip connection": "residuals-and-normalisation",
  "layernorm": "residuals-and-normalisation",
  "batchnorm": "residuals-and-normalisation",
  "rmsnorm": "residuals-and-normalisation",
  "resnet": "residuals-and-normalisation",
  "vae": "autoencoders-vae",
  "autoencoder": "autoencoders-vae",
  "latent space": "autoencoders-vae",
  "gan": "gans",
  "gans": "gans",
  "discriminator": "gans",
  "generator": "gans",
  "diffusion": "forward-noising",
  "forward noise": "forward-noising",
  "noising": "forward-noising",
  "score matching": "score-and-denoising",
  "denoising": "score-and-denoising",
  "tweedie": "score-and-denoising",
  "reverse sampling": "reverse-sampling",
  "ddpm": "reverse-sampling",
  "ddim": "reverse-sampling",
  "cfg": "guidance",
  "classifier free": "guidance",
  "guidance": "guidance",
  "diffusion loss": "training-objective",
  "bpe": "tokenisation-bpe",
  "token": "tokenisation-bpe",
  "tokens": "tokenisation-bpe",
  "tokeniser": "tokenisation-bpe",
  "tokenizer": "tokenisation-bpe",
  "tokenisation": "tokenisation-bpe",
  "tokenization": "tokenisation-bpe",
  "embedding": "embeddings",
  "embeddings": "embeddings",
  "word2vec": "embeddings",
  "attention": "self-attention",
  "self attention": "self-attention",
  "qkv": "self-attention",
  "causal mask": "self-attention",
  "rope": "multi-head-positional",
  "rotary": "multi-head-positional",
  "multi head": "multi-head-positional",
  "positional encoding": "multi-head-positional",
  "transformer": "transformer-block",
  "ffn": "transformer-block",
  "next token": "next-token-training",
  "language model": "next-token-training",
  "pretraining": "next-token-training",
  "temperature": "sampling-and-decoding",
  "top k": "sampling-and-decoding",
  "top p": "sampling-and-decoding",
  "nucleus": "sampling-and-decoding",
  "decoding": "sampling-and-decoding",
  "softmax": "sampling-and-decoding",
  "rlhf": "rlhf",
  "alignment": "rlhf",
  "reward model": "rlhf",
  "local search": "landscapes-and-local-search",
  "local minimum": "landscapes-and-local-search",
  "hill climbing": "landscapes-and-local-search",
  "genetic": "genetic-algorithm",
  "crossover": "genetic-algorithm",
  "mutation": "genetic-algorithm",
  "pso": "particle-swarm",
  "swarm": "particle-swarm",
  "annealing": "simulated-annealing",
  "metropolis": "simulated-annealing",
};

function tokenize(text: string): string[] {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[’‘']/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOPWORDS.has(w));
}

function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let curr = i;
    let rowMin = curr;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      const next = Math.min(prev[j] + 1, curr + 1, prev[j - 1] + cost);
      prev[j - 1] = curr;
      curr = next;
      if (curr < rowMin) rowMin = curr;
    }
    prev[b.length] = curr;
    if (rowMin > max) return max + 1;
  }
  return prev[b.length];
}

function tokenMatches(queryToken: string, docTokens: readonly string[]): number {
  let best = 0;
  for (const dt of docTokens) {
    if (dt === queryToken) return 1;
    if (queryToken.length >= 4 && (dt.startsWith(queryToken) || queryToken.startsWith(dt))) {
      best = Math.max(best, 0.8);
      continue;
    }
    if (queryToken.length >= 4 && dt.length >= 4) {
      const maxDist = queryToken.length >= 7 ? 2 : 1;
      const d = editDistance(queryToken, dt, maxDist);
      if (d <= maxDist) {
        best = Math.max(best, d === 1 ? 0.72 : 0.58);
      }
    }
  }
  return best;
}

type IndexedLesson = {
  lesson: Lesson;
  titleTokens: string[];
  tagTokens: string[];
  bodyTokens: string[];
  titleText: string;
};

let cachedIndex: IndexedLesson[] | null = null;

function index(): IndexedLesson[] {
  if (cachedIndex) return cachedIndex;
  cachedIndex = lessons.map((lesson) => {
    const noteText = notes[lesson.slug]?.join(" ") ?? "";
    return {
      lesson,
      titleText: lesson.title.toLowerCase().replace(/[^a-z0-9]+/g, " "),
      titleTokens: tokenize(`${lesson.title} ${lesson.slug.replace(/-/g, " ")}`),
      tagTokens: tokenize(lesson.tags.join(" ")),
      bodyTokens: tokenize(`${lesson.question} ${lesson.summary} ${lesson.inAI} ${noteText}`),
    };
  });
  return cachedIndex;
}

export type TopicMatch =
  | { kind: "lesson"; lesson: Lesson; score: number }
  | { kind: "track"; track: Track; score: number };

function scoreLessons(rawQuery: string): { lesson: Lesson; score: number }[] {
  const clean = rawQuery
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[’‘']/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

  if (!clean) return [];

  const aliasBoosts = new Map<LessonSlug, number>();
  for (const [phrase, slug] of Object.entries(ALIASES)) {
    const pattern = new RegExp(`(?:^|\\s)${phrase.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&")}(?:\\s|$)`);
    if (pattern.test(clean)) {
      const weight = phrase.includes(" ") ? 9 : 6.5;
      aliasBoosts.set(slug, Math.max(aliasBoosts.get(slug) ?? 0, weight));
    }
  }

  const queryTokens = tokenize(clean);
  if (!queryTokens.length && !aliasBoosts.size) return [];

  const scored: { lesson: Lesson; score: number }[] = [];
  for (const entry of index()) {
    let score = aliasBoosts.get(entry.lesson.slug) ?? 0;

    if (clean.length >= 4 && entry.titleText.includes(clean)) {
      score += 8;
    }

    let matchedQueryTokens = 0;
    for (const qt of queryTokens) {
      const tHit = tokenMatches(qt, entry.titleTokens);
      const tagHit = tokenMatches(qt, entry.tagTokens);
      const bodyHit = tokenMatches(qt, entry.bodyTokens);
      const best = Math.max(tHit * 4.5, tagHit * 3.5, bodyHit * 1.4);
      if (best > 0) {
        score += best;
        matchedQueryTokens++;
      }
    }

    if (queryTokens.length > 1 && matchedQueryTokens === queryTokens.length) {
      score += 2;
    }

    if (score >= 3.2) {
      scored.push({ lesson: entry.lesson, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored;
}

export function findTopic(rawQuery: string): TopicMatch | null {
  const clean = rawQuery
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[’‘']/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

  // Check explicit track match first when the query names a track directly.
  const queryTokens = tokenize(clean);
  let bestTrack: { track: Track; score: number } | null = null;
  for (const track of tracks) {
    const tName = track.title.toLowerCase().replace(/[^a-z0-9]+/g, " ");
    const tTokens = tokenize(`${track.title} ${track.id.replace(/-/g, " ")}`);
    let score = 0;
    if (clean.includes(tName)) score += 7;
    else {
      for (const qt of queryTokens) {
        score += tokenMatches(qt, tTokens) * 3.8;
      }
    }
    if (score >= 3.8 && (!bestTrack || score > bestTrack.score)) {
      bestTrack = { track, score };
    }
  }

  const lessonMatches = scoreLessons(rawQuery);
  const topLesson = lessonMatches[0];

  if (bestTrack && (!topLesson || bestTrack.score > topLesson.score + 1)) {
    return { kind: "track", track: bestTrack.track, score: bestTrack.score };
  }
  if (topLesson) {
    return { kind: "lesson", lesson: topLesson.lesson, score: topLesson.score };
  }
  if (bestTrack) {
    return { kind: "track", track: bestTrack.track, score: bestTrack.score };
  }
  return null;
}

export function findComparison(rawQuery: string): [Lesson, Lesson] | [Lesson] | null {
  const match = rawQuery.match(
    /(?:(?:difference|differences|compare|contrast|distinguish)\s+(?:between\s+)?(.+?)\s+(?:and|with|to|from)\s+(.+)|(.+?)\s+(?:vs\.?|versus)\s+(.+))/i,
  );
  if (!match) return null;
  const left = (match[1] ?? match[3] ?? "").trim();
  const right = (match[2] ?? match[4] ?? "").trim();
  if (!left || !right) return null;

  const leftMatch = scoreLessons(left)[0];
  const rightMatch = scoreLessons(right)[0];
  if (!leftMatch && !rightMatch) return null;
  if (leftMatch && rightMatch) {
    if (leftMatch.lesson.slug === rightMatch.lesson.slug) return [leftMatch.lesson];
    return [leftMatch.lesson, rightMatch.lesson];
  }
  return [leftMatch ? leftMatch.lesson : rightMatch!.lesson];
}

export function prerequisitesOf(lesson: Lesson): Lesson[] {
  return lesson.prerequisites
    .map((slug) => findLesson(slug))
    .filter((item): item is Lesson => !!item);
}

export function dependentsOf(lesson: Lesson): Lesson[] {
  return lessons.filter(
    (item) => item.status === "live" && item.prerequisites.includes(lesson.slug),
  );
}
