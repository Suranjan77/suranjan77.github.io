"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { viewFor, type StageView } from "@/features/field/optics/stage";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { ActionButton, Segmented, Slider } from "@/viz/kit/controls";
import { LocalSearchLightForm, type LocalSearchLightState } from "./form";
import { runSearch } from "./model";

export default function LocalSearchScene() {
  const [mode, setMode] = useState<"random" | "hill">("hill");
  const [restarts, setRestarts] = useState(5);
  const [seed, setSeed] = useState(1);
  const [stageRect, setStageRect] = useState<DOMRect | null>(null);
  const stageElRef = useRef<HTMLDivElement | null>(null);

  const view = useMemo<StageView | null>(
    () => (stageRect ? viewFor(stageRect.left, stageRect.top, stageRect.width, stageRect.height, 3.2, 2.5) : null),
    [stageRect],
  );
  const viewRef = useRef<StageView | null>(null);
  viewRef.current = view;

  const stateRef = useRef<LocalSearchLightState>({ mode, restarts, seed });
  stateRef.current = { mode, restarts, seed };

  const field = useField();
  const form = useMemo(
    () => (field ? new LocalSearchLightForm(field.capacity, () => viewRef.current, stateRef.current) : null),
    [field],
  );
  useLayoutEffect(() => {
    if (form) form.state = { mode, restarts, seed };
  }, [form, mode, restarts, seed]);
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

  const res = useMemo(() => runSearch(mode, restarts, 180, seed), [mode, restarts, seed]);

  return (
    <HudSceneLayout
      stage={
        <div ref={stageElRef} className="relative h-full w-full select-none">
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full border border-hairline/70 bg-paper/55 px-4 py-1.5 backdrop-blur-md">
            <span className="font-display text-xs italic text-ink/90">
              {`${mode === "hill" ? `Hill climbing (${restarts} restarts)` : "Random search"}  ·  best loss = ${res.bestLoss.toFixed(3)}`}
            </span>
          </div>
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-paper/45 px-3 py-1 font-mono text-[10px] tracking-wider uppercase text-ink-soft/75 backdrop-blur-sm">
            Dashed amber ring: true global minimum · White ring: best point found
          </div>
        </div>
      }
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <Segmented
            label="Method"
            value={mode}
            onChange={setMode}
            options={[
              { value: "hill", label: "Hill climbing" },
              { value: "random", label: "Random" },
            ]}
          />
          {mode === "hill" && (
            <div className="w-36">
              <Slider label="Restarts" value={restarts} min={1} max={12} step={1} onChange={setRestarts} format={(v) => String(Math.round(v))} />
            </div>
          )}
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New expedition</ActionButton>
        </div>
      }
    />
  );
}
