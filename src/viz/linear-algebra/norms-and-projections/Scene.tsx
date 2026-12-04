"use client";

import { useEffect, useRef } from "react";
import { useLesson } from "@/features/lesson/context";
import { ActionButton, ControlGroup, Readout, ReadoutGrid, Segmented, Slider } from "@/viz/kit/controls";
import { useThrottledValue } from "@/viz/kit/hooks";
import type { Vec2 } from "@/viz/kit/math/vec";
import { createPlane, PlaneGrid, polygonPath } from "@/viz/kit/plane";
import { formatNumber } from "@/viz/kit/scale";
import { SceneLayout } from "@/viz/kit/SceneLayout";
import { ArrowMarker, Handle } from "@/viz/kit/svg";
import { enumParam, numberParam, useUrlState, vectorParam } from "@/viz/kit/useUrlState";
import { ballOutline, formatP, lineThrough, lpNorm, minNormOnLine, nearestOnLine, pFromSlider, projectOntoLine } from "./model";

const plane = createPlane(600, 100, 2.8);
const { toX, toY, fromSvg, size: SIZE } = plane;
const modes = ["balls", "projection", "sparsity"] as const;
type Mode = (typeof modes)[number];
const modeForStep: Mode[] = ["balls", "balls", "projection", "sparsity"];
const references = [
  { p: 1, label: "L1" },
  { p: 2, label: "L2" },
  { p: Infinity, label: "L∞" },
];

const fmt = (v: Vec2) => `(${formatNumber(v[0])}, ${formatNumber(v[1])})`;

