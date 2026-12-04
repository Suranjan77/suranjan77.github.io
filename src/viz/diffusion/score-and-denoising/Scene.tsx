"use client";

import { useEffect, useMemo, useRef } from "react";
import { useLesson } from "@/features/lesson/context";
import { ActionButton, ControlGroup, Readout, ReadoutGrid, Slider, Toggle } from "@/viz/kit/controls";
import { fieldScales } from "@/viz/kit/field";
import { useCanvas2D, useThrottledValue } from "@/viz/kit/hooks";
import { alphaBar, logDensityAt, type Schedule } from "@/viz/kit/math/diffusion";
import { formatNumber } from "@/viz/kit/scale";
import { SceneLayout } from "@/viz/kit/SceneLayout";
import { ArrowMarker, Handle } from "@/viz/kit/svg";
import { readPalette, rgba, type VizPalette } from "@/viz/kit/tokens";
import { boolParam, intParam, numberParam, useUrlState, vectorParam } from "@/viz/kit/useUrlState";
import { drawAxes, drawDensity, view } from "../canvas";
import { arrowGrid, classPosterior, data, noisyExample, probe, responsibilities } from "./model";

const SCHEDULE: Schedule = "cosine";
const S = 600;
const scales = fieldScales({ x: [-3, 3], y: [-3, 3] }, S, S);

