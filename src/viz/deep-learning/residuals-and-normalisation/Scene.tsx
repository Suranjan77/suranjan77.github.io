"use client";

import { useEffect, useMemo, useRef } from "react";
import { useLesson } from "@/features/lesson/context";
import { ActionButton, ControlGroup, Readout, ReadoutGrid, Segmented, Slider } from "@/viz/kit/controls";
import { useThrottledValue } from "@/viz/kit/hooks";
import { formatNumber, linearScale } from "@/viz/kit/scale";
import { SceneLayout } from "@/viz/kit/SceneLayout";
import { enumParam, intParam, numberParam, useUrlState } from "@/viz/kit/useUrlState";
import { histogram, makeSetup, MAX_DEPTH, simulate, variantIds, variants, type Act, type VariantId } from "./model";

const W = 700;
const H = 560;
const LEFT = 64;
const RIGHT = W - 20;
const CHARTS = [
  { top: 44, bottom: 204 },
  { top: 262, bottom: 422 },
] as const;
const HIST = { top: 470, bottom: 530 };
const LOG = [-8, 8] as const;
const BINS = 40;

const colours: Record<VariantId, string> = {
  plain: "var(--color-ink-faint)",
  norm: "var(--color-ink-muted)",
  residual: "var(--counter)",
  both: "var(--accent)",
};

const sup = (e: number) => `10${e < 0 ? "⁻" : ""}${String(Math.abs(e))
  .split("")
  .map((d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(d)])
  .join("")}`;

function magnitude(v: number): string {
  if (!Number.isFinite(v)) return "∞";
  if (v === 0) return "0";
  if (v >= 1e4 || v < 1e-2) {
    const e = Math.floor(Math.log10(v));
    return `${formatNumber(v / 10 ** e, 1)}×${sup(e)}`;
  }
  return formatNumber(v, 2);
}

