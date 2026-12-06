"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { pointerToStage, viewFor, type StageView } from "@/features/field/optics/stage";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { ActionButton, Segmented, Slider } from "@/viz/kit/controls";
import { DistributionsLightForm, type DistributionsLightState } from "./form";
import { bandProbability, distributionIds, distributions, WINDOW, type DistributionId } from "./model";

export default function DistributionsScene() {
  const [distId, setDistId] = useState<DistributionId>("normal");
  const [bandA, setBandA] = useState(-1);
  const [bandB, setBandB] = useState(1);
  const [sampleCount, setSampleCount] = useState(500);
  const [seed, setSeed] = useState(1);
  const [stageRect, setStageRect] = useState<DOMRect | null>(null);
  const stageElRef = useRef<HTMLDivElement | null>(null);
  const dragWhichRef = useRef<"a" | "b" | null>(null);

  const view = useMemo<StageView | null>(
    () => (stageRect ? viewFor(stageRect.left, stageRect.top, stageRect.width, stageRect.height, 3.6, 2.4) : null),
    [stageRect],
  );
  const viewRef = useRef<StageView | null>(null);
  viewRef.current = view;

  const stateRef = useRef<DistributionsLightState>({ distId, bandA, bandB, sampleCount, seed });
  stateRef.current = { distId, bandA, bandB, sampleCount, seed };

  const field = useField();
  const form = useMemo(
    () => (field ? new DistributionsLightForm(field.capacity, () => viewRef.current, stateRef.current) : null),
    [field],
  );
  useLayoutEffect(() => {
    if (form) form.state = { distId, bandA, bandB, sampleCount, seed };
  }, [form, distId, bandA, bandB, sampleCount, seed]);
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

  const xFromPointer = useCallback((clientX: number, clientY: number) => {
    const v = viewRef.current;
    if (!v) return 0;
    const [wx] = pointerToStage(v, clientX, clientY);
    const x = WINDOW[0] + ((wx / 6.0) + 0.5) * (WINDOW[1] - WINDOW[0]);
    return Math.round(Math.max(WINDOW[0], Math.min(WINDOW[1], x)) * 20) / 20;
  }, []);

  const d = distributions[distId];
  const prob = bandProbability(d, bandA, bandB);

  return (
    <HudSceneLayout
      stage={
        <div
          ref={stageElRef}
          onPointerDown={(e) => {
            const x = xFromPointer(e.clientX, e.clientY);
            dragWhichRef.current = Math.abs(x - bandA) < Math.abs(x - bandB) ? "a" : "b";
            (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
            if (dragWhichRef.current === "a") setBandA(x);
            else setBandB(x);
          }}
          onPointerMove={(e) => {
            if (!dragWhichRef.current) return;
            const x = xFromPointer(e.clientX, e.clientY);
            if (dragWhichRef.current === "a") setBandA(x);
            else setBandB(x);
          }}
          onPointerUp={() => { dragWhichRef.current = null; }}
          className="relative h-full w-full cursor-ew-resize select-none touch-none"
        >
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full border border-hairline/70 bg-paper/55 px-4 py-1.5 backdrop-blur-md">
            <span className="font-display text-xs italic text-ink/90">
              {`P(${Math.min(bandA, bandB).toFixed(2)} ≤ X ≤ ${Math.max(bandA, bandB).toFixed(2)}) = ${(prob * 100).toFixed(1)}%  ·  ${sampleCount} refractive draws`}
            </span>
          </div>
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-paper/45 px-3 py-1 font-mono text-[10px] tracking-wider uppercase text-ink-soft/75 backdrop-blur-sm">
            Drag either edge of the amber band · top curve is CDF F(x), bottom is PDF f(x)
          </div>
        </div>
      }
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <Segmented
            label="Distribution"
            value={distId}
            onChange={setDistId}
            options={distributionIds.map((id) => ({ value: id, label: distributions[id].label }))}
          />
          <div className="w-36">
            <Slider label="Samples" value={sampleCount} min={50} max={900} step={50} onChange={setSampleCount} format={(v) => String(Math.round(v))} />
          </div>
          <ActionButton onClick={() => setSeed((s) => s + 1)}>Resample</ActionButton>
        </div>
      }
    />
  );
}
