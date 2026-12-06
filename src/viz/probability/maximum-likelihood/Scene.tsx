"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { pointerToStage, viewFor, type StageView } from "@/features/field/optics/stage";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { ActionButton, Slider, Toggle } from "@/viz/kit/controls";
import { MleLightForm, type MleLightState } from "./form";
import { averageNll, makeData, mle } from "./model";

export default function MaximumLikelihoodScene() {
  const [seed, setSeed] = useState(1);
  const [outlier, setOutlier] = useState(false);
  const xs = useMemo(() => makeData(18, seed, outlier), [seed, outlier]);
  const best = useMemo(() => mle(xs), [xs]);
  const [mu, setMu] = useState(0.4);
  const [sigma, setSigma] = useState(1.2);
  const [stageRect, setStageRect] = useState<DOMRect | null>(null);
  const stageElRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const view = useMemo<StageView | null>(
    () => (stageRect ? viewFor(stageRect.left, stageRect.top, stageRect.width, stageRect.height, 3.8, 2.3) : null),
    [stageRect],
  );
  const viewRef = useRef<StageView | null>(null);
  viewRef.current = view;

  const stateRef = useRef<MleLightState>({ xs, mu, sigma });
  stateRef.current = { xs, mu, sigma };

  const field = useField();
  const form = useMemo(
    () => (field ? new MleLightForm(field.capacity, () => viewRef.current, stateRef.current) : null),
    [field],
  );
  useLayoutEffect(() => {
    if (form) form.state = { xs, mu, sigma };
  }, [form, xs, mu, sigma]);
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
    if (wx < 0.2) return;
    const mVal = -1.5 + Math.max(0, Math.min(1, (wx - 0.45) / 2.85)) * 5.0;
    const sVal = 0.25 + Math.max(0, Math.min(1, (wy + 1.45) / 2.9)) * 2.25;
    setMu(Math.round(mVal * 50) / 50);
    setSigma(Math.round(sVal * 50) / 50);
  }, []);

  const nll = averageNll(xs, mu, sigma);
  const bestNll = averageNll(xs, best.mu, best.sigma);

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
              {`μ = ${mu.toFixed(2)}, σ = ${sigma.toFixed(2)}  ·  NLL = ${nll.toFixed(3)}  ·  MLE (${best.mu.toFixed(2)}, ${best.sigma.toFixed(2)}) = ${bestNll.toFixed(3)}`}
            </span>
          </div>
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-paper/45 px-3 py-1 font-mono text-[10px] tracking-wider uppercase text-ink-soft/75 backdrop-blur-sm">
            Drag inside the (μ, σ) parameter sky on the right · watch the fixed-power spotlight on the left
          </div>
        </div>
      }
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <div className="w-32">
            <Slider label="μ" value={mu} min={-1.5} max={3.5} step={0.05} onChange={setMu} />
          </div>
          <div className="w-32">
            <Slider label="σ" value={sigma} min={0.25} max={2.5} step={0.05} onChange={setSigma} />
          </div>
          <ActionButton onClick={() => { setMu(Number(best.mu.toFixed(2))); setSigma(Number(best.sigma.toFixed(2))); }}>
            Snap to MLE
          </ActionButton>
          <Toggle label="Outlier" checked={outlier} onChange={setOutlier} />
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New data</ActionButton>
        </div>
      }
    />
  );
}
