"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { viewFor, type StageView } from "@/features/field/optics/stage";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { Segmented, Slider } from "@/viz/kit/controls";
import { RnnLstmLightForm, type RnnLstmLightState } from "./form";
import { lstmGradients, pulse, rnnGradients, rnnStates, type Activation } from "./model";

export default function RnnLstmScene() {
  const [w, setW] = useState(0.85);
  const [forget, setForget] = useState(0.96);
  const [act, setAct] = useState<Activation>("tanh");
  const [horizon, setHorizon] = useState(24);
  const [stageRect, setStageRect] = useState<DOMRect | null>(null);
  const stageElRef = useRef<HTMLDivElement | null>(null);

  const view = useMemo<StageView | null>(
    () => (stageRect ? viewFor(stageRect.left, stageRect.top, stageRect.width, stageRect.height, 3.6, 2.3) : null),
    [stageRect],
  );
  const viewRef = useRef<StageView | null>(null);
  viewRef.current = view;

  const stateRef = useRef<RnnLstmLightState>({ w, forget, act, horizon });
  stateRef.current = { w, forget, act, horizon };

  const field = useField();
  const form = useMemo(
    () => (field ? new RnnLstmLightForm(field.capacity, () => viewRef.current, stateRef.current) : null),
    [field],
  );
  useLayoutEffect(() => {
    if (form) form.state = { w, forget, act, horizon };
  }, [form, w, forget, act, horizon]);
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

  const xs = useMemo(() => pulse(horizon), [horizon]);
  const rGrad0 = Math.abs(rnnGradients(w, rnnStates(w, 1, xs, act), act)[0]);
  const lGrad0 = lstmGradients(forget, horizon)[0];

  return (
    <HudSceneLayout
      stage={
        <div ref={stageElRef} className="relative h-full w-full select-none">
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full border border-hairline/70 bg-paper/55 px-4 py-1.5 backdrop-blur-md">
            <span className="font-display text-xs italic text-ink/90">
              {`After ${horizon} steps  ·  RNN |∂h_T/∂h_0| = ${rGrad0.toExponential(1)}  ·  LSTM ∂c_T/∂c_0 = ${lGrad0.toFixed(3)}`}
            </span>
          </div>
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-paper/45 px-3 py-1 font-mono text-[10px] tracking-wider uppercase text-ink-soft/75 backdrop-blur-sm">
            Top (amber): vanilla RNN h_t · Bottom (cyan): LSTM cell highway c_t
          </div>
        </div>
      }
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <div className="w-32">
            <Slider label="RNN w" value={w} min={0.4} max={1.4} step={0.02} onChange={setW} />
          </div>
          <div className="w-32">
            <Slider label="LSTM forget f" value={forget} min={0.5} max={1.0} step={0.01} onChange={setForget} />
          </div>
          <div className="w-28">
            <Slider label="Steps T" value={horizon} min={8} max={40} step={2} onChange={setHorizon} format={(v) => String(Math.round(v))} />
          </div>
          <Segmented
            label="Act"
            value={act}
            onChange={setAct}
            options={[
              { value: "tanh", label: "tanh" },
              { value: "linear", label: "Linear" },
            ]}
          />
        </div>
      }
    />
  );
}
