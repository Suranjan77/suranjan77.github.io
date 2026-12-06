"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { viewFor, type StageView } from "@/features/field/optics/stage";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { ActionButton, Segmented, Slider } from "@/viz/kit/controls";
import { GuidanceLightForm, type GuidanceLightState } from "./form";
import { data, guidedSamples, noiseStarts, stats } from "./model";

export default function GuidanceScene() {
  const [cls, setCls] = useState(0);
  const [w, setW] = useState(1.5);
  const [seed, setSeed] = useState(1);
  const [stageRect, setStageRect] = useState<DOMRect | null>(null);
  const stageElRef = useRef<HTMLDivElement | null>(null);

  const view = useMemo<StageView | null>(
    () => (stageRect ? viewFor(stageRect.left, stageRect.top, stageRect.width, stageRect.height, 3.2, 2.5) : null),
    [stageRect],
  );
  const viewRef = useRef<StageView | null>(null);
  viewRef.current = view;

  const stateRef = useRef<GuidanceLightState>({ cls, w, seed });
  stateRef.current = { cls, w, seed };

  const field = useField();
  const form = useMemo(
    () => (field ? new GuidanceLightForm(field.capacity, () => viewRef.current, stateRef.current) : null),
    [field],
  );
  useLayoutEffect(() => {
    if (form) form.state = { cls, w, seed };
  }, [form, cls, w, seed]);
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

  const st = useMemo(() => stats(guidedSamples(noiseStarts(160, seed), cls, w, 24), cls), [seed, cls, w]);

  return (
    <HudSceneLayout
      stage={
        <div ref={stageElRef} className="relative h-full w-full select-none">
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full border border-hairline/70 bg-paper/55 px-4 py-1.5 backdrop-blur-md">
            <span className="font-display text-xs italic text-ink/90">
              {`w = ${w.toFixed(1)}  ·  in-class = ${(st.inClass * 100).toFixed(0)}%  ·  coverage = ${(st.coverage * 100).toFixed(0)}%  ·  off-data = ${(st.offData * 100).toFixed(0)}%`}
            </span>
          </div>
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-paper/45 px-3 py-1 font-mono text-[10px] tracking-wider uppercase text-ink-soft/75 backdrop-blur-sm">
            w = −1: unconditional · w = 0: conditional · w &gt; 3: high purity, collapsing diversity
          </div>
        </div>
      }
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <Segmented
            label="Target class"
            value={String(cls)}
            onChange={(v) => setCls(Number(v))}
            options={data.classNames.map((name, i) => ({ value: String(i), label: name }))}
          />
          <div className="w-40">
            <Slider label="Guidance w" value={w} min={-1} max={6} step={0.2} onChange={setW} />
          </div>
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New noise</ActionButton>
        </div>
      }
    />
  );
}
