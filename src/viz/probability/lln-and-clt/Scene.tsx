"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { viewFor, type StageView } from "@/features/field/optics/stage";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { ActionButton, Segmented, Slider } from "@/viz/kit/controls";
import { LlnCltLightForm, type LlnCltLightState } from "./form";
import { moments, presetIds, shapeFrom, shapePresets, type PresetId } from "./model";

export default function LlnCltScene() {
  const [presetId, setPresetId] = useState<PresetId>("bimodal");
  const [n, setN] = useState(12);
  const [seed, setSeed] = useState(1);
  const [stageRect, setStageRect] = useState<DOMRect | null>(null);
  const stageElRef = useRef<HTMLDivElement | null>(null);

  const view = useMemo<StageView | null>(
    () => (stageRect ? viewFor(stageRect.left, stageRect.top, stageRect.width, stageRect.height, 3.6, 2.4) : null),
    [stageRect],
  );
  const viewRef = useRef<StageView | null>(null);
  viewRef.current = view;

  const stateRef = useRef<LlnCltLightState>({ presetId, n, seed });
  stateRef.current = { presetId, n, seed };

  const field = useField();
  const form = useMemo(
    () => (field ? new LlnCltLightForm(field.capacity, () => viewRef.current, stateRef.current) : null),
    [field],
  );
  useLayoutEffect(() => {
    if (form) form.state = { presetId, n, seed };
  }, [form, presetId, n, seed]);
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

  const mom = useMemo(() => moments(shapeFrom(shapePresets[presetId].f)), [presetId]);
  const se = mom.sd / Math.sqrt(n);

  return (
    <HudSceneLayout
      stage={
        <div ref={stageElRef} className="relative h-full w-full select-none">
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full border border-hairline/70 bg-paper/55 px-4 py-1.5 backdrop-blur-md">
            <span className="font-display text-xs italic text-ink/90">
              {`n = ${n} draws per average  ·  μ = ${mom.mean.toFixed(3)}  ·  σ/√n = ${se.toFixed(3)}`}
            </span>
          </div>
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-paper/45 px-3 py-1 font-mono text-[10px] tracking-wider uppercase text-ink-soft/75 backdrop-blur-sm">
            Top: parent distribution · Bottom: 1,200 sample means tightening into a Normal bell
          </div>
        </div>
      }
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <Segmented
            label="Parent shape"
            value={presetId}
            onChange={setPresetId}
            options={presetIds.map((id) => ({ value: id, label: shapePresets[id].label }))}
          />
          <div className="w-40">
            <Slider label="Sample size n" value={n} min={1} max={40} step={1} onChange={setN} format={(v) => String(Math.round(v))} />
          </div>
          <ActionButton onClick={() => setSeed((s) => s + 1)}>Resample</ActionButton>
        </div>
      }
    />
  );
}
