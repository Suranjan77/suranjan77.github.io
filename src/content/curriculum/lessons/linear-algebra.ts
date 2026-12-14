import type { Lesson } from "../types";

const tex = String.raw;

export const linearAlgebraLessons: readonly Lesson[] = [
  {
    slug: "vectors-and-dot-product",
    track: "linear-algebra",
    order: 1,
    title: "Vectors and dot-product similarity",
    question: "How can a single number say how alike two vectors are?",
    summary: "The dot product is the signed scalar projection of one vector onto another, multiplied by the second vector's length. Cosine similarity removes both lengths and compares direction; it is undefined if either vector is zero.",
    interaction: "In Projection, drag the tip of a or use the angle and length inputs. In Word search, rotate the fixed-length query and compare ten toy words ranked by dot product and cosine.",
    technique: "svg",
    prerequisites: [],
    status: "live",
    phase: 1,
    inAI: "In scaled dot-product attention, a query is compared with each key by taking a dot product and dividing by the square root of the key dimension. Semantic search can instead rank embeddings by cosine similarity, so changing a vector’s length alone does not change its score.",
    minutes: 6,
    tags: ["vector", "dot product", "projection", "cosine similarity", "embedding"],
    featured: true,
    maths: [
      { label: "Dot product, by components", tex: tex`\mathbf{a}\cdot\mathbf{b} = a_1 b_1 + a_2 b_2 + \dots + a_n b_n` },
      { label: "Dot product, by geometry", tex: tex`\mathbf{a}\cdot\mathbf{b} = \lVert\mathbf{a}\rVert\,\lVert\mathbf{b}\rVert\cos\theta` },
      { label: "Scalar projection of a onto b", tex: tex`\operatorname{comp}_{\mathbf{b}}(\mathbf{a}) = \frac{\mathbf{a}\cdot\mathbf{b}}{\lVert\mathbf{b}\rVert} , \quad \mathbf{b}\ne\mathbf{0}` },
      { label: "Cosine similarity", tex: tex`\cos\theta = \frac{\mathbf{a}\cdot\mathbf{b}}{\lVert\mathbf{a}\rVert\,\lVert\mathbf{b}\rVert}\in[-1, 1], \quad \mathbf{a},\mathbf{b}\ne\mathbf{0}` },
    ],
    steps: [
      { title: "Projection", prompt: "Drag a's tip, or set its angle to 30° and length to 1.8.", observe: "The signed shadow along b is the scalar projection. Multiplying it by |b| gives a·b; the component sum gives the same value.", claim: "At a = 1.8(cos 30°, sin 30°) and b = (2, 0), comp_b(a) ≈ 1.56 and a·b ≈ 3.12, matching a₁b₁ + a₂b₂." },
      { title: "Perpendicular", prompt: "Set a's angle to 90° and compare its shadow and dot product.", observe: "At a right angle the signed shadow is zero, so the dot product is zero for any vector lengths.", claim: "With b = (2, 0), a perpendicular vector has comp_b(a) = 0 and a·b = 0." },
      { title: "Negative projection", prompt: "Set a's angle to 130° and inspect the signed shadow.", observe: "Beyond 90° the shadow points opposite b, so both the scalar projection and dot product are negative.", claim: "For |a| = 1.8 and |b| = 2 at 130°, comp_b(a) ≈ −1.16 and a·b ≈ −2.31." },
      { title: "Length and direction", prompt: "Set a to 30° and length 1, then set its length to 2.", observe: "Doubling |a| doubles its projection and dot product, while cosine stays fixed because it depends on direction alone.", claim: "For a at 30° and b of length 2, changing |a| from 1 to 2 changes a·b from 1.73 to 3.46; cosine remains √3/2." },
      { title: "Word search: dot product", prompt: "Rotate the length-1.5 query to 120° and compare the dot-product ranking.", observe: "The dot-product ranking reflects both direction and word-vector length; each of the ten toy words has a fixed vector.", claim: "At a 120° query, the ranking is by q·w, so alignment and vector length both affect the score." },
      { title: "Word search: cosine", prompt: "Rotate the query to 100° and compare both rankings side by side.", observe: "Cosine divides out both lengths. At 100°, line has the closest direction. The longer vector arch has a larger signed projection.", claim: "At 100°, arch wins by dot product and line wins by cosine." },
    ],
    codex: [
      "Projection view: b points right with adjustable length 0.5–2.5. Vector a has angle 0–180° and length 0–2.5; drag its tip or use the angle and length inputs. The signed shadow along b is comp_b(a) = (a·b)/|b|. Its sign changes at 90°. The dot product is that signed scalar projection multiplied by |b|, and equals the component sum. At a = 0, the projection and dot product are zero; cosine is undefined. If b = 0, projection onto b is undefined. Cosine is defined only when both vectors are nonzero.",
      "Word search compares ten fixed, two-dimensional toy word vectors ranked side by side by dot product and cosine. Rotate the query, whose length is fixed at 1.5, with the angle input or by dragging. At 100°, arch wins by dot product and line wins by cosine. This designed example exposes length versus direction; real embedding vectors are learned from data and usually have many dimensions.",
    ],
    assumptions: [
      "Calculations use full coordinates; displayed values are rounded. Angles are measured from b, which points along the positive horizontal axis.",
      "Cosine is defined only for two nonzero vectors. Projection onto b requires b ≠ 0. The component formula assumes orthonormal coordinates.",
      "Word vectors are hand-placed toy embeddings chosen to make the ranking contrast visible, not learned from text.",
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
