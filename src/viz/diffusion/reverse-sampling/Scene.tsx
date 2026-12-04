"use client";

import { useEffect, useRef, useState } from "react";
import { useLesson } from "@/features/lesson/context";
import { ActionButton, ControlGroup, Readout, ReadoutGrid, Segmented, Slider } from "@/viz/kit/controls";
import { useAnimationLoop, useCanvas2D, useReducedMotion, useThrottledValue } from "@/viz/kit/hooks";
import { logDensityAt, type Sampler } from "@/viz/kit/math/diffusion";
import { formatNumber } from "@/viz/kit/scale";
import { SceneLayout } from "@/viz/kit/SceneLayout";
import { readPalette, rgba, type VizPalette } from "@/viz/kit/tokens";
import { enumParam, intParam, useUrlState } from "@/viz/kit/useUrlState";
import { drawAxes, drawDensity, drawPath, drawPoints } from "../canvas";
import { advance, createRun, currentTime, data, dataShare, quality, type Run } from "./model";

const N = 1500;
const TRACKED = [3, 140, 377, 610, 844, 1001, 1233, 1420];
const SECONDS = 3.2;
interface Info {
  done: number;
  steps: number;
  t: number;
  onData: number;
  classShare: number[];
  finished: boolean;
}

function snapshot(r: Run): Info {
  const q = quality(r.pos);
  return { done: r.done, steps: r.steps, t: currentTime(r), onData: q.onData, classShare: q.classShare, finished: r.done >= r.steps };
}

const SAMPLER_LABEL: Record<Sampler, string> = { ddpm: "DDPM (stochastic)", ddim: "DDIM (deterministic)" };

