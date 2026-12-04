"use client";

import { useEffect, useMemo, useRef } from "react";
import { useLesson } from "@/features/lesson/context";
import { ActionButton, ControlGroup, Readout, ReadoutGrid, Segmented, Slider } from "@/viz/kit/controls";
import { useCanvas2D, useThrottledValue } from "@/viz/kit/hooks";
import { classComponents, logDensityAt, nearestComponent } from "@/viz/kit/math/diffusion";
import { formatNumber } from "@/viz/kit/scale";
import { SceneLayout } from "@/viz/kit/SceneLayout";
import { readPalette, rgba, type VizPalette } from "@/viz/kit/tokens";
import { intParam, numberParam, useUrlState } from "@/viz/kit/useUrlState";
import { drawAxes, drawDensity, drawPoints } from "../canvas";
import { data, guidedSamples, noiseStarts, stats } from "./model";

const N = 700;

const describeW = (w: number) => (w <= -0.995 ? "unconditional" : Math.abs(w) < 0.005 ? "conditional, no extra push" : w < 0 ? "partly conditional" : w < 2 ? "mild guidance" : w < 5 ? "strong guidance" : "extreme guidance");

export default function GuidanceScene() {
  const { step } = useLesson();
  const [state, set, reset] = useUrlState({
    cls: intParam(0, 0, 2),
    w: numberParam(-1, -1, 10, 2),
    seed: intParam(2, 0, 1e9),
  });

  useEffect(() => {
    const presets: [number, number][] = [
      [0, -1],
      [0, 0],
      [0, 3],
      [0, 8],
      [2, 3],
    ];
    const [cls, w] = presets[Math.min(step, presets.length - 1)];
    set("cls", cls);
    set("w", w);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const starts = useMemo(() => noiseStarts(N, state.seed), [state.seed]);
  const points = useMemo(() => guidedSamples(starts, state.cls, state.w), [starts, state.cls, state.w]);
  const s = stats(points, state.cls);
  const flat = useMemo(() => {
    const inside: number[] = [];
    const outside: number[] = [];
    for (const [x, y] of points) {
      const { index } = nearestComponent(data.mixture, x, y);
      (data.classOf[index] === state.cls ? inside : outside).push(x, y);
    }
    return { inside, outside };
  }, [points, state.cls]);

  const palette = useRef<VizPalette | null>(null);
  const scratchAll = useRef<HTMLCanvasElement | null>(null);
  const { canvasRef, redraw } = useCanvas2D((ctx, size) => {
    if (!palette.current) palette.current = readPalette(canvasRef.current!);
    const p = palette.current;
    ctx.clearRect(0, 0, size.width, size.height);
    const only = classComponents(data, state.cls);
    // The chosen class glows; the rest of the data is a faint outline.
    drawDensity(
      ctx,
      size,
      (x, y) => Math.max(logDensityAt(data.mixture, "cosine", 0.004, x, y) - 1.2, logDensityAt(data.mixture, "cosine", 0.004, x, y, only) + Math.log(only.length / data.mixture.components.length)),
      p,
      scratchAll,
      { colour: p.ink, strength: 0.28 },
    );
    drawAxes(ctx, size, p);
    drawPoints(ctx, size, flat.outside, rgba(p.counter, 0.85), size.width < 420 ? 1.4 : 1.8);
    drawPoints(ctx, size, flat.inside, rgba(p.accent, 0.8), size.width < 420 ? 1.4 : 1.8);
  });

  useEffect(() => {
    redraw();
  }, [redraw, flat, state.cls]);

  const name = data.classNames[state.cls];
  const description = useThrottledValue(
    `Guidance scale w = ${formatNumber(state.w)} towards the ${name} (${describeW(state.w)}). ${Math.round(s.inClass * 100)}% of ${N} samples land on the ${name}, covering ${Math.round(s.coverage * 100)}% of it; ${Math.round(s.offData * 100)}% are off the data.`,
  );

  return (
    <SceneLayout
      label="Diffusion samples steered towards one labelled shape by classifier-free guidance"
      description={description}
      stage={
        <div className="relative aspect-square w-full">
          <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full" aria-hidden="true" />
          <div className="pointer-events-none absolute top-3 left-3 grid gap-0.5 font-mono text-xs text-ink-muted">
            <span>
              prompt: “{name}” · w = {formatNumber(state.w)}
            </span>
            <span className="text-ink-faint">{describeW(state.w)}</span>
          </div>
        </div>
      }
      readouts={
        <ReadoutGrid>
          <Readout label={`on the ${name}`} value={`${Math.round(s.inClass * 100)}%`} tone="accent" />
          <Readout label={`${name} covered`} value={`${Math.round(s.coverage * 100)}%`} />
          <Readout label="off the data" value={`${Math.round(s.offData * 100)}%`} tone="counter" />
          <Readout label="mean gap to data" value={formatNumber(s.meanGap, 3)} tone="muted" />
        </ReadoutGrid>
      }
      controls={
        <>
          <Segmented
            label="Prompt (class)"
            value={String(state.cls) as "0" | "1" | "2"}
            options={data.classNames.map((n, k) => ({ value: String(k) as "0" | "1" | "2", label: n[0].toUpperCase() + n.slice(1) }))}
            onChange={(value) => set("cls", Number(value))}
          />
          <ControlGroup title="Guidance">
            <Slider label="Guidance scale w" value={state.w} min={-1} max={10} step={0.1} onChange={(v) => set("w", Math.round(v * 10) / 10)} hint="−1: ignore the prompt · 0: follow it · above 0: exaggerate it" />
            <div className="flex flex-wrap gap-2">
              {[-1, 0, 2, 7].map((w) => (
                <ActionButton key={w} onClick={() => set("w", w)}>
                  w = {w < 0 ? `−${-w}` : w}
                </ActionButton>
              ))}
            </div>
          </ControlGroup>
          <ActionButton onClick={() => set("seed", state.seed + 1)}>New noise</ActionButton>
          <ActionButton onClick={reset}>Reset</ActionButton>
        </>
      }
      note="Amber samples landed on the prompted shape, blue ones elsewhere. Every run starts from the same noise and uses 40 deterministic (DDIM) steps, so only the guidance changes."
    />
  );
}
