"use client";

import { useEffect, useId, useMemo, useRef } from "react";
import { useLesson } from "@/features/lesson/context";
import { ActionButton, ControlGroup, Readout, ReadoutGrid, Segmented, Toggle } from "@/viz/kit/controls";
import { useCanvas2D, useThrottledValue } from "@/viz/kit/hooks";
import type { Vec2 } from "@/viz/kit/math/vec";
import { createPlane, PlaneGrid } from "@/viz/kit/plane";
import { formatNumber } from "@/viz/kit/scale";
import { SceneLayout } from "@/viz/kit/SceneLayout";
import { ArrowMarker, Handle } from "@/viz/kit/svg";
import { mixRgba, readPalette, type VizPalette } from "@/viz/kit/tokens";
import { boolParam, enumParam, intParam, useUrlState, vectorParam } from "@/viz/kit/useUrlState";
import {
  accuracy,
  crossEntropy,
  descendLinear,
  descendLogistic,
  fitLogistic,
  labelOf,
  leastSquares,
  logit,
  makeClassData,
  makeLinearData,
  predict,
  probability,
  rSquared,
  sse,
  type Classifier,
  type Line,
} from "./model";

const S = 600;
const plane = createPlane(S, 100, 2.8);
const { toX, toY, unit, limit } = plane;
const N_LINEAR = 8;
const N_CLASS = 14;
const LAMBDA = 0.01;
/** Arrow length in maths units is ‖w‖ / ARROW. */
const ARROW = 2;
const ANCHOR_X = 2;

const modes = ["linear", "logistic"] as const;
type Mode = (typeof modes)[number];

const flat = (points: readonly Vec2[]) => points.flat();
const pairs = (values: readonly number[]): Vec2[] => Array.from({ length: values.length / 2 }, (_, i) => [values[2 * i], values[2 * i + 1]] as Vec2);
const r2 = (v: number) => Math.round(v * 100) / 100;
const clamp = (v: number) => Math.max(-limit, Math.min(limit, v));

/** The line through the two handles at x = ∓ANCHOR_X. */
const lineFrom = ([left, right]: readonly number[]): Line => ({ slope: (right - left) / (2 * ANCHOR_X), intercept: (left + right) / 2 });
const handlesFrom = (line: Line) => [r2(clamp(predict(line, -ANCHOR_X))), r2(clamp(predict(line, ANCHOR_X)))];

/** A long segment along w · x + b = c (the root svg clips it to the plane). */
function levelLine(c: Classifier, level: number): [Vec2, Vec2] | null {
  const n2 = c.w[0] ** 2 + c.w[1] ** 2;
  if (n2 < 1e-9) return null;
  const k = (level - c.b) / n2;
  const p: Vec2 = [c.w[0] * k, c.w[1] * k];
  const n = Math.sqrt(n2);
  const d: Vec2 = [-c.w[1] / n, c.w[0] / n];
  return [
    [p[0] - 12 * d[0], p[1] - 12 * d[1]],
    [p[0] + 12 * d[0], p[1] + 12 * d[1]],
  ];
}

