"use client";

import { useEffect, useRef, useState } from "react";
import { useLesson } from "@/features/lesson/context";
import { ActionButton, ControlGroup, Readout, ReadoutGrid, Segmented, Slider } from "@/viz/kit/controls";
import { useAnimationLoop, useReducedMotion, useThrottledValue } from "@/viz/kit/hooks";
import { columnI, columnJ, det, fromColumns, identity, lerpMat, type Mat2 } from "@/viz/kit/math/mat2";
import type { Vec2 } from "@/viz/kit/math/vec";
import { createPlane, PlaneGrid, polygonPath } from "@/viz/kit/plane";
import { formatNumber } from "@/viz/kit/scale";
import { SceneLayout } from "@/viz/kit/SceneLayout";
import { ArrowMarker, Handle } from "@/viz/kit/svg";
import { enumParam, useUrlState, vectorParam } from "@/viz/kit/useUrlState";
import { composed, describeDeterminant, glyph, gridImage, presetIds, presets, transform, unitSquare, type Order, type PresetId } from "./model";

const plane = createPlane(600, 95, 3);
const { toX, toY, fromSvg, size: SIZE } = plane;
const fmt = (v: Vec2) => `(${formatNumber(v[0])}, ${formatNumber(v[1])})`;
const MORPH_SECONDS = 1.4;

