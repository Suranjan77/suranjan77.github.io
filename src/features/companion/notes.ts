import type { LessonSlug } from "@/content/curriculum/slugs";

export const notes: Record<LessonSlug, [string, string, string]> = {
  arrays: ["An array keeps values in numbered slots, so the number takes you straight to the value.", "A numbered row of lockers: you never open the others to find yours.", "Fill the block, then count how many readings have to move."],
  "linked-lists": ["Each item only knows its neighbours. Taking one out means changing the arrow on each side.", "A treasure hunt: each clue tells you where the next one is.", "Move one arrow and play the list in both directions."],
  "search-trees": ["At each step a search tree asks “earlier or later?” and forgets the other side.", "Opening a dictionary in the middle beats reading from page one.", "Add the same alarms in two orders and compare the number of levels."],
  "hash-tables": ["A fixed rule turns a code into a shelf number, so there is only one shelf to look on.", "A cloakroom ticket: the number tells you which hook, and nobody searches the coats.", "Change what the rule multiplies by and watch the fullest shelf."],
  "counting-work": ["If every item meets every other, twice as many items means about four times as much work.", "Everyone at a party shaking hands with everyone else.", "Count the comparisons for a few cards, then double them."],
  graphs: ["A graph is a set of places and the links between them. Checking near places first finds the fewest links.", "Ripples from a stone reach near things before far ones.", "Check the stops in two orders and compare the first route each finds."],
  sorting: ["How much work a sort does depends on how mixed up the cards are when it starts.", "Putting one book back on a tidy shelf is quicker than sorting the whole shelf.", "Drag card 1 to the end and compare insertion with bubble."],
  workers: ["A shared job is finished when the busiest worker is finished.", "Dinner is ready when the slowest dish is ready.", "Move a file away from the longest queue."],
  pixels: ["Memory arrives in whole lines, so reading neighbours is nearly free.", "If you go to the shop for milk, bring the bread as well.", "Read the photo along the rows, then down the columns."],
  "pixel-threads": ["Threads on a graphics chip work in groups, and a group follows one instruction at a time.", "A rowing crew is only fast if everybody pulls on the same call.", "Sort the pixels so that each group agrees."],
  "shared-memory": ["Two workers who read the same total before either writes will lose an update.", "Two people editing the same note, each saving over the other.", "Put the reads and writes in an order that loses a count."],
  messages: ["A send that waits needs somebody who is ready to receive.", "Two people in a doorway, each waiting for the other to go first.", "Let one machine receive first."],
  rollouts: ["A trial catches only the faults that show up while it lasts.", "Taste the soup before you serve a hundred bowls.", "Move the flag past the fault."],
  deadlines: ["An urgent job is stuck for as long as somebody else holds what it needs.", "An ambulance stuck behind a slow lorry: let the lorry through first.", "Lend the holder the urgent job’s priority."],
  "distributions-and-sampling": [
    "Line everyone up by height. A random place in the line is a random person.",
    "Where heights are crowded, a quarter of the line covers only a few centimetres.",
    "Pick ten, then five hundred, and watch the pile settle onto the outline.",
  ],
  "bayes-rule": [
    "After a positive result, divide the true positives by all positives to find the chance of being affected.",
    "A smoke alarm could mean burnt toast or a fire. How common each is matters when it goes off.",
    "Lower Prevalence and watch the share of true positives among all positives.",
  ],
  "lln-and-clt": [
    "For independent draws from one law with finite positive variance, standardised averages approach a normal distribution.",
    "Average the weight of handfuls of apples. Bigger handfuls make the averages less erratic.",
    "Add draws to each row and compare the spread of the means. Then switch to Cauchy and try again.",
  ],
  "entropy-cross-entropy-kl": [
    "Entropy is the average surprise under the true probabilities. KL is the extra surprise from using the model's probabilities.",
    "A message code saves space by giving common words short codes. Guess the wrong common words and the message gets longer.",
    "Move the model divider after A, then overlay the saved and extra areas to compare the gains and losses.",
  ],
  "maximum-likelihood": [
    "Maximum likelihood chooses the parameters that give the largest sum of log densities at these fixed observations.",
    "A hose's narrow spray soaks a few spots. A wider spray reaches the edges but thins out the middle.",
    "Choose Add 5 under Fixed observations. Pin the curve, widen it, then compare the log-density bars.",
  ],
  "vectors-and-dot-product": [
    "The dot product multiplies the two lengths and the cosine of their angle. A right angle gives zero.",
    "Only the part of the wind pointing along the road pushes a cyclist forwards. A pure crosswind gives no forward push.",
    "Pin a copy in Projection, then change Length of a. Compare what happens to the dot product and cosine.",
  ],
  "norms-and-projections": [
    "A norm sets how distance is measured, so changing the norm can change the closest point on a line.",
    "A pigeon flies straight to the station. A pedestrian counts the distance along streets.",
    "Try First contact under Euclidean ℓ₂, then switch to Manhattan ℓ₁ and find first contact again.",
  ],
  "matrices-as-transformations": [
    "The columns tell you where the two unit arrows land. Every other point follows by mixing those two images.",
    "Stretch a rubber grid by tugging its two edge directions. Every grid intersection comes along for the ride.",
    "Trace the Door point and switch between Rotate then shear and Shear then rotate. Where does it land?",
  ],
  eigenvectors: [
    "An eigenvector stays on its own line when the matrix acts. It can grow, shrink, reverse or collapse to zero.",
    "Pull a rubber sheet left and right. An arrow along the pull gets longer and keeps its direction.",
    "Choose diag(2, −1) and tap Vertical. Compare the original arrow with its image.",
  ],
  "svd-low-rank": [
    "SVD rebuilds a matrix by summing rank-one layers. The singular values give the layers their weights.",
    "Think of laying acetate patterns over one another. The boldest sheets restore the biggest features first.",
    "Press Add one layer and see which details return. Keep adding layers and watch what each one costs in storage.",
  ],
  derivatives: [
    "A derivative is the limiting slope between two points as they come together, provided both sides agree.",
    "A speedometer gives your speed now. Average speed over a shorter stretch gets closer to that reading.",
    "Choose Corner |x|, set Centre x to zero and bring the jaws closer. Compare the slopes on either side.",
  ],
  gradients: [
    "The gradient points steepest uphill. Its projection onto your chosen direction gives the slope along that cut.",
    "On a hill, turn your boots without moving them. Facing uphill, across or downhill gives three different slopes.",
    "Tap Steepest and then Level at the same point. Compare the cut profiles.",
  ],
  "chain-rule-computational-graphs": [
    "Multiply the sensitivities along each path, then add the path contributions where they meet.",
    "Two gear trains drive one dial. Multiply the ratios along each train, then add their signed turns at the dial.",
    "Choose Reverse sensitivity. Show Triple only, then Square only, then Both paths and compare the contributions.",
  ],
  jacobians: [
    "The Jacobian is a matrix of local sensitivities. Each column tells you how all the outputs respond to one input.",
    "On a crumpled map, a tiny patch of grid looks like a tilted parallelogram. A bigger patch reveals the bends.",
    "Pick Shear by x² and halve the stamp. Check how far the exact and linearised notches are apart.",
  ],
  "taylor-and-curvature": [
    "A Taylor approximation starts with the value and slope, then adds a term for the local curvature.",
    "A short bend in a railway is easier to sketch with a curved ruler than a straight one.",
    "Choose Cubic x³ − 3x and move the endpoint towards the expansion centre. Compare the prediction errors.",
  ],
  "gradient-descent-optimisers": [
    "Descent steps against the gradient. Momentum carries past gradients along, and Adam adapts the step in each coordinate.",
    "Walking down a narrow valley, a memory of your last few steps helps you keep moving along it.",
    "Select Momentum and press Advance four. Compare the arrows from the same point with and without the stored history.",
  ],
  regression: [
    "A linear model gives a score. A sigmoid squashes that score into a probability, and the decision gate turns it into a label.",
    "A bakery can estimate how likely it is to sell out, then pick a risk threshold for baking another batch.",
    "Choose Sigmoid and Confident mistake. Move the decision gate and compare changes to the labels and the loss.",
  ],
  "bias-variance-overfitting": [
    "Bias measures how far the average fit misses the target. Variance measures how much fits differ across training sets.",
    "Darts can land tightly in the wrong place or scatter around the bullseye. Check the centre and the spread.",
    "Pin a low polynomial degree, turn it up and resample the training sets. Compare the spread at the probe.",
  ],
  "k-nearest-neighbours": [
    "A query gets the majority label among its k closest training points, using the current distance rule.",
    "Ask the three nearest houses about bin day. Counting houses along a different street can change the verdict.",
    "Hold the query still and change Horizontal feature scale. Watch which points get a vote.",
  ],
  "support-vector-machines": [
    "An SVM seeks a wide margin between classes. The closest points hold it in place, and a soft fit allows violations.",
    "Lay the widest strip of tape between two groups of chairs. The chairs at its edges dictate the width.",
    "Pull point E inward and watch the margin, then switch to Soft fit to see how it handles the overlap.",
  ],
  "decision-trees": [
    "A tree splits the data with yes-or-no cuts, favouring cuts that make the resulting groups purer.",
    "A sorting desk sends parcels down different chutes. Each stop asks one question, such as whether a parcel is heavy.",
    "Use Suggest best cut and Commit cut. Move Query x across the cut to see which branch it follows.",
  ],
  "random-forests": [
    "A random forest votes across trees trained with different samples and feature choices. Copies tend to repeat the same errors.",
    "A panel of tasters can catch one person's mistake. Giving one taster another ballot adds weight to the same opinion.",
    "Compare Copy first tree with Add one independent tree. Watch the votes and the error marks.",
  ],
  "k-means": [
    "Pixels pick the nearest colour, then each colour moves to the middle of its pixels. Repeat until nothing moves.",
    "Ice cream vans that park in the middle of their customers, while the customers walk to the nearest van.",
    "Drag colour 2 onto the sun and run it again.",
  ],
  "universal-approximation": [
    "Each ReLU unit adds a hinge that changes the curve's slope. With enough hinges the sum can approximate a continuous curve.",
    "Join short straight pieces of wire to trace a curve. Every joint gives you another place to bend.",
    "Choose Remove this unit under View the local difference and switch Hinge number. See which slope break each unit adds.",
  ],
  backpropagation: [
    "Backpropagation sends loss sensitivity backwards, multiplying by local derivatives and adding contributions at branches.",
    "Trace a water bill back through two taps. The shared valve gets credit for the change it caused at both.",
    "Tap Cross the ReLU kink and compare the predicted loss change with the actual change.",
  ],
  convolutions: [
    "At each position, a filter multiplies its weights by the matching pixel values and adds the products.",
    "Slide a stencil over a tiled wall to look for a pattern. Turn it and it picks up a different set of edges.",
    "Rotate the stencil 90° and compare the signed output at the same location.",
  ],
  "rnn-lstm": [
    "The forget gate scales the old memory, the input gate controls what gets added, and the output gate controls what gets shown.",
    "A whiteboard keeps yesterday's notes, adds today's, and can be covered with a blind without erasing anything.",
    "At the same intervention time, compare Close output with Clear memory. Follow the memory values in later cells.",
  ],
  "residuals-and-normalisation": [
    "A residual join adds the branch output to the original vector. Moving normalisation changes which vector gets rescaled.",
    "Season a ladleful of soup before pouring it back, or season the whole pot after mixing. Order changes the result.",
    "Change Branch multiplier, then move normalisation from On branch first to After the join. Check the selected feature.",
  ],
  "autoencoders-vae": [
    "A VAE encodes a mean and spread, samples a latent point from them and decodes that point into a reconstruction.",
    "Guess an address from a pin on a map. With more uncertainty, your guesses can wander further from the pin.",
    "Choose Noise sample under Decode and raise Posterior scale σ₁. Compare the reconstruction at the same noise pair.",
  ],
  gans: [
    "The discriminator learns to tell real samples from generated ones. The generator learns to make its samples score as real.",
    "A forger tries to fool a referee, and the referee gets sharper by inspecting fresh fakes.",
    "Tap Compare balanced centres, then bring both generated centres together. Compare the real and generated coverage.",
  ],
  "forward-noising": [
    "Forward diffusion scales down the clean signal and adds Gaussian noise. The schedule sets their weights at each time.",
    "Turn down a recording while turning up radio hiss. At some point the words get hard to make out.",
    "Pin pixel and time, then scrub towards more noise. Compare the clean signal and noise contributions at that pixel.",
  ],
  "score-and-denoising": [
    "The score is the slope of log density. With Gaussian noise, adding the score times the noise variance gives the posterior mean.",
    "On a foggy hill, the local slope tells you which way is uphill. Two peaks can still leave you on a flat saddle.",
    "Tap Compare at the midpoint. Check the score and the denoised mean where the two sides balance.",
  ],
  "reverse-sampling": [
    "A reverse step samples a plausible predecessor given the current noisy point. Several clean origins can explain that point.",
    "One blurred footprint might come from different shoes. Pick a plausible sole, and there can still be several fits.",
    "Set Starting time above 1 and tap Replay Gaussian offsets only. See which branch centres and endpoints move.",
  ],
  guidance: [
    "Guidance scales the difference between the class-conditioned and unconditional scores before reverse sampling.",
    "A map gives several plausible routes. Turning up your preference for quiet streets makes the route planner lean harder that way.",
    "Choose Right and extend the guidance scale g. Watch how the guided score changes at the same noisy point.",
  ],
  "training-objective": [
    "One diffusion loss trains a predictor to minimise the average squared error between predicted and added noise.",
    "Add known amounts of static to recordings, then score a repair tool by how closely it estimates the static you added.",
    "Choose Opposite targets and adjust predictor w. Compare the row errors with the batch mean.",
  ],
  "tokenisation-bpe": [
    "Byte pair encoding builds tokens by repeatedly merging a frequent adjacent pair into a new symbol.",
    "A typesetter makes one stamp for a letter pair that keeps turning up, then reuses the stamp wherever the pair fits.",
    "Tap Try aaaa and make one merge. Compare how many overlapping pairs you counted with how many merges fit.",
  ],
  embeddings: [
    "Embeddings give items vector coordinates. Similarity can use all their coordinates, even when a flat view hides some.",
    "Floors on a building plan can look identical from above. A plan alone won't tell you how far apart two rooms are.",
    "Switch from xy plane to xz plane and compare the screen distance with the score using full coordinates.",
  ],
  "self-attention": [
    "A query scores each key. Softmax turns those scores into weights, which blend the corresponding value vectors.",
    "Catalogue entries tell you how relevant books look. The notes you take come from what's inside each book.",
    "Pick the first query token and enable Causal mask. Check what happens to the later tokens' weights.",
  ],
  "multi-head-positional": [
    "Heads use separate projections. With rotary position encoding, query and key rotations make their scores depend on the gap.",
    "Turn two clock hands together and the angle between them stays fixed. Move one by itself and the gap changes.",
    "Turn position rotation on, then shift every position. Next move only key B and compare the two heads.",
  ],
  "transformer-block": [
    "Attention mixes information across tokens. The feed-forward network transforms each row separately, with residual joins.",
    "A committee shares notes, then each member revises their own draft using the discussion.",
    "Edit token C and tap Add one to the original. Change Attention mask and check whether row A's output changes.",
  ],
  "next-token-training": [
    "Next-token loss averages the negative log probability assigned to each actual next token, skipping ignored targets.",
    "A weather forecaster takes a bigger penalty when rain arrives after they gave it a tiny chance.",
    "Pick a prediction and compare Set to ¼ with Set to ½. Watch its loss and the average over all targets.",
  ],
  "sampling-and-decoding": [
    "Temperature reshapes token probabilities. Top-k or top-p trims the candidates, and sampling draws from the remaining mass.",
    "Trim a raffle to favoured entrants, then spread their ticket segments over the whole wheel before spinning.",
    "Choose Top-p, hold the draw fixed and lower the cutoff p. Check when the selected token changes.",
  ],
  rlhf: [
    "A reward can favour one reply, while a KL penalty charges the policy for drifting from its reference probabilities.",
    "A shop promotes a bestseller but pays to shift shelf space away from its usual stock.",
    "Try β = 1 and β = 2 and use the current optimum each time. Compare the probability assigned to reply A.",
  ],
  "landscapes-and-local-search": [
    "Local search improves within the allowed neighbourhood. It can stop at a point even when a better one lies further away.",
    "In fog, a walker who checks only the next step may settle on a low ledge above a deeper valley.",
    "Try Four-cell trap with Adjacent only, then Up to two cells. Watch which better point comes into reach.",
  ],
  "genetic-algorithm": [
    "Selection chooses parents, crossover combines their bits, and mutation can flip bits before the child is evaluated.",
    "A quilter picks two good patterns, joins a piece of each and sometimes swaps a patch before judging the result.",
    "In Manual offspring, move Slide the cut and evaluate the child. Check which parent supplied each bit.",
  ],
  "particle-swarm": [
    "A particle's next velocity blends its old motion with pulls towards its own best spot and the swarm's best spot.",
    "Hikers keep some of their momentum while steering towards their own good find and the best one radioed in.",
    "Choose Inertia overshoot and advance the whole swarm. Compare the velocity with the pull towards the best spot.",
  ],
  "simulated-annealing": [
    "Annealing accepts downhill moves and sometimes uphill ones. Bigger climbs and lower temperatures make acceptance less likely.",
    "A fresh hiker might climb a ridge to find a lower campsite. A tired one is pickier about climbs.",
    "Under Single proposal, raise Warm this proposal until the same uphill move goes from rejected to accepted.",
  ],
};
