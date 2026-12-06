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
    interaction: "Swing a collimated beam across a two-sided solar vane, watch caught light vanish edge-on at 90°, and sweep a query lamp over word vanes.",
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
        prompt: "Drag the tips of a and b around the plane.",
        observe: "The dot product is the sum of matching components: a₁b₁ + a₂b₂. Watch it change sign as the angle passes 90°.",
      },
      {
        title: "The shadow",
        prompt: "Keep b still and swing a around it.",
        observe: "The highlighted shadow is a's projection onto b. The dot product is the shadow's signed length times |b|; at a right angle the shadow vanishes and so does the dot product.",
      },
      {
        title: "Length versus direction",
        prompt: "Make a twice as long without changing its direction.",
        observe: "The dot product doubles but the cosine similarity does not move: cosine only cares about direction.",
      },
      {
        title: "Similarity as ranking",
        prompt: "Pick a query word and rotate a to point at different words.",
        observe: "Words are tiny two-dimensional embeddings. Ranking them by cosine with the query is how semantic search and retrieval work, in many more dimensions.",
      },
    ],
    assumptions: [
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
    interaction: "Switch between L1, L2 and L∞ optical wavefront media, project a shadow onto a line, and watch L1 contact flashes lock onto axes.",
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
        title: "Three ways to measure length",
        prompt: "Drag x and compare its L1, L2 and L∞ norms.",
        observe: "L1 adds the coordinates' sizes (a taxi's distance), L2 is the straight line, L∞ is the largest coordinate. They always come in the order ‖x‖∞ ≤ ‖x‖₂ ≤ ‖x‖₁.",
      },
      {
        title: "The unit ball changes shape",
        prompt: "Slide p from 1 to ∞.",
        observe: "The set of points at distance one is a diamond for p = 1, a circle for p = 2 and a square for p = ∞. The dashed copy through x is the ball of radius ‖x‖.",
      },
      {
        title: "The nearest point is a right angle away",
        prompt: "Drag b and the direction a of the line.",
        observe: "The closest point on the line sits where the dashed residual meets it at 90°, and the circle round b just touches the line there. That is least squares in one picture.",
      },
      {
        title: "L1 finds sparse answers",
        prompt: "Move the constraint line, then switch p between L1 and L2.",
        observe: "Grow a ball from the origin until it touches the line. The L1 diamond almost always touches at a corner, on an axis, so one weight is exactly zero. The L2 circle touches anywhere.",
      },
    ],
    assumptions: [
      "Everything is in two dimensions; the corners of the L1 ball multiply in higher dimensions, which makes sparsity even more likely there.",
      "The nearest point under norms other than L2 is found by a one-dimensional golden-section search, which is exact enough to draw.",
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
      "A 2×2 matrix is a linear lens on an optical bench: it moves two basis stars and the entire plane follows. Turn two slanted bands of starlight until a 1D neuron's shadow splits them, watch area scale brightness as 1/|det A|, slide two lenses past each other, and meet a core inside a ring that no flat shadow can separate.",
    interaction: "Pull star images directly on the screen, pin two stars to lock the plane, stretch and mirror F, and slide Lens A past Lens B along the 3D rail.",
    technique: "webgl",
    prerequisites: ["vectors-and-dot-product"],
    status: "live",
    phase: 2,
    inAI:
      "Every dense layer is a linear map reshaping feature space before a nonlinearity bends it. Query, key and value projections in attention are learned transformations of the embedding space.",
    minutes: 8,
    tags: ["matrix", "basis", "linear map", "determinant", "composition", "optics"],
    maths: [
      { label: "Columns are images of the basis", tex: tex`A = \begin{pmatrix} | & | \\ A\hat\imath & A\hat\jmath \\ | & | \end{pmatrix}, \qquad A\begin{pmatrix}x\\y\end{pmatrix} = x\,A\hat\imath + y\,A\hat\jmath` },
      { label: "The 1D readout neuron: a shadow on x′", tex: tex`x' = a\,x + b\,y, \qquad \text{class} = [\,x' > 0\,]` },
      { label: "Determinant: signed area scale (brightness ∝ 1/|det A|)", tex: tex`\det A = a d - b c` },
      { label: "Composition: AB ≠ BA in general, but determinants multiply", tex: tex`(AB)x = A(Bx), \qquad \det(AB) = \det A \det B` },
    ],
    steps: [
      {
        title: "Two pins lock the plane",
        observe: "Two slanted bands of cyan and coral stars shine onto the screen. Grab any star and pull: the whole plane gives way smoothly. Tap a star to pin it in place — once two independent stars are pinned, a 2×2 linear map has zero freedom left.",
        prompt: "Pin two stars, then try pulling a third.",
      },
      {
        title: "A neuron reads one shadow",
        observe: "The strip below is all a single readout neuron ever sees: each star's vertical shadow along x′. Where cyan and coral shadows land together they mix to pearl white — the neuron's confusion.",
        prompt: "Turn space until the cyan and coral shadows part cleanly.",
      },
      {
        title: "Area is the determinant",
        observe: "The same conserved starlight forms an asymmetric F beside the dashed unit square. Stretching space to double the area halves the surface brightness (1/|det A|); squeezing it makes it blaze; pulling through zero mirrors F into ꟻ.",
        prompt: "Make it half as bright: bring |det A| to 2.",
      },
      {
        title: "Flat loses information",
        observe: "Crush the plane onto a single line (det A = 0): light piles into a blazing 1D caustic, and where cyan and coral land on the same spot they mix into white. No second lens can unmix white light back into two colours.",
        prompt: "Collapse space onto a caustic line: bring det A to 0.",
      },
      {
        title: "Order matters",
        observe: "Two glass lenses sit along the 3D optical rail: A (shear) and B (turn). Applying B first then A (A·B) routes the beams differently from A first then B (B·A).",
        prompt: "Slide Lens A past Lens B along the rail to compare A·B and B·A.",
      },
      {
        title: "Where flat walls end",
        observe: "A cyan core inside a coral ring. However you turn, stretch or shear the plane, the core's shadow always lands inside the ring's, leaving a stubborn white band in the centre.",
        prompt: "Try turning or shearing space and watch the middle stay white.",
      },
    ],
    assumptions: [
      "Honesty tag: true — 2D flux conservation scales surface irradiance by exact 1/|det A|, and the 1D shadow strip is an exact linear projection x′ = wᵀx.",
      "Shown in 2D on a flat screen so brightness is never distorted by perspective depth; higher-dimensional dense layers obey the same linear algebra.",
      "Pulling a star runs damped pin-weighted least squares each frame; when two independent stars are pinned, a tension filament shows the plane resisting.",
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
    interaction: "Sweep a polar lighthouse beam until it flares on an eigenvector, then bounce light inside a Fox–Li laser cavity.",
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
        title: "A circle becomes an ellipse",
        prompt: "Look at where every unit vector lands.",
        observe: "Each faint spoke joins a direction v on the circle to its image Av. Most directions turn as well as stretch.",
      },
      {
        title: "Find the directions that only stretch",
        prompt: "Drag the probe v round the circle until Av lies along it.",
        observe: "At an eigen-direction cos(v, Av) reaches ±1 and the spokes glow. A value of −1 means the eigenvalue is negative: A flips v as it stretches it.",
      },
      {
        title: "Eigenvalues are the stretch factors",
        prompt: "Reveal the eigenvectors, then try the presets.",
        observe: "A symmetric matrix has perpendicular eigenvectors. A shear has only one. A rotation has none at all: its eigenvalues are complex.",
      },
      {
        title: "Power iteration finds the biggest",
        prompt: "Start v anywhere and press Apply A a few times.",
        observe: "Each application pulls v towards the eigenvector with the largest |λ|, faster when |λ₁| / |λ₂| is large. v·Av settles on λ₁.",
      },
    ],
    assumptions: [
      "2×2 matrices have at most two eigen-directions; an n×n matrix has up to n.",
      "The glow uses 48 sampled directions, so it brightens near an eigenvector rather than exactly on it; the readouts are exact.",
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
    interaction: "Scrub a marked star-ring through Vᵀ, Σ and U, then sweep across the singular-value lamp bank to carve an observatory scene.",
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
        title: "Rotate, stretch, rotate",
        prompt: "Press Play, or scrub the stage slider.",
        observe: "Vᵀ turns the right singular vectors onto the axes, Σ stretches along the axes by σ₁ and σ₂, and U turns the result into place. Every matrix works this way.",
      },
      {
        title: "Singular values are the ellipse's axes",
        prompt: "At the end of the slider, drag A's columns.",
        observe: "σ₁ and σ₂ are the longest and shortest radii of the ellipse, and their product is |det A|. When σ₂ reaches zero the ellipse flattens into a line: rank one.",
      },
      {
        title: "An image is a matrix",
        prompt: "Slide k from 1 upwards.",
        observe: "Rank one is a single outer product of a column pattern and a row pattern. Each extra layer adds detail; rectangles arrive first, round shapes and single stars last.",
      },
      {
        title: "Most of it is in a few numbers",
        prompt: "Compare energy kept and numbers stored.",
        observe: "The singular values fall fast, so a handful of layers keeps most of the image for a fraction of the storage. No other rank-k matrix gets closer (Eckart–Young).",
      },
    ],
    assumptions: [
      "The image is a 48×64 grid drawn procedurally for this lesson; photographs behave similarly but need more layers.",
      "The SVD is computed in your browser by one-sided Jacobi rotations, which is accurate but too slow for large matrices.",
      "Error is measured with the Frobenius norm, the square root of the sum of squared pixel differences.",
    ],
    references: [
      { label: "Eckart & Young, The approximation of one matrix by another of lower rank (1936)", href: "https://doi.org/10.1007/BF02288367" },
      { label: "Hu et al., LoRA: Low-rank adaptation of large language models (2021)", href: "https://arxiv.org/abs/2106.09685" },
      { label: "Trefethen & Bau, Numerical Linear Algebra, lectures 4–5", href: "https://doi.org/10.1137/1.9780898719574" },
    ],
  },
];
