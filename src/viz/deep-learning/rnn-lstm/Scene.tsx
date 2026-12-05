"use client";

import { useEffect, useRef } from "react";
import { useLesson } from "@/features/lesson/context";
import { ActionButton, ControlGroup, Readout, ReadoutGrid, Segmented, Slider } from "@/viz/kit/controls";
import { useThrottledValue } from "@/viz/kit/hooks";
import { formatNumber, linearScale } from "@/viz/kit/scale";
import { SceneLayout } from "@/viz/kit/SceneLayout";
import { Handle } from "@/viz/kit/svg";
import { enumParam, intParam, numberParam, useUrlState } from "@/viz/kit/useUrlState";
import { lstmGradients, lstmStates, pulse, rnnGradients, rnnStates, type Activation } from "./model";

const W = 700;
const H = 470;
const LEFT = 64;
const RIGHT = W - 20;
const ROW_RNN = 78;
const ROW_LSTM = 128;
const CHART = { top: 200, bottom: 420 };
const LOG = [-8, 4] as const;

/** Readable magnitude: 3 significant figures, or powers of ten when tiny or huge. */
function magnitude(v: number): string {
  const a = Math.abs(v);
  if (!Number.isFinite(a)) return "∞";
  if (a === 0) return "0";
  if (a >= 1e4 || a < 1e-3) {
    const e = Math.floor(Math.log10(a));
    return `${formatNumber(a / 10 ** e, 1)}e${e < 0 ? "−" : ""}${Math.abs(e)}`;
  }
  return formatNumber(a, a >= 100 ? 0 : 3);
}

