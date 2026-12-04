"use client";

import { useEffect, useRef } from "react";
import { useLesson } from "@/features/lesson/context";
import { ActionButton, ControlGroup, Readout, ReadoutGrid, Segmented, Slider, Toggle } from "@/viz/kit/controls";
import { useElementWidth, useThrottledValue } from "@/viz/kit/hooks";
import { formatNumber, linearScale } from "@/viz/kit/scale";
import { SceneLayout } from "@/viz/kit/SceneLayout";
import { Handle } from "@/viz/kit/svg";
import { boolParam, enumParam, numberParam, useUrlState } from "@/viz/kit/useUrlState";
import { curveIds, curves, derivativeCurve, hFromSlider, oneSidedSlopes, secantSlope, tangentLine, type CurveId } from "./model";

const H = 640;
const TOP = { top: 36, bottom: 360 };
const LOW = { top: 430, bottom: 610 };

const sliderFromH = (h: number) => Math.log(h / 2) / Math.log(0.0005);

export default function DerivativesScene() {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const width = useElementWidth(svgRef);
  const W = width > 0 && width < 520 ? 440 : 700;
  const narrow = W < 600;
  const { step } = useLesson();
  const [state, set, reset] = useUrlState({
    curve: enumParam<CurveId>("cubic", curveIds),
    x: numberParam(-1.6, -4, 4, 3),
    t: numberParam(0.15, 0, 1, 3),
    tangent: boolParam(false),
    trace: boolParam(false),
  });

  useEffect(() => {
    if (step === 0) {
      set("curve", "cubic");
      set("t", 0.15);
      set("tangent", false);
      set("trace", false);
    } else if (step === 1) {
      set("tangent", true);
    } else if (step === 2) {
      set("tangent", true);
      set("t", 1);
      set("trace", true);
    } else if (step === 3) {
      set("curve", "cubic");
      set("x", 1.155);
      set("tangent", true);
      set("trace", true);
    } else if (step === 4) {
      set("curve", "relu");
      set("x", 0);
      set("t", 0.3);
      set("tangent", false);
      set("trace", true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const c = curves[state.curve];
  const x0 = Math.max(c.x[0] + 0.05, Math.min(c.x[1] - 0.05, state.x));
  const h = hFromSlider(state.t);
  const x1 = x0 + h;
  const slope = secantSlope(c, x0, h);
  const exact = c.df(x0);
  const atKink = c.kink !== undefined && Math.abs(x0 - c.kink) < 1e-9;
  const sides = oneSidedSlopes(c, x0);

  const L = 48;
  const R = W - 16;
  const sx = linearScale(c.x, [L, R]);
  const sy = linearScale(c.y, [TOP.bottom, TOP.top]);
  const dRange: [number, number] = state.curve === "cubic" ? [-1.5, 3.5] : state.curve === "wave" ? [-1.4, 1.8] : [-0.3, 1.3];
  const dy = linearScale(dRange, [LOW.bottom, LOW.top]);
  const clampY = (v: number, lo: number, hi: number) => Math.max(lo - 40, Math.min(hi + 40, v));

  const fPath = Array.from({ length: 301 }, (_, i) => {
    const x = c.x[0] + ((c.x[1] - c.x[0]) * i) / 300;
    return `${i ? "L" : "M"} ${sx(x).toFixed(1)} ${clampY(sy(c.f(x)), TOP.top, TOP.bottom).toFixed(1)}`;
  }).join(" ");
  const dPoints = derivativeCurve(c, 301);
  const dPath = dPoints
    .map(([x, d], i) => {
      const jump = c.kink !== undefined && i > 0 && dPoints[i - 1][0] <= c.kink && x > c.kink;
      return `${i && !jump ? "L" : "M"} ${sx(x).toFixed(1)} ${clampY(dy(d), LOW.top, LOW.bottom).toFixed(1)}`;
    })
    .join(" ");
  const traced = dPoints.filter(([x]) => x <= x0);
  const tracedPath = traced
    .map(([x, d], i) => {
      const jump = c.kink !== undefined && i > 0 && traced[i - 1][0] <= c.kink && x > c.kink;
      return `${i && !jump ? "L" : "M"} ${sx(x).toFixed(1)} ${clampY(dy(d), LOW.top, LOW.bottom).toFixed(1)}`;
    })
    .join(" ");

  // The secant line, extended across the window.
  const secY = (x: number) => c.f(x0) + slope * (x - x0);
  const [[tx0, ty0], [tx1, ty1]] = tangentLine(c, x0);

  const description = useThrottledValue(
    `${c.label} curve at x = ${formatNumber(x0)}. With h = ${formatNumber(h, 4)} the secant slope is ${formatNumber(slope, 4)}; the derivative is ${atKink ? "undefined: the left and right slopes differ" : formatNumber(exact, 4)}.`,
  );

  return (
    <SceneLayout
      label="A secant line shrinking into the tangent, and the derivative traced below"
      description={description}
      stage={
        <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full touch-none select-none" role="img" aria-label={`The graph of ${c.label.toLowerCase()} with a secant and tangent, and its derivative below`}>
          <defs>
            <clipPath id="d-top">
              <rect x={L} y={TOP.top} width={R - L} height={TOP.bottom - TOP.top} />
            </clipPath>
            <clipPath id="d-low">
              <rect x={L} y={LOW.top} width={R - L} height={LOW.bottom - LOW.top} />
            </clipPath>
          </defs>
          <text x={L} y={22} className="font-mono text-[12px] max-sm:text-[18px]" fill="var(--color-ink-muted)">
            f(x)
          </text>
          {/* Axes and grid. */}
          {[TOP, LOW].map((box, k) => (
            <g key={k}>
              <rect x={L} y={box.top} width={R - L} height={box.bottom - box.top} fill="none" stroke="var(--viz-grid)" />
              {Array.from({ length: Math.round(c.x[1] - c.x[0]) + 1 }, (_, i) => c.x[0] + i).map((t) => (
                <line key={t} x1={sx(t)} y1={box.top} x2={sx(t)} y2={box.bottom} stroke="var(--viz-grid)" />
              ))}
            </g>
          ))}
          <line x1={L} y1={sy(0)} x2={R} y2={sy(0)} stroke="var(--color-line-strong)" />
          <line x1={L} y1={dy(0)} x2={R} y2={dy(0)} stroke="var(--color-line-strong)" />
          {Array.from({ length: Math.round(c.x[1] - c.x[0]) + 1 }, (_, i) => c.x[0] + i).map((t) => (
            <text key={t} x={sx(t)} y={LOW.bottom + 18} textAnchor="middle" className="font-mono text-[11px] max-sm:text-[16px]" fill="var(--color-ink-faint)">
              {t < 0 ? `−${-t}` : t}
            </text>
          ))}
          <text x={L - 8} y={dy(0) + 4} textAnchor="end" className="font-mono text-[11px] max-sm:text-[16px]" fill="var(--color-ink-faint)">
            0
          </text>
          <text x={L - 8} y={dy(1) + 4} textAnchor="end" className="font-mono text-[11px] max-sm:text-[16px]" fill="var(--color-ink-faint)">
            1
          </text>

          <g clipPath="url(#d-top)">
            <path d={fPath} fill="none" stroke="var(--color-ink)" strokeWidth="2.5" />
            {state.tangent && !atKink ? (
              <line x1={sx(tx0)} y1={sy(ty0)} x2={sx(tx1)} y2={sy(ty1)} stroke="var(--counter)" strokeWidth="2" strokeDasharray="7 5" />
            ) : null}
            <line x1={sx(c.x[0])} y1={sy(secY(c.x[0]))} x2={sx(c.x[1])} y2={sy(secY(c.x[1]))} stroke="var(--accent)" strokeWidth="2.5" />
            {/* Rise over run. */}
            <path
              d={`M ${sx(x0)} ${sy(c.f(x0))} L ${sx(x1)} ${sy(c.f(x0))} L ${sx(x1)} ${sy(c.f(x1))}`}
              fill="none"
              stroke="var(--accent)"
              strokeOpacity="0.6"
              strokeDasharray="3 3"
            />
          </g>
          {sx(x1) - sx(x0) > 34 ? (
            <text x={(sx(x0) + sx(x1)) / 2} y={sy(c.f(x0)) + (c.f(x1) >= c.f(x0) ? 18 : -8)} textAnchor="middle" className="font-mono text-[12px] max-sm:text-[17px]" fill="var(--accent)">
              h
            </text>
          ) : null}
          <Handle
            svgRef={svgRef}
            x={sx(x1)}
            y={Math.max(TOP.top, Math.min(TOP.bottom, sy(c.f(x1))))}
            axis="x"
            r={6}
            colour="var(--color-ink-muted)"
            keyStep={(sx(1) - sx(0)) * 0.05}
            label="Second point, x + h"
            valueText={`h = ${formatNumber(h, 4)}`}
            onMove={(px) => {
              const nh = Math.max(0.001, Math.min(2, sx.invert(px) - x0));
              set("t", Math.round(Math.max(0, Math.min(1, sliderFromH(nh))) * 1000) / 1000);
            }}
          />
          <Handle
            svgRef={svgRef}
            x={sx(x0)}
            y={Math.max(TOP.top, Math.min(TOP.bottom, sy(c.f(x0))))}
            axis="x"
            r={8}
            keyStep={(sx(1) - sx(0)) * 0.05}
            label="Point x"
            valueText={`x = ${formatNumber(x0)}, slope ${atKink ? "undefined" : formatNumber(exact, 3)}`}
            onMove={(px) => {
              let nx = sx.invert(px);
              if (c.kink !== undefined && Math.abs(nx - c.kink) < 0.06) nx = c.kink;
              set("x", Math.round(Math.max(c.x[0] + 0.05, Math.min(c.x[1] - 0.05, nx)) * 1000) / 1000);
            }}
          />

          {/* Lower panel: the derivative. */}
          <text x={L} y={LOW.top - 12} className="font-mono text-[12px] max-sm:text-[18px]" fill="var(--color-ink-muted)">
            {narrow ? "f′(x): the slope at each x" : "f′(x): the slope of f at each x"}
          </text>
          <g clipPath="url(#d-low)">
            {state.trace ? <path d={dPath} fill="none" stroke="var(--counter)" strokeOpacity="0.28" strokeWidth="2" /> : null}
            {state.trace ? <path d={tracedPath} fill="none" stroke="var(--counter)" strokeWidth="2.5" /> : null}
            <line x1={sx(x0)} y1={LOW.top} x2={sx(x0)} y2={LOW.bottom} stroke="var(--color-ink-faint)" strokeDasharray="2 4" />
          </g>
          {atKink ? (
            <>
              <circle cx={sx(x0)} cy={dy(sides.left)} r={6} fill="var(--color-void)" stroke="var(--counter)" strokeWidth="2" />
              <circle cx={sx(x0)} cy={dy(sides.right)} r={6} fill="var(--color-void)" stroke="var(--counter)" strokeWidth="2" />
            </>
          ) : (
            <circle cx={sx(x0)} cy={Math.max(LOW.top, Math.min(LOW.bottom, dy(exact)))} r={6} fill="var(--counter)" />
          )}
          <circle cx={sx(x0)} cy={Math.max(LOW.top, Math.min(LOW.bottom, dy(slope)))} r={5} fill="var(--accent)" stroke="var(--color-void)" strokeWidth="2" />
        </svg>
      }
      readouts={
        <ReadoutGrid>
          <Readout label="secant slope" value={formatNumber(slope, 4)} tone="accent" />
          <Readout label="f′(x)" value={atKink ? "undefined" : formatNumber(exact, 4)} tone="counter" />
          <Readout label="h" value={formatNumber(h, h < 0.01 ? 4 : 3)} />
          <Readout label="error" value={atKink ? "—" : Math.abs(slope - exact) < 1e-4 ? "< 0.0001" : formatNumber(Math.abs(slope - exact), 4)} tone="muted" />
        </ReadoutGrid>
      }
      controls={
        <>
          <Segmented
            label="Function"
            value={state.curve}
            options={curveIds.map((id) => ({ value: id, label: curves[id].label }))}
            onChange={(value) => {
              set("curve", value);
              const next = curves[value];
              if (state.x < next.x[0] || state.x > next.x[1]) set("x", 0.5);
            }}
          />
          <ControlGroup title="Shrink the gap">
            <Slider
              label="h (log scale)"
              value={state.t}
              min={0}
              max={1}
              step={0.005}
              onChange={(v) => set("t", Math.round(v * 1000) / 1000)}
              format={() => formatNumber(h, h < 0.01 ? 4 : 3)}
            />
            <div className="flex flex-wrap gap-2">
              <ActionButton onClick={() => set("t", Math.min(1, state.t + 0.15))}>Shrink h</ActionButton>
              <ActionButton onClick={() => set("t", 1)}>h → 0</ActionButton>
            </div>
          </ControlGroup>
          <Toggle label="Show the tangent" checked={state.tangent} onChange={(value) => set("tangent", value)} />
          <Toggle label="Trace f′ as x moves" checked={state.trace} onChange={(value) => set("trace", value)} />
          <ActionButton onClick={reset}>Reset</ActionButton>
        </>
      }
      note={
        atKink
          ? "At the kink the slope from the left is 0 and from the right is 1, so there is no single tangent. Frameworks simply pick 0 here."
          : "Drag the big point along the curve and the small one to change h. The amber line is the secant through both points; the dashed line is the tangent. Below, amber is the secant slope and blue is the true f′."
      }
    />
  );
}