export default function ResidualsScene() {
  const { step } = useLesson();
  const [state, set, reset] = useUrlState({
    depth: intParam(50, 2, MAX_DEPTH),
    gain: numberParam(0.8, 0.4, 2.5, 2),
    act: enumParam<Act>("tanh", ["tanh", "relu"]),
    view: enumParam<VariantId>("plain", variantIds),
    seed: intParam(7, 0, 1e6),
  });

  const appliedStep = useRef(0);
  useEffect(() => {
    if (step === appliedStep.current) return;
    appliedStep.current = step;
    const plan: [Act, number, VariantId, number][] = [
      ["tanh", 0.8, "plain", 50],
      ["relu", 1, "plain", 50],
      ["tanh", 1.5, "norm", 50],
      ["tanh", 0.8, "residual", 50],
      ["relu", 1.41, "both", 100],
    ];
    const [act, gain, view, depth] = plan[Math.min(step, plan.length - 1)];
    set("act", act);
    set("gain", gain);
    set("view", view);
    set("depth", depth);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const setup = useMemo(() => makeSetup(state.seed), [state.seed]);
  const results = useMemo(
    () => Object.fromEntries(variantIds.map((id) => [id, simulate(setup, state.depth, state.gain, state.act, variants[id])])) as Record<VariantId, ReturnType<typeof simulate>>,
    [setup, state.depth, state.gain, state.act],
  );
  const chosen = results[state.view];
  const D = state.depth;
  const fwd = chosen.forward[D] / chosen.forward[0];
  const bwd = chosen.backward[0] / chosen.backward[D];

  const x = linearScale([0, D], [LEFT, RIGHT]);
  const y = linearScale(LOG, [1, 0]);
  const yIn = (chart: (typeof CHARTS)[number], v: number) => {
    const t = y(Math.max(LOG[0], Math.min(LOG[1], Math.log10(Math.max(1e-300, v)))));
    return chart.top + t * (chart.bottom - chart.top);
  };
  const line = (chart: (typeof CHARTS)[number], values: readonly number[], ref: number) =>
    values.map((v, l) => `${l ? "L" : "M"} ${x(l).toFixed(1)} ${yIn(chart, v / ref).toFixed(1)}`).join(" ");

  let outRms = 0;
  for (const v of chosen.output) outRms += v * v;
  outRms = Math.sqrt(outRms / chosen.output.length);
  // Histogram over ±3 rms, so its shape stays readable whatever the scale; the scale is in the title.
  const span = 3 * Math.max(outRms, 1e-300);
  const counts = histogram(chosen.output, -span, span, BINS);
  const peak = Math.max(...counts, 1);
  const hx = linearScale([-span, span], [LEFT, RIGHT]);

  const description = useThrottledValue(
    `${variants[state.view].label} network, ${D} layers, ${state.act === "tanh" ? "tanh" : "ReLU"}, weight gain ${formatNumber(state.gain)}. From the first layer to the last the activations change by a factor of ${magnitude(fwd)}; from the last layer back to the first the gradient changes by ${magnitude(bwd)}.`,
  );

  const chartFrame = (chart: (typeof CHARTS)[number], title: string) => (
    <g>
      <text x={20} y={chart.top - 14} className="font-mono text-[12px]" fill="var(--color-ink-muted)">
        {title}
      </text>
      {[-8, -4, 0, 4, 8].map((e) => (
        <g key={e}>
          <line x1={LEFT} y1={yIn(chart, 10 ** e)} x2={RIGHT} y2={yIn(chart, 10 ** e)} stroke={e === 0 ? "var(--color-line-strong)" : "var(--viz-grid)"} strokeOpacity={e === 0 ? 1 : 0.6} />
          <text x={LEFT - 8} y={yIn(chart, 10 ** e) + 4} textAnchor="end" className="font-mono text-[11px]" fill="var(--color-ink-faint)">
            {e === 0 ? "×1" : sup(e)}
          </text>
        </g>
      ))}
    </g>
  );

  return (
    <SceneLayout
      label="Activation and gradient size through a deep network, with and without residuals and LayerNorm"
      description={description}
      stage={
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full select-none" role="img" aria-label="Two log-scale charts over depth for four architectures, and a histogram of the last layer's activations">
          {chartFrame(CHARTS[0], "forward: activation size at each layer, relative to the input")}
          {chartFrame(CHARTS[1], "backward: gradient size at each layer, relative to the output layer")}
          {variantIds.map((id) => {
            const r = results[id];
            const strong = id === state.view;
            return (
              <g key={id} opacity={strong ? 1 : 0.55}>
                <path d={line(CHARTS[0], r.forward, r.forward[0])} fill="none" stroke={colours[id]} strokeWidth={strong ? 3 : 1.5} />
                <path d={line(CHARTS[1], r.backward, r.backward[D])} fill="none" stroke={colours[id]} strokeWidth={strong ? 3 : 1.5} />
              </g>
            );
          })}
          {[0, Math.round(D / 2), D].map((l) => (
            <text key={l} x={x(l)} y={CHARTS[1].bottom + 18} textAnchor="middle" className="font-mono text-[11px]" fill="var(--color-ink-faint)">
              layer {l}
            </text>
          ))}
          {/* Legend. */}
          {variantIds.map((id, k) => (
            <g key={id} transform={`translate(${LEFT + k * 140}, ${CHARTS[0].bottom + 22})`}>
              <line x1={0} y1={0} x2={18} y2={0} stroke={colours[id]} strokeWidth={id === state.view ? 3 : 1.5} />
              <text x={24} y={4} className="font-mono text-[11px]" fill={id === state.view ? "var(--color-ink)" : "var(--color-ink-faint)"}>
                {variants[id].label}
              </text>
            </g>
          ))}
          {/* Histogram of the chosen network's last layer. */}
          <text x={20} y={HIST.top - 14} className="font-mono text-[12px]" fill="var(--color-ink-muted)">
            last layer&apos;s activations ({variants[state.view].label}), rms {magnitude(outRms)}
          </text>
          {counts.map((n, k) => {
            const h = ((HIST.bottom - HIST.top) * n) / peak;
            return <rect key={k} x={hx(-span + (2 * span * k) / BINS) + 0.5} y={HIST.bottom - h} width={(RIGHT - LEFT) / BINS - 1} height={h} fill={colours[state.view]} fillOpacity="0.85" />;
          })}
          <line x1={LEFT} y1={HIST.bottom} x2={RIGHT} y2={HIST.bottom} stroke="var(--color-line-strong)" />
          {[-1, 0, 1].map((t) => (
            <text key={t} x={hx(t * span)} y={HIST.bottom + 16} textAnchor={t < 0 ? "start" : t > 0 ? "end" : "middle"} className="font-mono text-[11px]" fill="var(--color-ink-faint)">
              {t === 0 ? "0" : `${t < 0 ? "−" : "+"}3 rms`}
            </text>
          ))}
        </svg>
      }
      readouts={
        <ReadoutGrid>
          <Readout label="signal, last ÷ first" value={magnitude(fwd)} tone="accent" />
          <Readout label="gradient, first ÷ last" value={magnitude(bwd)} tone="counter" />
          <Readout label="layers" value={String(D)} />
          <Readout label="width × batch" value="32 × 16" tone="muted" />
        </ReadoutGrid>
      }
      controls={
        <>
          <Segmented label="Highlight" value={state.view} options={variantIds.map((id) => ({ value: id, label: variants[id].label }))} onChange={(value) => set("view", value)} />
          <ControlGroup title="Network">
            <Slider label="Depth" value={D} min={2} max={MAX_DEPTH} step={1} onChange={(v) => set("depth", Math.round(v))} />
            <Slider label="Weight gain at initialisation" value={state.gain} min={0.4} max={2.5} step={0.01} onChange={(v) => set("gain", v)} hint="Weights are drawn from N(0, gain² / width). He initialisation for ReLU is √2 ≈ 1.41." />
            <Segmented
              label="Activation"
              value={state.act}
              options={[
                { value: "tanh", label: "tanh" },
                { value: "relu", label: "ReLU" },
              ]}
              onChange={(value) => set("act", value)}
            />
            <ActionButton onClick={() => set("seed", state.seed + 1)}>New random weights</ActionButton>
          </ControlGroup>
          <ActionButton onClick={reset}>Reset</ActionButton>
        </>
      }
      note="All four networks share the same random weights and inputs. A flat line at ×1 means the signal (or gradient) keeps its size through every layer; a line diving down vanishes, one climbing up explodes."
    />
  );
}
