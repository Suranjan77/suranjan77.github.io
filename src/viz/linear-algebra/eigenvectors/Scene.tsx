"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLesson } from "@/features/lesson/context";
import { ActionButton, ControlGroup, Readout, ReadoutGrid, Toggle } from "@/viz/kit/controls";
import { useThrottledValue } from "@/viz/kit/hooks";
import { apply, eig2, fromColumns } from "@/viz/kit/math/mat2";
import type { Vec2 } from "@/viz/kit/math/vec";
import { createPlane, PlaneGrid, polygonPath } from "@/viz/kit/plane";
import { formatNumber } from "@/viz/kit/scale";
import { SceneLayout } from "@/viz/kit/SceneLayout";
import { ArrowMarker, Handle } from "@/viz/kit/svg";
import { boolParam, numberParam, useUrlState, vectorParam } from "@/viz/kit/useUrlState";
import { alignment, direction, lineAngle, powerIteration, presetIds, presets, sweep } from "./model";

const plane = createPlane(600, 100, 2.6);
const { toX, toY, fromSvg, size: SIZE } = plane;
const fmt = (v: Vec2) => `(${formatNumber(v[0])}, ${formatNumber(v[1])})`;
const circle: Vec2[] = Array.from({ length: 120 }, (_, k) => direction((k / 120) * Math.PI * 2));

