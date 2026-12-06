"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { viewFor, type StageView } from "@/features/field/optics/stage";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { Segmented, Slider, Toggle } from "@/viz/kit/controls";
import { alphaBar, type Schedule } from "@/viz/kit/math/diffusion";
import { ForwardNoisingLightForm, type ForwardNoisingLightState } from "./form";

export default function ForwardNoisingScene() {
  const [schedule, setSchedule] = useState<Schedule>("cosine");
  const [t, setT] = useState(0.28);
  const [showJourneys, setShowJourneys] = useState(true);
  const [stageRect, setStageRect] = useState<DOMRect | null>(null);
  const stageElRef = useRef<HTMLDivElement | null>(null);

  const view = useMemo<StageView | null>(
    () => (stageRect ? viewFor(stageRect.left, stageRect.top, stageRect.width, stageRect.height, 3.5, 2.5) : null),
    [stageRect],
  );
  const viewRef = useRef<StageView | null>(null);
  viewRef.current = view;

  const stateRef = useRef<ForwardNoisingLightState>({ schedule, t, showJourneys });
  stateRef.current = { schedule, t, showJourneys };

  const field = useField();
  const form = useMemo(
    () => (field ? new ForwardNoisingLightForm(field.capacity, () => viewRef.current, stateRef.current) : null),
    [field],
  );
  useLayoutEffect(() => {
    if (form) form.state = { schedule, t, showJourneys };
  }, [form, schedule, t, showJourneys]);
  useFieldForm(form, stageElRef);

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

  const a = alphaBar(schedule, t);

  return (
    <HudSceneLayout
      stage={
        <div ref={stageElRef} className="relative h-full w-full select-none">
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full border border-hairline/70 bg-paper/55 px-4 py-1.5 backdrop-blur-md">
            <span className="font-display text-xs italic text-ink/90">
              {`t = ${t.toFixed(2)}  ·  signal √ᾱ = ${Math.sqrt(a).toFixed(2)}  ·  noise √(1−ᾱ) = ${Math.sqrt(1 - a).toFixed(2)}`}
            </span>
          </div>
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-paper/45 px-3 py-1 font-mono text-[10px] tracking-wider uppercase text-ink-soft/75 backdrop-blur-sm">
            Slide t from 0 (clean signal) to 1 (pure Gaussian noise) · bottom strip plots ᾱ(t)
          </div>
        </div>
      }
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <div className="w-44">
            <Slider label="Noise time t" value={t} min={0} max={1} step={0.01} onChange={setT} />
          </div>
          <Segmented
            label="Schedule"
            value={schedule}
            onChange={setSchedule}
            options={[
              { value: "cosine", label: "Cosine" },
              { value: "linear", label: "Linear" },
            ]}
          />
          <Toggle label="Particle paths" checked={showJourneys} onChange={setShowJourneys} />
        </div>
      }
    />
  );
}