export default function RnnLstmScene() {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const { step } = useLesson();
  const [state, set, reset] = useUrlState({
    w: numberParam(0.9, 0, 2, 2),
    act: enumParam<Activation>("tanh", ["tanh", "linear"]),
    f: numberParam(0.97, 0, 1, 2),
    i: numberParam(1, 0, 1, 2),
    T: intParam(24, 8, 40),
    at: intParam(0, 0, 40),
  });

  const appliedStep = useRef(0);
  useEffect(() => {
    if (step === appliedStep.current) return;
    appliedStep.current = step;
    const plan: [number, Activation, number][] = [
      [0.9, "tanh", 0.97],
      [0.9, "tanh", 0.97],
      [1.5, "linear", 0.97],
      [0.9, "tanh", 0.97],
      [0.9, "tanh", 0.5],
    ];
    const [w, act, f] = plan[Math.min(step, plan.length - 1)];
    set("w", w);
    set("act", act);
    set("f", f);
    set("at", 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const T = state.T;
  const xs = pulse(T);
  const hs = rnnStates(state.w, 1, xs, state.act);
  const gr = rnnGradients(state.w, hs, state.act);
  const { c } = lstmStates(state.f, state.i, 1, xs);
  const gl = lstmGradients(state.f, T);
  const at = Math.min(state.at, T);

  const x = linearScale([0, T], [LEFT + 10, RIGHT - 10]);
  const y = linearScale(LOG, [CHART.bottom, CHART.top]);
  const logY = (v: number) => y(Math.max(LOG[0], Math.min(LOG[1], Math.log10(Math.max(1e-300, Math.abs(v))))));
  const gap = (x(1) - x(0)) * 0.32;
  const memory = (v: number, first: number) => (first === 0 ? 0 : Math.min(1, Math.abs(v / first)));
  const rnnLeft = hs[0] === 0 ? 0 : hs[T] / hs[0];
  const lstmLeft = c[0] === 0 ? 0 : c[T] / c[0];

  const description = useThrottledValue(
    `After ${T} steps the RNN keeps ${magnitude(rnnLeft)} of the pulse and the LSTM cell keeps ${magnitude(lstmLeft)}. The gradient from step ${T} back to step ${at} is ${magnitude(gr[at])} through the RNN and ${magnitude(gl[at])} along the LSTM cell.`,
  );

  return (
    <SceneLayout
      label="An RNN and an LSTM unrolled through time, with the gradient reaching each step"
      description={description}
      stage={
        <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full touch-none select-none" role="img" aria-label="Unrolled recurrent cells, and a log-scale chart of gradient size through time">
          <text x={20} y={30} className="font-mono text-[12px]" fill="var(--color-ink-muted)">
            memory of a pulse at step 0 · brighter = more of it left
          </text>
          {[
            { row: ROW_RNN, name: "RNN", values: hs, colour: "var(--accent)" },
            { row: ROW_LSTM, name: "LSTM", values: c, colour: "var(--counter)" },
          ].map(({ row, name, values, colour }) => (
            <g key={name}>
              <text x={20} y={row + 4} className="font-mono text-[12px]" fill={colour}>
                {name}
              </text>
              <line x1={x(0)} y1={row} x2={x(T)} y2={row} stroke="var(--viz-grid)" />
              {values.map((v, t) => (
                <circle
                  key={t}
                  cx={x(t)}
                  cy={row}
                  r={Math.min(9, (x(1) - x(0)) * 0.4)}
                  style={{ fill: `color-mix(in oklab, ${colour} ${(6 + 90 * memory(v, values[0])).toFixed(0)}%, var(--color-void))` }}
                  stroke={t === at ? "var(--color-ink)" : "var(--color-line-strong)"}
                  strokeWidth={t === at ? 2 : 1}
                />
              ))}
            </g>
          ))}
          <text x={x(0)} y={ROW_LSTM + 30} textAnchor="middle" className="font-mono text-[11px]" fill="var(--color-ink-faint)">
            x₀ = 1
          </text>
          <text x={x(T)} y={ROW_LSTM + 30} textAnchor="middle" className="font-mono text-[11px]" fill="var(--color-ink-faint)">
            step {T}
          </text>

          {/* Gradient magnitudes on a log scale. */}
          <text x={20} y={CHART.top - 16} className="font-mono text-[12px]" fill="var(--color-ink-muted)">
            |∂ state at step {T} / ∂ state at step t|, log scale
          </text>
          {[-8, -6, -4, -2, 0, 2, 4].map((e) => (
            <g key={e}>
              <line x1={LEFT} y1={y(e)} x2={RIGHT} y2={y(e)} stroke={e === 0 ? "var(--color-line-strong)" : "var(--viz-grid)"} strokeOpacity={e === 0 ? 1 : 0.6} />
              <text x={LEFT - 8} y={y(e) + 4} textAnchor="end" className="font-mono text-[11px]" fill="var(--color-ink-faint)">
                {e === 0 ? "1" : `10${e < 0 ? "⁻" : ""}${["⁰", "¹", "²", "³", "⁴", "⁵", "⁶", "⁷", "⁸"][Math.abs(e)]}`}
              </text>
            </g>
          ))}
          <text x={RIGHT} y={y(3.2)} textAnchor="end" className="font-mono text-[11px]" fill="var(--color-ink-faint)">
            explodes ↑
          </text>
          <text x={RIGHT} y={y(-7.3)} textAnchor="end" className="font-mono text-[11px]" fill="var(--color-ink-faint)">
            vanishes ↓
          </text>
          {gr.map((g, t) => (
            <g key={t}>
              <line x1={x(t) - gap / 2} y1={y(0)} x2={x(t) - gap / 2} y2={logY(g)} stroke="var(--accent)" strokeWidth={Math.max(2, gap * 0.9)} />
              <line x1={x(t) + gap / 2} y1={y(0)} x2={x(t) + gap / 2} y2={logY(gl[t])} stroke="var(--counter)" strokeWidth={Math.max(2, gap * 0.9)} />
            </g>
          ))}
          {[0, Math.round(T / 2), T].map((t) => (
            <text key={t} x={x(t)} y={CHART.bottom + 18} textAnchor="middle" className="font-mono text-[11px]" fill="var(--color-ink-faint)">
              t = {t}
            </text>
          ))}
          <line x1={x(at)} y1={ROW_RNN - 16} x2={x(at)} y2={CHART.bottom} stroke="var(--color-ink)" strokeOpacity="0.4" strokeDasharray="3 4" />
          <Handle
            svgRef={svgRef}
            x={x(at)}
            y={CHART.bottom + 34}
            axis="x"
            r={7}
            colour="var(--color-ink)"
            keyStep={x(1) - x(0)}
            label="Time step to inspect"
            valueText={`step ${at}: RNN gradient ${magnitude(gr[at])}, LSTM gradient ${magnitude(gl[at])}`}
            onMove={(px) => set("at", Math.max(0, Math.min(T, Math.round(x.invert(px)))))}
          />
        </svg>
      }
      readouts={
        <ReadoutGrid>
          <Readout label={`RNN grad, step ${at}`} value={magnitude(gr[at])} tone="accent" />
          <Readout label={`LSTM grad, step ${at}`} value={magnitude(gl[at])} tone="counter" />
          <Readout label="RNN memory left" value={magnitude(rnnLeft)} />
          <Readout label="LSTM memory left" value={magnitude(lstmLeft)} />
        </ReadoutGrid>
      }
      controls={
        <>
          <ControlGroup title="RNN">
            <Slider label="Recurrent weight w" value={state.w} min={0} max={2} step={0.01} onChange={(v) => set("w", v)} />
            <Segmented
              label="Activation"
              value={state.act}
              options={[
                { value: "tanh", label: "tanh" },
                { value: "linear", label: "none" },
              ]}
              onChange={(value) => set("act", value)}
            />
          </ControlGroup>
          <ControlGroup title="LSTM gates">
            <Slider label="Forget gate f (keep)" value={state.f} min={0} max={1} step={0.01} onChange={(v) => set("f", v)} />
            <Slider label="Input gate i (write)" value={state.i} min={0} max={1} step={0.01} onChange={(v) => set("i", v)} />
          </ControlGroup>
          <Slider label="Sequence length" value={T} min={8} max={40} step={1} onChange={(v) => set("T", Math.round(v))} />
          <ActionButton onClick={reset}>Reset</ActionButton>
        </>
      }
      note="Drag the marker under the chart to pick a step. Each bar is how strongly the final state responds to a nudge at that step: the factor backpropagation through time multiplies into that step's gradients."
    />
  );
}
