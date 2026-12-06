"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { viewFor, type StageView } from "@/features/field/optics/stage";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { Slider } from "@/viz/kit/controls";
import { NextTokenLightForm, type NextTokenLightState } from "./form";
import { meanCrossEntropy, nextTokenProbs, scalingLoss } from "./model";

export default function NextTokenTrainingScene() {
  const [progress, setProgress] = useState(0.65);
  const [logCompute, setLogCompute] = useState(22);
  const [stageRect, setStageRect] = useState<DOMRect | null>(null);
  const stageElRef = useRef<HTMLDivElement | null>(null);

  const view = useMemo<StageView | null>(
    () => (stageRect ? viewFor(stageRect.left, stageRect.top, stageRect.width, stageRect.height, 3.8, 2.3) : null),
    [stageRect],
  );
  const viewRef = useRef<StageView | null>(null);
  viewRef.current = view;

  const stateRef = useRef<NextTokenLightState>({ progress, logCompute });
  stateRef.current = { progress, logCompute };

  const field = useField();
  const form = useMemo(
    () => (field ? new NextTokenLightForm(field.capacity, () => viewRef.current, stateRef.current) : null),
    [field],
  );
  useLayoutEffect(() => {
    if (form) form.state = { progress, logCompute };
  }, [form, progress, logCompute]);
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

  const ce = meanCrossEntropy(nextTokenProbs(progress));
  const sl = scalingLoss(logCompute);

  return (
    <HudSceneLayout
      stage={
        <div ref={stageElRef} className="relative h-full w-full select-none">
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full border border-hairline/70 bg-paper/55 px-4 py-1.5 backdrop-blur-md">
            <span className="font-display text-xs italic text-ink/90">
              {`Next-token loss = ${ce.toFixed(2)} nats (ppl ${Math.exp(ce).toFixed(1)})  ·  Compute 10^${logCompute.toFixed(1)} FLOPs → L = ${sl.toFixed(2)}`}
            </span>
          </div>
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-paper/45 px-3 py-1 font-mono text-[10px] tracking-wider uppercase text-ink-soft/75 backdrop-blur-sm">
            Left: parallel teacher-forcing p(next token) · Right: log-log Chinchilla scaling ray
          </div>
        </div>
      }
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <div className="w-40">
            <Slider
              label="Training"
              value={progress}
              min={0}
              max={1}
              step={0.02}
              onChange={setProgress}
              format={(v) => `${Math.round(v * 100)}%`}
            />
          </div>
          <div className="w-40">
            <Slider
              label="Compute log₁₀ C"
              value={logCompute}
              min={18}
              max={25}
              step={0.2}
              onChange={setLogCompute}
              format={(v) => `10^${v.toFixed(1)}`}
            />
          </div>
        </div>
      }
    />
  );
}