export default function NormsScene() {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const { step } = useLesson();
  const [state, set, reset] = useUrlState({
    mode: enumParam<Mode>("balls", modes),
    s: numberParam(0.5, 0, 1, 3),
    x: vectorParam([1.4, 0.9]),
    a: vectorParam([2.2, 0.8]),
    b: vectorParam([0.6, 1.9]),
    p1: vectorParam([2.3, 0.6]),
    p2: vectorParam([-0.4, 1.9]),
  });

  useEffect(() => {
    set("mode", modeForStep[step] ?? "balls");
    // Steps choose the mode; the control can still override it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const p = pFromSlider(state.s);
  const pText = formatP(p);
  const x = state.x as unknown as Vec2;
  const a = state.a as unknown as Vec2;
  const b = state.b as unknown as Vec2;
  const p1 = state.p1 as unknown as Vec2;
  const p2 = state.p2 as unknown as Vec2;

  // Projection mode.
  const proj = projectOntoLine(b, a);
  const nearP = nearestOnLine(b, a, p);

  // Sparsity mode.
  const { n, c } = lineThrough(p1, p2);
  const sparse = minNormOnLine(n, c, p);
  const sparseNorm = lpNorm(sparse, p);
  const zeros = sparse.filter((v) => Math.abs(v) < 1e-3).length;

  const description = useThrottledValue(
    state.mode === "balls"
      ? `Unit ball of the ${pText}-norm. The point x = ${fmt(x)} has L1 norm ${formatNumber(lpNorm(x, 1))}, L2 norm ${formatNumber(lpNorm(x, 2))} and L-infinity norm ${formatNumber(lpNorm(x, Infinity))}.`
      : state.mode === "projection"
        ? `The point b = ${fmt(b)} projects onto the line along a at ${fmt(proj.point)}, a distance of ${formatNumber(proj.distance)} away. Under the ${pText}-norm the nearest point is ${fmt(nearP.point)}.`
        : `The smallest ${pText}-norm point on the line is ${fmt(sparse)}, with ${zeros} weight${zeros === 1 ? "" : "s"} exactly zero.`,
  );

  const handleProps = { svgRef, keyStep: plane.unit * 0.05, r: 7 } as const;

  // Lines drawn across the whole plane.
  const span = (from: Vec2, dir: Vec2) => {
    const len = Math.hypot(...dir) || 1;
    const u: Vec2 = [dir[0] / len, dir[1] / len];
    return { x1: toX(from[0] - u[0] * 8), y1: toY(from[1] - u[1] * 8), x2: toX(from[0] + u[0] * 8), y2: toY(from[1] + u[1] * 8) };
  };

  let stage: React.ReactNode = null;
  if (state.mode === "balls") {
    const through = lpNorm(x, p);
    stage = (
      <>
        {references.map((ref) => (
          <g key={ref.label}>
            <path d={polygonPath(plane, ballOutline(ref.p))} fill="none" stroke="var(--color-ink-faint)" strokeOpacity="0.5" strokeDasharray="2 5" />
          </g>
        ))}
        <text x={toX(1) + 6} y={toY(0) - 8} className="font-mono text-[12px] max-sm:text-[18px]" fill="var(--color-ink-faint)">
          1
        </text>
        <path d={polygonPath(plane, ballOutline(p))} fill="var(--accent)" fillOpacity="0.14" stroke="var(--accent)" strokeWidth="2.5" />
        {through > 0.05 ? (
          <path d={polygonPath(plane, ballOutline(p, through))} fill="none" stroke="var(--accent)" strokeOpacity="0.55" strokeDasharray="5 5" />
        ) : null}
        <line x1={toX(0)} y1={toY(0)} x2={toX(x[0])} y2={toY(x[1])} stroke="var(--color-ink)" strokeWidth="2.5" markerEnd="url(#arrow-ink)" />
        <text x={toX(x[0]) + 14} y={toY(x[1]) - 12} className="font-display text-[24px] max-sm:text-[30px] italic" fill="var(--color-ink)">
          x
        </text>
        <Handle {...handleProps} x={toX(x[0])} y={toY(x[1])} colour="var(--color-ink)" label="Point x" valueText={`x = ${fmt(x)}`} onMove={(px, py) => set("x", [...fromSvg(px, py)])} />
      </>
    );
  } else if (state.mode === "projection") {
    const showP = Math.abs(p - 2) > 0.02;
    stage = (
      <>
        <line {...span([0, 0], a)} stroke="var(--counter)" strokeOpacity="0.45" />
        {/* The L2 ball round b just touches the line at the projection. */}
        <circle cx={toX(b[0])} cy={toY(b[1])} r={proj.distance * plane.unit} fill="none" stroke="var(--accent)" strokeOpacity="0.35" strokeDasharray="4 6" />
        {showP ? (
          <>
            <path
              d={polygonPath(plane, ballOutline(p, nearP.distance).map(([u, v]) => [u + b[0], v + b[1]] as Vec2))}
              fill="var(--color-ink)"
              fillOpacity="0.05"
              stroke="var(--color-ink-muted)"
              strokeDasharray="2 4"
            />
            <circle cx={toX(nearP.point[0])} cy={toY(nearP.point[1])} r="5" fill="var(--color-ink-muted)" />
          </>
        ) : null}
        <line x1={toX(0)} y1={toY(0)} x2={toX(a[0])} y2={toY(a[1])} stroke="var(--counter)" strokeWidth="3" markerEnd="url(#arrow-b)" />
        <line x1={toX(b[0])} y1={toY(b[1])} x2={toX(proj.point[0])} y2={toY(proj.point[1])} stroke="var(--accent)" strokeWidth="2" strokeDasharray="4 4" />
        <RightAngle at={proj.point} along={a} toward={proj.residual} />
        <circle cx={toX(proj.point[0])} cy={toY(proj.point[1])} r="6" fill="var(--accent)" />
        <text x={toX(a[0]) + 12} y={toY(a[1]) + 22} className="font-display text-[24px] max-sm:text-[30px] italic" fill="var(--counter)">
          a
        </text>
        <text x={toX(b[0]) + 14} y={toY(b[1]) - 12} className="font-display text-[24px] max-sm:text-[30px] italic" fill="var(--accent)">
          b
        </text>
        <Handle {...handleProps} x={toX(a[0])} y={toY(a[1])} colour="var(--counter)" label="Direction a of the line" valueText={`a = ${fmt(a)}`} onMove={(px, py) => set("a", [...fromSvg(px, py)])} />
        <Handle {...handleProps} x={toX(b[0])} y={toY(b[1])} label="Point b" valueText={`b = ${fmt(b)}`} onMove={(px, py) => set("b", [...fromSvg(px, py)])} />
      </>
    );
  } else {
    stage = (
      <>
        <line {...span(p1, [p2[0] - p1[0], p2[1] - p1[1]])} stroke="var(--counter)" strokeWidth="2" />
        {sparseNorm > 0.01 ? (
          <path d={polygonPath(plane, ballOutline(p, sparseNorm))} fill="var(--accent)" fillOpacity="0.16" stroke="var(--accent)" strokeWidth="2.5" />
        ) : null}
        <circle cx={toX(sparse[0])} cy={toY(sparse[1])} r="7" fill="var(--color-ink)" stroke="var(--color-void)" strokeWidth="2" />
        <text x={toX(sparse[0]) + 12} y={toY(sparse[1]) + 22} className="font-mono text-[13px] max-sm:text-[19px]" fill="var(--color-ink)">
          w* = {fmt(sparse)}
        </text>
        <text x={toX(2.65)} y={toY(0) - 8} textAnchor="end" className="font-mono text-[12px] max-sm:text-[18px]" fill="var(--color-ink-faint)">
          w₁
        </text>
        <text x={toX(0) + 8} y={toY(2.7)} className="font-mono text-[12px] max-sm:text-[18px]" fill="var(--color-ink-faint)">
          w₂
        </text>
        <Handle {...handleProps} x={toX(p1[0])} y={toY(p1[1])} colour="var(--counter)" label="First point on the constraint line" valueText={fmt(p1)} onMove={(px, py) => set("p1", [...fromSvg(px, py)])} />
        <Handle {...handleProps} x={toX(p2[0])} y={toY(p2[1])} colour="var(--counter)" label="Second point on the constraint line" valueText={fmt(p2)} onMove={(px, py) => set("p2", [...fromSvg(px, py)])} />
      </>
    );
  }

  return (
    <SceneLayout
      label="Norm balls, projections and sparse solutions on a plane"
      description={description}
      stage={
        <svg ref={svgRef} viewBox={`0 0 ${SIZE} ${SIZE}`} className="block aspect-square h-auto w-full touch-none select-none" role="img" aria-label="Plane">
          <defs>
            <ArrowMarker id="arrow-ink" colour="var(--color-ink)" />
            <ArrowMarker id="arrow-b" colour="var(--counter)" />
          </defs>
          <PlaneGrid plane={plane} />
          {stage}
        </svg>
      }
      readouts={
        <ReadoutGrid>
          {state.mode === "balls" ? (
            <>
              <Readout label="‖x‖₁" value={formatNumber(lpNorm(x, 1))} />
              <Readout label="‖x‖₂" value={formatNumber(lpNorm(x, 2))} />
              <Readout label="‖x‖∞" value={formatNumber(lpNorm(x, Infinity))} />
              <Readout label={`‖x‖ for p = ${pText}`} value={formatNumber(lpNorm(x, p))} tone="accent" />
            </>
          ) : state.mode === "projection" ? (
            <>
              <Readout label="projection" value={fmt(proj.point)} tone="accent" />
              <Readout label="‖b − proj‖₂" value={formatNumber(proj.distance)} />
              <Readout label="r · a" value={formatNumber(proj.residual[0] * a[0] + proj.residual[1] * a[1], 3)} tone="muted" />
              <Readout label={`nearest, p = ${pText}`} value={fmt(nearP.point)} />
            </>
          ) : (
            <>
              <Readout label="w₁" value={formatNumber(sparse[0], 3)} tone={Math.abs(sparse[0]) < 1e-3 ? "counter" : "accent"} />
              <Readout label="w₂" value={formatNumber(sparse[1], 3)} tone={Math.abs(sparse[1]) < 1e-3 ? "counter" : "accent"} />
              <Readout label={`‖w*‖, p = ${pText}`} value={formatNumber(sparseNorm)} />
              <Readout label="weights at zero" value={String(zeros)} />
            </>
          )}
        </ReadoutGrid>
      }
      controls={
        <>
          <Segmented
            label="Show"
            value={state.mode}
            options={[
              { value: "balls", label: "Unit balls" },
              { value: "projection", label: "Nearest point" },
              { value: "sparsity", label: "Sparsity" },
            ]}
            onChange={(value) => set("mode", value)}
          />
          <ControlGroup title="Which norm">
            <Slider label="p" value={state.s} min={0} max={1} step={0.005} format={(s) => formatP(pFromSlider(s))} onChange={(v) => set("s", v)} />
            <div className="flex flex-wrap gap-2">
              <ActionButton onClick={() => set("s", 0)}>L1</ActionButton>
              <ActionButton onClick={() => set("s", 0.5)}>L2</ActionButton>
              <ActionButton onClick={() => set("s", 1)}>L∞</ActionButton>
            </div>
          </ControlGroup>
          <ActionButton onClick={reset}>Reset</ActionButton>
        </>
      }
      note={
        state.mode === "sparsity"
          ? "Drag the two points to move the constraint line. The ball grows from the origin until it first touches the line."
          : "Drag the points, or focus one and use the arrow keys (Shift for bigger steps)."
      }
    />
  );
}

/** A small square marking a right angle at `at`, between the line and the residual. */
function RightAngle({ at, along, toward }: { at: Vec2; along: Vec2; toward: Vec2 }) {
  const la = Math.hypot(...along);
  const lt = Math.hypot(...toward);
  if (la < 1e-6 || lt < 0.08) return null;
  const s = 0.14;
  const u: Vec2 = [(along[0] / la) * s, (along[1] / la) * s];
  const v: Vec2 = [(toward[0] / lt) * s, (toward[1] / lt) * s];
  const pts: Vec2[] = [
    [at[0] + u[0], at[1] + u[1]],
    [at[0] + u[0] + v[0], at[1] + u[1] + v[1]],
    [at[0] + v[0], at[1] + v[1]],
  ];
  return <polyline points={pts.map(([x, y]) => `${toX(x)},${toY(y)}`).join(" ")} fill="none" stroke="var(--color-ink-muted)" strokeWidth="1.5" />;
}
