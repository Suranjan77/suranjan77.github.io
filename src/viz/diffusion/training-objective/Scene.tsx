"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { pointerToStage, viewFor, type StageView } from "@/features/field/optics/stage";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { Slider } from "@/viz/kit/controls";
import { TrainingObjLightForm, type TrainingObjLightState } from "./form";
import { collectOrigins } from "./model";

export default function TrainingObjectiveScene() {
  const [t, setT] = useState(0.5);
  const [xt, setXt] = useState<[number, number]>([0.15, 0.25]);
  const [stageRect, setStageRect] = useState<DOMRect | null>(null);
  const stageElRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const view = useMemo<StageView | null>(
    () => (stageRect ? viewFor(stageRect.left, stageRect.top, stageRect.width, stageRect.height, 3.2, 2.5) : null),
    [stageRect],
  );
  const viewRef = useRef<StageView | null>(null);
  viewRef.current = view;

  const stateRef = useRef<TrainingObjLightState>({ schedule: "cosine", t, xt });
  stateRef.current = { schedule: "cosine", t, xt };

  const field = useField();
  const form = useMemo(
    () => (field ? new TrainingObjLightForm(field.capacity, () => viewRef.current, stateRef.current) : null),
    [field],
  );
  useLayoutEffect(() => {
    if (form) form.state = { schedule: "cosine", t, xt };
  }, [form, t, xt]);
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

  const setFromPointer = useCallback((clientX: number, clientY: number) => {
    const v = viewRef.current;
    if (!v) return;
    const [wx, wy] = pointerToStage(v, clientX, clientY);
    setXt([
      Math.round(Math.max(-2.6, Math.min(2.6, wx / 0.88)) * 50) / 50,
      Math.round(Math.max(-2.1, Math.min(2.1, wy / 0.88)) * 50) / 50,
    ]);
  }, []);

  const res = useMemo(() => collectOrigins("cosine", t, xt), [t, xt]);

  return (
    <HudSceneLayout
      stage={
        <div
          ref={stageElRef}
          onPointerDown={(e) => {
            draggingRef.current = true;
            (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
            setFromPointer(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => { if (draggingRef.current) setFromPointer(e.clientX, e.clientY); }}
          onPointerUp={() => { draggingRef.current = false; }}
          className="relative h-full w-full cursor-move select-none touch-none"
        >
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full border border-hairline/70 bg-paper/55 px-4 py-1.5 backdrop-blur-md">
            <span className="font-display text-xs italic text-ink/90">
              {`t = ${t.toFixed(2)}  ·  ε̂ = (${res.meanEps[0].toFixed(2)}, ${res.meanEps[1].toFixed(2)})  ·  irreducible MSE = ${res.irreducibleMse.toFixed(3)}`}
            </span>
          </div>
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-paper/45 px-3 py-1 font-mono text-[10px] tracking-wider uppercase text-ink-soft/75 backdrop-blur-sm">
            Drag the white collector x_t · cyan arrows are conflicting ε origins, amber is the Bayes-optimal mean
          </div>
        </div>
      }
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <div className="w-48">
            <Slider label="Noise level t" value={t} min={0.08} max={0.95} step={0.01} onChange={setT} />
          </div>
        </div>
      }
    />
  );
}
