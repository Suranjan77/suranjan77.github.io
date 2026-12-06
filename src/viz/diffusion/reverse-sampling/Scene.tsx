"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { viewFor, type StageView } from "@/features/field/optics/stage";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { ActionButton, Segmented, Slider } from "@/viz/kit/controls";
import type { Sampler } from "@/viz/kit/math/diffusion";
import { ReverseSamplingLightForm, type ReverseSamplingLightState } from "./form";
import { advance, createRun, currentTime, quality } from "./model";

const TRACKED = [0, 1, 2, 3, 4, 5, 6, 7];

export default function ReverseSamplingScene() {
  const [sampler, setSampler] = useState<Sampler>("ddim");
  const [steps, setSteps] = useState(32);
  const [seed, setSeed] = useState(1);
  const [tick, setTick] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [stageRect, setStageRect] = useState<DOMRect | null>(null);
  const stageElRef = useRef<HTMLDivElement | null>(null);

  const run = useMemo(() => createRun(900, seed, "cosine", steps, sampler, TRACKED), [seed, steps, sampler]);

  const view = useMemo<StageView | null>(
    () => (stageRect ? viewFor(stageRect.left, stageRect.top, stageRect.width, stageRect.height, 3.2, 2.5) : null),
    [stageRect],
  );
  const viewRef = useRef<StageView | null>(null);
  viewRef.current = view;

  const stateRef = useRef<ReverseSamplingLightState>({ run, tick });
  stateRef.current = { run, tick };

  const field = useField();
  const form = useMemo(
    () => (field ? new ReverseSamplingLightForm(field.capacity, () => viewRef.current, stateRef.current) : null),
    [field],
  );
  useLayoutEffect(() => {
    if (form) form.state = { run, tick };
  }, [form, run, tick]);
  useFieldForm(form, stageElRef);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      const done = advance(run, 1);
      setTick((v) => v + 1);
      if (done) setPlaying(false);
    }, 60);
    return () => window.clearInterval(id);
  }, [playing, run]);

  const measure = useCallback(() => {
    const el = stageElRef.current;
    if (el) setStageRect(el.getBoundingClientRect());
  }, []);
  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    if (ro && stageElRef.current) ro.observe(stageElRef.current);
    return () => {
      window.removeEventListener("resize", measure);
      ro?.disconnect();
    };
  }, [measure]);

  const q = quality(run.pos);

  return (
    <HudSceneLayout
      stage={
        <div ref={stageElRef} className="relative h-full w-full select-none">
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full border border-hairline/70 bg-paper/55 px-4 py-1.5 backdrop-blur-md">
            <span className="font-display text-xs italic text-ink/90">
              {`${sampler.toUpperCase()}  ·  step ${run.done}/${run.steps}  ·  t = ${currentTime(run).toFixed(2)}  ·  on-data = ${(q.onData * 100).toFixed(0)}%`}
            </span>
          </div>
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-paper/45 px-3 py-1 font-mono text-[10px] tracking-wider uppercase text-ink-soft/75 backdrop-blur-sm">
            Compare laminar DDIM fibres vs braided stochastic DDPM trajectories
          </div>
        </div>
      }
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <Segmented
            label="Sampler"
            value={sampler}
            onChange={(s) => {
              setSampler(s);
              setTick(0);
              setPlaying(true);
            }}
            options={[
              { value: "ddim", label: "DDIM" },
              { value: "ddpm", label: "DDPM" },
            ]}
          />
          <div className="w-32">
            <Slider
              label="Steps"
              value={steps}
              min={8}
              max={64}
              step={4}
              onChange={(v) => {
                setSteps(v);
                setTick(0);
                setPlaying(true);
              }}
              format={(v) => String(Math.round(v))}
            />
          </div>
          <ActionButton
            variant="primary"
            onClick={() => {
              if (run.done >= run.steps) setSeed((s) => s + 1);
              setPlaying(true);
            }}
          >
            {run.done >= run.steps ? "Replay" : playing ? "Running…" : "Resume"}
          </ActionButton>
        </div>
      }
    />
  );
}