export default function RegressionScene() {
  const arrowId = useId();
  const svgRef = useRef<SVGSVGElement | null>(null);
  const { step } = useLesson();
  const [state, set, reset] = useUrlState({
    mode: enumParam<Mode>("linear", modes),
    pts: vectorParam(flat(makeLinearData(N_LINEAR, 4))),
    line: vectorParam([0.9, -0.3]),
    ls: boolParam(false),
    outlier: boolParam(false),
    out: vectorParam([2.2, -2.4]),
    cls: vectorParam(flat(makeClassData(N_CLASS, 3))),
    anchor: vectorParam([0.4, -0.6]),
    w: vectorParam([1.2, -0.5]),
    best: boolParam(false),
    seed: intParam(0, 0, 1e6),
  });

  // Steps set the scene up, except on first load at step 1, so a shared link keeps its settings.
  const appliedStep = useRef(0);
  useEffect(() => {
    if (step === appliedStep.current) return;
    appliedStep.current = step;
    const plan: [Mode, boolean, boolean, boolean][] = [
      ["linear", false, false, false],
      ["linear", true, false, false],
      ["linear", true, true, false],
      ["logistic", false, false, false],
      ["logistic", false, false, true],
    ];
    const [mode, ls, outlier, best] = plan[Math.min(step, plan.length - 1)];
    set("mode", mode);
    set("ls", ls);
    set("outlier", outlier);
    set("best", best);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const linear = state.mode === "linear";

  // Linear.
  const basePoints = useMemo(() => pairs(state.pts), [state.pts]);
  const points = useMemo(() => (state.outlier ? [...basePoints, [state.out[0], state.out[1]] as Vec2] : basePoints), [basePoints, state.outlier, state.out]);
  const line = lineFrom(state.line);
  const fit = leastSquares(points);
  const area = sse(points, line);
  const bestArea = sse(points, fit);

  // Logistic.
  const cls = useMemo(() => pairs(state.cls), [state.cls]);
  const w: Vec2 = [state.w[0], state.w[1]];
  const classifier: Classifier = { w, b: -(w[0] * state.anchor[0] + w[1] * state.anchor[1]) };
  const fitted = useMemo(() => fitLogistic(cls, LAMBDA), [cls]);
  const loss = crossEntropy(cls, classifier);
  const bestLoss = crossEntropy(cls, fitted);
  const acc = accuracy(cls, classifier);

  const setClassifier = (c: Classifier) => {
    // Anchor the boundary at the point on it closest to the data's centre.
    const n2 = c.w[0] ** 2 + c.w[1] ** 2 || 1;
    const m: Vec2 = [cls.reduce((a, p) => a + p[0], 0) / cls.length, cls.reduce((a, p) => a + p[1], 0) / cls.length];
    const off = (c.w[0] * m[0] + c.w[1] * m[1] + c.b) / n2;
    set("anchor", [r2(clamp(m[0] - off * c.w[0])), r2(clamp(m[1] - off * c.w[1]))]);
    set("w", [Math.round(c.w[0] * 1000) / 1000, Math.round(c.w[1] * 1000) / 1000]);
  };

  // Probability field under the plane (logistic mode only).
  const palette = useRef<VizPalette | null>(null);
  const offscreen = useRef<HTMLCanvasElement | null>(null);
  const FIELD = 120;
  const { canvasRef, redraw } = useCanvas2D((ctx, size) => {
    ctx.clearRect(0, 0, size.width, size.height);
    if (linear) return;
    const el = canvasRef.current!;
    if (!palette.current) palette.current = readPalette(el);
    const p = palette.current;
    if (!offscreen.current) {
      offscreen.current = document.createElement("canvas");
      offscreen.current.width = FIELD;
      offscreen.current.height = FIELD;
    }
    const off = offscreen.current.getContext("2d")!;
    const img = off.createImageData(FIELD, FIELD);
    const reach = S / 2 / unit;
    for (let j = 0; j < FIELD; j++) {
      const y = reach - (2 * reach * (j + 0.5)) / FIELD;
      for (let i = 0; i < FIELD; i++) {
        const x = -reach + (2 * reach * (i + 0.5)) / FIELD;
        const q = probability(classifier, [x, y]);
        const c = mixRgba(p.void, q >= 0.5 ? p.accent : p.counter, 0.05 + 0.34 * Math.abs(2 * q - 1));
        const k = (j * FIELD + i) * 4;
        img.data[k] = c.r;
        img.data[k + 1] = c.g;
        img.data[k + 2] = c.b;
        img.data[k + 3] = 255;
      }
    }
    off.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(offscreen.current, 0, 0, size.width, size.height);
  });
  const [fw1, fw2] = classifier.w;
  const fb = classifier.b;
  useEffect(() => {
    redraw();
  }, [redraw, linear, fw1, fw2, fb]);

  const description = useThrottledValue(
    linear
      ? `${points.length} points and the line y = ${formatNumber(line.slope)}x + ${formatNumber(line.intercept)}. The residual squares have total area ${formatNumber(area, 3)}; the least-squares line y = ${formatNumber(fit.slope)}x + ${formatNumber(fit.intercept)} has area ${formatNumber(bestArea, 3)}.`
      : `${cls.length} points in two classes. The classifier gets ${Math.round(acc * 100)}% right with cross-entropy ${formatNumber(loss, 3)} nats per point; the best fit reaches ${formatNumber(bestLoss, 3)}.`,
  );

  const pathOf = (seg: [Vec2, Vec2] | null) => (seg ? `M ${toX(seg[0][0])} ${toY(seg[0][1])} L ${toX(seg[1][0])} ${toY(seg[1][1])}` : "");
  const tip: Vec2 = [state.anchor[0] + w[0] / ARROW, state.anchor[1] + w[1] / ARROW];

  return (
    <SceneLayout
      label={linear ? "Points, a line, and each residual drawn as a square" : "Two classes of points under a logistic probability field"}
      description={description}
      stage={
        <div className="relative w-full" style={{ aspectRatio: "1 / 1" }}>
          <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full" aria-hidden="true" />
          <svg
            ref={svgRef}
            viewBox={`0 0 ${S} ${S}`}
            className="absolute inset-0 block h-full w-full touch-none select-none"
            role="img"
            aria-label={linear ? "Scatter plot with a fitted line and residual squares" : "Classification map with a decision boundary"}
          >
            <defs>
              <ArrowMarker id={arrowId} colour="var(--color-ink)" />
            </defs>
            <PlaneGrid plane={plane} />
            {linear ? (
              <>
                {/* Residual squares, extending towards the middle of the plane. */}
                <g aria-hidden="true">
                  {points.map(([x, y], i) => {
                    const yHat = predict(line, x);
                    const side = Math.abs(y - yHat) * unit;
                    const left = x > 0 ? toX(x) - side : toX(x);
                    return (
                      <g key={i}>
                        <rect x={left} y={toY(Math.max(y, yHat))} width={side} height={side} fill="var(--accent)" fillOpacity="0.16" stroke="var(--accent)" strokeOpacity="0.55" />
                        <line x1={toX(x)} y1={toY(y)} x2={toX(x)} y2={toY(yHat)} stroke="var(--accent)" strokeWidth="1.5" />
                      </g>
                    );
                  })}
                </g>
                {state.ls ? (
                  <path d={`M ${toX(-3)} ${toY(predict(fit, -3))} L ${toX(3)} ${toY(predict(fit, 3))}`} stroke="var(--counter)" strokeWidth="2" strokeDasharray="7 5" fill="none" />
                ) : null}
                <path d={`M ${toX(-3)} ${toY(predict(line, -3))} L ${toX(3)} ${toY(predict(line, 3))}`} stroke="var(--color-ink)" strokeWidth="2.5" fill="none" />
                {[0, 1].map((k) => (
                  <Handle
                    key={k}
                    svgRef={svgRef}
                    x={toX(k ? ANCHOR_X : -ANCHOR_X)}
                    y={toY(state.line[k])}
                    axis="y"
                    r={7}
                    colour="var(--color-ink)"
                    keyStep={5}
                    label={k ? "Right end of the line" : "Left end of the line"}
                    valueText={`y = ${formatNumber(state.line[k])} at x = ${k ? ANCHOR_X : -ANCHOR_X}`}
                    onMove={(px, py) => {
                      const next = [...state.line];
                      next[k] = plane.fromSvg(px, py)[1];
                      set("line", next);
                    }}
                  />
                ))}
                {basePoints.map(([x, y], i) => (
                  <Handle
                    key={`p${i}`}
                    svgRef={svgRef}
                    x={toX(x)}
                    y={toY(y)}
                    r={6}
                    keyStep={5}
                    label={`Point ${i + 1}`}
                    valueText={`(${formatNumber(x)}, ${formatNumber(y)}), residual ${formatNumber(y - predict(line, x))}`}
                    onMove={(px, py) => {
                      const next = [...state.pts];
                      [next[2 * i], next[2 * i + 1]] = plane.fromSvg(px, py);
                      set("pts", next);
                    }}
                  />
                ))}
                {state.outlier ? (
                  <Handle
                    svgRef={svgRef}
                    x={toX(state.out[0])}
                    y={toY(state.out[1])}
                    r={7}
                    colour="var(--counter)"
                    keyStep={5}
                    label="Outlier"
                    valueText={`(${formatNumber(state.out[0])}, ${formatNumber(state.out[1])})`}
                    onMove={(px, py) => set("out", [...plane.fromSvg(px, py)])}
                  />
                ) : null}
              </>
            ) : (
              <>
                {state.best ? <path d={pathOf(levelLine(fitted, 0))} stroke="var(--color-ink)" strokeOpacity="0.7" strokeWidth="2" strokeDasharray="7 5" fill="none" /> : null}
                {[0.1, 0.9].map((q) => (
                  <path key={q} d={pathOf(levelLine(classifier, logit(q)))} stroke="var(--color-ink)" strokeOpacity="0.35" strokeWidth="1" strokeDasharray="2 4" fill="none" />
                ))}
                <path d={pathOf(levelLine(classifier, 0))} stroke="var(--color-ink)" strokeWidth="2.5" fill="none" />
                {/* Surprise rings: radius grows with −ln p(true class). */}
                <g aria-hidden="true">
                  {cls.map((point, i) => {
                    const q = probability(classifier, point);
                    const surprise = -Math.log(Math.max(1e-6, labelOf(i, cls.length) ? q : 1 - q));
                    return <circle key={i} cx={toX(point[0])} cy={toY(point[1])} r={8 + Math.min(30, 9 * surprise)} fill="none" stroke="var(--color-ink)" strokeOpacity={0.15 + Math.min(0.5, 0.15 * surprise)} />;
                  })}
                </g>
                {cls.map(([x, y], i) => {
                  const label = labelOf(i, cls.length);
                  return (
                    <Handle
                      key={`c${i}`}
                      svgRef={svgRef}
                      x={toX(x)}
                      y={toY(y)}
                      r={6}
                      colour={label ? "var(--accent)" : "var(--counter)"}
                      keyStep={5}
                      label={`Class ${label} point ${i + 1}`}
                      valueText={`(${formatNumber(x)}, ${formatNumber(y)}), model gives class 1 probability ${formatNumber(probability(classifier, [x, y]))}`}
                      onMove={(px, py) => {
                        const next = [...state.cls];
                        [next[2 * i], next[2 * i + 1]] = plane.fromSvg(px, py);
                        set("cls", next);
                      }}
                    />
                  );
                })}
                <line x1={toX(state.anchor[0])} y1={toY(state.anchor[1])} x2={toX(tip[0])} y2={toY(tip[1])} stroke="var(--color-ink)" strokeWidth="2" markerEnd={`url(#${arrowId})`} />
                <Handle
                  svgRef={svgRef}
                  x={toX(state.anchor[0])}
                  y={toY(state.anchor[1])}
                  r={7}
                  colour="var(--color-ink)"
                  keyStep={5}
                  label="Move the decision boundary"
                  valueText={`boundary through (${formatNumber(state.anchor[0])}, ${formatNumber(state.anchor[1])})`}
                  onMove={(px, py) => set("anchor", [...plane.fromSvg(px, py)])}
                />
                <Handle
                  svgRef={svgRef}
                  x={toX(tip[0])}
                  y={toY(tip[1])}
                  r={6}
                  colour="var(--color-ink-muted)"
                  keyStep={5}
                  label="Weight vector: direction and steepness"
                  valueText={`w = (${formatNumber(w[0])}, ${formatNumber(w[1])}), length ${formatNumber(Math.hypot(...w))}`}
                  onMove={(px, py) => {
                    const [x, y] = plane.fromSvg(px, py);
                    let w1 = (x - state.anchor[0]) * ARROW;
                    let w2 = (y - state.anchor[1]) * ARROW;
                    const len = Math.hypot(w1, w2);
                    if (len < 0.3) {
                      const k = len > 1e-9 ? 0.3 / len : 0;
                      [w1, w2] = k ? [w1 * k, w2 * k] : [0.3, 0];
                    }
                    set("w", [r2(w1), r2(w2)]);
                  }}
                />
              </>
            )}
          </svg>
        </div>
      }
      readouts={
        linear ? (
          <ReadoutGrid>
            <Readout label="your square area" value={formatNumber(area, 2)} tone="accent" />
            <Readout label="least squares" value={formatNumber(bestArea, 2)} tone="counter" />
            <Readout label="slope" value={formatNumber(line.slope, 2)} />
            <Readout label="intercept" value={formatNumber(line.intercept, 2)} />
            <Readout label="R²" value={formatNumber(rSquared(points, line), 2)} tone="muted" />
            <Readout label="points" value={String(points.length)} tone="muted" />
          </ReadoutGrid>
        ) : (
          <ReadoutGrid>
            <Readout label="cross-entropy (nats)" value={formatNumber(loss, 3)} tone="accent" />
            <Readout label="best fit" value={formatNumber(bestLoss, 3)} tone="counter" />
            <Readout label="accuracy" value={`${Math.round(acc * 100)}%`} />
            <Readout label="‖w‖ steepness" value={formatNumber(Math.hypot(...w), 2)} />
          </ReadoutGrid>
        )
      }
      controls={
        <>
          <Segmented
            label="Model"
            value={state.mode}
            options={[
              { value: "linear", label: "Linear" },
              { value: "logistic", label: "Logistic" },
            ]}
            onChange={(value) => set("mode", value)}
          />
          {linear ? (
            <>
              <ControlGroup title="Fit">
                <div className="flex flex-wrap gap-2">
                  <ActionButton variant="primary" onClick={() => set("line", handlesFrom(descendLinear(points, line, 0.08, 1)))}>
                    Step downhill
                  </ActionButton>
                  <ActionButton onClick={() => set("line", handlesFrom(descendLinear(points, line, 0.08, 20)))}>20 steps</ActionButton>
                  <ActionButton onClick={() => set("line", handlesFrom(fit))}>Least squares</ActionButton>
                </div>
                <Toggle label="Show the least-squares line" checked={state.ls} onChange={(value) => set("ls", value)} />
              </ControlGroup>
              <ControlGroup title="Data">
                <Toggle label="Add an outlier" checked={state.outlier} onChange={(value) => set("outlier", value)} />
                <ActionButton
                  onClick={() => {
                    set("seed", state.seed + 1);
                    set("pts", flat(makeLinearData(N_LINEAR, 100 + state.seed)));
                  }}
                >
                  New data
                </ActionButton>
              </ControlGroup>
            </>
          ) : (
            <>
              <ControlGroup title="Fit">
                <div className="flex flex-wrap gap-2">
                  <ActionButton variant="primary" onClick={() => setClassifier(descendLogistic(cls, classifier, 1, 1))}>
                    Step downhill
                  </ActionButton>
                  <ActionButton onClick={() => setClassifier(descendLogistic(cls, classifier, 1, 20))}>20 steps</ActionButton>
                  <ActionButton onClick={() => setClassifier(fitted)}>Best fit</ActionButton>
                </div>
                <Toggle label="Show the best boundary" checked={state.best} onChange={(value) => set("best", value)} />
              </ControlGroup>
              <ControlGroup title="Data">
                <ActionButton
                  onClick={() => {
                    set("seed", state.seed + 1);
                    set("cls", flat(makeClassData(N_CLASS, 100 + state.seed)));
                  }}
                >
                  New data
                </ActionButton>
              </ControlGroup>
            </>
          )}
          <ActionButton onClick={reset}>Reset</ActionButton>
        </>
      }
      note={
        linear
          ? "Drag the points or the two white handles on the line. Each residual is drawn as a real square: least squares makes their total area as small as it can be."
          : "Drag the points, the boundary's white handle, or the arrow tip (the weight vector w: its direction turns the boundary, its length sets how sharply the probability changes). Rings grow with each point's surprise, −ln p(its class)."
      }
    />
  );
}
