"use client";

import { useEffect, useMemo, useRef } from "react";
import { useLesson } from "@/features/lesson/context";
import { ActionButton, ControlGroup, Readout, ReadoutGrid, Segmented, Slider } from "@/viz/kit/controls";
import { useThrottledValue } from "@/viz/kit/hooks";
import { contourSegments, sampleGrid } from "@/viz/kit/math/contour";
import { createPlane, PlaneGrid } from "@/viz/kit/plane";
import { formatNumber } from "@/viz/kit/scale";
import { SceneLayout } from "@/viz/kit/SceneLayout";
import { Handle } from "@/viz/kit/svg";
import { enumParam, numberParam, useUrlState, vectorParam } from "@/viz/kit/useUrlState";
import { accuracyOf, flatten, makeMoons, makeTwoBlobs, unflatten } from "../shared/data";
import { classColour, RegionCanvas } from "../shared/RegionCanvas";
import { decision, kernels, marginViolations, marginWidth, predictClass, supportVectors, trainSvm, type KernelId } from "./model";

const S = 600;
const plane = createPlane(S, 100, 2.8);
const REACH = 3;
const N = 61;

const datasets = ["blobs", "moons"] as const;
type DatasetId = (typeof datasets)[number];
const round2 = (v: number) => Math.round(v * 100) / 100;
const dataFor = (id: DatasetId) =>
  flatten((id === "blobs" ? makeTwoBlobs(4, 10, 2.9, 0.6) : makeMoons(3, 12, 0.15)).map((p) => ({ x: round2(p.x), y: round2(p.y), c: p.c })));
const kernelLabels: Record<KernelId, string> = { linear: "Linear", poly: "Cubic", rbf: "RBF" };

