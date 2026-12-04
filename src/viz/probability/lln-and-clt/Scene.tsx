"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLesson } from "@/features/lesson/context";
import { ActionButton, ControlGroup, Readout, ReadoutGrid, Segmented, Slider, Toggle } from "@/viz/kit/controls";
import { useCanvas2D, useThrottledValue, type CanvasSize } from "@/viz/kit/hooks";
import { createRng } from "@/viz/kit/math/rng";
import { normalPdf } from "@/viz/kit/math/stats";
import { formatNumber, linearScale } from "@/viz/kit/scale";
import { SceneLayout } from "@/viz/kit/SceneLayout";
import { readPalette, rgba, type VizPalette } from "@/viz/kit/tokens";
import { boolParam, enumParam, intParam, useUrlState } from "@/viz/kit/useUrlState";
import { BINS, histogram, moments, presetIds, runningMean, sampleMeans, sampleStats, shapeFrom, shapePresets, type PresetId, type Shape } from "./model";

const MEANS = 2000;
const RUN = 400;
const HIST_BINS = 48;

function layout({ width, height }: CanvasSize) {
  const left = 40;
  const right = width - 14;
  const gap = 46;
  const usable = height - 24 - gap * 2 - 22;
  const shapeH = usable * 0.28;
  const runH = usable * 0.27;
  const a = { top: 24, bottom: 24 + shapeH };
  const b = { top: a.bottom + gap, bottom: a.bottom + gap + runH };
  const c = { top: b.bottom + gap, bottom: height - 22 };
  return { left, right, a, b, c, x01: linearScale([0, 1], [left, right]) };
}

