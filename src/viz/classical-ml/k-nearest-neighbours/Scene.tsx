"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { pointerToStage, viewFor, type StageView } from "@/features/field/optics/stage";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { ActionButton, Segmented, Slider } from "@/viz/kit/controls";
import { makeBlobs } from "../shared/data";
import { KnnLightForm, type KnnLightState } from "./form";
import { classify, metricLabels, metrics, type Metric } from "./model";

export default function KnnScene() {
  const [seed, setSeed] = useState(1);
  const [k, setK] = useState(5);
  const [metric, setMetric] = useState<Metric>("l2");
  const [query, setQuery] = useState<[number, number]>([0.1, 0.2]);
  const [stageRect, setStageRect] = useState<DOMRect | null>(null);
  const stageElRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const points = useMemo(() => makeBlobs(seed, 12, 0.85), [seed]);
  const view = useMemo<StageView | null>(
    () => (stageRect ? viewFor(stageRect.left, stageRect.top, stageRect.width, stageRect.height, 3.2, 2.5) : null),
    [stageRect],
  );
  const viewRef = useRef<StageView | null>(null);
  viewRef.current = view;

  const stateRef = useRef<KnnLightState>({ points, query, k, metric });
  stateRef.current = { points, query, k, metric };

  const field = useField();
  const form = useMemo(
    () => (field ? new KnnLightForm(field.capacity, () => viewRef.current, stateRef.current) : null),
    [field],
  );
  useLayoutEffect(() => {
    if (form) form.state = { points, query, k, metric };
  }, [form, points, query, k, metric]);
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
    setQuery([
      Math.round(Math.max(-2.6, Math.min(2.6, wx)) * 50) / 50,
      Math.round(Math.max(-2.1, Math.min(2.1, wy)) * 50) / 50,
    ]);
  }, []);

  const vote = useMemo(() => classify(points, query[0], query[1], k, metric, 3), [points, query, k, metric]);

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
              {`k = ${k}  ·  votes [${vote.votes.join(", ")}] → class ${vote.label + 1}  ·  radius = ${vote.radius.toFixed(2)}`}
            </span>
          </div>
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-paper/45 px-3 py-1 font-mono text-[10px] tracking-wider uppercase text-ink-soft/75 backdrop-blur-sm">
            Drag the white query beacon · switch L2 / L1 / L∞ to morph the sonar ring
          </div>
        </div>
      }
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <div className="w-32">
            <Slider label="k neighbours" value={k} min={1} max={19} step={2} onChange={setK} format={(v) => String(Math.round(v))} />
          </div>
          <Segmented
            label="Distance"
            value={metric}
            onChange={setMetric}
            options={metrics.map((m) => ({ value: m, label: metricLabels[m].split(" ")[0] }))}
          />
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New blobs</ActionButton>
        </div>
      }
    />
  );
}
