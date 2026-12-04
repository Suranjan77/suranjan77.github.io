"use client";

import { useEffect, useRef, useState } from "react";
import { useLesson } from "@/features/lesson/context";
import { ActionButton, ControlGroup, Readout, ReadoutGrid, Segmented, Slider, Toggle } from "@/viz/kit/controls";
import { useElementWidth, useThrottledValue } from "@/viz/kit/hooks";
import { createRng, type Rng } from "@/viz/kit/math/rng";
import { formatNumber, linearScale } from "@/viz/kit/scale";
import { SceneLayout } from "@/viz/kit/SceneLayout";
import { boolParam, enumParam, numberParam, useUrlState } from "@/viz/kit/useUrlState";
import { betaInterval, betaMean, betaPdf, expectedCounts, posteriorPositive, updateBeta } from "./model";

type Mode = "test" | "coin";
const pct = (v: number, digits = 1) => `${formatNumber(v * 100, digits)}%`;

export default function BayesScene() {
  const { step } = useLesson();
  const [state, set, reset] = useUrlState({
    mode: enumParam<Mode>("test", ["test", "coin"]),
    prev: numberParam(0.01, 0.001, 0.5, 3),
    sens: numberParam(0.9, 0.5, 1, 3),
    spec: numberParam(0.91, 0.5, 1, 3),
    positives: boolParam(false),
    bias: numberParam(0.68, 0.01, 0.99, 2),
    prior: enumParam<PriorId>("flat", priorIds),
  });

  useEffect(() => {
    set("mode", step === 3 ? "coin" : "test");
    if (step >= 1 && step < 3 && !state.positives) set("positives", true);
    if (step === 0 && state.positives) set("positives", false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const switcher = (
    <Segmented
      label="Show"
      value={state.mode}
      options={[
        { value: "test", label: "Medical test" },
        { value: "coin", label: "Coin flips" },
      ]}
      onChange={(value) => set("mode", value)}
    />
  );

  return state.mode === "test" ? (
    <TestView
      prevalence={state.prev}
      sensitivity={state.sens}
      specificity={state.spec}
      positives={state.positives}
      set={set as (key: string, value: unknown) => void}
      reset={reset}
      switcher={switcher}
    />
  ) : (
    <CoinView bias={state.bias} prior={state.prior} set={set as (key: string, value: unknown) => void} reset={reset} switcher={switcher} />
  );
}

/* ------------------------------------------------------------------ */

const COLS = 40;
const ROWS = 25;
const CELL = 14;
const GAP = 3;
const GRID_W = COLS * (CELL + GAP) - GAP;
const GRID_H = ROWS * (CELL + GAP) - GAP;

function TestView({
  prevalence,
  sensitivity,
  specificity,
  positives,
  set,
  reset,
  switcher,
}: {
  prevalence: number;
  sensitivity: number;
  specificity: number;
  positives: boolean;
  set(key: string, value: unknown): void;
  reset(): void;
  switcher: React.ReactNode;
}) {
  const setup = { prevalence, sensitivity, specificity };
  const c = expectedCounts(setup, ROWS * COLS);
  const post = posteriorPositive(setup);
  const testedPositive = c.truePositive + c.falsePositive;

  // Groups fill the grid in order: sick and caught, sick and missed, healthy but flagged, healthy and cleared.
  const groups = [
    { n: c.truePositive, fill: "var(--accent)", stroke: "none", positive: true },
    { n: c.falseNegative, fill: "transparent", stroke: "var(--accent)", positive: false },
    { n: c.falsePositive, fill: "var(--counter)", stroke: "none", positive: true },
    { n: c.trueNegative, fill: "var(--color-ink-faint)", stroke: "none", positive: false },
  ];
  const cells: React.ReactNode[] = [];
  let k = 0;
  groups.forEach((g, gi) => {
    for (let i = 0; i < g.n; i++, k++) {
      const col = k % COLS;
      const row = Math.floor(k / COLS);
      const dim = positives && !g.positive;
      cells.push(
        <rect
          key={k}
          x={col * (CELL + GAP) + (g.stroke !== "none" ? 1 : 0)}
          y={row * (CELL + GAP) + (g.stroke !== "none" ? 1 : 0)}
          width={g.stroke !== "none" ? CELL - 2 : CELL}
          height={g.stroke !== "none" ? CELL - 2 : CELL}
          rx={3}
          fill={g.fill}
          stroke={g.stroke}
          strokeWidth={g.stroke !== "none" ? 1.5 : 0}
          opacity={dim ? 0.12 : gi === 3 ? 0.35 : 1}
        />,
      );
    }
  });

  const description = useThrottledValue(
    `Of 1,000 people, ${c.truePositive + c.falseNegative} have the condition. The test flags ${testedPositive}: ${c.truePositive} true positives and ${c.falsePositive} false positives. So a positive result means a ${pct(post)} chance of having the condition.`,
  );

  return (
    <SceneLayout
      label="A thousand people sorted by condition and test result"
      description={description}
      stage={
        <svg viewBox={`-16 -16 ${GRID_W + 32} ${GRID_H + 32}`} className="block h-auto w-full" role="img" aria-label="Grid of 1,000 people">
          {cells}
        </svg>
      }
      readouts={
        <>
          <div className="rounded-[4px] bg-raised/60 px-3 py-3">
            <p className="font-mono text-xs text-ink-faint">P(condition | positive)</p>
            <p className="mt-1 font-mono text-sm text-ink-muted">
              <span className="text-accent">{c.truePositive}</span> / (<span className="text-accent">{c.truePositive}</span> +{" "}
              <span className="text-counter">{c.falsePositive}</span>) ={" "}
              <span className="text-lg text-ink">{pct(post)}</span>
            </p>
          </div>
          <ul className="grid gap-1.5 text-sm text-ink-muted">
            <Legend swatch="bg-accent" label="has it, tests positive" n={c.truePositive} />
            <Legend swatch="border-2 border-accent" label="has it, tests negative" n={c.falseNegative} />
            <Legend swatch="bg-counter" label="doesn't, tests positive" n={c.falsePositive} />
            <Legend swatch="bg-ink-faint/40" label="doesn't, tests negative" n={c.trueNegative} />
          </ul>
        </>
      }
      controls={
        <>
          {switcher}
          <ControlGroup title="The situation">
            <Slider label="Prevalence (prior)" value={prevalence} min={0.001} max={0.5} step={0.001} format={(v) => pct(v)} onChange={(v) => set("prev", v)} />
            <Slider label="Sensitivity P(+ | has it)" value={sensitivity} min={0.5} max={1} step={0.005} format={(v) => pct(v)} onChange={(v) => set("sens", v)} />
            <Slider label="Specificity P(− | doesn't)" value={specificity} min={0.5} max={1} step={0.005} format={(v) => pct(v)} onChange={(v) => set("spec", v)} />
          </ControlGroup>
          <Toggle label="Show only people who test positive" checked={positives} onChange={(value) => set("positives", value)} />
          <ActionButton onClick={reset}>Reset</ActionButton>
        </>
      }
      note="Counts are the expected numbers in a group of 1,000, rounded to whole people."
    />
  );
}

function Legend({ swatch, label, n }: { swatch: string; label: string; n: number }) {
  return (
    <li className="flex items-center gap-2.5">
      <span className={`size-3 shrink-0 rounded-[3px] ${swatch}`} aria-hidden="true" />
      <span className="flex-1">{label}</span>
      <span className="font-mono tabular-nums text-ink">{n}</span>
    </li>
  );
}

/* ------------------------------------------------------------------ */

const priors = {
  flat: { label: "Flat", alpha: 1, beta: 1 },
  fair: { label: "Probably fair", alpha: 20, beta: 20 },
  tails: { label: "Expect tails", alpha: 2, beta: 8 },
} as const;
type PriorId = keyof typeof priors;
const priorIds = Object.keys(priors) as PriorId[];

const H = 440;
const M = { left: 40, right: 20, top: 56, bottom: 36 };

function CoinView({
  bias,
  prior,
  set,
  reset,
  switcher,
}: {
  bias: number;
  prior: PriorId;
  set(key: string, value: unknown): void;
  reset(): void;
  switcher: React.ReactNode;
}) {
  const rng = useRef<Rng>(createRng(42));
  const svgRef = useRef<SVGSVGElement | null>(null);
  const width = useElementWidth(svgRef);
  const W = width > 0 && width < 520 ? 440 : 700;
  const x = linearScale([0, 1], [M.left, W - M.right]);
  const shown = W < 600 ? 28 : 48;
  const [flips, setFlips] = useState<boolean[]>([]);
  const heads = flips.filter(Boolean).length;
  const tails = flips.length - heads;
  const p0 = priors[prior];
  const { alpha: postAlpha, beta: postBeta } = updateBeta(p0.alpha, p0.beta, heads, tails);
  const post = { alpha: postAlpha, beta: postBeta };
  const mean = betaMean(post.alpha, post.beta);
  const [lo, hi] = betaInterval(postAlpha, postBeta, 0.9);

  const { priorPath, postPath } = (() => {
    const n = 300;
    const pts = (a: number, b: number) => Array.from({ length: n + 1 }, (_, i) => [i / n, betaPdf(Math.min(1 - 1e-6, Math.max(1e-6, i / n)), a, b)] as const);
    const pr = pts(p0.alpha, p0.beta);
    const po = pts(postAlpha, postBeta);
    const top = Math.max(...pr.map((p) => p[1]), ...po.map((p) => p[1]), 3.5) * 1.1;
    const y = linearScale([0, top], [H - M.bottom, M.top]);
    const path = (ps: readonly (readonly [number, number])[]) => ps.map(([u, v], i) => `${i ? "L" : "M"} ${x(u).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
    return { priorPath: path(pr), postPath: `${path(po)} L ${x(1)} ${y(0)} L ${x(0)} ${y(0)} Z` };
  })();

  const flip = (count: number) => {
    const next: boolean[] = [];
    for (let i = 0; i < count; i++) next.push(rng.current.next() < bias);
    setFlips((f) => [...f, ...next].slice(-5000));
  };

  const description = useThrottledValue(
    `${heads} heads and ${tails} tails. Starting from a ${p0.label.toLowerCase()} prior, the posterior over the coin's bias has mean ${formatNumber(mean, 2)} and a 90 percent interval from ${formatNumber(lo, 2)} to ${formatNumber(hi, 2)}.`,
  );

  const recent = flips.slice(-shown);

  return (
    <SceneLayout
      label="Updating beliefs about a coin's bias"
      description={description}
      stage={
        <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label="Prior and posterior over the coin's bias">
          {recent.map((h, i) => (
            <circle key={i} cx={M.left + 7 + i * 13.4} cy={22} r={5} fill={h ? "var(--accent)" : "none"} stroke="var(--accent)" strokeWidth={1.5} opacity={0.4 + (0.6 * (i + 1)) / recent.length} />
          ))}
          {flips.length === 0 ? (
            <text x={M.left} y={26} className="font-mono text-[12px]" fill="var(--color-ink-faint)">
              no flips yet: the posterior is the prior
            </text>
          ) : null}
          {[0, 0.25, 0.5, 0.75, 1].map((t) => (
            <g key={t}>
              <line x1={x(t)} y1={M.top} x2={x(t)} y2={H - M.bottom} stroke="var(--viz-grid)" />
              <text x={x(t)} y={H - M.bottom + 20} textAnchor="middle" className="font-mono text-[12px]" fill="var(--color-ink-faint)">
                {t}
              </text>
            </g>
          ))}
          <rect x={x(lo)} y={M.top} width={Math.max(1, x(hi) - x(lo))} height={H - M.top - M.bottom} fill="var(--accent)" opacity="0.07" />
          <path d={postPath} fill="var(--accent)" fillOpacity="0.25" stroke="var(--accent)" strokeWidth="2.5" />
          <path d={priorPath} fill="none" stroke="var(--color-ink-muted)" strokeWidth="1.5" strokeDasharray="5 5" />
          <line x1={x(bias)} y1={M.top - 6} x2={x(bias)} y2={H - M.bottom} stroke="var(--counter)" strokeWidth="1.5" strokeDasharray="2 4" />
          <text x={x(bias)} y={M.top - 10} textAnchor="middle" className="font-mono text-[12px]" fill="var(--counter)">
            true bias
          </text>
          <line x1={M.left} y1={H - M.bottom} x2={W - M.right} y2={H - M.bottom} stroke="var(--color-line-strong)" />
          <text x={W - M.right} y={H - 4} textAnchor="end" className="font-mono text-[12px]" fill="var(--color-ink-muted)">
            P(heads)
          </text>
        </svg>
      }
      readouts={
        <ReadoutGrid>
          <Readout label="heads" value={String(heads)} tone="accent" />
          <Readout label="tails" value={String(tails)} />
          <Readout label="posterior mean" value={formatNumber(mean, 3)} tone="accent" />
          <Readout label="90% interval" value={`${formatNumber(lo, 2)}–${formatNumber(hi, 2)}`} />
          <Readout label="posterior" value={`Beta(${post.alpha}, ${post.beta})`} tone="muted" />
        </ReadoutGrid>
      }
      controls={
        <>
          {switcher}
          <Segmented label="Prior belief" value={prior} options={priorIds.map((id) => ({ value: id, label: priors[id].label }))} onChange={(value) => set("prior", value)} />
          <ControlGroup title="Flip the coin">
            <div className="flex flex-wrap gap-2">
              <ActionButton variant="primary" onClick={() => flip(1)}>
                Flip once
              </ActionButton>
              <ActionButton onClick={() => flip(10)}>Flip 10</ActionButton>
              <ActionButton onClick={() => flip(100)}>Flip 100</ActionButton>
              <ActionButton onClick={() => setFlips([])} disabled={!flips.length}>
                Clear
              </ActionButton>
            </div>
            <Slider label="True bias (hidden from the posterior)" value={bias} min={0.01} max={0.99} step={0.01} onChange={(v) => set("bias", v)} />
          </ControlGroup>
          <ActionButton
            onClick={() => {
              reset();
              setFlips([]);
              rng.current = createRng(42);
            }}
          >
            Reset
          </ActionButton>
        </>
      }
      note="Dashed: the prior. Filled: the posterior after every flip so far. The shaded band holds 90% of the posterior."
    />
  );
}
