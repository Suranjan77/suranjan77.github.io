import { isLessonSlug, isTrackId, type LessonSlug, type TrackId } from "@/content/curriculum/slugs";

/** Short, physical bits of business. The prop is a mnemonic, never a second chart. */
export type Act =
  | "toss" | "weigh" | "compass" | "stack" | "pendulum" | "scan"
  | "pulse" | "scatter" | "merge" | "orbit" | "spring" | "signal";

type Note = {
  act: Act;
  /** Name of a real control, used to point it out without activating it. */
  find: string;
  clue: string;
  quip: string;
};

function note(act: Act, find: string, clue: string, quip: string): Note {
  return { act, find, clue, quip };
}

export const fieldNotes: Record<LessonSlug, Note> = {
  arrays: note("stack", "Next", "Find a reading by its slot number. Then fill the block and count the moves.", "I moved house eight times today. The furniture has filed a complaint."),
  "linked-lists": note("compass", "Play backwards", "Move one arrow, then play the list both ways.", "I followed the arrows. One of them led to me."),
  "search-trees": note("scan", "Middle one first", "Add the alarms in two different orders and compare the climb.", "I set seven alarms. I live at the bottom of the tree now."),
  "hash-tables": note("scan", "Before adding a digit, multiply by", "Change the rule and find the shelf that is fullest.", "I worked out which shelf I live on. It’s the full one."),
  "counting-work": note("weigh", "Next", "Count the pairs, then double the cards and count again.", "Everyone shook hands with everyone. I’ve run out of hands."),
  graphs: note("compass", "Near stops first", "Check the stops in two different orders and compare the routes.", "I took the scenic route. It was four stops of car park."),
  sorting: note("stack", "Back to front", "Put the cards back to front and look for a ring.", "I sorted my socks by size. They were all my size."),
  workers: note("weigh", "Reset", "Move a file away from the busiest worker.", "I finished last. I prefer to call it thorough."),
  pixels: note("scan", "Reset", "Read the same photo along the rows and down the columns.", "I carried four pixels and dropped a sunset."),
  "pixel-threads": note("merge", "Reset", "Put pixels that need the same thing in the same group.", "The whole group blinked. It was one instruction."),
  "shared-memory": note("merge", "Next", "Let two workers read the total before either writes it.", "We both added one. The total thinks one of us is imaginary."),
  messages: note("signal", "Reset", "Let one machine receive first.", "I’m still holding this letter. My arm has a deadlock."),
  rollouts: note("signal", "Reset", "Move the flag past the fault and count the safe tills.", "I bought one apple and broke a hundred tills."),
  deadlines: note("weigh", "Reset", "Lend the crown and see who runs first.", "I was king for four milliseconds. It was a good reign."),
  "distributions-and-sampling": note("toss", "Pick 10",
    "Pick ten people and compare the bars with the outline. Then pick five hundred.",
    "I caught every sample. Some of them with my forehead."),
  "bayes-rule": note("weigh", "Among affected",
    "Switch the reference group. Keep an eye on the true positives as the denominator changes.",
    "I counted all the positives. Then I counted myself. Optimism is a confounder."),
  "lln-and-clt": note("toss", "Add draws to each row",
    "Add draws per row. Watch the spread of the row means, especially under Cauchy.",
    "I planned to wait for the Cauchy average to settle. I’ve cancelled my plans."),
  "entropy-cross-entropy-kl": note("weigh", "Match p",
    "Match the model to the source. What happens to the extra coding cost?",
    "I gave falling over a probability of zero. The log loss was spectacular."),
  "maximum-likelihood": note("scan", "Widen the curve",
    "Widen the curve. An outlying observation can gain density while the middle loses some.",
    "I’m fitting a bell curve. Nobody mentioned how loud a dropped bell is."),
  "vectors-and-dot-product": note("compass", "Length of b",
    "Change only the length of b. The shadow of a stays put. Watch the multiplier.",
    "I tried pushing at 90°. Zero forward progress. Excellent experimental technique."),
  "norms-and-projections": note("compass", "First contact",
    "Compare first contact under two distance rules. Does the same point win?",
    "I measured the shortest walk twice. One of my rulers insists on taking the stairs."),
  "matrices-as-transformations": note("spring", "Rotate then shear",
    "Compare the two orders. Follow the same corner through both transformations.",
    "I sheared before rotating. Now the door fits the window."),
  eigenvectors: note("compass", "Turn the diameter",
    "Turn the line until the image lies on it. A reversed arrow still counts.",
    "An eigenvector can reverse on the same line. I call that a dignified retreat."),
  "svd-low-rank": note("stack", "Add one layer",
    "Add a layer. Check the change at the crosshair and the cost of both strips.",
    "I compressed my notes into two strips of paper. Now I need a third strip to find them."),
  derivatives: note("pendulum", "Bring the jaws closer",
    "Bring the two points closer. Do the slopes from the left and right agree?",
    "I’ve been approaching the limit from both sides. We nearly bumped into me."),
  gradients: note("pendulum", "Level (0)",
    "Try a level cut. Compare the tangent at the pin with the curve a little further on.",
    "The gradient pointed uphill. My feet ran a very convincing descent algorithm."),
  "chain-rule-computational-graphs": note("pulse", "Reverse sensitivity",
    "Trace the two paths backwards. Add their signed contributions where they meet.",
    "I followed both branches back to the input. Apparently both mistakes were mine."),
  jacobians: note("spring", "Halve the stamp",
    "Halve the stamp. Compare the true notch with the linear prediction.",
    "My local map is excellent. So far I’ve mapped one square millimetre."),
  "taylor-and-curvature": note("pendulum", "Move the endpoint",
    "Bring the endpoint back towards the expansion centre. Compare the two errors.",
    "My tangent line predicted a lovely straight stroll. Then the path curved."),
  "gradient-descent-optimisers": note("spring", "Advance four",
    "Advance a few steps. Compare the proposed arrows with and without stored history.",
    "I reached the minimum three steps ago. Momentum sends its regards."),
  regression: note("scan", "Move the decision gate",
    "Move the gate. Which labels change while the scores stay put?",
    "I moved the decision gate. Still walked into the post."),
  "bias-variance-overfitting": note("scatter", "Resample training sets",
    "Resample and follow the fits at the same probe. How much do they disagree?",
    "My joke got a perfect laugh on the training set. The test audience was very quiet."),
  "k-nearest-neighbours": note("orbit", "Horizontal feature scale",
    "Stretch the horizontal scale. Watch which neighbour gets the last vote.",
    "My nearest neighbours voted to return my missing sock. It was in the other cluster."),
  "support-vector-machines": note("weigh", "Pull point E inward",
    "Move E towards the gap. Which points hold the margin in place?",
    "I work in the margin. Naturally I’m in favour of a wider one."),
  "decision-trees": note("pulse", "Suggest best cut",
    "Check the sizes of both children as well as how pure they are.",
    "I took the left branch. Then the left branch took me."),
  "random-forests": note("stack", "Copy first tree",
    "Compare a copy with a newly grown tree. Which adds a different opinion?",
    "I asked a hundred copies of myself. Unanimous, and still upside down."),
  "k-means": note("orbit", "One round",
    "Press One round and watch where each colour goes.",
    "I moved to the middle of my friends. Then they all moved."),
  "universal-approximation": note("spring", "Remove this unit",
    "Remove one unit. Follow the missing bend along the sum.",
    "I put a hinge in the curve. It squeaks whenever x is positive."),
  backpropagation: note("pulse", "Cross the ReLU kink",
    "Cross the kink. Compare the local prediction with the actual loss change.",
    "I traced the error backwards. It led to a loose screw in my spectacles."),
  convolutions: note("scan", "Rotate",
    "Rotate the stencil. Compare the signed products at the same patch.",
    "Edge detector calibrated. Found the edge of the desk on the first attempt."),
  "rnn-lstm": note("signal", "Close output",
    "Close the output and look at the memory one step later. Then compare clearing it.",
    "I closed my output gate. I still remember the punchline."),
  "residuals-and-normalisation": note("pulse", "After the join",
    "Move normalisation across the join. Follow one feature along the bypass.",
    "I built a shortcut around the hard part. Both paths led to the same meeting."),
  "autoencoders-vae": note("scatter", "Noise sample",
    "Compare a sample with the mean. Which coordinates reach the decoder?",
    "I decoded a sample of myself. Lovely fellow. Glasses in a slightly different place."),
  gans: note("scan", "Compare balanced centres",
    "Check coverage of both real groups, even if each generated point looks plausible.",
    "My generator makes beautiful left shoes. The discriminator would like a pair."),
  "forward-noising": note("scatter", "Scrub noise level",
    "Follow one pixel through time. Compare the clean term with the noise term.",
    "I sneezed into the signal. We now have an excellent noise sample."),
  "score-and-denoising": note("compass", "Compare at the midpoint",
    "Check the score halfway between peaks. Does a zero slope guarantee a peak?",
    "The score says I’m perfectly balanced between two places I’d much rather be."),
  "reverse-sampling": note("scatter", "Fork this point again",
    "Fork the same noisy point. Check how many earlier states could have led here.",
    "I retraced my steps and found three perfectly plausible ways I lost my hat."),
  guidance: note("compass", "Extend the guidance scale",
    "Change the guidance scale. Watch the arrow measured from the unconditional score.",
    "I turned guidance all the way up. Now I’m very decisively stuck in a corner."),
  "training-objective": note("weigh", "Opposite targets",
    "Give the predictor opposite targets. Compare each error with the batch mean.",
    "The errors had opposite signs. Squaring them rather spoiled my escape plan."),
  "tokenisation-bpe": note("merge", "Try aaaa",
    "Try four a’s. Count the seams, then count how many pairs can actually join at once.",
    "Two tokens walked into a merge. One token walked out."),
  embeddings: note("orbit", "xz plane",
    "Switch planes. A hidden coordinate can separate two dots that looked identical.",
    "I thought we’d met before. Turns out we just share two coordinates."),
  "self-attention": note("merge", "Value x",
    "Move one value. Look at the diamond and the weight strip together.",
    "I gave my glasses all my attention. They were on my face the whole time."),
  "multi-head-positional": note("orbit", "Shift every position",
    "Shift all positions together, then move just one key. Compare both heads.",
    "Two heads, two views, one pair of spectacles. There’s been a scheduling issue."),
  "transformer-block": note("pulse", "Add one to the original",
    "Change C and watch row A. Which path can carry a change between tokens?",
    "I passed a note across the row. The causal mask sent it back unopened."),
  "next-token-training": note("merge", "Set to ¼",
    "Compare a quarter with a half for the observed token. Watch its share of the loss.",
    "I predicted the next word would be ‘carefully’. It was ‘oops’."),
  "sampling-and-decoding": note("toss", "Temperature",
    "Keep the draw fixed. As you change temperature, watch which interval contains it.",
    "I sampled the next token. It says ‘again’. This may take a while."),
  rlhf: note("weigh", "Use current optimum",
    "Compare the optimum at two penalties. Watch the reward and the cost of drifting.",
    "I optimised for applause. My first solution was to clap at myself."),
  "landscapes-and-local-search": note("spring", "Up to two cells",
    "Widen the neighbourhood. Can you reach a better cell from the same starting point?",
    "I searched everywhere within arm’s reach. These are very short arms."),
  "genetic-algorithm": note("merge", "Slide the cut",
    "Move the crossover cut. Trace each inherited bit back to its parent.",
    "I inherited my mother’s eyes and my father’s tendency to fall off graphs."),
  "particle-swarm": note("orbit", "Advance whole swarm",
    "Advance the swarm. Compare the old velocity with the pulls towards the best spots.",
    "I shared my best location. The entire swarm is now in my lunchbox."),
  "simulated-annealing": note("signal", "Warm this proposal",
    "Warm the same uphill proposal. Watch its acceptance chance against the fixed draw.",
    "I accepted an uphill move. My legs have requested a lower temperature."),
};

const byTrack: Record<TrackId, Act> = {
  "data-structures": "stack", "search-algorithms": "scan", "parallel-computing": "merge", "software-systems": "signal",
  probability: "toss", "linear-algebra": "compass", calculus: "pendulum",
  "classical-ml": "scan", "deep-learning": "pulse", diffusion: "scatter",
  llms: "merge", optimisation: "orbit",
};

export function lessonAt(path: string) {
  const [, atlas, , slug] = path.split("/");
  return atlas === "atlas" && isLessonSlug(slug) ? slug : undefined;
}

export function signature(path: string): Act {
  const slug = lessonAt(path);
  const track = path.split("/")[2];
  if (slug) return fieldNotes[slug].act;
  if (isTrackId(track)) return byTrack[track];
  if (path === "/") return "pendulum";
  if (path === "/atlas") return "orbit";
  return "scan";
}
