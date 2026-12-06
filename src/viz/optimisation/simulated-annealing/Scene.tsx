"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { viewFor, type StageView } from "@/features/field/optics/stage";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { ActionButton, Slider } from "@/viz/kit/controls";
import { AnnealingLightForm, type AnnealingLightState } from "./form";
import { energy, runAnnealing } from "./model";

export default function SimulatedAnnealingScene() {
  const [step, setStep] = useState(40);
  const [tStart, setTStart] = useState(1.6);
  const [cooling, setCooling] = useState(0.97);
  const [seed, setSeed] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [stageRect, setStageRect] = useState<DOMRect | null>(null);
  const stageElRef = useRef<HTMLDivElement | null>(null);

  const view = useMemo<StageView | null>(
    () => (stageRect ? viewFor(stageRect.left, stageRect.top, stageRect.width, stageRect.height, 3.6, 2.3) : null),
    [stageRect],
  );
  const viewRef = useRef<StageView | null>(null);
  viewRef.current = view;

  const stateRef = useRef<AnnealingLightState>({ step, tStart, cooling, seed });
  stateRef.current = { step, tStart, cooling, seed };

  const field = useField();
  const form = useMemo(
    () => (field ? new AnnealingLightForm(field.capacity, () => viewRef.current, stateRef.current) : null),
    [field],
  );
  useLayoutEffect(() => {
    if (form) form.state = { step, tStart, cooling, seed };
  }, [form, step, tStart, cooling, seed]);
  useFieldForm(form, stageElRef);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setStep((s) => {
        if (s >= 120) { setPlaying(false); return 120; }
        return s + 2;
      });
    }, 70);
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

  const trace = useMemo(() => runAnnealing(120, tStart, cooling, seed), [tStart, cooling, seed]);
  const cur = Math.min(step, trace.xs.length - 1);
  const temp = trace.temps[cur];

  return (
    <HudSceneLayout
      stage={
        <div ref={stageElRef} className="relative h-full w-full select-none">
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full border border-hairline/70 bg-paper/55 px-4 py-1.5 backdrop-blur-md">
            <span className="font-display text-xs italic text-ink/90">
              {`Step ${cur}/120  ·  T = ${temp.toFixed(2)}  ·  E(x) = ${energy(trace.xs[cur]).toFixed(2)}  ·  uphill jumps = ${trace.acceptedUphill}`}
            </span>
          </div>
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-paper/45 px-3 py-1 font-mono text-[10px] tracking-wider uppercase text-ink-soft/75 backdrop-blur-sm">
            Starts trapped in shallow left well · hot Boltzmann glow jumps the barrier into the deep right well
          </div>
        </div>
      }
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton
            variant="primary"
            onClick={() => {
              if (step >= 120) setStep(0);
              setPlaying((p) => !p);
            }}
          >
            {playing ? "Pause" : "Anneal"}
          </ActionButton>
          <div className="w-32">
            <Slider label="Step" value={step} min={0} max={120} step={1} onChange={setStep} format={(v) => String(Math.round(v))} />
          </div>
          <div className="w-32">
            <Slider label="Initial T₀" value={tStart} min={0.1} max={3.0} step={0.1} onChange={setTStart} />
          </div>
          <div className="w-32">
            <Slider label="Cooling" value={cooling} min={0.9} max={0.995} step={0.005} onChange={setCooling} format={(v) => v.toFixed(3)} />
          </div>
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New run</ActionButton>
        </div>
      }
    />
  );
}
