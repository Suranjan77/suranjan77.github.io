"use client";

import { useEffect, useMemo, useRef } from "react";
import { useLesson } from "@/features/lesson/context";
import { ActionButton, ControlGroup, Readout, ReadoutGrid, Segmented, Slider, Toggle } from "@/viz/kit/controls";
import { useThrottledValue } from "@/viz/kit/hooks";
import { createPlane, PlaneGrid, polygonPath } from "@/viz/kit/plane";
import { formatNumber, linearScale } from "@/viz/kit/scale";
import { SceneLayout } from "@/viz/kit/SceneLayout";
import { Handle } from "@/viz/kit/svg";
import { boolParam, enumParam, intParam, useUrlState, vectorParam } from "@/viz/kit/useUrlState";
import { makeBlobs } from "../shared/data";
import { classColour, RegionCanvas } from "../shared/RegionCanvas";
import { accuracy, classify, metricLabels, metrics, trainingAccuracy, unitBall, type Metric } from "./model";

const S = 600;
const plane = createPlane(S, 100, 2.8);
const MAX_K = 75;
const KS = Array.from({ length: (MAX_K + 1) / 2 }, (_, i) => 2 * i + 1);
const CHART = { w: 600, h: 150, left: 44, right: 584, top: 18, bottom: 118 };
const CLASS_NAMES = ["class A", "class B", "class C"];

