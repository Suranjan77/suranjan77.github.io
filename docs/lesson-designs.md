# Lesson designs

One row per lesson. The row is the brief: what a visitor should notice, what they do with their hands, and
what the picture is. Build from this page. The older sketches in
[one-site.md](one-site.md) explain where the ideas came from.

## What every lesson has to do

- **One person, alone, at any time.** No class, no partner, no teacher, no "discuss". The page must make sense to
  somebody who arrived from a search.
- **One thing to notice.** If the page needs two sentences to say what to notice, it is two lessons or too much.
- **Act on the picture.** Drag the point, press the word, cut the plot. A slider stays only when the quantity is
  continuous and has no place in the picture. Aim for one or two controls in view. Put the rest under
  "More to change".
- **Say what happened in everyday words**, straight under the picture, in one or two short sentences. Use the names
  in the picture. Exact figures, symbols and edge rules go into "See the working".
- **The picture alone should show it.** Cover the title and the sentence: the change must still be visible, and it
  should be clear which lesson this is.
- **Everyone can use it.** Every drag has arrow keys and a tap. Labels as well as colour. Text of 12 px or more on a
  phone. Action and result on one phone screen. Nothing moves until the visitor acts, and reduced motion jumps
  straight to the result.
- **Links keep working.** `?step=`, `v.*` values, `?embed=1`, Reset and "See the working" behave as before.

## Where Thopa is

He is a helper, and most of the time he is not in the way.

- He waits beside the task line above the picture, with a **Tip** button (`src/viz/kit/Tips.tsx`). A tip is one of the lesson's
  `steps` in `src/content/curriculum/lessons/`: its title is the offer, "Show me" sets the picture up, the prompt says what to try and
  "What should I see?" shows the answer. So write steps that make sense one at a time.
- Now and then he offers a tip himself: after six actions and a short pause, or after 25 quiet seconds. At most
  twice in a visit, and never again once he is sent away. Never with Calmer Thopa, and never in an embedded lesson.
- He takes the place of the task line. He covers nothing, moves nothing and changes nothing until "Show me" is pressed.
- He stays **out of the pictures**. Use a marker, a ring, a line or a label for what has to be noticed. The only exceptions are lessons
  where a drawing is what the lesson works on: matrices-as-transformations, genetic-algorithm, forward-noising and guidance.
- He never marks, praises, hurries or teases.

## Maths

| Lesson | Notice | Do | Picture |
| --- | --- | --- | --- |
| distributions-and-sampling | The area over a range predicts how many people land in it. | Drag the two ends of a height range. Draw more people. | A crowd standing along a ruler, curve behind. |
| bayes-rule | Most positive results can come from people who are well. | Press a group of people. | Two aligned strips of people. |
| lln-and-clt | A longer row gives a steadier average. | Grow the rows, repeat them. | Rows of dots feeding a pile of averages. |
| entropy-cross-entropy-kl | Planning for the wrong odds costs extra bits. | Pull the guessed bars up and down. | A bill: one row of coins per outcome. |
| maximum-likelihood | The best curve is the one that leaves no reading badly explained. | Drag the bell sideways and pull its edge wider. | A bell over fixed readings, with a stalk from each reading to the curve. |
| vectors-and-dot-product | The dot product is a shadow times a length, and it goes through zero at a right angle. | Turn an arrow. | Two arrows and a shadow. |
| norms-and-projections | "Nearest" depends on how you are allowed to walk. | Grow a shape until it touches the line. | Diamond, circle or square swelling towards a line. |
| matrices-as-transformations | A matrix moves the whole plane by moving two arrows. | Pull either arrow. | A grid with a drawing on it. |
| eigenvectors | A few directions only get longer or shorter. They do not turn. | Turn a line. | A line before and after. |
| svd-low-rank | A few layers rebuild most of a picture. | Add or remove layers, press a pixel. | The picture building up beside its strips. |
| derivatives | The slope at a point is what both sides agree on. | Slide a foot of the ladder in. | A curve and two ladders from either side. |
| gradients | How steep a hill is depends on which way you walk. | Turn the walker on a contour map. | Contour map with the side view of the walk below it. |
| chain-rule-computational-graphs | A change travels down every route and the effects add. | Nudge the input. Turn a gear on a route. | Two pipes from one input to one output. |
| jacobians | Up close, a bent map looks straight. | Shrink the stamp, move it. | A rubber stamp and its print on warped paper. |
| taylor-and-curvature | A better local rule stays right for longer, never for ever. | Move the endpoint away from the pin. | A road with two planned paths. |
| gradient-descent-optimisers | A step follows only the slope underfoot, so flat ground makes it tiny. Momentum and Adam get across. | Take a step. Change the step size. Compare three methods after the same number of steps. | A valley from the side, a ball, its hops and an arrow for the next step. |
| landscapes-and-local-search | If you only look next door, you can stop too early. | Step to a neighbour. Lift the fog. | A strip of hills under fog. |
| genetic-algorithm | A child is cut from two parents, with an occasional surprise. | Slide the cut. Flip a bit. | Two parent strips and a child. |
| particle-swarm | Three pulls add up to one move. | Take the pulls away and put them back. | One particle, three ropes, others faint. |
| simulated-annealing | Heat makes a bad move acceptable. | Change the temperature. Try the same move. | A dip, a bump and a bar with a mark for the draw. |

## AI

