# Verification: Distributions and sampling

Page: `/atlas/probability/distributions-and-sampling` (renders `src/viz/probability/distributions-and-sampling/Explorer.tsx`, model in `experiment.ts`, copy in `src/content/curriculum/lessons/probability.ts`).

**Result: every number on the page and in the lesson copy is correct.** The proofs are below. The test `verification.test.ts` beside the Explorer re-checks each value against closed forms typed in by hand (11 tests, all passing). A separate Node script reimplements the sampler without the repo's code and reproduces the histogram figures in section 5.

```powershell
npx vitest run src/viz/probability/distributions-and-sampling
```

## 1. The theorem the page rests on

Let $F$ be a CDF and $F^{-1}(u)=\inf\{x : F(x)\ge u\}$ for $0<u<1$.

**Lemma.** $F^{-1}(u)\le x \iff u\le F(x)$.

*Proof.* (⇐) If $u\le F(x)$ then $x$ is in the set $\{t : F(t)\ge u\}$, so the infimum is at most $x$. (⇒) $F$ is non-decreasing and right-continuous, so the set $\{t : F(t)\ge u\}$ is a closed half-line $[F^{-1}(u),\infty)$. If $F^{-1}(u)\le x$ then $x$ is in it, so $F(x)\ge u$. ∎

**Inverse-transform sampling.** If $U\sim\text{Uniform}(0,1)$ and $X=F^{-1}(U)$, then
$P(X\le x)=P(U\le F(x))=F(x)$. So $X$ has CDF $F$. ∎

**Corollary (the "band").** For $0\le a<b\le 1$: $P\big(F^{-1}(a)<X\le F^{-1}(b)\big)=b-a$. A band of $u$ width $b-a$ always carries probability $b-a$, whatever $x$ width it maps to.

## 2. Triangular law: $p(x)=2x$ on $[0,1]$

- Valid density: $\int_0^1 2x\,dx = 1$.
- CDF: $F(x)=\int_0^x 2t\,dt = x^2$.
- Inverse: $u=x^2,\ x\ge 0 \Rightarrow F^{-1}(u)=\sqrt u$.

| Claim on the page | Derivation | Value | Shown |
| --- | --- | --- | --- |
| Step 2: $u=0.25$ lands at $x=0.5$ | $\sqrt{0.25}$ | 0.5 exactly | 0.5 ✓ |
| Default reading: $u=0.75 \to x=0.866$ | $\sqrt{0.75}=\sqrt3/2$ | 0.866025… | 0.866 ✓ |
| Step 3: lower quarter is 0.5 wide | $[F^{-1}(0),F^{-1}(0.25)]=[0,0.5]$ | 0.5 | 0.5 ✓ |
| Step 3: upper quarter is ≈ 0.134 wide | $1-\sqrt3/2=(2-\sqrt3)/2$ | 0.133975… | 0.134 ✓ |
| Both quarters carry mass ¼ | $0.5^2-0=0.25$; $1-(\sqrt3/2)^2=1-\tfrac34=0.25$ | 0.25 | 0.25 ✓ |

Why the widths differ: average density = mass ÷ width. Lower quarter: $0.25/0.5=0.5$. Upper quarter: $0.25/0.134=1.87$. The width ratio is $0.5/0.134=2+\sqrt3\approx3.73$.

## 3. Uniform law: $p(x)=1$ on $[0,1]$

$F(x)=x$, $F^{-1}(u)=u$. A band $[a,b]$ maps to $[a,b]$, so x width equals probability width (step 6 ✓), and the density is 1 (✓).

## 4. Two-interval law: $p(x)=\tfrac12$ on $[0,1]\cup[2,3]$

CDF, piece by piece:

$$F(x)=\begin{cases}x/2 & 0\le x\le1\\ 1/2 & 1\le x\le2\\ 1/2+(x-2)/2 & 2\le x\le3\end{cases}$$

Generalised inverse: for $u\le\tfrac12$, solve $x/2=u$: $x=2u$. For $u>\tfrac12$, solve $\tfrac12+(x-2)/2=u$: $x=1+2u$.