export default function MatricesScene() {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const reduced = useReducedMotion();
  const { step } = useLesson();
  const [state, set, reset] = useUrlState({
    i: vectorParam([1.5, 0.5]),
    j: vectorParam([-0.4, 1.2]),
    b: enumParam<PresetId>("rotate", presetIds),
    order: enumParam<Order>("off", ["off", "AB", "BA"]),
  });
  const [t, setTState] = useState(1);
  const tRef = useRef(1);
  const setT = (value: number) => {
    tRef.current = value;
    setTState(value);
  };
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (step === 3 && state.order === "off") set("order", "AB");
    if (step < 3 && state.order !== "off") set("order", "off");
    // Step 4 is about composition; earlier steps show A alone.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  useAnimationLoop(
    (dt) => {
      const next = Math.min(1, tRef.current + dt / MORPH_SECONDS);
      setT(next);
      if (next < 1) return true;
      setPlaying(false);
      return false;
    },
    playing,
    svgRef,
  );

  const iVec = state.i as unknown as Vec2;
  const jVec = state.j as unknown as Vec2;
  const a = fromColumns(iVec, jVec);
  const b = presets[state.b].matrix;
  const full = composed(a, b, state.order);
  const eased = 1 - Math.pow(1 - t, 3);
  const m: Mat2 = lerpMat(identity, full, eased);
  const d = det(full);
  const flipped = d < -0.02;
  const flat = Math.abs(d) < 0.02;
  const fill = flipped ? "var(--counter)" : "var(--accent)";
  const other = state.order === "AB" ? composed(a, b, "BA") : state.order === "BA" ? composed(a, b, "AB") : null;

  const description = useThrottledValue(
    `î lands on ${fmt(columnI(full))} and ĵ on ${fmt(columnJ(full))}. Determinant ${formatNumber(d)}. ${describeDeterminant(full)}`,
  );

  const play = () => {
    if (reduced) {
      setT(1);
      return;
    }
    setT(0);
    setPlaying(true);
  };

  const matrixText = (mm: Mat2) => (
    <span className="inline-grid grid-cols-2 gap-x-3 border-x border-ink-faint px-2 font-mono text-sm tabular-nums">
      <span className="text-accent">{formatNumber(mm[0])}</span>
      <span className="text-counter">{formatNumber(mm[1])}</span>
      <span className="text-accent">{formatNumber(mm[2])}</span>
      <span className="text-counter">{formatNumber(mm[3])}</span>
    </span>
  );

  const ci = columnI(m);
  const cj = columnJ(m);

  return (
    <SceneLayout
      label="A matrix transforming the plane"
      description={description}
      stage={
        <svg ref={svgRef} viewBox={`0 0 ${SIZE} ${SIZE}`} className="block aspect-square h-auto w-full touch-none select-none" role="img" aria-label="Transformed plane">
          <defs>
            <ArrowMarker id="arrow-i" colour="var(--accent)" />
            <ArrowMarker id="arrow-j" colour="var(--counter)" />
          </defs>
          <PlaneGrid plane={plane} step={1} />
          <g aria-hidden="true">
            {gridImage(m, 6, 1).map(([p, q], k) => (
              <line key={k} x1={toX(p[0])} y1={toY(p[1])} x2={toX(q[0])} y2={toY(q[1])} stroke="var(--accent)" strokeOpacity="0.28" />
            ))}
          </g>
          <path d={polygonPath(plane, transform(m, unitSquare))} fill={fill} fillOpacity={flat ? 0 : 0.18} stroke={fill} strokeOpacity="0.8" />
          {other ? (
            <path d={polygonPath(plane, transform(lerpMat(identity, other, eased), glyph))} fill="none" stroke="var(--color-ink-faint)" strokeDasharray="4 4" />
          ) : null}
          <path d={polygonPath(plane, transform(m, glyph))} fill="var(--color-ink)" fillOpacity="0.85" />
          <line x1={toX(0)} y1={toY(0)} x2={toX(ci[0])} y2={toY(ci[1])} stroke="var(--accent)" strokeWidth="3" markerEnd="url(#arrow-i)" />
          <line x1={toX(0)} y1={toY(0)} x2={toX(cj[0])} y2={toY(cj[1])} stroke="var(--counter)" strokeWidth="3" markerEnd="url(#arrow-j)" />
          <text x={toX(ci[0]) + 12} y={toY(ci[1]) + 20} className="font-display text-[22px] max-sm:text-[30px] italic" fill="var(--accent)">
            î′
          </text>
          <text x={toX(cj[0]) + 12} y={toY(cj[1]) - 10} className="font-display text-[22px] max-sm:text-[30px] italic" fill="var(--counter)">
            ĵ′
          </text>
          <Handle
            svgRef={svgRef}
            x={toX(iVec[0])}
            y={toY(iVec[1])}
            r={7}
            keyStep={plane.unit * 0.05}
            label="Where A sends î"
            valueText={`î goes to ${fmt(iVec)}`}
            onMove={(px, py) => {
              setT(1);
              set("i", [...fromSvg(px, py)]);
            }}
          />
          <Handle
            svgRef={svgRef}
            x={toX(jVec[0])}
            y={toY(jVec[1])}
            r={7}
            colour="var(--counter)"
            keyStep={plane.unit * 0.05}
            label="Where A sends ĵ"
            valueText={`ĵ goes to ${fmt(jVec)}`}
            onMove={(px, py) => {
              setT(1);
              set("j", [...fromSvg(px, py)]);
            }}
          />
        </svg>
      }
      readouts={
        <>
          <div className="flex items-center gap-3 text-ink-muted">
            <span className="font-display text-2xl italic text-ink">{state.order === "off" ? "A" : state.order === "AB" ? "AB" : "BA"}</span>
            <span aria-hidden="true">=</span>
            {matrixText(full)}
          </div>
          <ReadoutGrid>
            <Readout label="det" value={formatNumber(d)} tone={flipped ? "counter" : "accent"} />
            <Readout label="orientation" value={flat ? "flat" : flipped ? "flipped" : "kept"} />
          </ReadoutGrid>
          <p className="text-sm text-ink-muted text-pretty">{describeDeterminant(full)}</p>
        </>
      }
      controls={
        <>
          <ControlGroup title="Watch it happen">
            <Slider label="identity → matrix" value={t} min={0} max={1} step={0.01} format={(v) => `${Math.round(v * 100)}%`} onChange={(v) => {
              setPlaying(false);
              setT(v);
            }} />
            <ActionButton variant="primary" onClick={play}>
              Play the transformation
            </ActionButton>
          </ControlGroup>
          <ControlGroup title="Set A to">
            <div className="flex flex-wrap gap-2">
              {presetIds.map((id) => (
                <ActionButton
                  key={id}
                  onClick={() => {
                    const pm = presets[id].matrix;
                    set("i", [pm[0], pm[2]].map((v) => Math.round(v * 100) / 100));
                    set("j", [pm[1], pm[3]].map((v) => Math.round(v * 100) / 100));
                    play();
                  }}
                >
                  {presets[id].label}
                </ActionButton>
              ))}
            </div>
          </ControlGroup>
          <ControlGroup title="Compose with B (A·B applies B first)">
            <Segmented
              label="B"
              value={state.b}
              options={presetIds.map((id) => ({ value: id, label: presets[id].label }))}
              onChange={(value) => set("b", value)}
            />
            <Segmented
              label="Order"
              value={state.order}
              options={[
                { value: "off", label: "A only" },
                { value: "AB", label: "A·B" },
                { value: "BA", label: "B·A" },
              ]}
              onChange={(value) => {
                set("order", value);
                play();
              }}
            />
          </ControlGroup>
          <ActionButton onClick={() => {
            reset();
            setT(1);
          }}>Reset</ActionButton>
        </>
      }
      note={state.order === "off" ? "Drag the tips of î and ĵ, or focus one and use the arrow keys." : "The dashed F shows the other order. They differ: matrix multiplication does not commute."}
    />
  );
}
