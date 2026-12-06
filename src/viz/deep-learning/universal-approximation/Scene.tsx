"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { viewFor, type StageView } from "@/features/field/optics/stage";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { Segmented, Slider, Toggle } from "@/viz/kit/controls";
import { UnivApproxLightForm, type UnivApproxLightState } from "./form";
import { fitOutputLayer, mse, targetIds, targets, type TargetId } from "./model";

export default function UniversalApproximationScene() {
  const [targetId, setTargetId] = useState<TargetId>("wave");
  const [units, setUnits] = useState(6);
  const [showHinges, setShowHinges] = useState(true);
  const [stageRect, setStageRect] = useState<DOMRect | null>(null);
  const stageElRef = useRef<HTMLDivElement | null>(null);

  const view = useMemo<StageView | null>(
    () => (stageRect ? viewFor(stageRect.left, stageRect.top, stageRect.width, stageRect.height, 3.5, 2.3) : null),
    [stageRect],
  );
  const viewRef = useRef<StageView | null>(null);
  viewRef.current = view;

  const stateRef = useRef<UnivApproxLightState>({ targetId, units, showHinges });
  stateRef.current = { targetId, units, showHinges };

  const field = useField();
  const form = useMemo(
    () => (field ? new UnivApproxLightForm(field.capacity, () => viewRef.current, stateRef.current) : null),
    [field],
  );
  useLayoutEffect(() => {
    if (form) form.state = { targetId, units, showHinges };
  }, [form, targetId, units, showHinges]);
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

  const err = useMemo(() => {
    const kinks = Array.from({ length: units }, (_, i) => -2.6 + ((i + 0.5) / Math.max(1, units)) * 5.2);
    const net = fitOutputLayer(kinks, targets[targetId].f);
    return mse(net, targets[targetId].f);
  }, [targetId, units]);

  return (
    <HudSceneLayout
      stage={
        <div ref={stageElRef} className="relative h-full w-full select-none">
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full border border-hairline/70 bg-paper/55 px-4 py-1.5 backdrop-blur-md">
            <span className="font-display text-xs italic text-ink/90">
              {`${units} ReLU hinges  ·  MSE = ${err.toFixed(4)}`}
            </span>
          </div>
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-paper/45 px-3 py-1 font-mono text-[10px] tracking-wider uppercase text-ink-soft/75 backdrop-blur-sm">
            Dashed white: target f(x) · Amber: piecewise-linear ReLU sum · Cyan: individual hinge wedges
          </div>
        </div>
      }
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <Segmented
            label="Target"
            value={targetId}
            onChange={setTargetId}
            options={targetIds.map((id) => ({ value: id, label: targets[id].label }))}
          />
          <div className="w-40">
            <Slider label="ReLU units" value={units} min={1} max={20} step={1} onChange={setUnits} format={(v) => String(Math.round(v))} />
          </div>
          <Toggle label="Show hinges" checked={showHinges} onChange={setShowHinges} />
        </div>
      }
    />
  );
}
