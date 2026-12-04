"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLesson } from "@/features/lesson/context";
import { ActionButton, ControlGroup, Readout, ReadoutGrid, Segmented, Slider, Toggle } from "@/viz/kit/controls";
import { useAnimationLoop, useCanvas2D, useReducedMotion, useThrottledValue } from "@/viz/kit/hooks";
import { alphaBar, snr, type Schedule } from "@/viz/kit/math/diffusion";
import { formatNumber, linearScale } from "@/viz/kit/scale";
import { SceneLayout } from "@/viz/kit/SceneLayout";
import { Handle } from "@/viz/kit/svg";
import { mixRgba, readPalette, rgba, type VizPalette } from "@/viz/kit/tokens";
import { boolParam, enumParam, intParam, numberParam, useUrlState } from "@/viz/kit/useUrlState";
import { observatory } from "@/viz/linear-algebra/svd-low-rank/model";
import { drawAxes, drawPath, drawPoints } from "../canvas";
import { halfwayTime, journey, makeCloud, makePicture, noise, noisePicture } from "./model";

const N = 2400;
const TRACKED = [7, 311, 902, 1450, 1777, 2203];
const CW = 600;
const CH = 210;
const cx = linearScale([0, 1], [56, CW - 20]);
const cy = linearScale([0, 1], [CH - 34, 18]);
const image = observatory(48, 64);