export default function SupportVectorScene() {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const { step } = useLesson();
  const [state, set, reset] = useUrlState({
    data: enumParam<DatasetId>("blobs", datasets),
    pts: vectorParam(dataFor("blobs")),
    kernel: enumParam<KernelId>("linear", kernels),
    logC: numberParam(3, -2, 3, 2),
    logGamma: numberParam(0, -1.5, 1.5, 2),
  });

  const appliedStep = useRef(0);
  useEffect(() => {
    if (step === appliedStep.current) return;
    appliedStep.current = step;
    const plan: [DatasetId, KernelId, number, number][] = [
      ["blobs", "linear", 3, 0],
      ["blobs", "linear", 3, 0],
      ["blobs", "linear", -1.3, 0],
      ["moons", "linear", 1, 0],
      ["moons", "rbf", 1, 0],
    ];
    const [data, kernel, logC, logGamma] = plan[Math.min(step, plan.length - 1)];
    if (data !== state.data || step === 0) {
      set("data", data);
      set("pts", dataFor(data));
    }
    set("kernel", kernel);
    set("logC", logC);
    set("logGamma", logGamma);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const points = useMemo(() => unflatten(state.pts), [state.pts]);
  const C = 10 ** state.logC;
  const gamma = 10 ** state.logGamma;
  const svm = useMemo(() => trainSvm(points, { id: state.kernel, gamma, degree: 3 }, C), [points, state.kernel, gamma, C]);
  const sv = new Set(supportVectors(svm));
  const linear = state.kernel === "linear";
  const width = linear ? marginWidth(svm) : NaN;
  const violations = marginViolations(svm);
  const acc = accuracyOf(points, (x, y) => predictClass(svm, x, y));

  const contours = useMemo(() => {
    const grid = sampleGrid((x, y) => decision(svm, x, y), { x: [-REACH, REACH], y: [-REACH, REACH] }, N, N);
    const toPath = (level: number) =>
      contourSegments(grid, level)
        .map(([i0, j0, i1, j1]) => {
          const sx = (i: number) => plane.toX(-REACH + (2 * REACH * i) / (N - 1)).toFixed(1);
          const sy = (j: number) => plane.toY(REACH - (2 * REACH * j) / (N - 1)).toFixed(1);
          return `M ${sx(i0)} ${sy(j0)} L ${sx(i1)} ${sy(j1)}`;
        })
        .join(" ");
    return { zero: toPath(0), plus: toPath(1), minus: toPath(-1) };
  }, [svm]);

  const region = (x: number, y: number) => {
    const f = decision(svm, x, y);
    return { c: f >= 0 ? 1 : 0, strength: Math.min(1, Math.abs(f)) * 0.85 };
  };

  const description = useThrottledValue(
    `${kernelLabels[state.kernel]} kernel, C = ${formatNumber(C, 3)}${linear ? "" : `, γ = ${formatNumber(gamma, 3)}`}. ${sv.size} of ${points.length} points are support vectors; ${violations} lie inside the street or on the wrong side. ` +
      `${linear ? `The street is ${formatNumber(width, 3)} wide. ` : ""}Training accuracy ${Math.round(acc * 100)}%.`,
  );

  return (
    <SceneLayout
      label="Two classes of draggable points, the SVM boundary, its margins and support vectors"
      description={description}
      stage={
        <div className="relative w-full" style={{ aspectRatio: "1 / 1" }}>
          <RegionCanvas region={region} version={`${state.pts.join(",")}-${state.kernel}-${state.logC}-${state.logGamma}`} />
          <svg ref={svgRef} viewBox={`0 0 ${S} ${S}`} className="absolute inset-0 block h-full w-full touch-none select-none" role="img" aria-label="Decision boundary as a solid line, margins as dashed lines, support vectors ringed">
            <PlaneGrid plane={plane} />
            <path d={contours.minus} fill="none" stroke={classColour(0)} strokeWidth="1.6" strokeDasharray="6 5" />
            <path d={contours.plus} fill="none" stroke={classColour(1)} strokeWidth="1.6" strokeDasharray="6 5" />
            <path d={contours.zero} fill="none" stroke="var(--color-ink)" strokeWidth="2.4" />
            {points.map((p, i) => (
              <g key={i}>
                {sv.has(i) ? <circle cx={plane.toX(p.x)} cy={plane.toY(p.y)} r={12} fill="none" stroke="var(--color-ink)" strokeWidth="1.6" /> : null}
                <Handle
                  svgRef={svgRef}
                  x={plane.toX(p.x)}
                  y={plane.toY(p.y)}
                  r={6.5}
                  colour={classColour(p.c)}
                  label={`Point ${i + 1}, class ${p.c === 1 ? "+1" : "−1"}`}
                  valueText={`at (${formatNumber(p.x)}, ${formatNumber(p.y)})${sv.has(i) ? ", a support vector" : ""}`}
                  onMove={(px, py) => {
                    const [x, y] = plane.fromSvg(px, py);
                    const next = [...state.pts];
                    next[3 * i] = x;
                    next[3 * i + 1] = y;
                    set("pts", next);
                  }}
                />
              </g>
            ))}
          </svg>
        </div>
      }
      readouts={
        <ReadoutGrid>
          <Readout label="support vectors" value={`${sv.size} of ${points.length}`} tone="accent" />
          <Readout label="street width" value={linear ? formatNumber(width, 3) : "—"} />
          <Readout label="inside street or wrong side" value={String(violations)} tone="counter" />
          <Readout label="training accuracy" value={`${Math.round(acc * 100)}%`} tone="muted" />
        </ReadoutGrid>
      }
      controls={
        <>
          <Segmented
            label="Data"
            value={state.data}
            options={[
              { value: "blobs", label: "Two blobs" },
              { value: "moons", label: "Two moons" },
            ]}
            onChange={(v) => {
              set("data", v);
              set("pts", dataFor(v));
            }}
          />
          <Segmented label="Kernel" value={state.kernel} options={kernels.map((k) => ({ value: k, label: kernelLabels[k] }))} onChange={(v) => set("kernel", v)} />
          <ControlGroup title="Penalties">
            <Slider label="C, cost of a violation" value={state.logC} min={-2} max={3} step={0.1} onChange={(v) => set("logC", v)} format={(v) => formatNumber(10 ** v, v < 0 ? 3 : 1)} hint="log scale" />
            {linear ? null : (
              <Slider label="γ, kernel reach" value={state.logGamma} min={-1.5} max={1.5} step={0.1} onChange={(v) => set("logGamma", v)} format={(v) => formatNumber(10 ** v, 2)} hint="larger γ, more local" />
            )}
          </ControlGroup>
          <ActionButton onClick={reset}>Reset</ActionButton>
        </>
      }
      note="Every point is draggable, and the SVM is re-solved exactly (by sequential minimal optimisation) after each move. The solid line is f(x) = 0; the dashed lines are f(x) = ±1, the edges of the street. Ringed points are the support vectors."
    />
  );
}
