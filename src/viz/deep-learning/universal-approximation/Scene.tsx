"use client";

import { useEffect, useId, useMemo, useRef } from "react";
import { useLesson } from "@/features/lesson/context";
import { ActionButton, ControlGroup, Readout, ReadoutGrid, Segmented, Toggle } from "@/viz/kit/controls";
import { useElementWidth, useThrottledValue } from "@/viz/kit/hooks";
import { formatNumber, linearScale } from "@/viz/kit/scale";
import { SceneLayout } from "@/viz/kit/SceneLayout";
import { Handle } from "@/viz/kit/svg";
import { boolParam, enumParam, useUrlState, type Param } from "@/viz/kit/useUrlState";
import { bestNewKink, evaluate, evenKinks, fitOutputLayer, maxError, mse, relu, targetIds, targets, trainStep, X_RANGE, type TargetId } from "./model";

const MAX_HINGES = 16;
const H = 460;

/** A list of 0–16 kink positions, e.g. "-1.2_0.4". */
const kinkParam = (fallback: number[]): Param<number[]> => ({
  default: fallback,
  parse: (raw) => {
    if (raw === "") return [];
    const values = raw.split("_").map(Number);
    return values.length <= MAX_HINGES && values.every((v) => Number.isFinite(v)) ? values.map((v) => Math.max(X_RANGE[0], Math.min(X_RANGE[1], v))) : undefined;
  },
  serialize: (value) => value.map((v) => String(Number(v.toFixed(2)))).join("_"),
});

const round = (v: number) => Math.round(v * 100) / 100;