export default function ScoreScene() {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const { step } = useLesson();
  const [state, set, reset] = useUrlState({
    t: numberParam(0.05, 0.01, 1, 3),
    p: vectorParam([0.1, 0.6]),
    arrows: boolParam(true),
    posterior: boolParam(false),
    example: intParam(0, 0, 1e9),
  });

  useEffect(() => {
    const presets: [number, boolean, boolean, number, [number, number]][] = [
      [0.05, true, false, 0, [0.1, 0.6]],
      [0.5, true, false, 0, [0.1, 0.6]],
      [0.4, false, true, 0, [0.15, 0.55]],
      [0.8, false, true, 0, [0.15, 0.55]],
      [0.45, false, false, 4, [0.1, 0.6]],
    ];
    const [t, arrows, posterior, example, p] = presets[Math.min(step, presets.length - 1)];
    set("t", t);
    set("arrows", arrows);
    set("posterior", posterior);
    set("example", example);
    set("p", p);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const a = alphaBar(SCHEDULE, state.t);
  const ex = state.example > 0 ? noisyExample(SCHEDULE, state.t, state.example) : null;
  const pos: [number, number] = ex ? ex.xt : [state.p[0], state.p[1]];
  const pr = probe(SCHEDULE, state.t, pos[0], pos[1]);
  const resp = state.posterior ? responsibilities(data.mixture, SCHEDULE, state.t, pos[0], pos[1]) : [];
  const classes = classPosterior(SCHEDULE, state.t, pos[0], pos[1]);
  const best = classes.indexOf(Math.max(...classes));
  const arrows = useMemo(() => arrowGrid(data.mixture, SCHEDULE, state.t, 23), [state.t]);

  const palette = useRef<VizPalette | null>(null);
  const scratch = useRef<HTMLCanvasElement | null>(null);
  const { canvasRef, redraw } = useCanvas2D((ctx, size) => {
    if (!palette.current) palette.current = readPalette(canvasRef.current!);
    const p = palette.current;
    ctx.clearRect(0, 0, size.width, size.height);
    drawDensity(ctx, size, (x, y) => logDensityAt(data.mixture, SCHEDULE, state.t, x, y), p, scratch, { strength: 0.55 });
    drawAxes(ctx, size, p);
    if (state.arrows) {
      const v = view(size);
      const cell = (6 / 23) * v.k;
      ctx.strokeStyle = rgba(p.ink, 0.6);
      ctx.fillStyle = rgba(p.ink, 0.6);
      ctx.lineWidth = 1.2;
      for (const ar of arrows) {
        const m = Math.hypot(ar.sx, ar.sy);
        if (m < 1e-6) continue;
        const len = cell * 0.85 * Math.tanh(m / 4);
        const ux = ar.sx / m;
        const uy = -ar.sy / m;
        const x0 = v.X(ar.x) - (ux * len) / 2;
        const y0 = v.Y(ar.y) - (uy * len) / 2;
        const x1 = x0 + ux * len;
        const y1 = y0 + uy * len;
        ctx.globalAlpha = 0.35 + 0.65 * Math.tanh(m / 3);
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
        const hs = Math.min(4, len * 0.4);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x1 - ux * hs - uy * hs * 0.6, y1 - uy * hs + ux * hs * 0.6);
        ctx.lineTo(x1 - ux * hs + uy * hs * 0.6, y1 - uy * hs - ux * hs * 0.6);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  });

  useEffect(() => {
    redraw();
  }, [redraw, state.t, state.arrows, arrows]);

  const { toX, toY, fromSvg } = scales;
  const sLen = Math.hypot(...pr.score);
  const arrowPx = Math.min(140, 26 * sLen);
  const sEnd: [number, number] = sLen > 1e-6 ? [toX(pos[0]) + (pr.score[0] / sLen) * arrowPx, toY(pos[1]) - (pr.score[1] / sLen) * arrowPx] : [toX(pos[0]), toY(pos[1])];
  const errSq = ex ? (pr.eps[0] - ex.eps[0]) ** 2 + (pr.eps[1] - ex.eps[1]) ** 2 : 0;

  const description = useThrottledValue(
    `Noise level t = ${formatNumber(state.t)} (ᾱ = ${formatNumber(a, 3)}). At (${formatNumber(pos[0])}, ${formatNumber(pos[1])}) the score has length ${formatNumber(sLen, 2)}; the ideal denoiser's best guess for the clean point is (${formatNumber(pr.x0[0])}, ${formatNumber(pr.x0[1])}), most likely the ${data.classNames[best]} (${Math.round(classes[best] * 100)}%).`,
  );

  return (
    <SceneLayout
      label="The score field of noisy data, and the ideal denoiser's guess for a noisy point"
      description={description}
      stage={
        <div className="relative aspect-square w-full">
          <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full" aria-hidden="true" />
          <svg ref={svgRef} viewBox={`0 0 ${S} ${S}`} className="absolute inset-0 block h-full w-full touch-none select-none" role="img" aria-label="Noisy density with score arrows and a draggable noisy point">
            <defs>
              <ArrowMarker id="sc-accent" colour="var(--accent)" />
            </defs>
            {state.posterior
              ? data.mixture.components.map((c, k) =>
                  resp[k] > 0.004 ? <circle key={k} cx={toX(c.x)} cy={toY(c.y)} r={4 + 22 * Math.sqrt(resp[k])} fill="var(--counter)" fillOpacity={0.18 + 0.5 * resp[k]} stroke="var(--counter)" strokeOpacity="0.7" /> : null,
                )
              : null}
            {ex ? (
              <>
                <line x1={toX(ex.x0[0])} y1={toY(ex.x0[1])} x2={toX(pos[0])} y2={toY(pos[1])} stroke="var(--color-ink)" strokeOpacity="0.5" strokeDasharray="2 4" />
                <circle cx={toX(ex.x0[0])} cy={toY(ex.x0[1])} r={7} fill="none" stroke="var(--color-ink)" strokeWidth="2" />
                <text x={toX(ex.x0[0]) + 10} y={toY(ex.x0[1]) - 8} className="font-mono text-[13px] max-sm:text-[20px]" fill="var(--color-ink)">
                  true x₀
                </text>
              </>
            ) : null}
            <line x1={toX(pos[0])} y1={toY(pos[1])} x2={toX(pr.x0[0])} y2={toY(pr.x0[1])} stroke="var(--counter)" strokeWidth="1.5" strokeDasharray="6 4" />
            <circle cx={toX(pr.x0[0])} cy={toY(pr.x0[1])} r={6} fill="var(--counter)" stroke="var(--color-void)" strokeWidth="1.5" />
            <text x={toX(pr.x0[0]) + 10} y={toY(pr.x0[1]) + 18} className="font-mono text-[13px] max-sm:text-[20px]" fill="var(--counter)">
              x̂₀
            </text>
            {sLen > 1e-3 ? <line x1={toX(pos[0])} y1={toY(pos[1])} x2={sEnd[0]} y2={sEnd[1]} stroke="var(--accent)" strokeWidth="3.5" markerEnd="url(#sc-accent)" /> : null}
            <Handle
              svgRef={svgRef}
              x={toX(pos[0])}
              y={toY(pos[1])}
              r={8}
              colour="var(--color-ink)"
              keyStep={6}
              label="Noisy point x_t"
              valueText={`x_t = (${formatNumber(pos[0])}, ${formatNumber(pos[1])}), best guess (${formatNumber(pr.x0[0])}, ${formatNumber(pr.x0[1])})`}
              onMove={(hx, hy) => {
                const [nx, ny] = fromSvg(hx, hy);
                set("example", 0);
                set("p", [Math.round(nx * 100) / 100, Math.round(ny * 100) / 100]);
              }}
            />
          </svg>
        </div>
      }
      readouts={
        <ReadoutGrid>
          <Readout label="|score|" value={formatNumber(sLen, 2)} tone="accent" />
          <Readout label="likeliest source" value={`${data.classNames[best]} ${Math.round(classes[best] * 100)}%`} />
          <Readout label="ε̂ (predicted noise)" value={`${formatNumber(pr.eps[0])}, ${formatNumber(pr.eps[1])}`} tone="counter" />
          <Readout label={ex ? "ε (true noise)" : "x̂₀ (best guess)"} value={ex ? `${formatNumber(ex.eps[0])}, ${formatNumber(ex.eps[1])}` : `${formatNumber(pr.x0[0])}, ${formatNumber(pr.x0[1])}`} />
          {ex ? <Readout label="‖ε̂ − ε‖²" value={formatNumber(errSq, 3)} tone="muted" /> : null}
        </ReadoutGrid>
      }
      controls={
        <>
          <Slider label="Noise level t" value={state.t} min={0.01} max={1} step={0.005} onChange={(v) => set("t", v)} hint={`ᾱ = ${formatNumber(a, 3)}`} />
          <ControlGroup title="Show">
            <Toggle label="Score arrows" checked={state.arrows} onChange={(value) => set("arrows", value)} />
            <Toggle label="Where x_t probably came from" checked={state.posterior} onChange={(value) => set("posterior", value)} />
          </ControlGroup>
          <ControlGroup title="Test the denoiser">
            <div className="flex flex-wrap gap-2">
              <ActionButton variant="primary" onClick={() => set("example", state.example + 1)}>
                Noise a real data point
              </ActionButton>
              {state.example ? <ActionButton onClick={() => set("example", 0)}>Clear</ActionButton> : null}
            </div>
          </ControlGroup>
          <ActionButton onClick={reset}>Reset</ActionButton>
        </>
      }
      note="Brighter is likelier at this noise level. The amber arrow is the score at the white point; the blue dot x̂₀ is the ideal denoiser's best guess for the clean point it came from, an average over every place it could have come from."
    />
  );
}
