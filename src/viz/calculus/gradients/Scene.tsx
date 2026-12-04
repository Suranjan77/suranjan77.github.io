"use client";

import { useEffect, useRef } from "react";
import { useLesson } from "@/features/lesson/context";
import { ActionButton, ControlGroup, Readout, ReadoutGrid, Segmented, Toggle } from "@/viz/kit/controls";
import { FieldStage, fieldScales } from "@/viz/kit/field";
import { useThrottledValue } from "@/viz/kit/hooks";
import { formatNumber, linearScale } from "@/viz/kit/scale";
import { SceneLayout } from "@/viz/kit/SceneLayout";
import { ArrowMarker, Handle } from "@/viz/kit/svg";
import { boolParam, enumParam, numberParam, useUrlState, vectorParam } from "@/viz/kit/useUrlState";
import { contourDirection, directionalDerivative, slice, steepestPath, surfaceIds, surfaces, unit, type SurfaceId } from "./model";

const S = 600;
const RING = 78;
const PER_UNIT = 90;

export default function GradientsScene() {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const { step } = useLesson();
  const [state, set, reset] = useUrlState({
    surface: enumParam<SurfaceId>("rolling", surfaceIds),
    p: vectorParam([1.2, 1.4]),
    theta: numberParam(2.4, -Math.PI, Math.PI, 3),
    grad: boolParam(false),
    contour: boolParam(false),
    paths: boolParam(false),
  });

  useEffect(() => {
    const show = [
      [false, false, false],
      [true, false, false],
      [true, true, false],
      [true, false, false],
      [true, false, true],
    ][Math.min(step, 4)];
    set("grad", show[0]);
    set("contour", show[1]);
    set("paths", show[2]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const l = surfaces[state.surface];
  const { toX, toY, fromSvg } = fieldScales(l.domain, S, S);
  const [px, py] = [Math.max(l.domain.x[0], Math.min(l.domain.x[1], state.p[0])), Math.max(l.domain.y[0], Math.min(l.domain.y[1], state.p[1]))];
  const [gx, gy] = l.grad(px, py);
  const gLen = Math.hypot(gx, gy);
  const u = unit(state.theta);
  const du = directionalDerivative(l, px, py, u);
  const tangent = contourDirection(l, px, py);
  const cx = toX(px);
  const cy = toY(py);

  const arrowLen = Math.min(170, gLen * PER_UNIT);
  const gEnd: [number, number] = gLen > 1e-6 ? [cx + (gx / gLen) * arrowLen, cy - (gy / gLen) * arrowLen] : [cx, cy];
  const dirHandle: [number, number] = [cx + u[0] * RING, cy - u[1] * RING];
  const cosine = gLen > 1e-9 ? du / gLen : 0;

  const down = state.paths ? steepestPath(l, [px, py], -1) : [];
  const up = state.paths ? steepestPath(l, [px, py], 1) : [];
  const pathD = (pts: readonly (readonly [number, number])[]) => pts.map(([x, y], i) => `${i ? "L" : "M"} ${toX(x).toFixed(1)} ${toY(y).toFixed(1)}`).join(" ");

  // Slices.
  const sx = slice(l, px, py, "x");
  const sy = slice(l, px, py, "y");
  const vals = [...sx, ...sy].map(([, v]) => v);
  const lo = Math.min(...vals);
  const hi = Math.max(...vals);
  const PW = 270;
  const PH = 130;
  const panels = [
    { axis: "x" as const, left: 20, data: sx, at: px, slope: gx, dom: l.domain.x, label: "∂f/∂x: slice along x" },
    { axis: "y" as const, left: 310, data: sy, at: py, slope: gy, dom: l.domain.y, label: "∂f/∂y: slice along y" },
  ];
  const vy = linearScale([lo - 0.08 * (hi - lo), hi + 0.08 * (hi - lo)], [36 + PH, 36]);

  const description = useThrottledValue(
    `At (${formatNumber(px)}, ${formatNumber(py)}) on the ${l.label.toLowerCase()} surface, ∂f/∂x = ${formatNumber(gx, 3)} and ∂f/∂y = ${formatNumber(gy, 3)}, so the gradient has length ${formatNumber(gLen, 3)}. Along the chosen direction the slope is ${formatNumber(du, 3)}.`,
  );

  const ticks = (dom: readonly [number, number]) => {
    const out: number[] = [];
    for (let t = Math.ceil(dom[0]); t <= Math.floor(dom[1]); t++) out.push(t);
    return out;
  };

  return (
    <SceneLayout
      label="A contour map with the gradient at a draggable point, and slices along each axis"
      description={description}
      stage={
        <div>
          <FieldStage f={l.f} domain={l.domain} version={state.surface} svgRef={svgRef} label={`Contour map of the ${l.label.toLowerCase()} surface, brighter is higher`}>
            <defs>
              <ArrowMarker id="g-accent" colour="var(--accent)" />
              <ArrowMarker id="g-counter" colour="var(--counter)" />
            </defs>
            {ticks(l.domain.x).map((t) => (
              <line key={`x${t}`} x1={toX(t)} y1={0} x2={toX(t)} y2={S} stroke="var(--viz-grid)" strokeOpacity={t === 0 ? 1 : 0.35} />
            ))}
            {ticks(l.domain.y).map((t) => (
              <line key={`y${t}`} x1={0} y1={toY(t)} x2={S} y2={toY(t)} stroke="var(--viz-grid)" strokeOpacity={t === 0 ? 1 : 0.35} />
            ))}
            {down.length > 1 ? <path d={pathD(down)} fill="none" stroke="var(--color-ink)" strokeWidth="2" strokeDasharray="5 4" /> : null}
            {up.length > 1 ? <path d={pathD(up)} fill="none" stroke="var(--accent)" strokeWidth="2" strokeDasharray="5 4" /> : null}
            {state.contour ? (
              <line
                x1={cx - tangent[0] * 120}
                y1={cy + tangent[1] * 120}
                x2={cx + tangent[0] * 120}
                y2={cy - tangent[1] * 120}
                stroke="var(--color-ink)"
                strokeOpacity="0.8"
                strokeWidth="2"
              />
            ) : null}
            {/* Direction ring and its arrow. */}
            <circle cx={cx} cy={cy} r={RING} fill="none" stroke="var(--color-ink)" strokeOpacity="0.15" strokeDasharray="2 5" />
            <line x1={cx} y1={cy} x2={dirHandle[0]} y2={dirHandle[1]} stroke="var(--counter)" strokeWidth="2.5" markerEnd="url(#g-counter)" />
            {state.grad && gLen > 1e-3 ? (
              <>
                <line x1={cx} y1={cy} x2={gEnd[0]} y2={gEnd[1]} stroke="var(--accent)" strokeWidth="4" markerEnd="url(#g-accent)" />
                <text x={gEnd[0] + (gx >= 0 ? 10 : -10)} y={gEnd[1] - 8} textAnchor={gx >= 0 ? "start" : "end"} className="font-display text-[22px] max-sm:text-[30px] italic" fill="var(--accent)">
                  ∇f
                </text>
              </>
            ) : null}
            <Handle
              svgRef={svgRef}
              x={dirHandle[0]}
              y={dirHandle[1]}
              r={7}
              colour="var(--counter)"
              label="Direction u"
              valueText={`angle ${Math.round((state.theta * 180) / Math.PI)} degrees, slope ${formatNumber(du, 3)}`}
              keyStep={8}
              onMove={(hx, hy) => set("theta", Math.round(Math.atan2(cy - hy, hx - cx) * 1000) / 1000)}
            />
            <Handle
              svgRef={svgRef}
              x={cx}
              y={cy}
              r={9}
              colour="var(--color-ink)"
              label="Point on the surface"
              valueText={`x ${formatNumber(px)}, y ${formatNumber(py)}, f ${formatNumber(l.f(px, py))}`}
              keyStep={6}
              onMove={(hx, hy) => {
                const [nx, ny] = fromSvg(hx, hy);
                set("p", [Math.round(nx * 100) / 100, Math.round(ny * 100) / 100]);
              }}
            />
          </FieldStage>
          <svg viewBox={`0 0 ${S} 200`} className="block h-auto w-full border-t border-line" role="img" aria-label="Slices of the surface along x and along y through the point">
            {panels.map((pn) => {
              const px2 = linearScale(pn.dom, [pn.left, pn.left + PW]);
              const d = pn.data.map(([t, v], i) => `${i ? "L" : "M"} ${px2(t).toFixed(1)} ${vy(v).toFixed(1)}`).join(" ");
              const f0 = pn.axis === "x" ? l.f(pn.at, py) : l.f(px, pn.at);
              const span = (pn.dom[1] - pn.dom[0]) * 0.18;
              return (
                <g key={pn.axis}>
                  <text x={pn.left} y={22} className="font-mono text-[12px] max-sm:text-[18px]" fill="var(--color-ink-muted)">
                    {pn.label}
                  </text>
                  <rect x={pn.left} y={36} width={PW} height={PH} fill="none" stroke="var(--viz-grid)" />
                  <path d={d} fill="none" stroke="var(--color-ink)" strokeWidth="2" />
                  <line
                    x1={px2(pn.at - span)}
                    y1={vy(f0 - pn.slope * span)}
                    x2={px2(pn.at + span)}
                    y2={vy(f0 + pn.slope * span)}
                    stroke="var(--accent)"
                    strokeWidth="2.5"
                  />
                  <circle cx={px2(pn.at)} cy={vy(f0)} r={5} fill="var(--accent)" />
                  <text x={pn.left + PW} y={192} textAnchor="end" className="font-mono text-[12px] max-sm:text-[18px]" fill="var(--accent)">
                    slope {formatNumber(pn.slope, 2)}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      }
      readouts={
        <ReadoutGrid>
          <Readout label="∂f/∂x" value={formatNumber(gx, 3)} tone="accent" />
          <Readout label="∂f/∂y" value={formatNumber(gy, 3)} tone="accent" />
          <Readout label="|∇f|" value={formatNumber(gLen, 3)} />
          <Readout label="f(x, y)" value={formatNumber(l.f(px, py), 3)} />
          <Readout label="slope along u" value={formatNumber(du, 3)} tone="counter" />
          <Readout label="cos(u, ∇f)" value={formatNumber(cosine, 3)} tone="muted" />
        </ReadoutGrid>
      }
      controls={
        <>
          <Segmented label="Surface" value={state.surface} options={surfaceIds.map((id) => ({ value: id, label: surfaces[id].label }))} onChange={(value) => set("surface", value)} />
          <ControlGroup title="Show">
            <Toggle label="Gradient arrow" checked={state.grad} onChange={(value) => set("grad", value)} />
            <Toggle label="Contour through the point" checked={state.contour} onChange={(value) => set("contour", value)} />
            <Toggle label="Steepest paths up and down" checked={state.paths} onChange={(value) => set("paths", value)} />
          </ControlGroup>
          <ControlGroup title="Direction u">
            <div className="flex flex-wrap gap-2">
              <ActionButton onClick={() => set("theta", Math.round(Math.atan2(gy, gx) * 1000) / 1000)}>Along ∇f</ActionButton>
              <ActionButton onClick={() => set("theta", Math.round(Math.atan2(tangent[1], tangent[0]) * 1000) / 1000)}>Along the contour</ActionButton>
            </div>
          </ControlGroup>
          <ActionButton onClick={reset}>Reset</ActionButton>
        </>
      }
      note="Drag the white point across the map, and the blue handle around it to choose a direction. Brighter regions are higher. The strips below slice the surface along each axis; their slopes are the two partial derivatives."
    />
  );
}
