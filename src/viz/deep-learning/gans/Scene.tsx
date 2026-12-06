"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { viewFor, type StageView } from "@/features/field/optics/stage";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { ActionButton, Slider, Toggle } from "@/viz/kit/controls";
import { GanLightForm, type GanLightState } from "./form";
import { jsDivergence } from "./model";

export default function GansScene() {
  const [step, setStep] = useState(40);
  const [collapse, setCollapse] = useState(0);
  const [showDiscriminator, setShowDiscriminator] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [stageRect, setStageRect] = useState<DOMRect | null>(null);
  const stageElRef = useRef<HTMLDivElement | null>(null);

  const view = useMemo<StageView | null>(
    () => (stageRect ? viewFor(stageRect.left, stageRect.top, stageRect.width, stageRect.height, 3.6, 2.3) : null),
    [stageRect],
  );
  const viewRef = useRef<StageView | null>(null);
  viewRef.current = view;

  const stateRef = useRef<GanLightState>({ step, collapse, showDiscriminator });
  stateRef.current = { step, collapse, showDiscriminator };

  const field = useField();
  const form = useMemo(
    () => (field ? new GanLightForm(field.capacity, () => viewRef.current, stateRef.current) : null),
    [field],
  );
  useLayoutEffect(() => {
    if (form) form.state = { step, collapse, showDiscriminator };
  }, [form, step, collapse, showDiscriminator]);
  useFieldForm(form, stageElRef);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setStep((s) => {
        if (s >= 100) {
          setPlaying(false);
          return 100;
        }
        return s + 2;
      });
    }, 50);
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

  const js = useMemo(() => jsDivergence({ step, collapse }), [step, collapse]);

  return (
    <HudSceneLayout
      stage={
        <div ref={stageElRef} className="relative h-full w-full select-none">
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full border border-hairline/70 bg-paper/55 px-4 py-1.5 backdrop-blur-md">
            <span className="font-display text-xs italic text-ink/90">
              {`step ${step}/100  ·  JS(p_data ‖ p_g) = ${js.toFixed(3)}  ·  ${collapse > 0.5 ? "Mode collapse active" : "Balanced game"}`}
            </span>
          </div>
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-paper/45 px-3 py-1 font-mono text-[10px] tracking-wider uppercase text-ink-soft/75 backdrop-blur-sm">
            Cyan: real p_data · Amber: generator p_g · Dashed white: discriminator D(x) (Nash = 0.5)
          </div>
        </div>
      }
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton
            variant="primary"
            onClick={() => {
              if (step >= 100) setStep(0);
              setPlaying((p) => !p);
            }}
          >
            {playing ? "Pause" : "Train"}
          </ActionButton>
          <div className="w-36">
            <Slider label="Training step" value={step} min={0} max={100} step={1} onChange={setStep} format={(v) => String(Math.round(v))} />
          </div>
          <div className="w-36">
            <Slider label="Mode collapse" value={collapse} min={0} max={1} step={0.05} onChange={setCollapse} />
          </div>
          <Toggle label="Discriminator D(x)" checked={showDiscriminator} onChange={setShowDiscriminator} />
        </div>
      }
    />
  );
}
