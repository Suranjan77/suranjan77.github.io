"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { pointerToStage, viewFor, type StageView } from "@/features/field/optics/stage";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { Slider } from "@/viz/kit/controls";
import { ScoreDenoisingLightForm, type ScoreDenoisingLightState } from "./form";
import { probe } from "./model";

export default function ScoreDenoisingScene() {
  const [t, setT] = useState(0.4);
  const [x, setX] = useState(0.6);
  const [y, setY] = useState(0.4);
  const [stageRect, setStageRect] = useState<DOMRect | null>(null);
  const stageElRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const view = useMemo<StageView | null>(
    () => (stageRect ? viewFor(stageRect.left, stageRect.top, stageRect.width, stageRect.height, 3.2, 2.5) : null),
    [stageRect],
  );
  const viewRef = useRef<StageView | null>(null);
  viewRef.current = view;

  const stateRef = useRef<ScoreDenoisingLightState>({ schedule: "cosine", t, x, y });
  stateRef.current = { schedule: "cosine", t, x, y };

  const field = useField();
  const form = useMemo(
    () => (field ? new ScoreDenoisingLightForm(field.capacity, () => viewRef.current, stateRef.current) : null),
    [field],
  );
  useLayoutEffect(() => {
    if (form) form.state = { schedule: "cosine", t, x, y };
  }, [form, t, x, y]);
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
    setX(Math.round(Math.max(-2.6, Math.min(2.6, wx / 0.9)) * 50) / 50);
    setY(Math.round(Math.max(-2.2, Math.min(2.2, wy / 0.9)) * 50) / 50);
  }, []);

  const p = useMemo(() => probe("cosine", t, x, y), [t, x, y]);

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
              {`x_t = (${x.toFixed(2)}, ${y.toFixed(2)})  →  E[x₀ | x_t] = (${p.x0[0].toFixed(2)}, ${p.x0[1].toFixed(2)})  ·  t = ${t.toFixed(2)}`}
            </span>
          </div>
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-paper/45 px-3 py-1 font-mono text-[10px] tracking-wider uppercase text-ink-soft/75 backdrop-blur-sm">
            Drag the white probe x_t · amber arrow points to the Tweedie posterior mean E[x₀ | x_t]
          </div>
        </div>
      }
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <div className="w-48">
            <Slider label="Noise level t" value={t} min={0.05} max={0.95} step={0.01} onChange={setT} />
          </div>
        </div>
      }
    />
  );
}
