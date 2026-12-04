"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useLesson } from "@/features/lesson/context";
import { ActionButton, ControlGroup, Readout, ReadoutGrid, Segmented, Slider } from "@/viz/kit/controls";
import { useElementWidth, useThrottledValue } from "@/viz/kit/hooks";
import { det } from "@/viz/kit/math/mat2";
import { formatNumber } from "@/viz/kit/scale";
import { SceneLayout } from "@/viz/kit/SceneLayout";
import { ArrowMarker, Handle } from "@/viz/kit/svg";
import { enumParam, numberParam, useUrlState, vectorParam } from "@/viz/kit/useUrlState";
import { epsFromSlider, images, mapIds, maps, polygonArea, warpedGrid, zoomed, type MapId, type Vec } from "./model";

interface Box {
  id: string;
  x: number;
  y: number;
  size: number;
  range: number;
  title: string;
}

const scaleFor = (b: Box) => ({
  X: (v: number) => b.x + b.size / 2 + (v * b.size) / (2 * b.range),
  Y: (v: number) => b.y + b.size / 2 - (v * b.size) / (2 * b.range),
});

function Panel({ box, label, children, fs }: { box: Box; label: string; children: ReactNode; fs: number }) {
  return (
    <g>
      <text x={box.x} y={box.y - 10} className="font-mono" style={{ fontSize: fs }} fill="var(--color-ink-muted)">
        {label}
      </text>
      <clipPath id={`jc-${box.id}`}>
        <rect x={box.x} y={box.y} width={box.size} height={box.size} />
      </clipPath>
      <rect x={box.x} y={box.y} width={box.size} height={box.size} fill="none" stroke="var(--color-line)" />
      <g clipPath={`url(#jc-${box.id})`}>{children}</g>
    </g>
  );
}

const path = (pts: readonly Vec[], X: (v: number) => number, Y: (v: number) => number, close = false) =>
  pts.map(([x, y], i) => `${i ? "L" : "M"} ${X(x).toFixed(1)} ${Y(y).toFixed(1)}`).join(" ") + (close ? " Z" : "");

