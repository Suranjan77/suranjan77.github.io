"use client";

import { useEffect, useRef } from "react";
import { useLesson } from "@/features/lesson/context";
import { ActionButton, ControlGroup, Readout, ReadoutGrid, Segmented, Slider } from "@/viz/kit/controls";
import { useElementWidth, useThrottledValue } from "@/viz/kit/hooks";
import { formatNumber, linearScale } from "@/viz/kit/scale";
import { SceneLayout } from "@/viz/kit/SceneLayout";
import { Handle } from "@/viz/kit/svg";
import { enumParam, intParam, numberParam, useUrlState } from "@/viz/kit/useUrlState";
import { contraction, descend, etaLimit, fnIds, makeFns, regime, taylor, type FnId } from "./model";

type View = "approximate" | "step";
const X: [number, number] = [-3, 3];
const PLOT = { top: 30, bottom: 380 };
const STRIP = { top: 440, bottom: 540 };
const H = 570;
const ORDER_STYLE = [
  { dash: "2 5", opacity: 0.55, label: "order 0" },
  { dash: "8 5", opacity: 0.75, label: "order 1" },
  { dash: "", opacity: 1, label: "order 2" },
];
const REGIME_TEXT = {
  slow: "slow, steady approach",
  fast: "fast approach",
  oscillating: "overshoots, but settles",
  diverging: "overshoots further every step",
} as const;