| Lesson | Notice | Do | Picture |
| --- | --- | --- | --- |
| regression | Moving the yes/no line changes decisions, never the predicted chance. | Tilt the line. Slide the gate. | Points, a curve, a gate. |
| bias-variance-overfitting | Bendy models disagree with each other. | Change how bendy. Slide a cut. | A sheaf of see-through fits, sliced. |
| k-nearest-neighbours | One more neighbour can change the vote. | Drag the unknown point. Let one more vote. | Labelled points and a growing ring. |
| support-vector-machines | Only the points on the edge hold the gap in place. | Drag a point. | A road between two crowds. |
| decision-trees | Each cut should leave cleaner groups. | Drag a cut across the plot. | Plot and tree, joined. |
| random-forests | Trees that saw different rows make different mistakes. | Swap a copied tree for a new one. | A row of small trees with votes. |
| k-means | Pixels pick a colour, colours move to their pixels, and the start can decide the end. | Press One round. Drag a colour somewhere else. | A small sunset redrawn in a few colours, beside a map of its pixels. |
| universal-approximation | Each unit adds one bend. | Press the curve to add a bend. | A target and a wire bent to follow it. |
| backpropagation | The blame for an error is shared out backwards. | Press a weight. | A small network with loss at the right. |
| convolutions | The same pattern gives the same score anywhere. | Move the stencil. | Picture, stencil, result. |
| rnn-lstm | A closed gate hides a memory. It does not delete it. | Open and close a gate. | A house with a window for each step and a cellar. |
| residuals-and-normalisation | Where you rescale decides whether the original survives. | Move the rescaling before or after the join. | Two rail lines with a bypass. |
| autoencoders-vae | A shape is stored as a small cloud, not as a point. | Press a spot in the cloud. | A map of codes with the drawing for the chosen one. |
| gans | Every fake can look right and a whole group can still be missing. | Inspect samples one at a time, then all. | Real stamps in two sizes, and a forger's stamps. |
| tokenisation-bpe | The commonest pair is glued first, and glued pieces cannot overlap. | Press a seam. | A strip of letters with seams. |
| embeddings | Two words can look close and be far apart. | Turn the view. | Points in a box. |
| self-attention | Each word mixes in some of the others. | Press a word. Mask a source. | A sentence with a mixing jar. |
| multi-head-positional | Two heads can look at the same sentence differently. | Shift the positions. | One sentence, two sets of arcs. |
| transformer-block | A later word cannot change an earlier one. | Edit the last word. | Rows of cards through stages. |
| next-token-training | A surprising word costs more. | Uncover the next word. | A sentence with a covered word and a cost. |
| sampling-and-decoding | The same draw can pick a different word when the odds change. | Change the temperature. Cut the tail. | A strip of words, widths are chances. |
| rlhf | Chasing the reward pulls the model away from where it began. | Move the policy. Change the penalty. | A reward slope and a leash. |
| forward-noising | The picture fades as the noise grows, on a fixed plan. | Slide through time. Press a pixel. | A pixel portrait dissolving. |
| score-and-denoising | The best guess can be a place where nobody lives. | Drag the noisy point. | Two clusters and a point between. |
| reverse-sampling | The same start can end in different places. | Branch again. | One start, several paths. |
| guidance | Guidance exaggerates the difference the prompt made. | Pull the strength. | Two arrows and the line through them. |
| training-objective | The model is marked on the noise it guessed. | Guess the noise. | Clean, noise, mixture, guess. |

## Data structures and algorithms

| Lesson | Notice | Do | Picture |
| --- | --- | --- | --- |
| arrays | A slot number takes you straight there. A full block means moving everything. | Pick a minute. Fill the block. Sketch how the copying grows. | Numbered slots, and a bigger block below them. |
| linked-lists | Undo and Redo follow links. One changed link loses everything after it. | Type words, undo, redo, and type something else. | A small text editor above its history: boxes with an arrow to the next and to the previous one. |
| search-trees | The order you add things decides how deep the tree gets. | Add the alarms. Look one up. | A shelf of alarms and the tree they make. |
| hash-tables | The code itself says which shelf, and a poor rule puts everything on one. | Change a digit. Change what the rule multiplies by. | A code worked out digit by digit, above ten shelves of parcels. |
| counting-work | Twice the cards means about four times the comparisons, unless you sort first. | Compare cards in pairs. Drop them into trays. Do the same in Python. | Cards with an arc for every comparison made. Ten trays. |
| graphs | The first route found is not always the shortest. | Explore the bus map. | A bus map. |
| sorting | Insertion skips work when the cards are nearly in order. Selection never does. | Drag a card to another place. | Eight cards above three triangles of dots, one dot for each compare. |

## Software engineering

| Lesson | Notice | Do | Picture |
| --- | --- | --- | --- |
| rollouts | A small trial only helps if it lasts long enough. | Choose how many tills and how long. | A timeline and a hundred tills. |
| deadlines | An urgent job can be stuck behind a slow one. | Lend the priority. | Three jobs on a timeline with one file. |

## High-performance computing

| Lesson | Notice | Do | Picture |
| --- | --- | --- | --- |
| workers | The slowest worker decides when the job is done. | Move files between workers. | Four queues and a finishing line. |
| pixels | Reading neighbours is nearly free. | Trace a scan over a photo. | A photo, a shelf and a store room. |
| pixel-threads | Workers in a group all follow one instruction. | Regroup the pixels. | Two groups of pixels and the two calls. |
| shared-memory | Two updates at once can lose one. Waiting in the right places prevents it. | Add numbers in pairs. Decide which door acts next. Do the same in Python. | A tree of sums, one row for each round. Two doors and one board, with a record of what happened. |
| messages | Two machines that both send first wait for ever. | Order the sends and receives. | Two machines, each with its plan. |