export default function JacobiansScene() {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const width = useElementWidth(svgRef);
  const narrow = width > 0 && width < 520;
  const { step } = useLesson();
  const [state, set, reset] = useUrlState({
    map: enumParam<MapId>("square", mapIds),
    p: vectorParam([0.9, 0.6]),
    t: numberParam(0.15, 0, 1, 3),
  });

  useEffect(() => {
    if (step === 0) {
      set("map", "square");
      set("t", 0.15);
    } else if (step === 1 || step === 2) {
      set("t", 0.75);
    } else if (step === 3) {
      set("map", "swirl");
      set("p", [1.2, 0.5]);
      set("t", 0.5);
    } else if (step === 4) {
      set("map", "layer");
      set("p", [1.8, 1.6]);
      set("t", 0.4);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const m = maps[state.map];
  const p: Vec = [Math.max(-m.input, Math.min(m.input, state.p[0])), Math.max(-m.input, Math.min(m.input, state.p[1]))];
  const eps = epsFromSlider(state.t);
  const J = m.J(p[0], p[1]);
  const dJ = det(J);
  const img = images(m, p, eps, 24);
  const zoom = zoomed(m, p, eps, 24);
  const ratio = polygonArea(img.exact) / (eps * eps);
  const gap = Math.max(...zoom.exact.map(([x, y], i) => Math.hypot(x - zoom.linear[i][0], y - zoom.linear[i][1])));
  const grid = warpedGrid(m, m.input / 8, 40);
  const zoomRange = Math.max(0.8, 1.2 * Math.max(...zoom.linear.flatMap(([x, y]) => [Math.abs(x), Math.abs(y)])));

  const W = narrow ? 440 : 900;
  const H = narrow ? 650 : 640;
  const fs = narrow ? 17 : 13;
  const boxes: Box[] = narrow
    ? [
        { id: "in", x: 10, y: 36, size: 205, range: m.input, title: "input" },
        { id: "out", x: 225, y: 36, size: 205, range: m.output, title: "output" },
        { id: "zoom", x: 50, y: 300, size: 340, range: zoomRange, title: "zoom" },
      ]
    : [
        { id: "in", x: 10, y: 36, size: 276, range: m.input, title: "input" },
        { id: "out", x: 10, y: 352, size: 276, range: m.output, title: "output" },
        { id: "zoom", x: 316, y: 36, size: 574, range: zoomRange, title: "zoom" },
      ];
  const [bIn, bOut, bZoom] = boxes;
  const sIn = scaleFor(bIn);
  const sOut = scaleFor(bOut);
  const sZ = scaleFor(bZoom);
  const sq: Vec[] = [
    [p[0] - eps / 2, p[1] - eps / 2],
    [p[0] + eps / 2, p[1] - eps / 2],
    [p[0] + eps / 2, p[1] + eps / 2],
    [p[0] - eps / 2, p[1] + eps / 2],
  ];
  const f0 = m.F(p[0], p[1]);
  const gridTicks = Array.from({ length: 9 }, (_, k) => -m.input + (k * m.input) / 4);

  const description = useThrottledValue(
    `${m.label} map at (${formatNumber(p[0])}, ${formatNumber(p[1])}). Jacobian [[${formatNumber(J[0])}, ${formatNumber(J[1])}], [${formatNumber(J[2])}, ${formatNumber(J[3])}]] with determinant ${formatNumber(dJ, 3)}. A square of side ${formatNumber(eps, 3)} maps to a shape with area ratio ${formatNumber(ratio, 3)}.`,
  );

  return (
    <SceneLayout
      label="A nonlinear map of the plane, and the Jacobian as its local linear approximation"
      description={description}
      stage={
        <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full touch-none select-none" role="img" aria-label="Input plane, warped output plane, and a zoomed view of the small square's image">
          <defs>
            <ArrowMarker id="jac-a" colour="var(--accent)" />
            <ArrowMarker id="jac-c" colour="var(--counter)" />
          </defs>
          <Panel box={bIn} label={narrow ? "input" : "input: drag the square"} fs={fs}>
            {gridTicks.map((c) => (
              <g key={c}>
                <line x1={sIn.X(c)} y1={bIn.y} x2={sIn.X(c)} y2={bIn.y + bIn.size} stroke="var(--color-ink)" strokeOpacity={Math.abs(c) < 1e-9 ? 0.3 : 0.12} />
                <line x1={bIn.x} y1={sIn.Y(c)} x2={bIn.x + bIn.size} y2={sIn.Y(c)} stroke="var(--color-ink)" strokeOpacity={Math.abs(c) < 1e-9 ? 0.3 : 0.12} />
              </g>
            ))}
            <path d={path(sq, sIn.X, sIn.Y, true)} fill="var(--accent)" fillOpacity="0.35" stroke="var(--accent)" strokeWidth="1.5" />
          </Panel>
          <Panel box={bOut} label={narrow ? "output F(x, y)" : `output: F(x, y), ${m.label.toLowerCase()}`} fs={fs}>
            {grid.map((line, k) => (
              <path key={k} d={path(line, sOut.X, sOut.Y)} fill="none" stroke="var(--color-ink)" strokeOpacity="0.14" />
            ))}
            <path d={path(img.exact, sOut.X, sOut.Y, true)} fill="var(--accent)" fillOpacity="0.35" stroke="var(--accent)" strokeWidth="1.5" />
            <path d={path(img.linear, sOut.X, sOut.Y, true)} fill="none" stroke="var(--counter)" strokeWidth="1.5" strokeDasharray="4 3" />
            <circle cx={sOut.X(f0[0])} cy={sOut.Y(f0[1])} r={3.5} fill="var(--color-ink)" />
          </Panel>
          <Panel box={bZoom} label={`zoom ×${formatNumber(1 / eps, eps < 0.1 ? 0 : 1)} around F(p)`} fs={fs}>
            <line x1={bZoom.x} y1={sZ.Y(0)} x2={bZoom.x + bZoom.size} y2={sZ.Y(0)} stroke="var(--color-line)" />
            <line x1={sZ.X(0)} y1={bZoom.y} x2={sZ.X(0)} y2={bZoom.y + bZoom.size} stroke="var(--color-line)" />
            <path d={path(zoom.exact, sZ.X, sZ.Y, true)} fill="var(--accent)" fillOpacity="0.3" stroke="var(--accent)" strokeWidth="2" />
            <path d={path(zoom.linear, sZ.X, sZ.Y, true)} fill="none" stroke="var(--counter)" strokeWidth="2" strokeDasharray="6 4" />
            <line x1={sZ.X(0)} y1={sZ.Y(0)} x2={sZ.X(J[0] / 2)} y2={sZ.Y(J[2] / 2)} stroke="var(--counter)" strokeWidth="2.5" markerEnd="url(#jac-c)" />
            <line x1={sZ.X(0)} y1={sZ.Y(0)} x2={sZ.X(J[1] / 2)} y2={sZ.Y(J[3] / 2)} stroke="var(--counter)" strokeWidth="2.5" strokeOpacity="0.6" markerEnd="url(#jac-c)" />
          </Panel>
          <Handle
            svgRef={svgRef}
            x={sIn.X(p[0])}
            y={sIn.Y(p[1])}
            r={6}
            colour="var(--color-ink)"
            keyStep={bIn.size / 80}
            label="Point p"
            valueText={`p = (${formatNumber(p[0])}, ${formatNumber(p[1])}), det J = ${formatNumber(dJ, 3)}`}
            onMove={(hx, hy) => {
              const k = (2 * bIn.range) / bIn.size;
              const nx = Math.max(-m.input, Math.min(m.input, (hx - bIn.x - bIn.size / 2) * k));
              const ny = Math.max(-m.input, Math.min(m.input, -(hy - bIn.y - bIn.size / 2) * k));
              set("p", [Math.round(nx * 100) / 100, Math.round(ny * 100) / 100]);
            }}
          />
        </svg>
      }
      readouts={
        <>
          <div className="flex items-center gap-3 font-mono text-sm">
            <span className="font-display text-xl italic text-ink-muted">J =</span>
            <span className="grid grid-cols-2 gap-x-4 border-x border-line-strong px-3 tabular-nums text-counter">
              <span>{formatNumber(J[0])}</span>
              <span>{formatNumber(J[1])}</span>
              <span>{formatNumber(J[2])}</span>
              <span>{formatNumber(J[3])}</span>
            </span>
          </div>
          <ReadoutGrid>
            <Readout label="det J" value={formatNumber(dJ, 3)} tone="counter" />
            <Readout label="area ratio" value={formatNumber(ratio, 3)} tone="accent" />
            <Readout label="square side ε" value={formatNumber(eps, eps < 0.1 ? 3 : 2)} />
            <Readout label="zoomed gap" value={formatNumber(gap, 3)} tone="muted" />
          </ReadoutGrid>
        </>
      }
      controls={
        <>
          <Segmented label="Map" value={state.map} options={mapIds.map((id) => ({ value: id, label: maps[id].label }))} onChange={(value) => set("map", value)} />
          <ControlGroup title="Zoom in">
            <Slider label="Square side ε (log scale)" value={state.t} min={0} max={1} step={0.005} onChange={(v) => set("t", Math.round(v * 1000) / 1000)} format={() => formatNumber(eps, eps < 0.1 ? 3 : 2)} />
          </ControlGroup>
          <ActionButton onClick={reset}>Reset</ActionButton>
        </>
      }
      note="Amber is the true image of the small square; the dashed blue outline is where the Jacobian alone would send it. The blue arrows in the zoom are J's columns, ∂F/∂x and ∂F/∂y, at half length."
    />
  );
}
