# Verification: Distributions and sampling (the heights line)

Page: `/atlas/probability/distributions-and-sampling`. Code: `src/viz/probability/distributions-and-sampling/` (`model.ts`, `HeightsFigure.tsx`, `Explorer.tsx`). Copy: `src/content/curriculum/lessons/probability.ts`.

**Result: every number the page shows or the lesson states is derived below and checked by tests.**

- `verification.test.ts` (12 tests) re-derives each value independently. It uses its own erf (power series), its own bisection and its own 1,000-person line, never `model.ts`. Then it checks `model.ts`, the readings and the lesson copy against those values.
- `model.test.ts` (9 tests) and `Explorer.test.tsx` (6 tests) pin the same values from the code side.

```powershell
npx vitest run src/viz/probability/distributions-and-sampling
```

## 1. The theorem the page rests on

Let $F$ be a CDF and $F^{-1}(u)=\inf\{x : F(x)\ge u\}$ for $0<u<1$.

**Lemma.** $F^{-1}(u)\le x \iff u\le F(x)$.

*Proof.* (⇐) If $u\le F(x)$, then $x$ is in $\{t : F(t)\ge u\}$, so the infimum is at most $x$. (⇒) $F$ is non-decreasing and right-continuous, so $\{t : F(t)\ge u\}$ is the closed half-line $[F^{-1}(u),\infty)$. If $F^{-1}(u)\le x$, then $x$ lies in it, so $F(x)\ge u$. ∎

**Inverse-transform sampling.** If $U\sim\text{Uniform}(0,1)$ and $X=F^{-1}(U)$, then $P(X\le x)=P(U\le F(x))=F(x)$. ∎

On the page, $U$ is a random place in the line and $F^{-1}$ is the line itself: person $i$ (0-based) stands at place $(i+\tfrac12)/1000$ and has height $F^{-1}\big((i+\tfrac12)/1000\big)$. A pick at place $u$ is person $\lfloor 1000u\rfloor$. So the page samples the 1,000-person line exactly, and that line approximates $F$.

## 2. The data

Source: CDC NCHS, *Anthropometric Reference Data for Children and Adults: United States, August 2021–August 2023*. NCHS Vital and Health Statistics, Series 3, No. 50, June 2025. Table 7: standing height in cm, adults 20 and older. https://www.cdc.gov/nchs/data/series/sr_03/sr03-050.pdf

| | n | Mean | 5th | 10th | 15th | 25th | 50th | 75th | 85th | 90th | 95th |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Men | 2,690 | 175.1 | 162.2 | 165.2 | 167.5 | 170.0 | 175.2 | 180.1 | 183.0 | 184.8 | 187.2 |
| Women | 3,307 | 161.2 | 149.6 | 152.0 | 153.9 | 156.4 | 161.2 | 166.1 | 168.6 | 170.4 | 172.5 |

**The fit.** Each sex is modelled as $\mathcal N(\mu,\sigma^2)$, with $\mu$ the published mean. With $\mu$ fixed, the least-squares $\sigma$ through the nine published percentiles $q_i$ at standard-normal scores $z_i$ minimises $\sum_i(q_i-\mu-\sigma z_i)^2$. Setting the derivative to zero gives

$$\sigma=\frac{\sum_i z_i(q_i-\mu)}{\sum_i z_i^2}.$$

This gives 7.0636 for women and 7.5818 for men, rounded to **7.1** and **7.6**. With the rounded values, the largest gap between the model and the table is **0.401 cm**, at the men's 95th percentile ($175.1+7.6\times1.64485=187.601$ vs 187.2). Every other gap is smaller. The lesson says "within 0.41 cm".

**Everyone** means equal numbers of women and men: $p(x)=\tfrac12\mathcal N(x;161.2,7.1^2)+\tfrac12\mathcal N(x;175.1,7.6^2)$. Real populations are not exactly half and half; equal numbers is a stated simplification.

## 3. Every number the page states

Quantiles are found by bisection on $F$. The shortest and tallest people are at places 0.0005 and 0.9995.

| Group | Shortest | Q1 | Median | Q3 | Tallest | Quarter widths (cm) |
|---|---|---|---|---|---|---|
| Women | 137.84 | 156.41 | 161.20 | 165.99 | 184.56 | 18.57, 4.79, 4.79, 18.57 |
| Men | 150.09 | 169.97 | 175.10 | 180.23 | 200.11 | 19.88, 5.13, 5.13, 19.88 |
| Everyone | 139.26 | 160.68 | 167.91 | 175.52 | 198.59 | 21.43, 7.23, 7.60, 23.07 |

