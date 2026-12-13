import type { Lesson } from "../types";

const tex = String.raw;

export const linearAlgebraLessons: readonly Lesson[] = [
  {
    slug: "vectors-and-dot-product",
    track: "linear-algebra",
    order: 1,
    title: "Vectors and dot-product similarity",
    question: "How can a single number say how alike two vectors are?",
    summary:
      "The dot product multiplies matching components and adds them up. Geometrically it is the length of one vector's shadow on the other, scaled; divide out the lengths and you get the cosine of the angle between them.",
    interaction:
      "Drag rod a around the sundial to swing its angle or change its length, and watch the marble panel and component strip move together. On the right, turn the query rod around the word-rose (or press [ and ]) and flip between reach and direction.",
    technique: "webgl",
    prerequisites: [],
    status: "live",
    phase: 1,
    inAI:
      "Attention scores are dot products between queries and keys. Retrieval, recommendation and semantic search rank items by cosine similarity between embeddings.",
    minutes: 6,
    tags: ["vector", "dot product", "projection", "cosine similarity", "embedding"],
    featured: true,
    maths: [
      { label: "Dot product, by components", tex: tex`\mathbf{a}\cdot\mathbf{b} = a_1 b_1 + a_2 b_2 + \dots + a_n b_n` },
      { label: "Dot product, by geometry", tex: tex`\mathbf{a}\cdot\mathbf{b} = \lVert\mathbf{a}\rVert\,\lVert\mathbf{b}\rVert\cos\theta` },
      { label: "Projection of a onto b", tex: tex`\operatorname{proj}_{\mathbf{b}}\mathbf{a} = \frac{\mathbf{a}\cdot\mathbf{b}}{\lVert\mathbf{b}\rVert^2}\,\mathbf{b}` },
      { label: "Cosine similarity", tex: tex`\cos\theta = \frac{\mathbf{a}\cdot\mathbf{b}}{\lVert\mathbf{a}\rVert\,\lVert\mathbf{b}\rVert}\in[-1, 1]` },
    ],
    steps: [
      {
        title: "Two arrows",
        prompt: "Compare the two ways of counting the area: the panel and the strip.",
        observe: "The marble panel under b, a's shadow times |b|, and the component strip beneath the dial, a₁b₁ + a₂b₂, give the same area: the dot product counted two ways.",
        claim: "With a at 30° and b = (2, 0), the shadow of a times |b| and the sum a₁b₁ + a₂b₂ give the same number, 3.12: one quantity, counted by geometry and by components.",
      },
      {
        title: "Edge on",
        prompt: "Swing a until it casts no shadow on b.",
        observe: "At a right angle the plumb line drops straight onto the pivot, the shadow disappears, and the panel empties: a dot product of zero.",
        claim: "At 90° the plumb from a's tip lands on the origin, the shadow has no length, and the dot product is zero.",
      },
      {
        title: "Behind",
        prompt: "Find where the area turns negative.",
        observe: "Past 90° the shadow falls behind the pivot and the panel flips to cross-hatched red: negative area.",
        claim: "Beyond a right angle the shadow counts as negative, so the dot product is negative and the rectangle is cross-hatched.",
      },
      {
        title: "Twice as long",
        prompt: "Double a and read the numbers.",
        observe: "Doubling rod a doubles the panel and the dot product, while the cosine reading beside the dial does not move: cosine depends on direction alone.",
        claim: "Doubling a doubles the shadow and the dot product, while cos θ, which divides both lengths out, stays at the same reading.",
      },
      {
        title: "The words",
        prompt: "Turn the query until a different word leads the ledger.",
        observe: "Ten mason's words radiate from the brass rose; the slate ledger ranks them by their dot product with the query. Turn the query and the leader changes.",
        claim: "Ranking ten toy word vectors by dot product with a query puts the words that point nearest the query, and the longest ones, at the top of the ledger.",
      },
      {
        title: "Cosine",
        prompt: "Set every rod to unit length and find a query where length changed the order.",
        observe: "Flipping to by direction sets every word-rod to the unit rim so the ledger ranks by cosine alone. For some queries a longer word led by reach while a nearer word leads by direction.",
        claim: "Dividing out the lengths ranks the words by cosine, direction alone, and for some queries the leader differs from the leader by dot product.",
      },
    ],
    codex: [
      "Read the dot product as an area on the sundial. The shadow that rod a casts along b, times the length of b, is the inlaid marble panel under b; counting the same quantity by components, a₁b₁ + a₂b₂, splits it into two pieces along the strip below the dial. Past 90° the shadow falls behind the pivot and the panel turns cross-hatched red: negative area.",
      "Beside the dial, the cosine reading divides out both lengths so it measures direction alone — doubling rod a doubles the panel without moving the cosine. On the right, the word-rose and slate ledger rank ten toy words against a turning query; switching from by reach to by direction sets every rod to unit length, which is how semantic search compares meanings in many dimensions.",
      "Exact. Every dot product, shadow and cosine is computed from the rods drawn. The ten mason's words are hand-placed toy examples in two dimensions; real embeddings have hundreds of dimensions and are learned, but the geometry of the ranking is the same.",
    ],
    assumptions: [
      "Nothing is approximated. The dot products, shadows and cosines are computed from the arrows shown.",
      "Vectors are two-dimensional so they can be drawn; every formula works unchanged in any number of dimensions.",
      "The word vectors are hand-placed toy embeddings chosen to make the geometry visible, not learned from text.",
    ],
    references: [
      { label: "Strang, Introduction to Linear Algebra, ch. 1", href: "https://math.mit.edu/~gs/linearalgebra/" },
      { label: "Mikolov et al., Efficient Estimation of Word Representations in Vector Space (2013)", href: "https://arxiv.org/abs/1301.3781" },
    ],
  },
  {
    slug: "norms-and-projections",
    track: "linear-algebra",
    order: 2,
    title: "Norms and projections",
    question: "What is the closest point, and what does 'close' mean?",
    summary:
      "A norm measures length; changing the norm changes the shape of the unit ball and which point counts as closest. Orthogonal projection finds the nearest point on a line or plane: the geometry of least squares.",
    interaction: "Drag the slider: p slides from 2 to 1 to ∞ and the rings change shape, then the rings grow from the origin; at the last step, turn the line with [ and ] or the buttons, and count how often the touch lands on an axis.",
    technique: "webgl",
    prerequisites: ["vectors-and-dot-product"],
    status: "live",
    phase: 2,
    inAI:
      "L2 regularisation (weight decay) and L1 sparsity, gradient clipping by norm, LayerNorm and RMSNorm, and least-squares regression are all norms and projections.",
    minutes: 7,
    tags: ["norm", "unit ball", "projection", "least squares", "regularisation"],
    maths: [
      { label: "The p-norm", tex: tex`\|x\|_p = \big(|x_1|^p + |x_2|^p\big)^{1/p}, \qquad \|x\|_\infty = \max_i |x_i|` },
      { label: "Projection onto a line", tex: tex`\operatorname{proj}_a b = \frac{a \cdot b}{a \cdot a}\, a, \qquad (b - \operatorname{proj}_a b) \perp a` },
      { label: "Smallest norm on a line", tex: tex`\min_{n \cdot w = c} \|w\|_p = \frac{|c|}{\|n\|_q}, \qquad \tfrac1p + \tfrac1q = 1` },
    ],
    steps: [
      {
        title: "L2",
        prompt: "Find where the first circle touches the line: at a right angle.",
        observe: "Circles grow outward from b, one after another, until one first touches the line. The touching circle is drawn heavy, and the radius to the contact meets the line at a right angle: the foot of the perpendicular, which is least squares.",
        claim: "With the L2 norm the first circle to reach the line touches it where the residual from b is perpendicular to the line, at distance 1.58.",
      },
      {
        title: "L1",
        prompt: "Watch the touching point move as the circles turn into diamonds.",
        observe: "As p falls from 2 to 1 every ring changes from round to diamond, and the touch slides along the line onto a corner of the diamond, straight above the line, at distance 1.74.",
        claim: "With the L1 norm the first diamond reaches the line at one of its corners, a different point from the foot of the perpendicular, and the distance is 1.74 where the circle's was 1.58.",
      },
      {
        title: "L∞",
        prompt: "Find the touch with squares.",
        observe: "As p grows from 1 through 2 to infinity the rings become squares, and the first square to reach the line rests a corner on it, nearer than either of the others: the distance is 1.20.",
        claim: "With the max norm the first square reaches the line at one of its corners, at distance 1.20, so the three norms name three different closest points.",
      },
      {
        title: "Smallest weights, L2",
        prompt: "Read both weights at the touch.",
        observe: "Now the rings grow from the origin O until one touches the constraint line n·w = c. With circles the touch lies off both axes: w = (1.56, 0.90), and both weights are non-zero.",
        claim: "The smallest L2 point on the line is the foot of the perpendicular from O, w = (1.56, 0.90): neither weight is zero.",
      },
      {
        title: "Smallest weights, L1",
        prompt: "Find which weight became exactly zero.",
        observe: "With diamonds the first touch is a corner, and a corner of the diamond lies on an axis. The axis is highlighted from O to the contact: w = (2.08, 0), so the second weight is exactly zero.",
        claim: "The smallest L1 point on the same line is w = (2.08, 0): a corner on an axis, so one weight is exactly zero, a sparse answer.",
      },
      {
        title: "Turn the line",
        prompt: "Turn the line and count the touches that land on an axis.",
        observe: "Turn the line in steps of 12° and the diamond's first touch stays on an axis every time, jumping from one axis to the other when the line passes 45°, never landing between them. The tally under Fig. 2 counts them.",
        claim: "For any direction of the line except exactly 45° the smallest L1 point has a zero coordinate, so every turn is counted: the touch is on an axis each time.",
      },
    ],
    codex: [
      "Closest is found by growing rings. Rings of equal distance grow outward from a point, one after another, until one first touches the line; that ring is drawn heavy and its contact highlighted. Fig. 1 shows the three unit balls, the diamond, the circle and the square, and the readout underneath gives the distance from b to the contact in each norm.",
      "Change the norm and every ring changes shape, and the first touch moves: with circles it is the foot of a right angle, the least-squares answer; with diamonds or squares a corner touches first. Grow the rings from the origin and look for the smallest weights on a line, and the diamond's corner lies on an axis: one weight is exactly zero, which is why an L1 penalty gives sparse answers.",
      "Exact. The rings, the contacts and the norms are computed from the same formulas as the figure: the p-norm, the nearest point on a line, and the smallest-norm point on a line. This is two-dimensional only; in higher dimensions the L1 ball has far more corners, so sparse answers are even more likely.",
    ],
    assumptions: [
      "Nothing is approximated. The rings, contacts and norms are computed, not drawn by eye.",
      "Everything is in two dimensions; the corners of the L1 ball multiply in higher dimensions, which makes sparsity even more likely there.",
      "The sparsity picture is the constrained form of a penalised fit: minimising ‖w‖ subject to fitting the data exactly.",
    ],
    references: [
      { label: "Tibshirani, Regression shrinkage and selection via the lasso (1996)", href: "https://doi.org/10.1111/j.2517-6161.1996.tb02080.x" },
      { label: "Strang, Introduction to Linear Algebra, ch. 4: orthogonality and projections", href: "https://math.mit.edu/~gs/linearalgebra/" },
      { label: "Boyd & Vandenberghe, Convex Optimization, §A.1 (norms) and §6.1", href: "https://web.stanford.edu/~boyd/cvxbook/" },
    ],
  },
  {
    slug: "matrices-as-transformations",
    track: "linear-algebra",
    order: 3,
    title: "Matrices as transformations",
    question: "What does a matrix do to space?",
    summary:
      "A 3×3 matrix is a rule that sends every point of space somewhere new: the unit cube goes to the solid whose edges are the columns of A, and its volume is multiplied by det A. Drag the slider through six steps (a shear, a stretch, a flattening, a composition, a solid turned inside out) and watch the hatching, which keeps the same number of lines throughout.",
    interaction:
      "Drag the bench rail (or press [ and ]) to turn the stone block up to 50° either way; at the fifth step, flip the brass order toggle to compare turn-then-shear with shear-then-turn.",
    technique: "webgl",
    prerequisites: ["vectors-and-dot-product"],
    status: "live",
    phase: 2,
    inAI:
      "Every dense layer is a linear map reshaping feature space before a nonlinearity bends it. Query, key and value projections in attention are learned transformations of the embedding space.",
    minutes: 8,
    tags: ["matrix", "basis", "linear map", "determinant", "composition", "volume"],
    maths: [
      { label: "Columns are images of the basis", tex: tex`A = \begin{pmatrix} | & | & | \\ A\hat\imath & A\hat\jmath & A\hat k \\ | & | & | \end{pmatrix}, \qquad A\begin{pmatrix}x\\y\\z\end{pmatrix} = x\,A\hat\imath + y\,A\hat\jmath + z\,A\hat k` },
      { label: "Volume scales by det A", tex: tex`\operatorname{vol}(A\,C) = |\det A|\,\operatorname{vol}(C), \qquad \text{line density} \propto \frac{1}{|\det A|}` },
      { label: "Order matters; determinants multiply", tex: tex`(AB)x = A(Bx), \qquad \det(AB) = \det A \det B` },
    ],
    steps: [
      {
        title: "One mark moves all of space",
        prompt: "Turn the bench a little way, then bring it back.",
        observe: "The whole stone block turned with the bench head and came back to rest. A matrix is one rule for every point, not a rule for the block alone.",
        claim: "The unit cube stays rigid at the first step: a linear map carries the whole of space with it, so moving the slider moves every point at once.",
      },
      {
        title: "A shear keeps the volume",
        prompt: "Turn the block and judge the strokes: are they denser from the side?",
        observe: "Each layer slides over the one below, yet the chisel strokes read equally dense from every allowed angle. The volume has not changed, and det A = 1.00 stands beside the strip.",
        claim: "A shear slides each layer of the solid over the one below, and det A = 1, so the volume and the density of the hatching are unchanged.",
      },
      {
        title: "Volume is the determinant",
        prompt: "Turn the block and compare its strokes with the shear's.",
        observe: "The same chisel strokes spread across twice the space, so the block looks lighter and det A = 2.00 reads beside the strip.",
        claim: "A stretch to det A = 2 doubles the volume; the same lines spread over twice the space and the solid looks lighter.",
      },
      {
        title: "Flat loses information",
        prompt: "Turn the slab and look for the lost depth.",
        observe: "Nearly all the volume is gone (det A = 0.02). The strokes crowd together, the slab darkens, and no turning of the bench can recover the depth.",
        claim: "Flattened, det A = 0.02: the lines held in the solid crowd together and the sheet darkens, and the lost depth cannot be recovered.",
      },
      {
        title: "Order matters",
        prompt: "Flip the order toggle and compare where the two solids land.",
        observe: "Turn-then-shear and shear-then-turn place the block differently in their two cradles, though both keep the same volume.",
        claim: "A·B and B·A land the solid in different places, so composition is not commutative, though det(AB) = det A · det B.",
      },
      {
        title: "Below zero, the solid turns inside out",
        prompt: "Turn the solid to see its far side.",
        observe: "The far faces come round in red, and the small plan beside the bench shows the reversed footprint: orientation itself has turned over.",
        claim: "With det A < 0 the solid is turned inside out and orientation is reversed, shown in red.",
      },
    ],
    codex: [
      "A 3×3 matrix A is a rule that sends every point of space to another: the unit cube goes to the solid whose edges are the columns of A. Its volume is multiplied by the determinant, det A. When det A is less than one the stone block is squeezed, at zero it is flattened into a slab, and below zero it is turned inside out.",
      "The chisel strokes are carved in the block's own space and carried along with the solid, so the number of lines never changes: when the volume grows the same strokes spread out, and when it shrinks they crowd together and darken. The density of strokes per unit of volume is 1/|det A| times its value in the rigid cube.",
      "Exact. The matrices, the determinant beside the front strip, the two order cradles and the reversed footprint plan are computed, not drawn by eye. The bench turns at most 50° either way under a fixed camera so no face is hidden for good.",
    ],
    assumptions: [
      "Nothing is approximated. The matrices, det A and the hatching density (∝ 1/|det A|) are computed, not drawn by eye.",
      "Shown in three dimensions because volume, orientation and a solid turning inside out need a third axis; the 2×2 case is one face of this cube.",
      "The camera stays at a fixed elevation and the solid turns at most 50° either way, so no face is hidden for good.",
    ],
    references: [
      { label: "3Blue1Brown, Essence of linear algebra, chapters 3–6", href: "https://www.3blue1brown.com/topics/linear-algebra" },
      { label: "Strang, Introduction to Linear Algebra, ch. 2 and 5", href: "https://math.mit.edu/~gs/linearalgebra/" },
    ],
  },
  {
    slug: "eigenvectors",
    track: "linear-algebra",
    order: 4,
    title: "Eigenvectors",
    question: "Which directions does a matrix only stretch?",
    summary:
      "An eigenvector keeps its direction under a matrix; its eigenvalue is the stretch factor. Repeatedly applying the matrix pulls every vector towards the dominant eigenvector: power iteration.",
    interaction:
      "Drag the slider through six steps. Between the first two, a heavy probe needle swings from 0° to 45° round the circle, and the wedge beside it closes. At the last step press ↷ (or ]) to apply A once more and watch the needle settle.",
    technique: "webgl",
    prerequisites: ["matrices-as-transformations"],
    status: "live",
    phase: 2,
    inAI:
      "Curvature of a loss (the Hessian's eigenvalues) sets the largest stable learning rate; exploding and vanishing gradients in RNNs are eigenvalues above and below one; PageRank is power iteration.",
    minutes: 8,
    tags: ["eigenvector", "eigenvalue", "power iteration", "symmetric matrix"],
    maths: [
      { label: "Definition", tex: tex`A v = \lambda v, \qquad v \ne 0` },
      { label: "Characteristic equation", tex: tex`\det(A - \lambda I) = \lambda^2 - (\operatorname{tr} A)\lambda + \det A = 0` },
      { label: "Power iteration", tex: tex`v_{k+1} = \frac{A v_k}{\|A v_k\|} \;\to\; \pm v_1 \quad\text{when } |\lambda_1| > |\lambda_2|` },
    ],
    steps: [
      {
        title: "The needles",
        prompt: "Find the needles that do not lean.",
        observe:
          "Forty-eight needles are drawn from every direction on the unit circle to its image. Almost every one leans off its own spoke; the two that lie exactly along it are drawn heavier, so you spot the eigen-directions before they are named.",
        claim:
          "With A = [[2, 1], [1, 2]] the needles that do not lean lie at 45° and at −45°: two heavy needles among forty-eight leaning ones.",
      },
      {
        title: "The probe",
        prompt: "Turn the probe until its needle lies along its spoke.",
        observe:
          "The heavy probe swings from 0° to 45°. As it turns, the hatched wedge in Fig. 3 between v and Av closes, and cos(v, Av) climbs to 1. At that step the eigen-line is drawn through O and highlighted.",
        claim:
          "At 45° the needle lies along its spoke: Av = 3v, only stretched, by three. The wedge has closed to a line and the cos is 1.",
      },
      {
        title: "A flip",
        prompt: "Find the direction the matrix turns inside out.",
        observe:
          "The matrix changes to A = [[1, 2], [2, 1]]. Two perpendicular lines appear; on one, λ = 3, and on the other the needle points back through O to the far side.",
        claim:
          "A flip has eigenvalues 3 and −1: the −45° line is stretched by one and turned around, its needle pointing back through O.",
      },
      {
        title: "A shear",
        prompt: "Count the eigen-lines of a shear.",
        observe:
          "With the shear A = [[1, 1], [0, 1]] only one line appears, the x axis. Every other needle leans the same way, away from its spoke, however far round the circle it starts.",
        claim: "A shear has exactly one eigen-line, the x axis: one line to count, not two.",
      },
      {
        title: "A rotation",
        prompt: "Look for a needle that does not lean.",
        observe:
          "With a rotation by 40° the needles swirl and none lies along its spoke. The wedge in Fig. 3 never closes; the italic note reads *the eigenvalues are complex*.",
        claim:
          "A rotation has no real eigen-direction at all: its eigenvalues are complex, e^{±40°i}, so no needle can ever lie along its own spoke.",
      },
      {
        title: "Power iteration",
        prompt: "Apply A until the needle settles on a line.",
        observe:
          "Start v₀ at 100°. Each press of ↷ applies A and normalises, and the earlier iterates stay on screen as numbered needles, the older ones thinner. The readout v · Av climbs with every press.",
        claim:
          "Power iteration drags the needle onto the strongest direction: within four applications it is a degree from the 45° line, and v · Av has risen from 1.66 to 3.00.",
      },
    ],
    codex: [
      "A field of needles. Every direction v on the unit circle gets a needle pointing to Av, drawn heavier the more nearly it lies along its own spoke, so you can spot the eigen-directions before they are named. Where a needle lies exactly along its spoke, a straight line is drawn through O across the whole figure and highlighted, with λ written at its end. Fig. 1 shows the matrix as the unit square and its image; Fig. 3 zooms in on one needle, with the angle between v and Av shown as a hatched wedge that closes to a line at an eigen-direction.",
      "An eigenvector is a direction a matrix only stretches: Av = λv. The width of the wedge is the whole story: how far the needle is from lying along its spoke. It closes to nothing exactly on an eigen-direction. Power iteration uses the same fact as a method: apply A to a start vector and normalise, and the needle is pulled onto the strongest eigen-direction, each step shrinking the gap by the ratio |λ₂ / λ₁|. A shear has one eigen-line and a rotation none, which is why those two cases look so different.",
      "Exact. Every needle, wedge, eigen-line and readout is computed from the matrices shown, not drawn by eye. Two by two only: an n × n matrix has up to n eigen-directions, and may have fewer real ones — a rotation has none.",
    ],
    assumptions: [
      "Nothing is approximated. The needles, wedges, eigen-lines and readouts are computed from the matrices shown.",
      "The forty-eight needles are sampled directions, so the heaviest lie near an eigen-direction rather than exactly on it; the ruled lines and the readouts are exact.",
      "Two by two only. An n × n matrix has up to n eigen-directions, and may have fewer real ones: a rotation by any angle has none.",
    ],
    references: [
      { label: "Strang, Introduction to Linear Algebra, ch. 6: eigenvalues and eigenvectors", href: "https://math.mit.edu/~gs/linearalgebra/" },
      { label: "Page, Brin, Motwani & Winograd, The PageRank citation ranking (1999)", href: "http://ilpubs.stanford.edu:8090/422/" },
      { label: "Trefethen & Bau, Numerical Linear Algebra, lecture 27: power iteration", href: "https://doi.org/10.1137/1.9780898719574" },
    ],
  },
  {
    slug: "svd-low-rank",
    track: "linear-algebra",
    order: 5,
    title: "SVD and low rank",
    question: "How much of a matrix can you throw away?",
    summary:
      "Every matrix is a rotation, a stretch along perpendicular axes and another rotation. Keep only the largest stretches and you get the best low-rank approximation.",
    interaction:
      "Drag the slider through six steps. The first three play Vᵀ, Σ and U on a marked circle: it turns until the heavy diameter v₁ lies on the x axis, stretches along the axes by σ₁ and σ₂, and turns into place as A's ellipse. From the fourth step the picture is rebuilt as A_k, the rank-k approximation; press ↶ or ↷ (or [ and ]) to choose k.",
    technique: "webgl",
    prerequisites: ["eigenvectors", "norms-and-projections"],
    status: "live",
    phase: 2,
    inAI:
      "LoRA fine-tunes a model by learning low-rank updates; model compression truncates small singular values; principal directions of embeddings are singular vectors.",
    minutes: 9,
    tags: ["svd", "singular values", "low rank", "compression", "lora"],
    maths: [
      { label: "Singular value decomposition", tex: tex`A = U \Sigma V^{\top} = \sum_{k} \sigma_k\, u_k v_k^{\top}, \qquad \sigma_1 \ge \sigma_2 \ge \dots \ge 0` },
      { label: "Best rank-k approximation", tex: tex`A_k = \sum_{k' \le k} \sigma_{k'} u_{k'} v_{k'}^{\top}, \qquad \|A - A_k\|_F = \sqrt{\textstyle\sum_{k' > k} \sigma_{k'}^2}` },
      { label: "Storage", tex: tex`m \times n \text{ numbers} \;\to\; k\,(m + n + 1)` },
    ],
    steps: [
      {
        title: "Turn",
        prompt: "Watch which diameter lands on the axis.",
        observe: "Vᵀ turns the marked circle until the heavy diameter v₁ lies on the x axis. The lighter one, v₂, lands on the y axis with it: the two are perpendicular, and so are the axes they turn onto.",
        claim: "The heavier diameter v₁ of A = [[2, 1], [0.5, 1.2]] lies at 35.4°; Vᵀ turns it onto the x axis and v₂ onto the y axis, so the circle's marked diameters become its axes.",
      },
      {
        title: "Stretch",
        prompt: "Read the two stretches.",
        observe: "Σ stretches along the axes: the circle becomes an ellipse with semi-axis σ₁ = 2.47 along the x axis and σ₂ = 0.77 along the y axis. Its area, πσ₁σ₂, is π|det A|.",
        claim: "Σ turns the circle into an ellipse with semi-axes σ₁ = 2.47 and σ₂ = 0.77, and their product σ₁σ₂ = 1.9 is |det A|, so the ellipse's area is π|det A|.",
      },
      {
        title: "Turn again",
        prompt: "Check the ellipse's axes are σ₁ and σ₂.",
        observe: "U turns the stretched circle into place. A turn cannot change a length, so the semi-axes stay σ₁ and σ₂ wherever U points them; the ellipse is A's image of the unit circle.",
        claim: "U turns the ellipse into place without changing its axes: they stay σ₁ = 2.47 and σ₂ = 0.77, and their product stays |det A| = 1.9.",
      },
      {
        title: "Rank one",
        prompt: "Find what a single layer can draw.",
        observe: "The picture is rebuilt as A₁, one outer product σ₁u₁v₁ᵀ: a column pattern woven against a row pattern, like plaid. The wall and the door are rectangles, so one layer can draw them; the gable, the arch and the round windows are not.",
        claim: "One layer draws only rectangles: A₁ is a column pattern against a row pattern, and the wall and the door survive it while the arch and the round windows do not.",
      },
      {
        title: "A few layers",
        prompt: "Add layers until the arch appears.",
        observe: "Each extra layer σ_k u_k v_kᵀ is added to the picture, which is redrawn. Rectangles come first; the arch and the round-headed windows need k ≥ 6, because a round shape takes many rectangles added together.",
        claim: "Round shapes need many layers: the arch appears at k ≥ 6, while the wall and the door are already drawn at k = 1.",
      },
      {
        title: "Enough",
        prompt: "Find the fewest layers that keep 95 % of the detail.",
        observe: "The tally under Fig. 2 compares the numbers stored, k(m + n + 1), with the numbers in the whole matrix, mn. The singular values fall fast, so a handful of layers keeps most of the detail for a fraction of the storage.",
        claim: "Two layers keep 97 % of this facade's energy using 226 of its 3,072 numbers, and no other rank-2 matrix is closer in the Frobenius norm (Eckart–Young).",
      },
    ],
    codex: [
      "Fig. 2 is the main picture, in the centre. Steps 1 to 3 play Vᵀ, Σ and U on a marked circle: it turns until v₁ lies on the x axis, stretches along the axes to semi-axes σ₁ and σ₂, and turns into place as A's image of the unit circle. Steps 4 to 6 redraw the picture as A_k, with 48 horizontal lines, one per row of the facade, each line's thickness set by the value in its layer. Fig. 1 shows the whole facade at full rank; Fig. 3, in the circle, shows the unit square at the current stage, or the newest layer on its own as a plaid.",
      "Every matrix is three moves: turn, stretch, turn. Written out, A = U Σ Vᵀ = Σ σ_k u_k v_kᵀ, a sum of layers, each one a column pattern σ_k u_k woven against a row pattern v_kᵀ. Keeping the k largest stretches gives A_k, the best rank-k approximation: no other rank-k matrix is closer in the Frobenius norm, which is Eckart–Young. Rectangles are low rank, so the wall and the door survive one layer; round shapes are not, so the arch needs many. That is why a photograph compresses well and a photograph of a crowd compresses worse, and why LoRA fine-tunes a large model by learning a few low-rank layers instead of all of them.",
      "Exact. The singular values are computed in your browser with one-sided Jacobi rotations on the 48 × 64 facade, so every number shown comes from the picture on screen, and no other rank-k matrix is closer in the Frobenius norm. The facade is generated for this lesson rather than photographed. \"Detail\" here means the Frobenius energy, the sum of squared values.",
    ],
    assumptions: [
      "The facade is generated at 48 × 64 for this lesson; a photograph has more detail and needs more layers to keep the same share of its energy.",
      "\"Ink\" is the Frobenius energy, the sum of squared values, and the tally counts numbers stored, k(m + n + 1), against the whole matrix's mn.",
      "The SVD is computed in your browser by one-sided Jacobi rotations: accurate, but too slow for large matrices.",
    ],
    references: [
      { label: "Eckart & Young, The approximation of one matrix by another of lower rank (1936)", href: "https://doi.org/10.1007/BF02288367" },
      { label: "Hu et al., LoRA: Low-rank adaptation of large language models (2021)", href: "https://arxiv.org/abs/2106.09685" },
      { label: "Trefethen & Bau, Numerical Linear Algebra, lectures 4–5", href: "https://doi.org/10.1137/1.9780898719574" },
    ],
  },
];
