"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { viewFor, type StageView } from "@/features/field/optics/stage";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { Segmented, Slider } from "@/viz/kit/controls";
import { ResidualsLightForm, type ResidualsLightState } from "./form";
import { variantIds, variants, type Act, type VariantId } from "./model";

export default function ResidualsScene() {
  const [variantId, setVariantId] = useState<VariantId>("both");
  const [depth, setDepth] = useState(40);
  const [gain, setGain] = useState(1.2);
  const [act, setAct] = useState<Act>("tanh");
  const [stageRect, setStageRect] = useState<DOMRect | null>(null);
  const stageElRef = useRef<HTMLDivElement | null>(null);

  const view = useMemo<StageView | null>(
    () => (stageRect ? viewFor(stageRect.left, stageRect.top, stageRect.width, stageRect.height, 3.6, 2.3) : null),
    [stageRect],
  );
  const viewRef = useRef<StageView | null>(null);
  viewRef.current = view;

  const stateRef = useRef<ResidualsLightState>({ variantId, depth, gain, act });
  stateRef.current = { variantId, depth, gain, act };

  const field = useField();
  const form = useMemo(
    () => (field ? new ResidualsLightForm(field.capacity, () => viewRef.current, stateRef.current) : null),
    [field],
  );
  useLayoutEffect(() => {
    if (form) form.state = { variantId, depth, gain, act };
  }, [form, variantId, depth, gain, act]);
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

  return (
    <HudSceneLayout
      stage={
        <div ref={stageElRef} className="relative h-full w-full select-none">
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full border border-hairline/70 bg-paper/55 px-4 py-1.5 backdrop-blur-md">
            <span className="font-display text-xs italic text-ink/90">
              {`${variants[variantId].label}  ·  ${depth} layers  ·  init gain = ${gain.toFixed(2)}  ·  log₁₀ RMS scale`}
            </span>
          </div>
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-paper/45 px-3 py-1 font-mono text-[10px] tracking-wider uppercase text-ink-soft/75 backdrop-blur-sm">
            Amber: forward activations · Cyan: backward gradients · Dashed line: unit RMS (10⁰)
          </div>
        </div>
      }
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <Segmented
            label="Block"
            value={variantId}
            onChange={setVariantId}
            options={variantIds.map((id) => ({ value: id, label: variants[id].label }))}
          />
          <div className="w-32">
            <Slider label="Depth L" value={depth} min={10} max={60} step={5} onChange={setDepth} format={(v) => String(Math.round(v))} />
          </div>
          <div className="w-32">
            <Slider label="Gain" value={gain} min={0.4} max={2.4} step={0.05} onChange={setGain} />
          </div>
          <Segmented
            label="Act"
            value={act}
            onChange={setAct}
            options={[
              { value: "tanh", label: "tanh" },
              { value: "relu", label: "ReLU" },
            ]}
          />
        </div>
      }
    />
  );
}