export default function TaylorScene() {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const width = useElementWidth(svgRef);
  const W = width > 0 && width < 520 ? 440 : 700;
  const fs = W < 600 ? 17 : 12;
  const { step } = useLesson();
  const [state, set, reset] = useUrlState({
    view: enumParam<View>("approximate", ["approximate", "step"]),
    fn: enumParam<FnId>("cosine", fnIds),
    a: numberParam(0.9, X[0], X[1], 3),
    order: intParam(1, 0, 2),
    lambda: numberParam(1.5, 0.3, 3, 2),
    eta: numberParam(0.4, 0.02, 2.5, 3),
    x0: numberParam(2.2, X[0], X[1], 3),
    k: intParam(8, 0, 40),
  });

  useEffect(() => {
    const presets: Partial<typeof state>[] = [
      { view: "approximate", fn: "cosine", order: 1, a: 0.9 },
      { view: "approximate", fn: "cosine", order: 2, a: 0.9 },
      { view: "step", fn: "quadratic", lambda: 1.5, eta: 0.4, x0: 2.2, k: 8 },
      { view: "step", fn: "quadratic", lambda: 1.5, eta: 1.42, x0: 0.9, k: 12 },
      { view: "step", fn: "bumpy", eta: 0.45, x0: 2.6, k: 16 },
    ];
    const preset = presets[Math.min(step, presets.length - 1)];
    for (const [key, value] of Object.entries(preset)) set(key as keyof typeof state, value as never);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const fns = makeFns(state.lambda);
  const fn = fns[state.fn];
  const L = 44;
  const R = W - 14;
  const sx = linearScale(X, [L, R]);
  const sy = linearScale(fn.y, [PLOT.bottom, PLOT.top]);
  const clampY = (v: number) => Math.max(PLOT.top - 60, Math.min(PLOT.bottom + 60, v));
  const curve = (g: (x: number) => number, n = 241) =>
    Array.from({ length: n }, (_, i) => {
      const x = X[0] + ((X[1] - X[0]) * i) / (n - 1);
      return `${i ? "L" : "M"} ${sx(x).toFixed(1)} ${clampY(sy(g(x))).toFixed(1)}`;
    }).join(" ");

  const approximating = state.view === "approximate";
  const xs = approximating ? [] : descend(fn, state.x0, state.eta, state.k);
  const last = xs[xs.length - 1];
  const blewUp = !approximating && (!Number.isFinite(last) || Math.abs(last) > 50);
  const anchor = approximating ? state.a : Number.isFinite(last) && Math.abs(last) < 3 ? last : state.x0;
  const curvature = fn.d2(anchor);
  const limit = curvature > 0 ? etaLimit(curvature) : Infinity;
  const quadRegime = regime(state.eta, state.lambda);
  const losses = xs.map((x) => fn.f(x));

  // Loss strip: f(x_k) per step, log-ish by clamping.
  const strip = linearScale([0, Math.max(10, xs.length - 1)], [L, R]);
  const lossMax = Math.max(fn.y[1], ...losses.filter(Number.isFinite).slice(0, 1));
  const ly = linearScale([Math.min(fn.y[0], 0), lossMax], [STRIP.bottom, STRIP.top]);

  const description = useThrottledValue(
    approximating
      ? `Order ${state.order} Taylor approximation of the ${fn.label.toLowerCase()} around x = ${formatNumber(state.a)}. The curvature there is ${formatNumber(curvature, 3)}.`
      : `${xs.length - 1} gradient-descent steps with η = ${formatNumber(state.eta, 3)} from x = ${formatNumber(state.x0)}. ${blewUp ? "The iterates have diverged." : `Now at x = ${formatNumber(last, 3)}, f = ${formatNumber(fn.f(last), 3)}.`}`,
  );

  return (
    <SceneLayout
      label="Taylor approximations of a curve, and gradient-descent steps that trust them"
      description={description}
      stage={
        <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full touch-none select-none" role="img" aria-label="A curve with its Taylor approximations or a sequence of gradient-descent steps, and the loss per step">
          <defs>
            <clipPath id="tc-plot">
              <rect x={L} y={PLOT.top} width={R - L} height={PLOT.bottom - PLOT.top} />
            </clipPath>
          </defs>
          <rect x={L} y={PLOT.top} width={R - L} height={PLOT.bottom - PLOT.top} fill="none" stroke="var(--viz-grid)" />
          {[-3, -2, -1, 0, 1, 2, 3].map((t) => (
            <g key={t}>
              <line x1={sx(t)} y1={PLOT.top} x2={sx(t)} y2={PLOT.bottom} stroke="var(--viz-grid)" />
              <text x={sx(t)} y={PLOT.bottom + 18} textAnchor="middle" className="font-mono" style={{ fontSize: fs - 1 }} fill="var(--color-ink-faint)">
                {t < 0 ? `−${-t}` : t}
              </text>
            </g>
          ))}
          <g clipPath="url(#tc-plot)">
            <line x1={L} y1={sy(0)} x2={R} y2={sy(0)} stroke="var(--color-line-strong)" />
            <path d={curve(fn.f)} fill="none" stroke="var(--color-ink)" strokeWidth="2.5" />
            {approximating
              ? ([0, 1, 2] as const)
                  .filter((o) => o <= state.order)
                  .map((o) => (
                    <path
                      key={o}
                      d={curve(taylor(fn, state.a, o))}
                      fill="none"
                      stroke={o === 2 ? "var(--counter)" : "var(--accent)"}
                      strokeWidth={o === state.order ? 2.5 : 1.5}
                      strokeOpacity={ORDER_STYLE[o].opacity}
                      strokeDasharray={ORDER_STYLE[o].dash}
                    />
                  ))
              : null}
            {!approximating && Number.isFinite(anchor) ? (
              <path d={curve(taylor(fn, anchor, 2))} fill="none" stroke="var(--counter)" strokeWidth="1.5" strokeOpacity="0.6" strokeDasharray="6 5" />
            ) : null}
            {!approximating
              ? xs.slice(0, -1).map((x, i) => {
                  const nx = xs[i + 1];
                  if (!Number.isFinite(nx)) return null;
                  return (
                    <g key={i}>
                      <line x1={sx(x)} y1={clampY(sy(fn.f(x)))} x2={sx(nx)} y2={clampY(sy(fn.f(nx)))} stroke="var(--accent)" strokeWidth="1.8" strokeOpacity={0.35 + (0.65 * (i + 1)) / xs.length} />
                      <circle cx={sx(nx)} cy={clampY(sy(fn.f(nx)))} r={3.5} fill="var(--accent)" />
                    </g>
                  );
                })
              : null}
          </g>
          {approximating ? (
            <Handle
              svgRef={svgRef}
              x={sx(state.a)}
              y={Math.max(PLOT.top, Math.min(PLOT.bottom, sy(fn.f(state.a))))}
              axis="x"
              r={8}
              keyStep={(sx(1) - sx(0)) * 0.05}
              label="Expansion point a"
              valueText={`a = ${formatNumber(state.a)}, curvature ${formatNumber(curvature, 2)}`}
              onMove={(px) => set("a", Math.round(Math.max(X[0], Math.min(X[1], sx.invert(px))) * 100) / 100)}
            />
          ) : (
            <Handle
              svgRef={svgRef}
              x={sx(state.x0)}
              y={Math.max(PLOT.top, Math.min(PLOT.bottom, sy(fn.f(state.x0))))}
              axis="x"
              r={8}
              colour="var(--color-ink)"
              keyStep={(sx(1) - sx(0)) * 0.05}
              label="Starting point"
              valueText={`x₀ = ${formatNumber(state.x0)}`}
              onMove={(px) => set("x0", Math.round(Math.max(X[0], Math.min(X[1], sx.invert(px))) * 100) / 100)}
            />
          )}
          {approximating ? (
            <g className="font-mono" style={{ fontSize: fs }}>
              {ORDER_STYLE.slice(0, state.order + 1).map((s, o) => (
                <g key={o} transform={`translate(${L + 12 + o * (W < 600 ? 128 : 110)}, ${PLOT.top + 20})`}>
                  <line x1={0} y1={-4} x2={26} y2={-4} stroke={o === 2 ? "var(--counter)" : "var(--accent)"} strokeWidth="2.5" strokeDasharray={s.dash} strokeOpacity={s.opacity} />
                  <text x={32} y={0} fill="var(--color-ink-muted)">
                    {s.label}
                  </text>
                </g>
              ))}
            </g>
          ) : null}

          {/* Loss per step. */}
          <text x={L} y={STRIP.top - 12} className="font-mono" style={{ fontSize: fs }} fill="var(--color-ink-muted)">
            {approximating ? "f″(a): curvature along the curve" : "f(xₖ) at each step k"}
          </text>
          <rect x={L} y={STRIP.top} width={R - L} height={STRIP.bottom - STRIP.top} fill="none" stroke="var(--viz-grid)" />
          {approximating ? (
            (() => {
              const cy = linearScale([-3, 3], [STRIP.bottom, STRIP.top]);
              const d = Array.from({ length: 161 }, (_, i) => {
                const x = X[0] + ((X[1] - X[0]) * i) / 160;
                return `${i ? "L" : "M"} ${sx(x).toFixed(1)} ${Math.max(STRIP.top, Math.min(STRIP.bottom, cy(fn.d2(x)))).toFixed(1)}`;
              }).join(" ");
              return (
                <g>
                  <line x1={L} y1={cy(0)} x2={R} y2={cy(0)} stroke="var(--color-line-strong)" />
                  <path d={d} fill="none" stroke="var(--counter)" strokeWidth="2" />
                  <circle cx={sx(state.a)} cy={Math.max(STRIP.top, Math.min(STRIP.bottom, cy(curvature)))} r={5} fill="var(--counter)" />
                  <text x={R - 6} y={cy(0) - 6} textAnchor="end" className="font-mono" style={{ fontSize: fs - 1 }} fill="var(--color-ink-faint)">
                    0: bends neither way
                  </text>
                </g>
              );
            })()
          ) : (
            losses.map((v, i) => {
              const top = Number.isFinite(v) ? Math.max(STRIP.top, ly(v)) : STRIP.top;
              const bw = Math.max(2, ((R - L) / Math.max(10, xs.length)) * 0.6);
              return <rect key={i} x={strip(i) - bw / 2} y={top} width={bw} height={Math.max(1, ly(Math.min(fn.y[0], 0)) - top)} fill={Number.isFinite(v) && ly(v) >= STRIP.top ? "var(--accent)" : "var(--counter)"} fillOpacity={0.8} />;
            })
          )}
        </svg>
      }
      readouts={
        <ReadoutGrid>
          {approximating ? (
            <>
              <Readout label="f(a)" value={formatNumber(fn.f(state.a), 3)} />
              <Readout label="f′(a) slope" value={formatNumber(fn.d1(state.a), 3)} tone="accent" />
              <Readout label="f″(a) curvature" value={formatNumber(curvature, 3)} tone="counter" />
              <Readout label="largest safe η" value={curvature > 0 ? formatNumber(limit, 3) : "∞ (not convex)"} tone="muted" />
            </>
          ) : (
            <>
              <Readout label="step size η" value={formatNumber(state.eta, 3)} tone="accent" />
              <Readout label="2 / curvature" value={curvature > 0 ? formatNumber(limit, 3) : "∞"} tone="counter" />
              <Readout label="x after k steps" value={blewUp ? "diverged" : formatNumber(last, 3)} />
              <Readout label={state.fn === "quadratic" ? "factor 1 − ηλ" : "steps k"} value={state.fn === "quadratic" ? formatNumber(contraction(state.eta, state.lambda), 3) : String(xs.length - 1)} tone="muted" />
            </>
          )}
        </ReadoutGrid>
      }
      controls={
        <>
          <Segmented
            label="View"
            value={state.view}
            options={[
              { value: "approximate", label: "Approximate" },
              { value: "step", label: "Take steps" },
            ]}
            onChange={(value) => set("view", value)}
          />
          <Segmented label="Function" value={state.fn} options={fnIds.map((id) => ({ value: id, label: fns[id].label }))} onChange={(value) => set("fn", value)} />
          {approximating ? (
            <Segmented
              label="Highest order"
              value={String(state.order) as "0" | "1" | "2"}
              options={[
                { value: "0", label: "0: value" },
                { value: "1", label: "1: slope" },
                { value: "2", label: "2: curve" },
              ]}
              onChange={(value) => set("order", Number(value))}
            />
          ) : (
            <ControlGroup title="Descend">
              <Slider label="Step size η" value={state.eta} min={0.02} max={2.5} step={0.01} onChange={(v) => set("eta", v)} hint={state.fn === "quadratic" ? `Here: ${REGIME_TEXT[quadRegime]}. Diverges past η = ${formatNumber(etaLimit(state.lambda), 2)}.` : undefined} />
              {state.fn === "quadratic" ? <Slider label="Curvature λ" value={state.lambda} min={0.3} max={3} step={0.05} onChange={(v) => set("lambda", v)} /> : null}
              <div className="flex flex-wrap gap-2">
                <ActionButton variant="primary" disabled={state.k >= 40} onClick={() => set("k", state.k + 1)}>
                  One more step
                </ActionButton>
                <ActionButton onClick={() => set("k", 0)}>Clear steps</ActionButton>
              </div>
            </ControlGroup>
          )}
          <ActionButton onClick={reset}>Reset</ActionButton>
        </>
      }
      note={
        approximating
          ? "Drag the point along the curve. Order 0 is flat, order 1 is the tangent, order 2 adds the bend (blue). Each extra term hugs the curve over a wider neighbourhood."
          : "Drag the start point. Each step jumps to x − η f′(x). The dashed blue parabola is the second-order model at the latest point; a step trusts it, so if η is too large for its curvature the step overshoots."
      }
    />
  );
}
