"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { viewFor, type StageView } from "@/features/field/optics/stage";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { Segmented, Slider } from "@/viz/kit/controls";
import { MultiHeadLightForm, type MultiHeadLightState } from "./form";
import { HEAD_NAMES, ropeDot } from "./model";

export default function MultiHeadPositionalScene() {
  const [posM, setPosM] = useState(4);
  const [posN, setPosN] = useState(2);
  const [activeHead, setActiveHead] = useState(-1);
  const [stageRect, setStageRect] = useState<DOMRect | null>(null);
  const stageElRef = useRef<HTMLDivElement | null>(null);

  const view = useMemo<StageView | null>(
    () => (stageRect ? viewFor(stageRect.left, stageRect.top, stageRect.width, stageRect.height, 3.6, 2.3) : null),
    [stageRect],
  );
  const viewRef = useRef<StageView | null>(null);
  viewRef.current = view;

  const stateRef = useRef<MultiHeadLightState>({ posM, posN, activeHead });
  stateRef.current = { posM, posN, activeHead };

  const field = useField();
  const form = useMemo(
    () => (field ? new MultiHeadLightForm(field.capacity, () => viewRef.current, stateRef.current) : null),
    [field],
  );
  useLayoutEffect(() => {
    if (form) form.state = { posM, posN, activeHead };
  }, [form, posM, posN, activeHead]);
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

  const relDot = ropeDot(posM, posN);

  return (
    <HudSceneLayout
      stage={
        <div ref={stageElRef} className="relative h-full w-full select-none">
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full border border-hairline/70 bg-paper/55 px-4 py-1.5 backdrop-blur-md">
            <span className="font-display text-xs italic text-ink/90">
              {`RoPE m = ${posM}, n = ${posN} (offset ${posM - posN})  ·  relative cos alignment = ${relDot.toFixed(3)}`}
            </span>
          </div>
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-paper/45 px-3 py-1 font-mono text-[10px] tracking-wider uppercase text-ink-soft/75 backdrop-blur-sm">
            Top: 4 RoPE frequency dials (amber m, cyan n) · Bottom: 3 prismatic attention heads
          </div>
        </div>
      }
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <div className="w-32">
            <Slider label="Pos m" value={posM} min={0} max={12} step={1} onChange={setPosM} format={(v) => String(Math.round(v))} />
          </div>
          <div className="w-32">
            <Slider label="Pos n" value={posN} min={0} max={12} step={1} onChange={setPosN} format={(v) => String(Math.round(v))} />
          </div>
          <Segmented
            label="Head"
            value={String(activeHead)}
            onChange={(v) => setActiveHead(Number(v))}
            options={[
              { value: "-1", label: "All 3" },
              ...HEAD_NAMES.map((name, i) => ({ value: String(i), label: name.split("-")[0] })),
            ]}
          />
        </div>
      }
    />
  );
}