export default function UniversalApproximationScene() {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const clipId = useId();
  const width = useElementWidth(svgRef);
  const W = width > 0 && width < 520 ? 440 : 700;
  const { step } = useLesson();
  const [state, set, reset] = useUrlState({
    target: enumParam<TargetId>("wave", targetIds),
    kinks: kinkParam([0.4]),
    parts: boolParam(true),
  });

  const appliedStep = useRef(0);
  useEffect(() => {
    if (step === appliedStep.current) return;
    appliedStep.current = step;
    if (step === 0) {
      set("target", "wave");
      set("kinks", [0.4]);
      set("parts", true);
    } else if (step === 1 && state.kinks.length < 1) set("kinks", [0.4]);
    else if (step === 4) {
      set("target", "step");
      set("kinks", evenKinks(3).map(round));
      set("parts", false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const target = targets[state.target];
  const net = useMemo(() => fitOutputLayer(state.kinks, target.f), [state.kinks, target]);
  const error = mse(net, target.f);
  const worst = maxError(net, target.f);

  const x = linearScale(X_RANGE, [44, W - 20]);
  const y = linearScale([-2.2, 2.2], [H - 70, 16]);
  const BASE = H - 30;
  const path = (g: (v: number) => number) =>
    Array.from({ length: 241 }, (_, i) => {
      const v = X_RANGE[0] + ((X_RANGE[1] - X_RANGE[0]) * i) / 240;
      return `${i ? "L" : "M"} ${x(v).toFixed(1)} ${y(g(v)).toFixed(1)}`;
    }).join(" ");
  const gap =
    path((v) => evaluate(net, v)) +
    " " +
    Array.from({ length: 241 }, (_, i) => {
      const v = X_RANGE[1] - ((X_RANGE[1] - X_RANGE[0]) * i) / 240;
      return `L ${x(v).toFixed(1)} ${y(target.f(v)).toFixed(1)}`;
    }).join(" ") +
    " Z";

  const train = (k: number) => {
    let kinks = state.kinks;
    for (let i = 0; i < k; i++) kinks = trainStep(kinks, target.f);
    set("kinks", kinks.map(round));
  };

  const description = useThrottledValue(
    `${state.kinks.length} ReLU hinge${state.kinks.length === 1 ? "" : "s"} fitting the ${target.label.toLowerCase()} curve. Mean squared error ${formatNumber(error, 4)}, largest gap ${formatNumber(worst, 3)}. Kinks at ${state.kinks.map((c) => formatNumber(c)).join(", ") || "none"}.`,
  );

  return (
    <SceneLayout
      label="A target curve and a one-hidden-layer ReLU network fitting it"
      description={description}
      stage={
        <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full touch-none select-none" role="img" aria-label="Target curve, the network's piecewise-linear fit, and draggable kinks">
          <defs>
            <clipPath id={clipId}>
              <rect x={x(X_RANGE[0])} y={y(2.2)} width={x(X_RANGE[1]) - x(X_RANGE[0])} height={y(-2.2) - y(2.2)} />
            </clipPath>
          </defs>
          {[-3, -2, -1, 0, 1, 2, 3].map((t) => (
            <g key={t}>
              <line x1={x(t)} y1={y(2.2)} x2={x(t)} y2={y(-2.2)} stroke="var(--viz-grid)" strokeOpacity={t === 0 ? 1 : 0.5} />
              <text x={x(t)} y={y(-2.2) + 16} textAnchor="middle" className="font-mono text-[11px]" fill="var(--color-ink-faint)">
                {t < 0 ? `−${-t}` : t}
              </text>
            </g>
          ))}
          {[-2, -1, 0, 1, 2].map((t) => (
            <g key={`y${t}`}>
              <line x1={x(X_RANGE[0])} y1={y(t)} x2={x(X_RANGE[1])} y2={y(t)} stroke={t === 0 ? "var(--color-line-strong)" : "var(--viz-grid)"} strokeOpacity={t === 0 ? 1 : 0.5} />
              <text x={x(X_RANGE[0]) - 8} y={y(t) + 4} textAnchor="end" className="font-mono text-[11px]" fill="var(--color-ink-faint)">
                {t < 0 ? `−${-t}` : t}
              </text>
            </g>
          ))}
          <g clipPath={`url(#${clipId})`}>
            <path d={gap} fill="var(--counter)" fillOpacity="0.18" />
            {state.parts
              ? state.kinks.map((c, k) => (
                  <path key={k} d={path((v) => net.weights[k] * relu(v - c))} fill="none" stroke="var(--color-ink-muted)" strokeOpacity="0.45" strokeWidth="1.2" strokeDasharray="4 3" />
                ))
              : null}
            <path d={path(target.f)} fill="none" stroke="var(--color-ink)" strokeOpacity="0.6" strokeWidth="2" />
            <path d={path((v) => evaluate(net, v))} fill="none" stroke="var(--accent)" strokeWidth="2.5" />
          </g>
          {/* Kinks: a guide up to the curve, and a handle on the baseline. */}
          <line x1={x(X_RANGE[0])} y1={BASE} x2={x(X_RANGE[1])} y2={BASE} stroke="var(--color-line-strong)" />
          <text x={x(X_RANGE[0])} y={BASE - 10} className="font-mono text-[11px]" fill="var(--color-ink-faint)">
            kinks
          </text>
          {state.kinks.map((c, k) => (
            <g key={k}>
              <line x1={x(c)} y1={BASE} x2={x(c)} y2={y(evaluate(net, c))} stroke="var(--accent)" strokeOpacity="0.35" strokeDasharray="2 4" />
              <circle cx={x(c)} cy={y(evaluate(net, c))} r={4} fill="var(--accent)" />
              <Handle
                svgRef={svgRef}
                x={x(c)}
                y={BASE}
                axis="x"
                r={7}
                keyStep={(x(1) - x(0)) * 0.05}
                label={`Kink of hinge ${k + 1}`}
                valueText={`at x = ${formatNumber(c)}, slope changes by ${formatNumber(net.weights[k])}`}
                onMove={(px) => {
                  const next = [...state.kinks];
                  next[k] = round(Math.max(X_RANGE[0], Math.min(X_RANGE[1], x.invert(px))));
                  set("kinks", next);
                }}
              />
            </g>
          ))}
        </svg>
      }
      readouts={
        <ReadoutGrid>
          <Readout label="hinges" value={String(state.kinks.length)} tone="accent" />
          <Readout label="squared error" value={formatNumber(error, 4)} tone="counter" />
          <Readout label="largest gap" value={formatNumber(worst, 3)} />
          <Readout label="parameters" value={String(3 * state.kinks.length + 2)} tone="muted" />
        </ReadoutGrid>
      }
      controls={
        <>
          <Segmented label="Target" value={state.target} options={targetIds.map((id) => ({ value: id, label: targets[id].label }))} onChange={(value) => set("target", value)} />
          <ControlGroup title="Hinges">
            <div className="flex flex-wrap gap-2">
              <ActionButton
                variant="primary"
                disabled={state.kinks.length >= MAX_HINGES}
                onClick={() => set("kinks", [...state.kinks, round(bestNewKink(state.kinks, target.f))])}
              >
                Add a hinge
              </ActionButton>
              <ActionButton disabled={state.kinks.length === 0} onClick={() => set("kinks", state.kinks.slice(0, -1))}>
                Remove one
              </ActionButton>
            </div>
            <Toggle label="Show each hinge" checked={state.parts} onChange={(value) => set("parts", value)} />
          </ControlGroup>
          <ControlGroup title="Train">
            <div className="flex flex-wrap gap-2">
              <ActionButton disabled={state.kinks.length === 0} onClick={() => train(10)}>
                10 steps
              </ActionButton>
              <ActionButton disabled={state.kinks.length === 0} onClick={() => train(200)}>
                200 steps
              </ActionButton>
            </div>
          </ControlGroup>
          <ActionButton onClick={reset}>Reset</ActionButton>
        </>
      }
      note="Drag the kinks along the bottom. For any kinks you choose, the output weights are solved exactly, so the accent curve is always the best this arrangement can do. A new hinge goes wherever it lowers the error most; training slides the kinks downhill."
    />
  );
}
