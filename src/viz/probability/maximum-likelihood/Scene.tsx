"use client";

import { useEffect, useMemo, useRef } from "react";
import { useLesson } from "@/features/lesson/context";
import { ActionButton, ControlGroup, Readout, ReadoutGrid, Slider, Toggle } from "@/viz/kit/controls";
import { useElementWidth, useThrottledValue } from "@/viz/kit/hooks";
import { formatNumber, linearScale } from "@/viz/kit/scale";
import { SceneLayout } from "@/viz/kit/SceneLayout";
import { Handle } from "@/viz/kit/svg";
import { boolParam, intParam, numberParam, useUrlState } from "@/viz/kit/useUrlState";
import { averageNll, gradient, logDensity, makeData, mle, nllGrid } from "./model";

const MU: [number, number] = [-1.5, 3.5];
const SIG: [number, number] = [0.2, 2.6];
const NY = 28;
const SIGMA_MIN = 0.2;

/** Geometry for a chart `w` units wide (700 on desktop, 440 on phones). */
function geometry(w: number) {
  const narrow = w < 600;
  const TOP = { left: 40, right: w - 20, top: 30, bottom: 300 };
  const MAP = { left: 60, right: w - 20, top: 380, bottom: 660 };
  return {
    narrow,
    W: w,
    H: 700,
    TOP,
    MAP,
    NX: narrow ? 32 : 50,
    x: linearScale([-3, 5.5], [TOP.left, TOP.right]),
    mx: linearScale(MU, [MAP.left, MAP.right]),
    my: linearScale(SIG, [MAP.bottom, MAP.top]),
  };
}

