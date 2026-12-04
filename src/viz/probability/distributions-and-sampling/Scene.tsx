"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ActionButton, ControlGroup, Readout, ReadoutGrid, Segmented, Slider } from "@/viz/kit/controls";
import { useAnimationLoop, useCanvas2D, useReducedMotion, useThrottledValue, type CanvasSize } from "@/viz/kit/hooks";
import { createRng, type Rng } from "@/viz/kit/math/rng";
import { formatNumber, linearScale } from "@/viz/kit/scale";
import { SceneLayout } from "@/viz/kit/SceneLayout";
import { readPalette, rgba, type VizPalette } from "@/viz/kit/tokens";
import { enumParam, intParam, numberParam, useUrlState } from "@/viz/kit/useUrlState";
import {
  BIN_COUNT,
  bandProbability,
  binIndex,
  binWidth,
  distributionIds,
  distributions,
  drawSample,
  peakDensity,
  WINDOW,
  type DistributionId,
} from "./model";

/** Seconds a dot takes to cross to the CDF and fall into the histogram. */
const FLIGHT = 1.15;
const MAX_SAMPLES = 20000;

interface Flight {
  u: number;
  x: number;
  /** Seconds until launch (negative once in the air). */
  wait: number;
  age: number;
}

function layout({ width, height }: CanvasSize) {
  const left = 44;
  const right = 16;
  const cdfTop = 24;
  const cdfBottom = Math.round(height * 0.36);
  const denTop = Math.round(height * 0.47);
  const denBottom = height - 30;
  return {
    left,
    right,
    cdfTop,
    cdfBottom,
    denTop,
    denBottom,
    x: linearScale(WINDOW, [left, width - right]),
    cdfY: linearScale([0, 1], [cdfBottom, cdfTop]),
  };
}