- **Default reading, "Place 61.0% → person 611 of 1,000, 171.1 cm".** $\lfloor 1000\times0.61\rfloor=610$, which is person 611 counting from 1. Their height is $F^{-1}(0.6105)=171.14$.
- **Step 4, "the middle quarters span 7.2 and 7.6 cm; the outer quarters span 21.4 and 23.1 cm".** These are the "everyone" row above, rounded. Each quarter holds 250 people. Average crowding is people ÷ width: the middle quarters have 35 and 33 people per cm, the outer ones 12 and 11.
- **Step 5, "women's outline is narrower and taller than everyone's".** Women's middle half spans 9.58 cm against 14.83 cm for everyone. Their peak density is 0.05619 per cm against 0.03521.
- **Step 6, "Person 501 of 1,000 is about 167.9 cm".** $\lfloor1000\times0.5\rfloor=500$, which is person 501. Their height is $F^{-1}(0.5005)=167.93$.
- **One hump, not two.** For an equal mix of two normals with equal spread $\sigma$, the mixture has two modes exactly when $|\mu_1-\mu_2|>2\sigma$. Here $175.1-161.2=13.9$ and $2\times7.1=14.2$ (or 15.2 with 7.6), so the condition fails. A numeric scan at 0.005 cm steps finds a single mode at **165.33 cm**, density 0.03521. The spreads are slightly unequal, so the equal-spread rule is a guide; the scan is the proof.
- **Peak densities.** Women: $1/(7.1\sqrt{2\pi})=0.05619$. Men: $1/(7.6\sqrt{2\pi})=0.05249$.

## 4. The pile

Bars are 2 cm bins drawn as density: height = count ÷ picks ÷ 2. The right edge of the pile is fixed at 0.14 per cm for every group. A bar above that is clipped and marked with a caret, so the scale never moves.

**How noisy a bar is.** The tallest "everyone" bin holds 70 of the 1,000 people ($p_k=0.07$, density 0.035). With $n$ picks its standard error is $\sqrt{p_k(1-p_k)/n}\,/\,2$:

| Picks | Standard error | Relative to its height |
|---|---|---|
| 10 | 0.0403 | 115% |
| 500 | 0.0057 | 16% |
| 2,000 | 0.0029 | 8% |

This is the claim in step 3: the wobble shrinks like $1/\sqrt n$. With 10 picks a bar is mostly noise; with 2,000 it is close to the outline.

**The page's own seed (17, 2,000 picks), χ² goodness of fit against the 1,000-person line.** Bins are pooled from the short end upward until each cell expects at least 5; any remainder at the tall end joins the last cell. Critical values at α = 0.01 use the Wilson–Hilferty approximation (exact values in brackets).

| Group | χ² | df | Critical value |
|---|---|---|---|
| Women | 26.00 | 20 | ≈ 37.59 (37.57) |
| Men | 27.68 | 22 | ≈ 40.31 (40.29) |
| Everyone | 33.71 | 26 | ≈ 45.66 (45.64) |

The seeded picks behave like honest random picks from the line.

## 5. Independence of the check

`model.ts` uses the kit's `normalCdf`, whose erf is the Abramowitz & Stegun 7.1.26 approximation (error ≤ 1.5×10⁻⁷), and 60 bisection steps. The verification test uses a Maclaurin-series erf (machine precision, saturating at |x| ≥ 6) and 200 bisection steps. The two agree on all 3,000 people and all nine quartiles to better than 0.001 cm.

## History

- 2026-12-16: the page was rebuilt. It used to show an abstract CDF and density for triangular, uniform and two-interval laws. Those numbers were all verified correct, but the owner found the page unintuitive: sampling was never shown happening, two mappings competed, an axis was unlabelled, and the density scale changed with every click. See git history for the earlier version of this document.
- During planning, the claim that "everyone" was "slightly two-humped" was found false (section 3) and corrected. The claimed model-to-table gap was corrected from "within 0.4 cm" to "within 0.41 cm" (section 2).
- In the final review, the CDC table number was corrected from 8 (inches) to 7 (centimetres), the χ² limits were marked as approximations, and the summary's claim that this is *the* way computers sample was softened to *one standard way*.