export default function MleScene() {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const width = useElementWidth(svgRef);
  const { narrow, W, H, TOP, MAP, NX, x, mx, my } = geometry(width > 0 && width < 520 ? 440 : 700);
  const { step } = useLesson();
  const [state, set, reset] = useUrlState({
    mu: numberParam(-0.4, MU[0], MU[1], 2),
    sigma: numberParam(1.6, SIG[0], SIG[1], 2),
    n: intParam(12, 2, 60),
    seed: intParam(3, 0, 1e9),
    outlier: boolParam(false),
  });

  useEffect(() => {
    if (step === 3 && !state.outlier) set("outlier", true);
    if (step < 3 && state.outlier) set("outlier", false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const xs = useMemo(() => makeData(state.n, state.seed, state.outlier), [state.n, state.seed, state.outlier]);
  const best = mle(xs);
  const nll = averageNll(xs, state.mu, state.sigma);
  const bestNll = averageNll(xs, best.mu, best.sigma);
  const [gm, gs] = gradient(xs, state.mu, state.sigma);
  const grid = useMemo(() => nllGrid(xs, MU, SIG, NX, NY), [xs, NX]);

  // Density plot.
  const peak = 1 / (Math.sqrt(2 * Math.PI) * Math.max(SIGMA_MIN, Math.min(state.sigma, best.sigma)));
  const y = linearScale([0, Math.max(0.6, peak * 1.12)], [TOP.bottom, TOP.top]);
  const density = (v: number) => Math.exp(logDensity(v, state.mu, state.sigma));
  const curve = Array.from({ length: 241 }, (_, i) => {
    const v = -3 + (8.5 * i) / 240;
    return `${i ? "L" : "M"} ${x(v).toFixed(1)} ${y(density(v)).toFixed(1)}`;
  }).join(" ");
  const logs = xs.map((v) => logDensity(v, state.mu, state.sigma));
  const worst = Math.min(...logs);

  const descend = (k: number) => {
    let mu = state.mu;
    let sigma = state.sigma;
    for (let i = 0; i < k; i++) {
      const [a, b] = gradient(xs, mu, sigma);
      mu = Math.max(MU[0], Math.min(MU[1], mu - 0.25 * a));
      sigma = Math.max(SIGMA_MIN, Math.min(SIG[1], sigma - 0.25 * b));
    }
    set("mu", Math.round(mu * 1000) / 1000);
    set("sigma", Math.round(sigma * 1000) / 1000);
  };

  const description = useThrottledValue(
    `${xs.length} data points. The model N(${formatNumber(state.mu)}, ${formatNumber(state.sigma)}²) has average negative log-likelihood ${formatNumber(nll, 3)} nats; the best possible is ${formatNumber(bestNll, 3)} at mean ${formatNumber(best.mu)} and standard deviation ${formatNumber(best.sigma)}.`,
  );

  const range = Math.min(grid.max - grid.min, 2.5);
  const cw = (MAP.right - MAP.left) / NX;
  const ch = (MAP.bottom - MAP.top) / NY;
  const gradLen = Math.hypot(gm, gs);
  const arrowScale = gradLen > 0 ? Math.min(0.8, gradLen) / gradLen : 0;

  return (
    <SceneLayout
      label="Fitting a Gaussian to data by maximum likelihood"
      description={description}
      stage={
        <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full touch-none select-none" role="img" aria-label="Data with a Gaussian, and the negative log-likelihood over its parameters">
          {/* Data space. */}
          <text x={TOP.left} y={18} className="font-mono text-[12px]" fill="var(--color-ink-muted)">
            {narrow ? "data, and the model N(μ, σ²)" : "data and the model N(μ, σ²); stem height = likelihood of each point"}
          </text>
          {[-2, -1, 0, 1, 2, 3, 4, 5].map((t) => (
            <g key={t}>
              <line x1={x(t)} y1={TOP.top} x2={x(t)} y2={TOP.bottom} stroke="var(--viz-grid)" />
              <text x={x(t)} y={TOP.bottom + 18} textAnchor="middle" className="font-mono text-[11px]" fill="var(--color-ink-faint)">
                {t < 0 ? `−${-t}` : t}
              </text>
            </g>
          ))}
          <path d={`${curve} L ${x(5.5)} ${TOP.bottom} L ${x(-3)} ${TOP.bottom} Z`} fill="var(--accent)" fillOpacity="0.12" />
          <path d={curve} fill="none" stroke="var(--accent)" strokeWidth="2.5" />
          {xs.map((v, i) => {
            const bad = (logs[i] - Math.max(...logs)) / (worst - Math.max(...logs) || 1);
            return (
              <g key={i}>
                <line x1={x(v)} y1={TOP.bottom} x2={x(v)} y2={y(density(v))} stroke={bad > 0.6 ? "var(--counter)" : "var(--color-ink)"} strokeOpacity="0.8" strokeWidth="1.5" />
                <circle cx={x(v)} cy={TOP.bottom} r={4.5} fill={bad > 0.6 ? "var(--counter)" : "var(--color-ink)"} />
              </g>
            );
          })}
          <line x1={TOP.left} y1={TOP.bottom} x2={TOP.right} y2={TOP.bottom} stroke="var(--color-line-strong)" />
          <Handle
            svgRef={svgRef}
            x={x(state.mu)}
            y={y(density(state.mu))}
            axis="x"
            r={7}
            keyStep={(x(1) - x(0)) * 0.05}
            label="Mean μ"
            valueText={`μ = ${formatNumber(state.mu)}`}
            onMove={(px) => set("mu", Math.round(Math.max(MU[0], Math.min(MU[1], x.invert(px))) * 100) / 100)}
          />
          <Handle
            svgRef={svgRef}
            x={x(state.mu + state.sigma)}
            y={y(density(state.mu + state.sigma))}
            axis="x"
            r={6}
            colour="var(--color-ink-muted)"
            keyStep={(x(1) - x(0)) * 0.05}
            label="Spread σ"
            valueText={`σ = ${formatNumber(state.sigma)}`}
            onMove={(px) => set("sigma", Math.round(Math.max(SIGMA_MIN, Math.min(SIG[1], x.invert(px) - state.mu)) * 100) / 100)}
          >
            <text x={x(state.mu + state.sigma) + 10} y={y(density(state.mu + state.sigma)) - 8} className="font-mono text-[12px]" fill="var(--color-ink-muted)">
              μ + σ
            </text>
          </Handle>

          {/* Parameter space. */}
          <text x={MAP.left} y={MAP.top - 14} className="font-mono text-[12px]" fill="var(--color-ink-muted)">
            {narrow ? "average NLL over (μ, σ): darker is better" : "average negative log-likelihood over (μ, σ): darker is better"}
          </text>
          <g aria-hidden="true">
            {Array.from(grid.values, (v, k) => {
              const i = k % NX;
              const j = Math.floor(k / NX);
              const t = Math.min(1, (v - grid.min) / range);
              return (
                <rect
                  key={k}
                  x={MAP.left + i * cw}
                  y={MAP.top + j * ch}
                  width={cw + 0.5}
                  height={ch + 0.5}
                  style={{ fill: `color-mix(in oklab, var(--accent) ${(4 + 60 * Math.pow(t, 0.7)).toFixed(1)}%, var(--color-void))` }}
                />
              );
            })}
          </g>
          <rect x={MAP.left} y={MAP.top} width={MAP.right - MAP.left} height={MAP.bottom - MAP.top} fill="none" stroke="var(--color-line-strong)" />
          {[-1, 0, 1, 2, 3].map((t) => (
            <text key={t} x={mx(t)} y={MAP.bottom + 18} textAnchor="middle" className="font-mono text-[11px]" fill="var(--color-ink-faint)">
              {t < 0 ? `−${-t}` : t}
            </text>
          ))}
          {[0.5, 1, 1.5, 2, 2.5].map((t) => (
            <text key={t} x={MAP.left - 8} y={my(t) + 4} textAnchor="end" className="font-mono text-[11px]" fill="var(--color-ink-faint)">
              {t}
            </text>
          ))}
          <text x={MAP.right} y={MAP.bottom + 34} textAnchor="end" className="font-mono text-[12px]" fill="var(--color-ink-muted)">
            μ
          </text>
          <text x={MAP.left - 34} y={MAP.top + 12} className="font-mono text-[12px]" fill="var(--color-ink-muted)">
            σ
          </text>
          <path
            d={`M ${mx(best.mu)} ${my(best.sigma) - 9} L ${mx(best.mu) + 3} ${my(best.sigma) - 3} L ${mx(best.mu) + 9} ${my(best.sigma)} L ${mx(best.mu) + 3} ${my(best.sigma) + 3} L ${mx(best.mu)} ${my(best.sigma) + 9} L ${mx(best.mu) - 3} ${my(best.sigma) + 3} L ${mx(best.mu) - 9} ${my(best.sigma)} L ${mx(best.mu) - 3} ${my(best.sigma) - 3} Z`}
            fill="var(--counter)"
          />
          {gradLen > 1e-3 ? (
            <line
              x1={mx(state.mu)}
              y1={my(state.sigma)}
              x2={mx(state.mu - gm * arrowScale)}
              y2={my(state.sigma - gs * arrowScale)}
              stroke="var(--color-ink)"
              strokeWidth="2"
              strokeDasharray="4 3"
            />
          ) : null}
          <Handle
            svgRef={svgRef}
            x={mx(state.mu)}
            y={my(state.sigma)}
            r={7}
            colour="var(--color-ink)"
            keyStep={(MAP.right - MAP.left) * 0.01}
            label="Parameters (μ, σ)"
            valueText={`μ = ${formatNumber(state.mu)}, σ = ${formatNumber(state.sigma)}`}
            onMove={(px, py) => {
              set("mu", Math.round(Math.max(MU[0], Math.min(MU[1], mx.invert(px))) * 100) / 100);
              set("sigma", Math.round(Math.max(SIGMA_MIN, Math.min(SIG[1], my.invert(py))) * 100) / 100);
            }}
          />
        </svg>
      }
      readouts={
        <ReadoutGrid>
          <Readout label="avg NLL (nats)" value={formatNumber(nll, 3)} tone="accent" />
          <Readout label="best possible" value={formatNumber(bestNll, 3)} tone="counter" />
          <Readout label="μ̂ = mean" value={formatNumber(best.mu, 3)} />
          <Readout label="σ̂ = sd (1/n)" value={formatNumber(best.sigma, 3)} />
          <Readout label="log-likelihood" value={formatNumber(-nll * xs.length, 2)} tone="muted" />
          <Readout label="points" value={String(xs.length)} tone="muted" />
        </ReadoutGrid>
      }
      controls={
        <>
          <ControlGroup title="Fit">
            <div className="flex flex-wrap gap-2">
              <ActionButton variant="primary" onClick={() => descend(1)}>
                Step downhill
              </ActionButton>
              <ActionButton onClick={() => descend(20)}>20 steps</ActionButton>
              <ActionButton
                onClick={() => {
                  set("mu", Math.round(best.mu * 1000) / 1000);
                  set("sigma", Math.round(Math.max(SIGMA_MIN, best.sigma) * 1000) / 1000);
                }}
              >
                Jump to the MLE
              </ActionButton>
            </div>
          </ControlGroup>
          <ControlGroup title="Data">
            <Slider label="Points drawn from N(1, 0.8²)" value={state.n} min={2} max={60} step={1} onChange={(v) => set("n", Math.round(v))} />
            <Toggle label="Add an outlier at 4.6" checked={state.outlier} onChange={(value) => set("outlier", value)} />
            <ActionButton onClick={() => set("seed", state.seed + 1)}>New data</ActionButton>
          </ControlGroup>
          <ActionButton onClick={reset}>Reset</ActionButton>
        </>
      }
      note="Drag μ and σ on the curve, or drag the white point on the map. The dashed arrow points downhill (the negative gradient); the star marks the maximum-likelihood estimate."
    />
  );
}