| Claim | Derivation | Value | Shown |
| --- | --- | --- | --- |
| Step 4: $u=0.5$ lands at 1 | $\inf\{x : F(x)\ge 0.5\}$; $F(1)=0.5$, $F(x)<0.5$ for $x<1$ | 1 | 1 ✓ |
| Step 4: $u=0.501$ lands just above 2 | $1+2(0.501)$ | 2.002 | 2.002 ✓ |
| The flat stretch carries no probability | $F(2)-F(1)=\tfrac12-\tfrac12$ | 0 | 0 ✓ |
| A band across the gap keeps its mass: $u\in[0.4,0.65]$ | $x\in[0.8,\ 2.3]$; mass $=\tfrac{1-0.8}{2}+\tfrac{2.3-2}{2}=0.1+0.15$ | 0.25 | 0.25 ✓ |

The jump of 1 in $x$ for a change of 0.001 in $u$ is exactly the length of the empty interval $(1,2)$. The test also checks the inverse against a brute-force scan of $F$ on a $10^{-6}$ grid.

## 5. The sample histogram

Bins are $1/12$ wide. The page draws bar height $h_k=\dfrac{c_k}{N\,w}$ (count ÷ total ÷ width).

- **Area is one.** $\sum_k h_k w=\sum_k c_k/N=1$.
- **It estimates density.** $E[c_k]/N=P(X\in\text{bin}_k)=F(b_k)-F(a_k)$, so $E[h_k]=\frac{F(b_k)-F(a_k)}{w}$, the average of $p$ over the bin. For the triangle this is $\frac{b^2-a^2}{b-a}=a+b=2\cdot\text{midpoint}$. That is exactly $p$ at the bin's centre.
- **How noisy it is.** $c_k\sim\text{Binomial}(N,p_k)$, so the standard error of a bar is $\sqrt{p_k(1-p_k)/N}\,/\,w$. For the tallest triangular bin, $p_k=1-(11/12)^2=0.160$ and the expected height is 1.917:

| Draws $N$ | Standard error of that bar | Relative |
| --- | --- | --- |
| 32 (first click) | 0.777 | 41% |
| 512 (maximum) | 0.194 | 10% |

**Large-sample check.** With 400,000 draws, every bin of every law is within 4.5 standard errors of its exact height. Bins inside the gap receive exactly 0 draws.

**The page's own seed (17, 512 draws), χ² goodness of fit:**

| Law | χ² | df | 1% critical value | Worst bin, standard errors |
| --- | --- | --- | --- | --- |
| Triangular | 7.19 | 11 | 24.72 | 1.78 |
| Uniform | 9.16 | 11 | 24.72 | 1.23 |
| Two intervals | 20.87 | 23 | 41.64 | 1.92 |

The seeded samples are consistent with the stated laws. Nothing is cherry-picked or off.

## 6. Correct but hard to read: diagnosis

The numbers are right, but the picture does not make them easy to see. These problems were observed on the live page at desktop width:

1. **Sampling is never shown as sampling.** The idea "pick a random height on the CDF and drop down" appears only as one hand-moved thread. "Draw 32 seeded samples" adds bars with no visible link to the thread. You never see a draw become a landing.
2. **Two mappings compete on one chart.** The band (orange) and the thread (red) both run from the $u$ axis through the CDF to $x$, controlled by separate sliders. It is unclear which one the question is about.
3. **The $u$ axis is unlabelled.** The CDF's vertical axis shows only 0 and 1. The band's $u$ range, which is the whole point, has no scale beside it.
4. **The density panel has no scale, and it changes.** The y scale is the largest of the curve peak and the tallest bar. It jumps from click to click, so the curve shrinks and grows. At 32 draws one bar is about twice the curve's height (standard error 41%, section 5). That reads as "the model is wrong", not "small samples are noisy".
5. **The vocabulary is abstract.** "Band mass", "percentile thread" and "lower u" assume the idea the page is meant to teach. The question at the top ("What x interval receives the same quarter of uniform draws?") is the hardest sentence on the page.
6. **The key insight is implicit.** "Steep CDF = dense = narrow footprint" is never shown side by side. You have to infer it from two dashed lines.

## 7. Housekeeping found during the audit

- `Scene.tsx` and its `draw-*.ts`, `model.ts` and `checks.ts` (the older hopper and ramp-board plate) are not imported anywhere. `src/viz/registry.tsx` loads `Explorer.tsx`. They are reachable only from their own tests.