export default function KNearestNeighboursScene() {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const { step } = useLesson();
  const [state, set, reset] = useUrlState({
    k: intParam(1, 1, MAX_K),
    metric: enumParam<Metric>("l2", metrics),
    query: vectorParam([0.25, 0.1]),
    regions: boolParam(false),
    test: boolParam(false),
    seed: intParam(2, 0, 1e6),
  });

  const appliedStep = useRef(0);
  useEffect(() => {
    if (step === appliedStep.current) return;
    appliedStep.current = step;
    const plan: [number, Metric, boolean][] = [
      [1, "l2", false],
      [1, "l2", true],
      [15, "l2", true],
      [MAX_K, "l2", true],
      [9, "l1", true],
    ];
    const [k, metric, regions] = plan[Math.min(step, plan.length - 1)];
    set("k", k);
    set("metric", metric);
    set("regions", regions);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const train = useMemo(() => makeBlobs(state.seed, 30), [state.seed]);
  const test = useMemo(() => makeBlobs(state.seed + 500, 100), [state.seed]);
  const vote = classify(train, state.query[0], state.query[1], state.k, state.metric);
  const curve = useMemo(
    () => KS.map((k) => ({ k, test: accuracy(train, test, k, state.metric), train: trainingAccuracy(train, k, state.metric) })),
    [train, test, state.metric],
  );
  const testAcc = accuracy(train, test, state.k, state.metric);
  const trainAcc = trainingAccuracy(train, state.k, state.metric);
  const best = curve.reduce((a, b) => (b.test > a.test ? b : a));

  const region = (x: number, y: number) => {
    if (!state.regions) return null;
    const v = classify(train, x, y, state.k, state.metric);
    return { c: v.label, strength: Math.max(0, (v.votes[v.label] / state.k - 1 / 3) * 1.5) };
  };

  const ball = unitBall(state.metric).map(([x, y]) => [state.query[0] + vote.radius * x, state.query[1] + vote.radius * y] as [number, number]);
  const neighbourSet = new Set(vote.neighbours);
  const kx = linearScale([1, MAX_K], [CHART.left, CHART.right]);
  const ay = linearScale([0.7, 1], [CHART.bottom, CHART.top]);
  const line = (key: "test" | "train") => curve.map((c, i) => `${i ? "L" : "M"} ${kx(c.k).toFixed(1)} ${ay(Math.max(0.7, c[key])).toFixed(1)}`).join(" ");

  const description = useThrottledValue(
    `Query at (${formatNumber(state.query[0])}, ${formatNumber(state.query[1])}). Its ${state.k} nearest neighbours by ${metricLabels[state.metric]} distance vote ${vote.votes.join(", ")} for classes A, B, C, so it is labelled ${CLASS_NAMES[vote.label]}. ` +
      `Training accuracy ${Math.round(trainAcc * 100)}%, accuracy on ${test.length} unseen points ${Math.round(testAcc * 100)}%. The best k for unseen points is ${best.k}.`,
  );

  return (
    <SceneLayout
      label="Labelled points in three classes, a draggable query and its k nearest neighbours"
      description={description}
      stage={
        <div className="grid gap-3">
          <div className="relative w-full" style={{ aspectRatio: "1 / 1" }}>
            <RegionCanvas region={region} version={`${state.regions}-${state.k}-${state.metric}-${state.seed}`} />
            <svg ref={svgRef} viewBox={`0 0 ${S} ${S}`} className="absolute inset-0 block h-full w-full touch-none select-none" role="img" aria-label="Plane of training points with the query, its neighbourhood and the decision regions">
              <PlaneGrid plane={plane} />
              {state.test
                ? test.map((p, i) => <circle key={`t${i}`} cx={plane.toX(p.x)} cy={plane.toY(p.y)} r={3} fill="none" stroke={classColour(p.c)} strokeOpacity="0.55" />)
                : null}
              <path d={polygonPath(plane, ball)} fill="var(--color-ink)" fillOpacity="0.05" stroke="var(--color-ink)" strokeOpacity="0.6" strokeDasharray="5 4" />
              {vote.neighbours.map((i) => (
                <line key={`n${i}`} x1={plane.toX(state.query[0])} y1={plane.toY(state.query[1])} x2={plane.toX(train[i].x)} y2={plane.toY(train[i].y)} stroke="var(--color-ink)" strokeOpacity="0.35" />
              ))}
              {train.map((p, i) => (
                <g key={i}>
                  {neighbourSet.has(i) ? <circle cx={plane.toX(p.x)} cy={plane.toY(p.y)} r={9} fill="none" stroke="var(--color-ink)" strokeWidth="1.5" /> : null}
                  <circle cx={plane.toX(p.x)} cy={plane.toY(p.y)} r={5} fill={classColour(p.c)} stroke="var(--color-void)" strokeWidth="1.2" />
                </g>
              ))}
              <Handle
                svgRef={svgRef}
                x={plane.toX(state.query[0])}
                y={plane.toY(state.query[1])}
                colour={classColour(vote.label)}
                label="Query point"
                valueText={`at (${formatNumber(state.query[0])}, ${formatNumber(state.query[1])}), labelled ${CLASS_NAMES[vote.label]}`}
                onMove={(px, py) => set("query", [...plane.fromSvg(px, py)])}
              />
            </svg>
          </div>
          <svg viewBox={`0 0 ${CHART.w} ${CHART.h}`} className="block h-auto w-full" role="img" aria-label={`Accuracy against k: best on unseen points at k = ${best.k}`}>
            {[0.7, 0.8, 0.9, 1].map((v) => (
              <g key={v}>
                <line x1={CHART.left} y1={ay(v)} x2={CHART.right} y2={ay(v)} stroke="var(--viz-grid)" />
                <text x={CHART.left - 8} y={ay(v) + 4} textAnchor="end" className="font-mono text-[11px]" fill="var(--color-ink-faint)">
                  {Math.round(v * 100)}%
                </text>
              </g>
            ))}
            {[1, 15, 30, 45, 60, 75].map((k) => (
              <text key={k} x={kx(k)} y={CHART.bottom + 16} textAnchor="middle" className="font-mono text-[11px]" fill="var(--color-ink-faint)">
                {k}
              </text>
            ))}
            <text x={CHART.right} y={CHART.bottom + 32} textAnchor="end" className="font-mono text-[11px]" fill="var(--color-ink-faint)">
              k (neighbours asked)
            </text>
            <path d={line("train")} fill="none" stroke="var(--color-ink-muted)" strokeWidth="1.5" strokeDasharray="5 4" />
            <path d={line("test")} fill="none" stroke="var(--accent)" strokeWidth="2.4" />
            <line x1={kx(state.k)} y1={CHART.top} x2={kx(state.k)} y2={CHART.bottom} stroke="var(--color-ink)" strokeOpacity="0.4" />
            <circle cx={kx(state.k)} cy={ay(Math.max(0.7, testAcc))} r={4} fill="var(--accent)" />
            <text x={CHART.right - 150} y={CHART.bottom - 8} textAnchor="end" className="font-mono text-[11px]" fill="var(--accent)">
              unseen points
            </text>
            <text x={CHART.right} y={CHART.bottom - 8} textAnchor="end" className="font-mono text-[11px]" fill="var(--color-ink-muted)">
              - - training points
            </text>
          </svg>
        </div>
      }
      readouts={
        <ReadoutGrid>
          <Readout label="votes A · B · C" value={vote.votes.join(" · ")} />
          <Readout label="label" value={CLASS_NAMES[vote.label]} tone={vote.label === 1 ? "counter" : vote.label === 0 ? "accent" : undefined} />
          <Readout label="training accuracy" value={`${Math.round(trainAcc * 100)}%`} tone="muted" />
          <Readout label="unseen accuracy" value={`${Math.round(testAcc * 100)}%`} tone="accent" />
        </ReadoutGrid>
      }
      controls={
        <>
          <Slider label="k, neighbours asked" value={state.k} min={1} max={MAX_K} step={2} onChange={(v) => set("k", v)} format={(v) => String(v)} />
          <Segmented label="Distance" value={state.metric} options={metrics.map((m) => ({ value: m, label: m === "l2" ? "L2" : m === "l1" ? "L1" : "L∞" }))} onChange={(v) => set("metric", v)} />
          <ControlGroup title="Show">
            <Toggle label="Decision regions" checked={state.regions} onChange={(v) => set("regions", v)} />
            <Toggle label="Unseen test points (rings)" checked={state.test} onChange={(v) => set("test", v)} />
          </ControlGroup>
          <ControlGroup title="Data">
            <ActionButton onClick={() => set("seed", state.seed + 1)}>New data</ActionButton>
          </ControlGroup>
          <ActionButton onClick={reset}>Reset</ActionButton>
        </>
      }
      note="Drag the query anywhere. The dashed shape is its k-ball: every point inside it votes. Accuracy on unseen points is measured on 300 fresh points from the same three blobs; training accuracy lets each training point count as its own neighbour."
    />
  );
}