export default function ReverseSamplingScene() {
  const reduced = useReducedMotion();
  const { step } = useLesson();
  const [state, set, reset] = useUrlState({
    sampler: enumParam<Sampler>("ddim", ["ddpm", "ddim"]),
    steps: intParam(50, 1, 200),
    seed: intParam(1, 0, 1e9),
  });
  const [playing, setPlaying] = useState(false);
  const [info, setInfo] = useState<Info>({ done: 0, steps: 50, t: 1, onData: 0, classShare: [], finished: false });
  const run = useRef<Run | null>(null);
  const acc = useRef(0);
  const startAt = useRef<"start" | "end">("end");

  const rebuild = (where: "start" | "end") => {
    const r = createRun(N, state.seed, "cosine", state.steps, state.sampler, TRACKED);
    if (where === "end") advance(r, r.steps);
    run.current = r;
    setInfo(snapshot(r));
  };

  useEffect(() => {
    const presets: [Sampler, number, "start" | "end"][] = [
      ["ddim", 50, "start"],
      ["ddim", 50, "end"],
      ["ddpm", 100, "end"],
      ["ddpm", 5, "end"],
      ["ddim", 5, "end"],
    ];
    const [sampler, steps, where] = presets[Math.min(step, presets.length - 1)];
    set("sampler", sampler);
    set("steps", steps);
    startAt.current = where;
    setPlaying(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  // Rebuild whenever the recipe changes.
  useEffect(() => {
    setPlaying(false);
    rebuild(startAt.current);
    startAt.current = "end";
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.sampler, state.steps, state.seed]);

  const palette = useRef<VizPalette | null>(null);
  const scratch = useRef<HTMLCanvasElement | null>(null);
  const backdrop = useRef<ImageData | null>(null);
  const { canvasRef, redraw } = useCanvas2D((ctx, size) => {
    if (!palette.current) palette.current = readPalette(canvasRef.current!);
    const p = palette.current;
    const r = run.current;
    ctx.clearRect(0, 0, size.width, size.height);
    if (!backdrop.current || backdrop.current.width !== Math.round(size.width * size.dpr)) {
      drawDensity(ctx, size, (x, y) => logDensityAt(data.mixture, "cosine", 0.004, x, y), p, scratch, { colour: p.ink, strength: 0.22 });
      backdrop.current = ctx.getImageData(0, 0, Math.round(size.width * size.dpr), Math.round(size.height * size.dpr));
    } else {
      ctx.putImageData(backdrop.current, 0, 0);
    }
    drawAxes(ctx, size, p);
    if (!r) return;
    for (const trail of r.trails) drawPath(ctx, size, trail, rgba(p.counter, 0.55), 1.4);
    drawPoints(ctx, size, r.pos, rgba(p.accent, 0.7), size.width < 420 ? 1.2 : 1.5);
    for (const trail of r.trails) drawPoints(ctx, size, trail[trail.length - 1], rgba(p.counter), 3.5);
  });

  useAnimationLoop(
    (dt) => {
      const r = run.current;
      if (!r) return false;
      acc.current += (dt * r.steps) / SECONDS;
      const k = Math.floor(acc.current);
      if (k > 0) {
        acc.current -= k;
        const finished = advance(r, k);
        redraw();
        setInfo(snapshot(r));
        if (finished) {
          setPlaying(false);
          return false;
        }
      }
    },
    playing,
    canvasRef,
  );

  useEffect(() => {
    redraw();
  }, [redraw, info]);

  const play = () => {
    rebuild("start");
    acc.current = 0;
    if (reduced) {
      advance(run.current!, run.current!.steps);
      setInfo(snapshot(run.current!));
      return;
    }
    setPlaying(true);
  };

  const target = dataShare();
  const { t, finished } = info;

  const description = useThrottledValue(
    `${SAMPLER_LABEL[state.sampler]} with ${info.steps} steps: ${info.done} done, noise level t = ${formatNumber(t)}. ${Math.round(info.onData * 100)}% of particles sit on the data.`,
  );

  return (
    <SceneLayout
      label="Particles of Gaussian noise carried to the data by a diffusion sampler"
      description={description}
      stage={
        <div className="relative aspect-square w-full">
          <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full" aria-hidden="true" />
          <div className="pointer-events-none absolute top-3 left-3 grid gap-0.5 font-mono text-xs text-ink-muted">
            <span>
              step {info.done} / {info.steps} · t = {formatNumber(t)}
            </span>
            <span className="text-ink-faint">faint shapes: the data</span>
          </div>
          <div className="pointer-events-none absolute right-3 bottom-3 h-1.5 w-28 overflow-hidden rounded-pill bg-raised" aria-hidden="true">
            <div className="h-full bg-accent" style={{ width: `${(1 - t) * 100}%` }} />
          </div>
        </div>
      }
      readouts={
        <ReadoutGrid>
          <Readout label="on the data" value={`${Math.round(info.onData * 100)}%`} tone="accent" />
          <Readout label="steps taken" value={`${info.done} / ${info.steps}`} />
          {data.classNames.map((name, k) => (
            <Readout key={name} label={`${name}: data ${Math.round(target[k] * 100)}%`} value={finished ? `${Math.round((info.classShare[k] ?? 0) * 100)}%` : "…"} tone="muted" />
          ))}
        </ReadoutGrid>
      }
      controls={
        <>
          <div className="flex flex-wrap gap-2">
            <ActionButton variant="primary" onClick={play}>
              {playing ? "Sampling…" : "Sample from noise"}
            </ActionButton>
            <ActionButton
              disabled={finished}
              onClick={() => {
                setPlaying(false);
                if (run.current) {
                  advance(run.current, run.current.steps);
                  setInfo(snapshot(run.current));
                }
              }}
            >
              Jump to the end
            </ActionButton>
          </div>
          <Segmented
            label="Sampler"
            value={state.sampler}
            options={[
              { value: "ddpm", label: "DDPM" },
              { value: "ddim", label: "DDIM" },
            ]}
            onChange={(value) => set("sampler", value)}
          />
          <ControlGroup title="Steps">
            <Slider label="Number of steps" value={state.steps} min={1} max={200} step={1} onChange={(v) => set("steps", Math.round(v))} />
            <div className="flex flex-wrap gap-2">
              {[2, 5, 20, 100].map((n) => (
                <ActionButton key={n} onClick={() => set("steps", n)}>
                  {n}
                </ActionButton>
              ))}
            </div>
          </ControlGroup>
          <ActionButton onClick={() => set("seed", state.seed + 1)}>New noise</ActionButton>
          <ActionButton onClick={() => { setPlaying(false); reset(); }}>Reset</ActionButton>
        </>
      }
      note="Every particle uses the exact score of the noisy data, so any blur comes from the sampler, not a network. DDPM adds fresh noise each step and needs many steps; DDIM follows a smooth path and copes with far fewer."
    />
  );
}