export default function ForwardNoisingScene() {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const reduced = useReducedMotion();
  const { step } = useLesson();
  const [state, set, reset] = useUrlState({
    schedule: enumParam<Schedule>("linear", ["linear", "cosine"]),
    t: numberParam(0.08, 0, 1, 3),
    journeys: boolParam(false),
    seed: intParam(3, 0, 1e9),
  });
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const presets: [Schedule, number, boolean][] = [
      ["linear", 0.08, false],
      ["linear", 0.35, false],
      ["linear", 1, false],
      ["cosine", 0.35, false],
      ["cosine", 0.6, true],
    ];
    const [schedule, t, journeys] = presets[Math.min(step, presets.length - 1)];
    set("schedule", schedule);
    set("t", t);
    set("journeys", journeys);
    setPlaying(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const cloud = useMemo(() => makeCloud(N, state.seed), [state.seed]);
  const picture = useMemo(() => makePicture(image.rows, image.cols, image.data, state.seed + 1), [state.seed]);
  const paths = useMemo(
    () => TRACKED.map((i) => journey([cloud.x0[2 * i], cloud.x0[2 * i + 1]], [cloud.eps[2 * i], cloud.eps[2 * i + 1]], state.schedule)),
    [cloud, state.schedule],
  );
  const a = alphaBar(state.schedule, state.t);
  const ratio = snr(state.schedule, state.t);
  const half = halfwayTime(state.schedule);

  const palette = useRef<VizPalette | null>(null);
  const points = useRef(new Float32Array(2 * N));
  const pixels = useRef(new Float32Array(image.rows * image.cols));
  const off = useRef<HTMLCanvasElement | null>(null);

  const { canvasRef, redraw } = useCanvas2D((ctx, size) => {
    if (!palette.current) palette.current = readPalette(canvasRef.current!);
    const p = palette.current;
    ctx.clearRect(0, 0, size.width, size.height);
    drawAxes(ctx, size, p);
    noise(cloud, state.schedule, state.t, points.current);
    drawPoints(ctx, size, points.current, rgba(p.accent, 0.55), size.width < 420 ? 1.2 : 1.5);
    if (state.journeys) {
      for (const path of paths) drawPath(ctx, size, path, rgba(p.counter, 0.45), 1.5);
      for (const i of TRACKED) {
        const k = 2 * i;
        drawPoints(ctx, size, [points.current[k], points.current[k + 1]], rgba(p.counter), 4);
      }
    }
    // Picture inset, top right.
    noisePicture(picture, state.schedule, state.t, pixels.current);
    if (!off.current) {
      off.current = document.createElement("canvas");
      off.current.width = image.cols;
      off.current.height = image.rows;
    }
    const o = off.current.getContext("2d")!;
    const img = o.createImageData(image.cols, image.rows);
    for (let k = 0; k < pixels.current.length; k++) {
      const v = Math.max(0, Math.min(1, (pixels.current[k] + 1) / 2));
      const c = mixRgba(p.void, p.ink, v);
      img.data[4 * k] = c.r;
      img.data[4 * k + 1] = c.g;
      img.data[4 * k + 2] = c.b;
      img.data[4 * k + 3] = 255;
    }
    o.putImageData(img, 0, 0);
    const w = Math.round(size.width * 0.3);
    const h = Math.round((w * image.rows) / image.cols);
    const x = size.width - w - 12;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(off.current, x, 12, w, h);
    ctx.strokeStyle = rgba(p.ink, 0.3);
    ctx.strokeRect(x - 0.5, 11.5, w + 1, h + 1);
  });

  useEffect(() => {
    redraw();
  }, [redraw, state.t, state.schedule, state.journeys, cloud]);

  const tRef = useRef(state.t);
  useAnimationLoop(
    (dt) => {
      tRef.current = Math.min(1, tRef.current + dt / 4);
      set("t", Math.round(tRef.current * 1000) / 1000);
      if (tRef.current >= 1) {
        setPlaying(false);
        return false;
      }
    },
    playing,
    canvasRef,
  );

  const description = useThrottledValue(
    `At t = ${formatNumber(state.t)} on the ${state.schedule} schedule, ᾱ = ${formatNumber(a, 3)}: each point is ${formatNumber(Math.sqrt(a), 2)} of its data value plus ${formatNumber(Math.sqrt(1 - a), 2)} of Gaussian noise. ${a < 0.01 ? "Almost nothing of the data is left." : ""}`,
  );

  const curve = (s: Schedule) =>
    Array.from({ length: 101 }, (_, i) => `${i ? "L" : "M"} ${cx(i / 100).toFixed(1)} ${cy(alphaBar(s, i / 100)).toFixed(1)}`).join(" ");

  return (
    <SceneLayout
      label="Data points and a picture dissolving into Gaussian noise as t grows"
      description={description}
      stage={
        <div>
          <div className="relative aspect-square w-full">
            <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full" aria-hidden="true" />
            <span className="pointer-events-none absolute top-3 left-3 font-mono text-xs text-ink-muted">x_t = √ᾱ·x₀ + √(1−ᾱ)·ε</span>
          </div>
          <svg ref={svgRef} viewBox={`0 0 ${CW} ${CH}`} className="block h-auto w-full touch-none select-none border-t border-line" role="img" aria-label="The two noise schedules: signal fraction ᾱ against time t">
            <text x={56} y={12} className="font-mono text-[12px] max-sm:text-[18px]" fill="var(--color-ink-muted)">
              ᾱ(t): signal left
            </text>
            {[0, 0.25, 0.5, 0.75, 1].map((v) => (
              <g key={v}>
                <line x1={cx(0)} y1={cy(v)} x2={cx(1)} y2={cy(v)} stroke="var(--viz-grid)" />
                <text x={cx(0) - 8} y={cy(v) + 4} textAnchor="end" className="font-mono text-[11px] max-sm:text-[16px]" fill="var(--color-ink-faint)">
                  {v}
                </text>
                <text x={cx(v)} y={CH - 12} textAnchor="middle" className="font-mono text-[11px] max-sm:text-[16px]" fill="var(--color-ink-faint)">
                  {v}
                </text>
              </g>
            ))}
            <line x1={cx(half)} y1={cy(0)} x2={cx(half)} y2={cy(1)} stroke="var(--counter)" strokeDasharray="3 4" />
            <text x={cx(half) + 6} y={cy(0.5) - 6} className="font-mono text-[11px] max-sm:text-[16px]" fill="var(--counter)">
              signal = noise
            </text>
            {(["linear", "cosine"] as const).map((s) => (
              <path key={s} d={curve(s)} fill="none" stroke={s === state.schedule ? "var(--accent)" : "var(--color-ink-faint)"} strokeWidth={s === state.schedule ? 2.5 : 1.5} strokeDasharray={s === state.schedule ? undefined : "5 4"} />
            ))}
            <line x1={cx(state.t)} y1={cy(0)} x2={cx(state.t)} y2={cy(1)} stroke="var(--color-ink)" strokeOpacity="0.25" />
            <Handle
              svgRef={svgRef}
              x={cx(state.t)}
              y={cy(a)}
              axis="x"
              r={7}
              keyStep={(cx(1) - cx(0)) * 0.01}
              label="Time t"
              valueText={`t = ${formatNumber(state.t)}, ᾱ = ${formatNumber(a, 3)}`}
              onMove={(px) => {
                setPlaying(false);
                set("t", Math.round(Math.max(0, Math.min(1, cx.invert(px))) * 1000) / 1000);
              }}
            />
          </svg>
        </div>
      }
      readouts={
        <ReadoutGrid>
          <Readout label="ᾱ(t)" value={formatNumber(a, 3)} tone="accent" />
          <Readout label="SNR = ᾱ/(1−ᾱ)" value={ratio > 999 ? "> 999" : formatNumber(ratio, ratio < 0.1 ? 3 : 2)} />
          <Readout label="signal weight √ᾱ" value={formatNumber(Math.sqrt(a), 3)} />
          <Readout label="noise weight √(1−ᾱ)" value={formatNumber(Math.sqrt(1 - a), 3)} tone="counter" />
        </ReadoutGrid>
      }
      controls={
        <>
          <ControlGroup title="Time">
            <Slider label="t" value={state.t} min={0} max={1} step={0.005} onChange={(v) => { setPlaying(false); set("t", v); }} />
            <div className="flex flex-wrap gap-2">
              <ActionButton
                variant="primary"
                onClick={() => {
                  if (reduced) {
                    set("t", 1);
                    return;
                  }
                  tRef.current = state.t >= 1 ? 0 : state.t;
                  setPlaying(true);
                }}
              >
                {playing ? "Noising…" : "Add noise over time"}
              </ActionButton>
              <ActionButton onClick={() => { setPlaying(false); set("t", 0); }}>Back to data</ActionButton>
            </div>
          </ControlGroup>
          <Segmented
            label="Schedule"
            value={state.schedule}
            options={[
              { value: "linear", label: "Linear" },
              { value: "cosine", label: "Cosine" },
            ]}
            onChange={(value) => set("schedule", value)}
          />
          <Toggle label="Follow six points" checked={state.journeys} onChange={(value) => set("journeys", value)} />
          <ActionButton onClick={() => set("seed", state.seed + 1)}>New noise draw</ActionButton>
          <ActionButton onClick={() => { setPlaying(false); reset(); }}>Reset</ActionButton>
        </>
      }
      note={`Each point keeps its own noise draw ε, so moving t back and forth is reversible here. Signal equals noise at t = ${formatNumber(half, 2)} on this schedule.`}
    />
  );
}