export default function EigenScene() {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const { step } = useLesson();
  const [state, set, reset] = useUrlState({
    i: vectorParam([1.5, 0.3]),
    j: vectorParam([0.7, 1]),
    theta: numberParam(2.2, -Math.PI, Math.PI, 3),
    reveal: boolParam(false),
  });
  const [iterations, setIterations] = useState(0);

  useEffect(() => {
    if (step >= 2 && !state.reveal) set("reveal", true);
    if (step < 2 && state.reveal) set("reveal", false);
    if (step !== 3) setIterations(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const iVec = state.i as unknown as Vec2;
  const jVec = state.j as unknown as Vec2;
  const m = fromColumns(iVec, jVec);
  const e = eig2(m);
  const spokes = useMemo(() => sweep(m, 48), [m[0], m[1], m[2], m[3]]); // eslint-disable-line react-hooks/exhaustive-deps
  const v = direction(state.theta);
  const av = apply(m, v);
  const align = alignment(m, v);
  const stretch = Math.hypot(...av);
  const iterates = useMemo(() => powerIteration(m, v, iterations), [m[0], m[1], m[2], m[3], state.theta, iterations]); // eslint-disable-line react-hooks/exhaustive-deps
  const last = iterates[iterates.length - 1];
  const dominant = e.kind === "real" ? e.vectors[0] : null;
  const isEigen = Number.isFinite(align) && Math.abs(align) > 0.9995;

  const description = useThrottledValue(
    (e.kind === "real"
      ? `Eigenvalues ${formatNumber(e.values[0])} and ${formatNumber(e.values[1])}. `
      : `No real eigenvectors: the matrix rotates every direction (eigenvalues ${formatNumber(e.re)} ± ${formatNumber(e.im)}i). `) +
      `The probe v points at ${Math.round((state.theta * 180) / Math.PI)} degrees; Av is ${isEigen ? "along v: an eigen-direction" : `${Math.round(Math.acos(Math.max(-1, Math.min(1, align))) * 180 / Math.PI)} degrees away from v`}.` +
      (iterations ? ` After ${iterations} power-iteration steps the vector is ${dominant ? formatNumber(lineAngle(last.v, dominant), 1) : "—"} degrees from the dominant eigenvector.` : ""),
  );

  const handleCommon = { svgRef, r: 7, keyStep: plane.unit * 0.05 } as const;
  const probeTip = v;

  return (
    <SceneLayout
      label="Directions that a matrix only stretches"
      description={description}
      stage={
        <svg ref={svgRef} viewBox={`0 0 ${SIZE} ${SIZE}`} className="block aspect-square h-auto w-full touch-none select-none" role="img" aria-label="Unit circle and its image">
          <defs>
            <ArrowMarker id="arrow-v" colour="var(--color-ink)" />
            <ArrowMarker id="arrow-av" colour="var(--accent)" />
          </defs>
          <PlaneGrid plane={plane} />
          <path d={polygonPath(plane, circle)} fill="none" stroke="var(--color-ink-faint)" strokeDasharray="3 5" />
          <path d={polygonPath(plane, circle.map((p) => apply(m, p)))} fill="var(--accent)" fillOpacity="0.06" stroke="var(--accent)" strokeOpacity="0.5" />
          <g aria-hidden="true">
            {spokes.map((s, k) => {
              const glow = Number.isFinite(s.alignment) ? Math.pow(Math.abs(s.alignment), 40) : 0;
              return (
                <g key={k}>
                  <line x1={toX(s.v[0])} y1={toY(s.v[1])} x2={toX(s.av[0])} y2={toY(s.av[1])} stroke="var(--color-ink-faint)" strokeOpacity={0.35 * (1 - glow)} />
                  <circle cx={toX(s.av[0])} cy={toY(s.av[1])} r={2 + glow * 3} fill={glow > 0.5 ? "var(--accent)" : "var(--color-ink-muted)"} fillOpacity={0.5 + glow * 0.5} />
                </g>
              );
            })}
          </g>
          {state.reveal && e.kind === "real"
            ? e.vectors.map((ev, k) => (
                <g key={k}>
                  <line x1={toX(-ev[0] * 3)} y1={toY(-ev[1] * 3)} x2={toX(ev[0] * 3)} y2={toY(ev[1] * 3)} stroke="var(--counter)" strokeWidth="1.5" strokeDasharray="8 6" />
                  <text
                    x={Math.min(SIZE - 12, Math.max(12, toX(ev[0] * 2.1)))}
                    y={Math.min(SIZE - 12, Math.max(24, toY(ev[1] * 2.1) - 12))}
                    textAnchor={ev[0] >= 0 ? "end" : "start"}
                    className="font-mono text-[13px] max-sm:text-[19px]"
                    fill="var(--counter)"
                  >
                    λ{k === 0 ? "₁" : "₂"} = {formatNumber(e.values[k])}
                  </text>
                </g>
              ))
            : null}
          {iterations > 0
            ? iterates.map((it, k) => (
                <g key={k}>
                  <circle cx={toX(it.v[0])} cy={toY(it.v[1])} r={k === iterates.length - 1 ? 7 : 5} fill="var(--color-ink)" fillOpacity={0.35 + (0.65 * (k + 1)) / iterates.length} />
                  {k < 6 ? (
                    <text x={toX(it.v[0] * 1.16)} y={toY(it.v[1] * 1.16) + 4} textAnchor="middle" className="font-mono text-[11px] max-sm:text-[17px]" fill="var(--color-ink-muted)">
                      {k}
                    </text>
                  ) : null}
                </g>
              ))
            : null}
          <line x1={toX(0)} y1={toY(0)} x2={toX(av[0])} y2={toY(av[1])} stroke="var(--accent)" strokeWidth="3" markerEnd="url(#arrow-av)" />
          <line x1={toX(0)} y1={toY(0)} x2={toX(probeTip[0])} y2={toY(probeTip[1])} stroke="var(--color-ink)" strokeWidth="2.5" markerEnd="url(#arrow-v)" />
          <text x={toX(av[0]) + 10} y={toY(av[1]) - 10} className="font-display text-[22px] max-sm:text-[30px] italic" fill="var(--accent)">
            Av
          </text>
          <Handle
            {...handleCommon}
            x={toX(probeTip[0])}
            y={toY(probeTip[1])}
            colour="var(--color-ink)"
            label="Probe direction v on the unit circle"
            valueText={`v at ${Math.round((state.theta * 180) / Math.PI)} degrees`}
            onMove={(px, py) => {
              const [x, y] = fromSvg(px, py);
              if (Math.hypot(x, y) > 0.05) set("theta", Math.round(Math.atan2(y, x) * 1000) / 1000);
              setIterations(0);
            }}
          />
          <Handle {...handleCommon} x={toX(iVec[0])} y={toY(iVec[1])} colour="var(--color-ink-muted)" r={5} label="Column one of A (where î goes)" valueText={fmt(iVec)} onMove={(px, py) => set("i", [...fromSvg(px, py)])} />
          <Handle {...handleCommon} x={toX(jVec[0])} y={toY(jVec[1])} colour="var(--color-ink-muted)" r={5} label="Column two of A (where ĵ goes)" valueText={fmt(jVec)} onMove={(px, py) => set("j", [...fromSvg(px, py)])} />
          <text x={toX(iVec[0]) + 9} y={toY(iVec[1]) + 18} className="font-mono text-[12px] max-sm:text-[18px]" fill="var(--color-ink-muted)">
            Aî
          </text>
          <text x={toX(jVec[0]) + 9} y={toY(jVec[1]) + 18} className="font-mono text-[12px] max-sm:text-[18px]" fill="var(--color-ink-muted)">
            Aĵ
          </text>
        </svg>
      }
      readouts={
        <ReadoutGrid>
          <Readout label="‖Av‖ / ‖v‖" value={formatNumber(stretch)} tone="accent" />
          <Readout label="cos(v, Av)" value={formatNumber(align, 3)} tone={isEigen ? "counter" : undefined} />
          {state.reveal ? (
            e.kind === "real" ? (
              <>
                <Readout label="λ₁" value={formatNumber(e.values[0], 3)} />
                <Readout label="λ₂" value={formatNumber(e.values[1], 3)} />
              </>
            ) : (
              <Readout label="λ" value={`${formatNumber(e.re)} ± ${formatNumber(e.im)}i`} />
            )
          ) : null}
          {iterations > 0 ? (
            <>
              <Readout label="power steps" value={String(iterations)} />
              <Readout label="v·Av (→ λ₁)" value={formatNumber(last.rayleigh, 3)} tone="muted" />
            </>
          ) : null}
        </ReadoutGrid>
      }
      controls={
        <>
          <p className={`rounded-[4px] px-3 py-2 text-sm ${isEigen ? "bg-counter/15 text-ink" : "bg-raised/60 text-ink-muted"}`}>
            {isEigen ? `Av is v stretched by ${formatNumber(align * stretch)}: an eigenvector.` : "Turn v until Av lies along it."}
          </p>
          <Toggle label="Reveal the eigenvectors" checked={state.reveal} onChange={(value) => set("reveal", value)} />
          <ControlGroup title="Power iteration from v">
            <div className="flex flex-wrap gap-2">
              <ActionButton variant="primary" onClick={() => setIterations((k) => Math.min(60, k + 1))}>
                Apply A once
              </ActionButton>
              <ActionButton onClick={() => setIterations((k) => Math.min(60, k + 10))}>Apply 10 times</ActionButton>
              <ActionButton onClick={() => setIterations(0)} disabled={!iterations}>
                Clear
              </ActionButton>
            </div>
          </ControlGroup>
          <ControlGroup title="Try a matrix">
            <div className="flex flex-wrap gap-2">
              {presetIds.map((id) => (
                <ActionButton
                  key={id}
                  onClick={() => {
                    const pm = presets[id].matrix;
                    set("i", [pm[0], pm[2]]);
                    set("j", [pm[1], pm[3]]);
                    setIterations(0);
                  }}
                >
                  {presets[id].label}
                </ActionButton>
              ))}
            </div>
          </ControlGroup>
          <ActionButton
            onClick={() => {
              reset();
              setIterations(0);
            }}
          >
            Reset
          </ActionButton>
        </>
      }
      note="Each faint spoke joins a point v on the circle to its image Av; spokes glow where Av lies along v. Drag v, or Aî and Aĵ to change the matrix."
    />
  );
}