export default function DistributionsScene() {
  const reduced = useReducedMotion();
  const [state, set, reset] = useUrlState({
    dist: enumParam<DistributionId>("bimodal", distributionIds),
    a: numberParam(-0.5, WINDOW[0], WINDOW[1], 2),
    b: numberParam(1.5, WINDOW[0], WINDOW[1], 2),
    seed: intParam(1, 0, 1e9),
  });
  const d = distributions[state.dist];
  const lo = Math.min(state.a, state.b);
  const hi = Math.max(state.a, state.b);

  const rng = useRef<Rng>(createRng(state.seed));
  const counts = useRef(new Int32Array(BIN_COUNT));
  const samples = useRef<number[]>([]);
  const flights = useRef<Flight[]>([]);
  const palette = useRef<VizPalette | null>(null);
  const font = useRef("11px monospace");
  const drag = useRef<"a" | "b" | null>(null);
  const [version, setVersion] = useState(0);
  const lastUpdate = useRef(0);

  // A new distribution or seed starts a fresh sample.
  useEffect(() => {
    rng.current = createRng(state.seed);
    counts.current = new Int32Array(BIN_COUNT);
    samples.current = [];
    flights.current = [];
    setVersion((v) => v + 1);
  }, [state.dist, state.seed]);

  const peak = useMemo(() => peakDensity(d), [d]);

  const { canvasRef, sizeRef, redraw } = useCanvas2D((ctx, size) => {
    const el = canvasRef.current!;
    if (!palette.current) {
      palette.current = readPalette(el);
      font.current = `11px ${getComputedStyle(el).fontFamily}`;
    }
    draw(ctx, size, palette.current);
  });

  function land(x: number) {
    if (samples.current.length >= MAX_SAMPLES) return;
    samples.current.push(x);
    const bin = binIndex(x);
    if (bin >= 0) counts.current[bin]++;
  }

  /** Is enough of the canvas on screen for the flight to be seen? */
  function canvasInView() {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return false;
    const visible = Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0);
    return visible > rect.height * 0.35;
  }

  function drop(count: number) {
    const spread = count === 1 ? 0 : Math.min(2.2, 0.5 + count / 160);
    // The animation loop pauses off screen, so on a phone (controls below the
    // plot) dots would never land; skip the flight when nobody can watch it.
    const instant = reduced || !canvasInView();
    if (instant) {
      for (const f of flights.current) land(f.x);
      flights.current = [];
    }
    for (let i = 0; i < count; i++) {
      const { u, x } = drawSample(d, rng.current);
      if (instant) land(x);
      else flights.current.push({ u, x, wait: count === 1 ? 0 : (i / count) * spread, age: 0 });
    }
    setVersion((v) => v + 1);
  }

  const animating = flights.current.length > 0;
  useAnimationLoop(
    (dt) => {
      let landed = false;
      const still: Flight[] = [];
      for (const f of flights.current) {
        if (f.wait > 0) {
          f.wait -= dt;
          still.push(f);
          continue;
        }
        f.age += dt;
        if (f.age >= FLIGHT) {
          land(f.x);
          landed = true;
        } else still.push(f);
      }
      flights.current = still;
      redraw();
      const now = performance.now();
      if ((landed && now - lastUpdate.current > 150) || still.length === 0) {
        lastUpdate.current = now;
        setVersion((v) => v + 1);
      }
      return still.length > 0;
    },
    animating,
    canvasRef,
  );

  useEffect(() => {
    redraw();
  }, [redraw, state.dist, lo, hi, version]);

  function draw(ctx: CanvasRenderingContext2D, size: CanvasSize, p: VizPalette) {
    const L = layout(size);
    const { width, height } = size;
    ctx.clearRect(0, 0, width, height);
    ctx.font = font.current;
    ctx.lineJoin = "round";

    const n = samples.current.length;
    const bw = binWidth();
    let histPeak = 0;
    for (let i = 0; i < BIN_COUNT; i++) histPeak = Math.max(histPeak, n ? counts.current[i] / (n * bw) : 0);
    const denY = linearScale([0, Math.max(peak, histPeak) * 1.12], [L.denBottom, L.denTop]);

    // Grid and axes.
    ctx.strokeStyle = rgba(p.line, 0.35);
    ctx.lineWidth = 1;
    for (const v of [0, 0.5, 1]) {
      ctx.beginPath();
      ctx.moveTo(L.left, L.cdfY(v) + 0.5);
      ctx.lineTo(width - L.right, L.cdfY(v) + 0.5);
      ctx.stroke();
    }
    ctx.strokeStyle = rgba(p.line, 0.8);
    ctx.beginPath();
    ctx.moveTo(L.left + 0.5, L.cdfTop - 6);
    ctx.lineTo(L.left + 0.5, L.cdfBottom);
    ctx.moveTo(L.left, L.denBottom + 0.5);
    ctx.lineTo(width - L.right, L.denBottom + 0.5);
    ctx.stroke();

    ctx.fillStyle = rgba(p.inkFaint);
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (const v of [0, 0.5, 1]) ctx.fillText(String(v), L.left - 8, L.cdfY(v));
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    for (let v = WINDOW[0]; v <= WINDOW[1]; v += 1) ctx.fillText(v < 0 ? `−${-v}` : String(v), L.x(v), L.denBottom + 8);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = rgba(p.inkMuted);
    ctx.fillText("F(x) = P(X ≤ x)", L.left + 8, L.cdfTop + 2);
    ctx.fillText("density p(x)", L.left + 8, L.denTop + 2);
    if (n) {
      ctx.fillStyle = rgba(p.counter, 0.9);
      ctx.textAlign = "right";
      ctx.fillText(`histogram of ${n} sample${n === 1 ? "" : "s"}`, width - L.right - 4, L.denTop + 2);
      ctx.textAlign = "left";
    }

    // Histogram (as a density, so it is comparable with p(x)).
    if (n) {
      ctx.fillStyle = rgba(p.counter, 0.22);
      ctx.strokeStyle = rgba(p.counter, 0.75);
      for (let i = 0; i < BIN_COUNT; i++) {
        if (!counts.current[i]) continue;
        const x0 = L.x(WINDOW[0] + i * bw);
        const x1 = L.x(WINDOW[0] + (i + 1) * bw);
        const y = denY(counts.current[i] / (n * bw));
        ctx.fillRect(x0 + 0.5, y, x1 - x0 - 1, L.denBottom - y);
        ctx.beginPath();
        ctx.moveTo(x0 + 0.5, y + 0.5);
        ctx.lineTo(x1 - 0.5, y + 0.5);
        ctx.stroke();
      }
    }

    // Shaded band under the density.
    const steps = 240;
    ctx.beginPath();
    ctx.moveTo(L.x(lo), L.denBottom);
    for (let i = 0; i <= steps; i++) {
      const x = lo + ((hi - lo) * i) / steps;
      ctx.lineTo(L.x(x), denY(d.pdf(x)));
    }
    ctx.lineTo(L.x(hi), L.denBottom);
    ctx.closePath();
    ctx.fillStyle = rgba(p.accent, 0.3);
    ctx.fill();

    // Density curve.
    ctx.beginPath();
    for (let i = 0; i <= 400; i++) {
      const x = WINDOW[0] + ((WINDOW[1] - WINDOW[0]) * i) / 400;
      const y = denY(d.pdf(x));
      if (i === 0) ctx.moveTo(L.x(x), y);
      else ctx.lineTo(L.x(x), y);
    }
    ctx.strokeStyle = rgba(p.ink);
    ctx.lineWidth = 2;
    ctx.stroke();

    // CDF curve.
    ctx.beginPath();
    for (let i = 0; i <= 400; i++) {
      const x = WINDOW[0] + ((WINDOW[1] - WINDOW[0]) * i) / 400;
      const y = L.cdfY(d.cdf(x));
      if (i === 0) ctx.moveTo(L.x(x), y);
      else ctx.lineTo(L.x(x), y);
    }
    ctx.strokeStyle = rgba(p.inkMuted);
    ctx.lineWidth = 2;
    ctx.stroke();

    // The band edges, linked through both panels, and the CDF's rise.
    const fLo = d.cdf(lo);
    const fHi = d.cdf(hi);
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 4]);
    ctx.strokeStyle = rgba(p.accent, 0.65);
    for (const [x, f] of [
      [lo, fLo],
      [hi, fHi],
    ] as const) {
      ctx.beginPath();
      ctx.moveTo(L.left, L.cdfY(f));
      ctx.lineTo(L.x(x), L.cdfY(f));
      ctx.lineTo(L.x(x), L.denBottom);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.fillStyle = rgba(p.accent, 0.9);
    ctx.fillRect(L.left - 3, L.cdfY(fHi), 6, Math.max(1, L.cdfY(fLo) - L.cdfY(fHi)));
    for (const x of [lo, hi]) {
      ctx.beginPath();
      ctx.arc(L.x(x), L.denBottom, 6, 0, Math.PI * 2);
      ctx.fillStyle = rgba(p.accent);
      ctx.fill();
      ctx.strokeStyle = rgba(p.void);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.fillStyle = rgba(p.accent);
    ctx.textAlign = "center";
    ctx.fillText(`area ${formatNumber(fHi - fLo, 3)}`, L.x((lo + hi) / 2), Math.max(L.denTop + 18, denY(d.pdf((lo + hi) / 2)) - 10));

    // Dots in flight: across from u to the CDF, then down into the histogram.
    ctx.fillStyle = rgba(p.counter);
    for (const f of flights.current) {
      if (f.wait > 0) continue;
      const t = f.age / FLIGHT;
      const y0 = L.cdfY(f.u);
      const xEnd = L.x(Math.max(WINDOW[0], Math.min(WINDOW[1], f.x)));
      let px: number;
      let py: number;
      if (t < 0.42) {
        const k = t / 0.42;
        px = L.left + (xEnd - L.left) * (1 - (1 - k) * (1 - k));
        py = y0;
      } else {
        const k = (t - 0.42) / 0.58;
        px = xEnd;
        py = y0 + (L.denBottom - 4 - y0) * k * k;
      }
      ctx.globalAlpha = t < 0.06 ? t / 0.06 : 1;
      ctx.beginPath();
      ctx.arc(px, py, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Drag the band edges directly on the canvas.
  function pointerToData(event: React.PointerEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const L = layout(sizeRef.current);
    return L.x.invert(event.clientX - rect.left);
  }

  const n = samples.current.length;
  // `version` changes whenever samples land; it is the signal to recount.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const inBand = useMemo(() => samples.current.filter((x) => x >= lo && x <= hi).length, [lo, hi, version]);
  const probability = bandProbability(d, lo, hi);
  const description = useThrottledValue(
    `${d.label} distribution. The shaded band from ${formatNumber(lo)} to ${formatNumber(hi)} holds probability ${formatNumber(probability, 3)}. ` +
      (n ? `${n} samples drawn; ${formatNumber(n ? inBand / n : 0, 3)} of them fall in the band.` : "No samples drawn yet."),
  );

  return (
    <SceneLayout
      label="A probability density, its cumulative distribution, and samples drawn by inverting it"
      description={description}
      stage={
        <canvas
          ref={canvasRef}
          className="block aspect-[5/4] w-full touch-none font-mono sm:aspect-[4/3]"
          onPointerDown={(event) => {
            const x = pointerToData(event);
            drag.current = Math.abs(x - state.a) <= Math.abs(x - state.b) ? "a" : "b";
            event.currentTarget.setPointerCapture(event.pointerId);
            set(drag.current, Math.round(Math.max(WINDOW[0], Math.min(WINDOW[1], x)) * 100) / 100);
          }}
          onPointerMove={(event) => {
            if (!drag.current) return;
            const x = pointerToData(event);
            set(drag.current, Math.round(Math.max(WINDOW[0], Math.min(WINDOW[1], x)) * 100) / 100);
          }}
          onPointerUp={() => {
            drag.current = null;
          }}
        />
      }
      readouts={
        <ReadoutGrid>
          <Readout label="P(a ≤ X ≤ b)" value={formatNumber(probability, 3)} tone="accent" />
          <Readout label="share of samples" value={n ? formatNumber(inBand / n, 3) : "—"} tone="counter" />
          <Readout label="F(a)" value={formatNumber(d.cdf(lo), 3)} />
          <Readout label="F(b)" value={formatNumber(d.cdf(hi), 3)} />
          <Readout label="samples" value={String(n)} />
        </ReadoutGrid>
      }
      controls={
        <>
          <Segmented
            label="Distribution"
            value={state.dist}
            options={distributionIds.map((id) => ({ value: id, label: distributions[id].label }))}
            onChange={(value) => set("dist", value)}
          />
          <ControlGroup title="Shaded band">
            <Slider label="From a" value={state.a} min={WINDOW[0]} max={WINDOW[1]} step={0.05} onChange={(v) => set("a", v)} />
            <Slider label="To b" value={state.b} min={WINDOW[0]} max={WINDOW[1]} step={0.05} onChange={(v) => set("b", v)} />
          </ControlGroup>
          <ControlGroup title="Sample by inverting the CDF">
            <div className="flex flex-wrap gap-2">
              <ActionButton variant="primary" onClick={() => drop(1)}>
                Drop 1
              </ActionButton>
              <ActionButton onClick={() => drop(25)}>Drop 25</ActionButton>
              <ActionButton onClick={() => drop(250)}>Drop 250</ActionButton>
            </div>
            <div className="flex flex-wrap gap-2">
              <ActionButton
                onClick={() => {
                  counts.current = new Int32Array(BIN_COUNT);
                  samples.current = [];
                  flights.current = [];
                  setVersion((v) => v + 1);
                }}
              >
                Clear samples
              </ActionButton>
              <ActionButton onClick={() => set("seed", state.seed + 1)}>New seed</ActionButton>
            </div>
          </ControlGroup>
          <ActionButton onClick={reset}>Reset</ActionButton>
        </>
      }
      note="Each dot starts as a uniform number u on the left axis, crosses to the CDF and drops to x = F⁻¹(u). Drag on the plot to move the nearest band edge."
    />
  );
}
