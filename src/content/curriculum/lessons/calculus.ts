import type { Lesson } from "../types";

const tex = String.raw;

export const calculusLessons: readonly Lesson[] = [
  {
    slug: "derivatives",
    track: "calculus",
    order: 1,
    title: "Derivatives as slopes",
    question: "How fast is a function changing, right here?",
    summary:
      "The derivative is the slope of the tangent line: the limit of secant slopes as the gap shrinks to nothing. Plotting it at every point gives a new function, f′.",
    interaction: "Drag a point and shrink h until the secant becomes the tangent; watch f′ trace itself below.",
    technique: "webgl",
    prerequisites: [],
    status: "live",
    phase: 3,
    inAI:
      "Every training step asks how the loss changes when a weight changes. Activation functions are chosen for their derivatives; ReLU's is 0 or 1, and at its kink frameworks simply pick one.",
    minutes: 6,
    tags: ["derivative", "slope", "tangent", "limit", "secant"],
    maths: [
      { label: "Secant slope", tex: tex`\frac{f(x+h) - f(x)}{h}` },
      { label: "Derivative", tex: tex`f'(x) = \lim_{h \to 0} \frac{f(x+h) - f(x)}{h}` },
      { label: "Tangent line", tex: tex`y = f(a) + f'(a)\,(x - a)` },
    ],
    steps: [
      {
        title: "A secant through two points",
        prompt: "Drag either sight staff along the pass.",
        observe: "The sight line passes through both staves. Its grade, rise over run, is the average rate of change over the run between them.",
        claim: "The sight line through two staves measures the average slope (f(x + h) − f(x)) / h across the run h between them.",
      },
      {
        title: "Shrink the gap",
        prompt: "Walk the run rack down toward zero, or hold the stop tap.",
        observe: "The sight line swings onto the dashed tangent, and the error column beside the Y-level falls roughly in proportion to h. The limit of these slopes is the derivative.",
        claim: "As h shrinks toward zero, the secant swings onto the tangent line and the approximation error vanishes in proportion to h.",
      },
      {
        title: "One slope for every x",
        prompt: "With h tiny, drag the near staff slowly across the pass.",
        observe: "The open level book below records the slope at every station. That traced curve is a new function, f′.",
        claim: "Recording the tangent slope at every position x traces a new curve — the derivative function f′(x).",
      },
      {
        title: "Flat at the turning points",
        prompt: "Park the near staff on the summit, then in the hollow.",
        observe: "The tangent lies horizontal and the level book trace crosses zero. Optimisers hunt for exactly these places where the slope vanishes.",
        claim: "At every smooth peak and hollow the tangent is horizontal and f′(x) crosses zero.",
      },
      {
        title: "A kink has no single slope",
        prompt: "Switch to the broken road and sight the corner from the left, then from the right.",
        observe: "From the left the grade is 0, from the right it is +1, so no single tangent fits chainage 900. In practice frameworks pick 0 there and training goes on.",
        claim: "At a sharp corner the left-hand and right-hand limits disagree (0 vs +1), so the derivative is undefined.",
      },
    ],
    codex: [
      "The upper section draws a road profile over a mountain pass with two graduated sight staves planted at x and x + h. The solid sight line through both staves has slope (f(x + h) − f(x)) / h, while the dashed line shows the exact derivative f′(x). On the right, the Y-level displays the gap between them and two hanging sheets switch between the smooth pass and a broken road with a corner at chainage 900. Beneath the road, the open level book plots f′(x) against chainage.",
      "The derivative f′(x) is the limit of the forward difference quotient as h approaches zero. Moving the near staff across the pass turns a single local slope into a whole function f′(x) whose zeros align with the summits and hollows of f(x). At the broken road's corner, shrinking h never reconciles the left slope (0) with the right slope (+1), showing why differentiability requires smoothness.",
      "Exact. The road profiles and their analytic derivatives are computed in closed form, and the secant uses the exact forward difference down to h = 0.001 so floating-point cancellation never obscures the limit.",
    ],
    assumptions: [
      "The secant uses the forward difference (f(x+h) − f(x))/h with h > 0; the central difference is more accurate but hides the idea.",
      "h runs on a log scale from 2 down to 0.001; far smaller values would eventually lose digits to floating-point round-off.",
    ],
    references: [
      { label: "Strang, Calculus (MIT OpenCourseWare), ch. 2", href: "https://ocw.mit.edu/courses/res-18-001-calculus-fall-2023/" },
      { label: "3Blue1Brown, Essence of Calculus, ch. 2", href: "https://www.3blue1brown.com/topics/calculus" },
    ],
  },
  {
    slug: "gradients",
    track: "calculus",
    order: 2,
    title: "Partial derivatives and gradients",
    question: "Which way is steepest uphill on a surface?",
    summary:
      "A partial derivative is the slope along one axis with the others held still. Stack them into a vector and you get the gradient: it points uphill, its length is the steepness and it is perpendicular to the contour lines.",
    interaction:
      "Walk the brass pin across the hachured survey map and swing its sighting arm. Watch the compass needle point uphill, the two axis strips cut through the pin below, the climb ledger on the right, and the magnified inset squaring the right angle.",
    technique: "webgl",
    prerequisites: ["derivatives", "vectors-and-dot-product"],
    status: "live",
    phase: 3,
    inAI:
      "Gradient descent moves weights against the gradient of the loss; saliency maps visualise the gradient of an output with respect to the input pixels.",
    minutes: 7,
    tags: ["partial derivative", "gradient", "contour", "directional derivative"],
    maths: [
      { label: "Partial derivative", tex: tex`\frac{\partial f}{\partial x}(x, y) = \lim_{h\to 0}\frac{f(x+h, y) - f(x, y)}{h}` },
      { label: "Gradient", tex: tex`\nabla f = \begin{pmatrix} \partial f/\partial x \\ \partial f/\partial y \end{pmatrix}` },
      { label: "Directional derivative", tex: tex`D_{\mathbf u} f = \nabla f \cdot \mathbf u = \lVert \nabla f \rVert \cos\theta` },
    ],
    steps: [
      {
        title: "Slices give partial derivatives",
        prompt: "Walk the pin east, then north, and watch each strip under the map.",
        observe: "Each strip is the ground cut along one axis through the pin, with a sliding notch at the pin's place. The slope printed at its right end is that axis's partial derivative.",
        claim: "Holding one coordinate fixed and slicing the surface gives the two partial derivatives ∂f/∂x and ∂f/∂y.",
      },
      {
        title: "Stack them into the gradient",
        prompt: "Move the pin until the compass needle points toward the summit.",
        observe: "The needle's components are the two partials. It points uphill against the hachures, grows where strokes bunch heavy on steep ground, and shrinks on gentle slopes.",
        claim: "Stacking [∂f/∂x, ∂f/∂y] forms the gradient vector ∇f, pointing directly uphill with magnitude equal to the local steepness.",
      },
      {
        title: "Perpendicular to the contours",
        prompt: "Walk the pin along a contour, then step across it.",
        observe: "Along a contour the height holds still; step across it and the magnified inset squares the corner, showing the needle and contour meeting at 90°.",
        claim: "Because height does not change along a level contour, the gradient ∇f always crosses every contour at a right angle.",
      },
      {
        title: "Slope in any direction",
        prompt: "Swing the sighting arm until the climb is as large as it can be, then as negative as it can be.",
        observe: "The climb ∇f · u peaks at |∇f| when the arm lines up with the needle, reads 0 along the contour, and is most negative straight down the fall line — read directly off the ledger's signed staff.",
        claim: "The directional derivative D_u f = ∇f · u reaches +|∇f| uphill, 0 along the contour, and −|∇f| straight downhill.",
      },
      {
        title: "Follow it",
        prompt: "Walk the pin by following the needle to the summit, then reverse it toward the pit.",
        observe: "Following ∇f climbs straight to the summit at height 4, while reversing along −∇f sinks into the pit at −4. Every contour crossed along the way meets the needle at a right angle.",
        claim: "Following +∇f climbs to a local maximum and following −∇f descends to a local minimum, crossing contours orthogonally.",
      },
    ],
    codex: [
      "The survey map on the left depicts a smooth hill country using level contours and slope strokes pointing downhill, heavier where the ground is steep. A draggable brass compass pin carries an uphill needle (∇f) and a swingable sighting arm (u). Underneath, two slice strips show the east–west and north–south cross-sections through the pin; on the right, the climb ledger weighs |∇f| and ∇f · u above a 4× magnified right-angle inset.",
      "Every partial derivative is a 1D slice slope with the other coordinate held constant. Combining them into ∇f = (∂f/∂x, ∂f/∂y) determines the slope in any unit direction u via the dot product ∇f · u = |∇f| cos θ, which is maximal when u aligns with ∇f and zero when u runs tangent to a level contour.",
      "Exact. Both f(x, y) and its gradient ∇f are evaluated analytically from closed-form expressions; level contours are extracted by marching squares on a 200 × 132 grid.",
    ],
    assumptions: [
      "The hill country is a smooth closed-form surface with exact gradients; the contour lines are cut by marching squares on a 200 × 132 grid.",
      "The compass needle is drawn at a fixed scale and capped in length so it stays inside its rose; the face and ledger always show the true steepness.",
      "Hachure strokes align with −∇f and grow heavier with |∇f|; ground gentler than 0.5 steepness is left open so the summit, pit, and saddles stand clear.",
    ],
    references: [
      { label: "Strang, Calculus, ch. 13: partial derivatives", href: "https://ocw.mit.edu/courses/res-18-001-calculus-fall-2023/" },
      { label: "Deisenroth, Faisal & Ong, Mathematics for Machine Learning, ch. 5", href: "https://mml-book.github.io/" },
    ],
  },
  {
    slug: "chain-rule-computational-graphs",
    track: "calculus",
    order: 3,
    title: "Chain rule and computational graphs",
    question: "How does a change at the input ripple to the output?",
    summary:
      "Break a function into small operations on a graph. Forward, compute the values; backward, multiply local derivatives along every path. That is the chain rule, and it is all backpropagation does.",
    interaction: "Step the forward values, then the backward derivatives, through one neuron's squared error, and check them against finite differences.",
    technique: "webgl",
    prerequisites: ["derivatives"],
    status: "live",
    phase: 3,
    inAI:
      "Autodiff in PyTorch and JAX builds exactly this graph. Reverse mode computes the gradient of one loss with respect to billions of weights at the cost of a few forward passes.",
    minutes: 8,
    tags: ["chain rule", "computational graph", "autodiff", "reverse mode"],
    maths: [
      { label: "The graph", tex: tex`u = wx,\quad z = u + b,\quad p = \sigma(z),\quad e = p - y,\quad L = e^2` },
      { label: "Chain rule", tex: tex`\frac{\partial L}{\partial w} = \frac{\partial L}{\partial e}\,\frac{\partial e}{\partial p}\,\frac{\partial p}{\partial z}\,\frac{\partial z}{\partial u}\,\frac{\partial u}{\partial w} = 2e \cdot 1 \cdot \sigma'(z) \cdot 1 \cdot x` },
      { label: "Check by finite differences", tex: tex`\frac{\partial L}{\partial w} \approx \frac{L(w + h) - L(w - h)}{2h}` },
    ],
    steps: [
      {
        title: "The forward pass",
        prompt: "Press Next to compute the graph one node at a time.",
        observe: "Each operation needs only its inputs. Values flow left to right until the loss L appears at the end.",
      },
      {
        title: "Seed the backward pass",
        prompt: "Look at the output node.",
        observe: "Backward starts with ∂L/∂L = 1: nudging L by a little changes L by exactly that much.",
      },
      {
        title: "Local slopes multiply",
        prompt: "Press Next a few more times and read the labels on the lit edges.",
        observe: "Each node passes its gradient back multiplied by a local slope: 2e for the square, 1 for a sum, the activation's derivative for tanh.",
      },
      {
        title: "Every input gets its gradient",
        prompt: "Run all, then compare ∂L/∂w with the finite-difference check and the nudge readouts.",
        observe: "One backward pass gives every input's gradient, and they agree with brute-force nudging. The prediction ΔL ≈ ∂L/∂w · Δw holds for small nudges.",
      },
      {
        title: "A dead ReLU",
        prompt: "With ReLU and a negative z, read the gradients upstream of the activation.",
        observe: "ReLU's local slope is 0 for z < 0, so w, x and b all get zero gradient: this neuron cannot learn from this example.",
      },
    ],
    assumptions: [
      "One input, one weight, one bias and a squared-error loss; real networks have the same structure with vectors and many more nodes.",
      "The finite-difference check uses a central difference with h = 0.00001.",
    ],
    references: [
      { label: "Baydin et al., Automatic Differentiation in Machine Learning: a Survey (2018)", href: "https://arxiv.org/abs/1502.05767" },
      { label: "Karpathy, micrograd", href: "https://github.com/karpathy/micrograd" },
      { label: "Olah, Calculus on Computational Graphs: Backpropagation", href: "https://colah.github.io/posts/2015-08-Backprop/" },
    ],
  },
  {
    slug: "jacobians",
    track: "calculus",
    order: 4,
    title: "Jacobians",
    question: "What does a nonlinear map look like up close?",
    summary:
      "Zoom in far enough on a smooth map and it looks linear. The Jacobian is that local matrix: it sends a tiny square to a tiny parallelogram, and its determinant is the local area scale.",
    interaction: "Warp the plane with a nonlinear map and zoom on a point to see the tiny square become the Jacobian's parallelogram.",
    technique: "webgl",
    prerequisites: ["gradients", "matrices-as-transformations"],
    status: "live",
    phase: 3,
    inAI:
      "Backpropagation multiplies Jacobians layer by layer; normalising flows track log-determinants of Jacobians; vanishing gradients are products of small Jacobians, like a saturated tanh layer.",
    minutes: 8,
    tags: ["jacobian", "linearisation", "determinant", "change of variables"],
    maths: [
      { label: "Jacobian", tex: tex`J = \begin{pmatrix} \partial F_1/\partial x & \partial F_1/\partial y \\ \partial F_2/\partial x & \partial F_2/\partial y \end{pmatrix}` },
      { label: "Local linearisation", tex: tex`F(\mathbf p + \boldsymbol\delta) \approx F(\mathbf p) + J(\mathbf p)\,\boldsymbol\delta` },
      { label: "Area scale", tex: tex`\text{area}(F(\square)) \approx \lvert \det J \rvert \cdot \text{area}(\square)` },
      { label: "A tanh layer", tex: tex`F = \tanh(W\mathbf x + \mathbf b) \;\Rightarrow\; J = \operatorname{diag}(1 - F^2)\,W` },
    ],
    steps: [
      {
        title: "A warped plane",
        prompt: "Look at what the squaring map does to the grid, then drag the small square.",
        observe: "Straight grid lines come out curved, and the square's image (amber) is stretched and bent differently depending on where it sits.",
      },
      {
        title: "Zoom in",
        prompt: "Shrink the square with the slider and watch the zoom panel.",
        observe: "Magnified, the curved image straightens into a parallelogram: the dashed outline the Jacobian predicts. The gap shrinks with ε.",
      },
      {
        title: "J is the local matrix",
        prompt: "Read the blue arrows in the zoom and the matrix J.",
        observe: "The arrows are J's columns, where the square's edges go. Locally, F acts exactly like the matrix from the linear-algebra lessons.",
      },
      {
        title: "det J is the area scale",
        prompt: "Switch to the swirl and move the square around.",
        observe: "The swirl twists the plane but the area ratio stays at 1: det J = 1 everywhere. Compare the squaring map, where det J = x² + y².",
      },
      {
        title: "A saturated layer",
        prompt: "Switch to the tanh layer and drag the square towards a corner.",
        observe: "Where tanh saturates, the whole neighbourhood is squashed to almost a point and det J falls towards 0. Gradients flowing back through this layer vanish.",
      },
    ],
    assumptions: [
      "Jacobians are exact closed forms, checked against finite differences in the tests.",
      "The area ratio is measured from the image of the square's boundary (24 points per side), so it is approximate for large squares.",
      "The tanh layer has fixed weights W = [[1.3, 0.7], [−0.5, 1.2]] and bias (0.15, −0.1).",
    ],
    references: [
      { label: "Deisenroth, Faisal & Ong, Mathematics for Machine Learning, §5.3", href: "https://mml-book.github.io/" },
      { label: "Rezende & Mohamed, Variational Inference with Normalizing Flows (2015)", href: "https://arxiv.org/abs/1505.05770" },
    ],
  },
  {
    slug: "taylor-and-curvature",
    track: "calculus",
    order: 5,
    title: "Taylor series and curvature",
    question: "Why can a step that is too big make things worse?",
    summary:
      "Near a point, a function is approximately a constant, plus a slope, plus a curvature term. The curvature, captured by the Hessian, decides how far a gradient step can go before it overshoots.",
    interaction: "Fit 0th, 1st and 2nd order approximations around a draggable point; watch a step diverge once η passes 2/λ.",
    technique: "webgl",
    prerequisites: ["gradients", "eigenvectors"],
    status: "live",
    phase: 3,
    inAI:
      "Learning-rate warm-up and schedules exist because of curvature. Second-order and quasi-Newton optimisers, and sharpness-aware minimisation, use the Hessian's shape.",
    minutes: 8,
    tags: ["taylor series", "hessian", "curvature", "learning rate", "stability"],
    maths: [
      { label: "Second-order Taylor", tex: tex`f(x) \approx f(a) + f'(a)(x-a) + \tfrac12 f''(a)(x-a)^2` },
      { label: "In many dimensions", tex: tex`f(\mathbf x) \approx f(\mathbf a) + \nabla f^\top \boldsymbol\delta + \tfrac12 \boldsymbol\delta^\top H \boldsymbol\delta` },
      { label: "A step on a quadratic", tex: tex`x_{k+1} = x_k - \eta\lambda x_k = (1 - \eta\lambda)\,x_k` },
      { label: "Stability", tex: tex`\lvert 1 - \eta\lambda_{\max} \rvert < 1 \iff \eta < 2/\lambda_{\max}` },
    ],
    steps: [
      {
        title: "Value and slope",
        prompt: "Drag the point along the curve with orders 0 and 1 shown.",
        observe: "Order 0 is a flat line at f(a); order 1 is the tangent. Both are good only very close to a.",
      },
      {
        title: "Add the curvature",
        prompt: "Switch the highest order to 2.",
        observe: "The parabola bends with the curve and hugs it over a wider range. Its bend is f″(a), plotted below: positive in valleys, negative on hills.",
      },
      {
        title: "A step trusts the model",
        prompt: "Take steps on the quadratic and add one at a time.",
        observe: "Each step multiplies the distance to the minimum by 1 − ηλ, so with a small η the loss falls steadily.",
      },
      {
        title: "Too big a step",
        prompt: "Raise η past 2/λ.",
        observe: "Just below 2/λ the iterates bounce from side to side but settle; beyond it every bounce is larger and the loss bars climb. Curvature sets the speed limit.",
      },
      {
        title: "Curvature changes",
        prompt: "Try the bumpy function with different starting points.",
        observe: "The same η is safe in a gentle valley and too large on a steep wall, because f″ changes from place to place. That is why schedules and adaptive methods help.",
      },
    ],
    assumptions: [
      "Steps are full-batch gradient descent on a one-dimensional function; in many dimensions the largest Hessian eigenvalue plays the role of λ.",
      "The largest safe η readout uses the curvature at the current point, which is exact only for a quadratic.",
    ],
    references: [
      { label: "Goodfellow, Bengio & Courville, Deep Learning, §4.3", href: "https://www.deeplearningbook.org/contents/numerical.html" },
      { label: "Cohen et al., Gradient Descent on Neural Networks Typically Occurs at the Edge of Stability (2021)", href: "https://arxiv.org/abs/2103.00065" },
    ],
  },
  {
    slug: "gradient-descent-optimisers",
    track: "calculus",
    order: 6,
    title: "Gradient descent: momentum and Adam",
    question: "How do you get to the bottom of a landscape you cannot see?",
    summary:
      "Gradient descent takes small steps downhill. Momentum remembers past directions to roll through ravines; RMSProp and Adam rescale each coordinate by its recent gradient size.",
    interaction: "Race SGD, momentum, RMSProp and Adam on a ravine, Rosenbrock's valley and a saddle.",
    technique: "webgl",
    prerequisites: ["gradients", "taylor-and-curvature"],
    status: "live",
    phase: 3,
    inAI:
      "Adam and its variants train almost every modern network. Mini-batch noise, warm-up and decay schedules shape what the optimiser finds.",
    minutes: 9,
    tags: ["gradient descent", "momentum", "adam", "rmsprop", "optimiser"],
    featured: true,
    maths: [
      { label: "Gradient descent", tex: tex`\theta \leftarrow \theta - \eta\,\nabla L(\theta)` },
      { label: "Momentum", tex: tex`\mathbf v \leftarrow \beta \mathbf v + \nabla L,\qquad \theta \leftarrow \theta - \eta\,\mathbf v` },
      { label: "RMSProp", tex: tex`\mathbf s \leftarrow \rho \mathbf s + (1-\rho)\,\nabla L^{\odot 2},\qquad \theta \leftarrow \theta - \eta\,\nabla L \oslash \sqrt{\mathbf s}` },
      { label: "Adam", tex: tex`\hat{\mathbf m} = \frac{\mathbf m}{1-\beta_1^t},\quad \hat{\mathbf v} = \frac{\mathbf v}{1-\beta_2^t},\quad \theta \leftarrow \theta - \eta\,\hat{\mathbf m} \oslash \big(\sqrt{\hat{\mathbf v}} + \epsilon\big)` },
    ],
    steps: [
      {
        title: "Plain descent in a ravine",
        prompt: "Press Race and watch gradient descent alone.",
        observe: "The valley is twelve times steeper across than along. The path zig-zags across the steep walls and creeps along the floor.",
      },
      {
        title: "Add momentum",
        prompt: "Race again with momentum switched on.",
        observe: "Momentum averages recent gradients: the side-to-side parts cancel and the along-the-valley parts add up, so it rolls down the floor faster.",
      },
      {
        title: "Adaptive steps",
        prompt: "Show RMSProp and Adam too.",
        observe: "They divide each coordinate's step by its typical gradient size, so steep and shallow directions move at similar speeds. The paths head almost straight for the minimum.",
      },
      {
        title: "Rosenbrock's banana",
        prompt: "Switch to Rosenbrock and race all four.",
        observe: "The curved valley is easy to fall into and slow to follow. Plain descent stalls, momentum overshoots the bends, Adam keeps a steady pace.",
      },
      {
        title: "Saddles and noise",
        prompt: "On the saddle, race with noisy gradients, then switch the noise off.",
        observe: "Starting on the ridge, exact gradients barely push sideways and the optimisers linger. Minibatch-style noise knocks them off the saddle sooner.",
      },
    ],
    assumptions: [
      "Each optimiser takes up to 400 steps with β = 0.9, ρ = 0.9 and Adam's β₂ = 0.999.",
      "Descent and momentum share one learning rate and the adaptive methods share another, because their steps are on different scales.",
      "Noise is Gaussian, added to each gradient component with a fixed seed, so every optimiser sees the same noise sequence.",
      "The Rosenbrock function is divided by 10 to keep the colours readable.",
    ],
    references: [
      { label: "Kingma & Ba, Adam: A Method for Stochastic Optimization (2015)", href: "https://arxiv.org/abs/1412.6980" },
      { label: "Goh, Why Momentum Really Works (Distill, 2017)", href: "https://distill.pub/2017/momentum/" },
      { label: "Ruder, An overview of gradient descent optimization algorithms (2016)", href: "https://arxiv.org/abs/1609.04747" },
    ],
  },
];
