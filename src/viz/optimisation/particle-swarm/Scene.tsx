"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { viewFor, type StageView } from "@/features/field/optics/stage";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { ActionButton, Slider } from "@/viz/kit/controls";
import { PsoLightForm, type PsoLightState } from "./form";
import { runPso } from "./model";

export default function ParticleSwarmScene() {
  const [steps, setSteps] = useState(12);
  const [inertia, setInertia] = useState(0.72);
  const [social, setSocial] = useState(1.4);
  const [seed, setSeed] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [stageRect, setStageRect] = useState<DOMRect | null>(null);
  const stageElRef = useRef<HTMLDivElement | null>(null);

  const view = useMemo<StageView | null>(
    () => (stageRect ? viewFor(stageRect.left, stageRect.top, stageRect.width, stageRect.height, 3.2, 2.5) : null),
    [stageRect],
  );
  const viewRef = useRef<StageView | null>(null);
  viewRef.current = view;

  const stateRef = useRef<PsoLightState>({ steps, inertia, social, seed });
  stateRef.current = { steps, inertia, social, seed };

  const field = useField();
  const form = useMemo(
    () => (field ? new PsoLightForm(field.capacity, () => viewRef.current, stateRef.current) : null),
    [field],
  );
  useLayoutEffect(() => {
    if (form) form.state = { steps, inertia, social, seed };
  }, [form, steps, inertia, social, seed]);
  useFieldForm(form, stageElRef);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setSteps((s) => {
        if (s >= 45) { setPlaying(false); return 45; }
        return s + 1;
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [playing]);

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

  const swarm = useMemo(() => runPso(24, steps, inertia, 1.2, social, seed), [steps, inertia, social, seed]);

  return (
    <HudSceneLayout
      stage={
        <div ref={stageElRef} className="relative h-full w-full select-none">
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full border border-hairline/70 bg-paper/55 px-4 py-1.5 backdrop-blur-md">
            <span className="font-display text-xs italic text-ink/90">
              {`Step ${steps}  ·  swarm global best loss = ${swarm.gLoss.toFixed(3)}  ·  w = ${inertia.toFixed(2)}, c₂ = ${social.toFixed(1)}`}
            </span>
          </div>
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-paper/45 px-3 py-1 font-mono text-[10px] tracking-wider uppercase text-ink-soft/75 backdrop-blur-sm">
            White beacon: g_best · Dashed tethers: personal bests p_best · Arrows: comet velocities
          </div>
        </div>
      }
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton
            variant="primary"
            onClick={() => {
              if (steps >= 45) setSteps(0);
              setPlaying((p) => !p);
            }}
          >
            {playing ? "Pause" : "Fly"}
          </ActionButton>
          <div className="w-32">
            <Slider label="Step" value={steps} min={0} max={45} step={1} onChange={setSteps} format={(v) => String(Math.round(v))} />
          </div>
          <div className="w-32">
            <Slider label="Inertia w" value={inertia} min={0.2} max={0.95} step={0.02} onChange={setInertia} />
          </div>
          <div className="w-32">
            <Slider label="Social c₂" value={social} min={0.2} max={2.8} step={0.1} onChange={setSocial} />
          </div>
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New flock</ActionButton>
        </div>
      }
    />
  );
}