export default function CltScene() {
  const { step } = useLesson();
  const [state, set, reset] = useUrlState({
    preset: enumParam<PresetId | "custom">("skewed", [...presetIds, "custom"]),
    n: intParam(1, 1, 100),
    z: boolParam(false),
    seed: intParam(1, 0, 1e9),
  });
  const [custom, setCustom] = useState<Shape | null>(null);
  const shape = useMemo(() => (state.preset === "custom" && custom ? custom : shapeFrom(shapePresets[state.preset === "custom" ? "skewed" : state.preset].f)), [state.preset, custom]);

  useEffect(() => {
    const targets = [1, 1, 12, 30];
    set("n", targets[step] ?? 1);
    set("z", step === 3);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const m = useMemo(() => moments(shape), [shape]);
  const run = useMemo(() => runningMean(shape, RUN, createRng(state.seed * 7919 + 1)), [shape, state.seed]);
  const means = useMemo(() => sampleMeans(shape, state.n, MEANS, createRng(state.seed * 104729 + state.n)), [shape, state.n, state.seed]);
  const stats = useMemo(() => sampleStats(means), [means]);
  const predictedSd = m.sd / Math.sqrt(state.n);

  const palette = useRef<VizPalette | null>(null);
  const font = useRef("11px monospace");
  const painting = useRef<number | null>(null);

  const { canvasRef, sizeRef, redraw } = useCanvas2D((ctx, size) => {
    const el = canvasRef.current!;
    if (!palette.current) {
      palette.current = readPalette(el);
      font.current = `11px ${getComputedStyle(el).fontFamily}`;
    }
    draw(ctx, size, palette.current);
  });

  useEffect(() => {
    redraw();
  }, [redraw, shape, run, means, state.z]);

  function draw(ctx: CanvasRenderingContext2D, size: CanvasSize, p: VizPalette) {
    const L = layout(size);
    const { width, height } = size;
    ctx.clearRect(0, 0, width, height);
    ctx.font = font.current;
    ctx.textBaseline = "alphabetic";

    const label = (text: string, y: number, colour = p.inkMuted) => {
      ctx.fillStyle = rgba(colour);
      ctx.textAlign = "left";
      ctx.fillText(text, L.left, y - 8);
    };

    // A: the shape (paintable).
    const maxW = Math.max(...shape.weights, 1e-9);
    const binW = (L.right - L.left) / BINS;
    label("one draw: paint the distribution", L.a.top);
    ctx.fillStyle = rgba(p.accent, 0.3);
    ctx.strokeStyle = rgba(p.accent, 0.9);
    for (let i = 0; i < BINS; i++) {
      const h = (shape.weights[i] / maxW) * (L.a.bottom - L.a.top);
      ctx.fillRect(L.left + i * binW + 1, L.a.bottom - h, binW - 2, h);
      ctx.fillRect(L.left + i * binW + 1, L.a.bottom - h, binW - 2, 1.5);
    }
    const xm = L.x01(m.mean);
    ctx.strokeStyle = rgba(p.ink);
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(xm, L.a.top);
    ctx.lineTo(xm, L.a.bottom);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = rgba(p.ink);
    ctx.textAlign = "left";
    ctx.fillText("μ", xm + 5, L.a.top + 12);
    axis(L.a.bottom);

    // B: running mean.
    label(`running mean of one sequence (${RUN} draws)`, L.b.top);
    const yRun = linearScale([0, 1], [L.b.bottom, L.b.top]);
    const xRun = linearScale([1, RUN], [L.left, L.right]);
    ctx.fillStyle = rgba(p.counter, 0.12);
    ctx.beginPath();
    for (let k = 1; k <= RUN; k++) ctx.lineTo(xRun(k), yRun(Math.min(1, m.mean + (2 * m.sd) / Math.sqrt(k))));
    for (let k = RUN; k >= 1; k--) ctx.lineTo(xRun(k), yRun(Math.max(0, m.mean - (2 * m.sd) / Math.sqrt(k))));
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rgba(p.ink, 0.6);
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(L.left, yRun(m.mean));
    ctx.lineTo(L.right, yRun(m.mean));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = rgba(p.counter);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let k = 0; k < RUN; k++) ctx.lineTo(xRun(k + 1), yRun(run[k]));
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.strokeStyle = rgba(p.line);
    ctx.strokeRect(L.left + 0.5, L.b.top + 0.5, L.right - L.left, L.b.bottom - L.b.top);
    ctx.fillStyle = rgba(p.inkFaint);
    ctx.textAlign = "right";
    ctx.fillText(`k = ${RUN}`, L.right, L.b.bottom + 15);
    ctx.textAlign = "left";
    ctx.fillText("k = 1", L.left, L.b.bottom + 15);

    // C: histogram of means.
    const z = state.z;
    const lo = z ? -4 : 0;
    const hi = z ? 4 : 1;
    const values = z ? means.map((v) => ((v - m.mean) * Math.sqrt(state.n)) / (m.sd || 1)) : means;
    const counts = histogram(values, lo, hi, HIST_BINS);
    const width01 = (hi - lo) / HIST_BINS;
    const density = counts.map((c) => c / (MEANS * width01));
    const curve = (x: number) => (z ? normalPdf(x, 0, 1) : normalPdf(x, m.mean, predictedSd || 1e-9));
    let peak = Math.max(...density);
    for (let i = 0; i <= 200; i++) peak = Math.max(peak, curve(lo + ((hi - lo) * i) / 200));
    const yC = linearScale([0, peak * 1.08], [L.c.bottom, L.c.top]);
    const xC = linearScale([lo, hi], [L.left, L.right]);
    label(z ? `(mean − μ)·√n / σ for ${MEANS} means of n = ${state.n}` : `${MEANS} means, each of n = ${state.n} draws`, L.c.top, p.accent);
    const bw = (L.right - L.left) / HIST_BINS;
    ctx.fillStyle = rgba(p.accent, 0.55);
    for (let i = 0; i < HIST_BINS; i++) {
      const y = yC(density[i]);
      ctx.fillRect(L.left + i * bw + 0.5, y, bw - 1, L.c.bottom - y);
    }
    ctx.strokeStyle = rgba(p.ink);
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 300; i++) {
      const x = lo + ((hi - lo) * i) / 300;
      ctx.lineTo(xC(x), yC(curve(x)));
    }
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.fillStyle = rgba(p.ink);
    ctx.textAlign = "right";
    ctx.fillText(z ? "N(0, 1)" : "N(μ, σ²/n)", L.right, L.c.top - 8);
    if (z) {
      ctx.strokeStyle = rgba(p.line);
      ctx.beginPath();
      ctx.moveTo(L.left, L.c.bottom + 0.5);
      ctx.lineTo(L.right, L.c.bottom + 0.5);
      ctx.stroke();
      ctx.fillStyle = rgba(p.inkFaint);
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      for (let v = -4; v <= 4; v += 2) ctx.fillText(v < 0 ? `−${-v}` : String(v), xC(v), L.c.bottom + 6);
      ctx.textBaseline = "alphabetic";
    } else {
      axis(L.c.bottom);
    }

    function axis(y: number) {
      ctx.strokeStyle = rgba(p.line);
      ctx.beginPath();
      ctx.moveTo(L.left, y + 0.5);
      ctx.lineTo(L.right, y + 0.5);
      ctx.stroke();
      ctx.fillStyle = rgba(p.inkFaint);
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      for (const v of [0, 0.25, 0.5, 0.75, 1]) ctx.fillText(String(v), L.x01(v), y + 6);
      ctx.textBaseline = "alphabetic";
    }
  }

  function paint(event: React.PointerEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const L = layout(sizeRef.current);
    const px = event.clientX - rect.left;
    const py = event.clientY - rect.top;
    if (painting.current === null && (py < L.a.top - 12 || py > L.a.bottom + 12)) return false;
    const bin = Math.max(0, Math.min(BINS - 1, Math.floor(((px - L.left) / (L.right - L.left)) * BINS)));
    const height = Math.max(0, Math.min(1, (L.a.bottom - py) / (L.a.bottom - L.a.top)));
    const base = state.preset === "custom" && custom ? custom : shape;
    const maxW = Math.max(...base.weights, 1e-9);
    const weights = base.weights.map((w) => w / maxW);
    const from = painting.current ?? bin;
    for (let b = Math.min(from, bin); b <= Math.max(from, bin); b++) weights[b] = Math.max(0.005, height);
    painting.current = bin;
    setCustom({ weights });
    if (state.preset !== "custom") set("preset", "custom");
    return true;
  }

  const description = useThrottledValue(
    `The distribution has mean ${formatNumber(m.mean, 3)} and standard deviation ${formatNumber(m.sd, 3)}. ` +
      `The running mean ends at ${formatNumber(run[RUN - 1], 3)}. Means of ${state.n} draws have spread ${formatNumber(stats.sd, 3)} (theory ${formatNumber(predictedSd, 3)}) and skewness ${formatNumber(stats.skewness, 2)}.`,
  );

  return (
    <SceneLayout
      label="Averages of random draws, from one draw to many"
      description={description}
      stage={
        <canvas
          ref={canvasRef}
          className="block aspect-[4/5] w-full touch-none font-mono sm:aspect-[5/4]"
          onPointerDown={(event) => {
            painting.current = null;
            if (paint(event)) event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            if (painting.current !== null) paint(event);
          }}
          onPointerUp={() => {
            painting.current = null;
          }}
        />
      }
      readouts={
        <ReadoutGrid>
          <Readout label="μ" value={formatNumber(m.mean, 3)} />
          <Readout label="σ" value={formatNumber(m.sd, 3)} />
          <Readout label="sd of means" value={formatNumber(stats.sd, 3)} tone="accent" />
          <Readout label="σ / √n" value={formatNumber(predictedSd, 3)} />
          <Readout label="skewness of means" value={formatNumber(stats.skewness, 2)} tone="muted" />
        </ReadoutGrid>
      }
      controls={
        <>
          <Segmented
            label="Start from"
            value={state.preset === "custom" ? ("custom" as const) : state.preset}
            options={[...presetIds.map((id) => ({ value: id as PresetId | "custom", label: shapePresets[id].label })), { value: "custom", label: "Painted" }]}
            onChange={(value) => {
              if (value === "custom" && !custom) setCustom(shape);
              set("preset", value);
            }}
          />
          <ControlGroup title="Average n draws">
            <Slider label="n" value={state.n} min={1} max={100} step={1} onChange={(v) => set("n", Math.round(v))} />
            <div className="flex flex-wrap gap-2">
              {[1, 2, 5, 30, 100].map((n) => (
                <ActionButton key={n} onClick={() => set("n", n)}>
                  n = {n}
                </ActionButton>
              ))}
            </div>
            <Toggle label="Rescale by √n / σ" checked={state.z} onChange={(value) => set("z", value)} />
          </ControlGroup>
          <div className="flex flex-wrap gap-2">
            <ActionButton onClick={() => set("seed", state.seed + 1)}>New random draws</ActionButton>
            <ActionButton
              onClick={() => {
                reset();
                setCustom(null);
              }}
            >
              Reset
            </ActionButton>
          </div>
        </>
      }
      note="Drag across the top panel to paint your own distribution: any shape, however lopsided. The presets give the same choice from the keyboard."
    />
  );
}
