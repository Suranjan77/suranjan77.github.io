"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { pointerToStage, viewFor, type StageView } from "@/features/field/optics/stage";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { Segmented, Toggle } from "@/viz/kit/controls";
import { ConvolutionsLightForm, type ConvolutionsLightState } from "./form";
import { kernelIds, kernels, SIZE, type KernelId } from "./model";

export default function ConvolutionsScene() {
  const [kernelId, setKernelId] = useState<KernelId>("vertical");
  const [useRelu, setUseRelu] = useState(false);
  const [focusR, setFocusR] = useState(5);
  const [focusC, setFocusC] = useState(7);
  const [stageRect, setStageRect] = useState<DOMRect | null>(null);
  const stageElRef = useRef<HTMLDivElement | null>(null);

  const view = useMemo<StageView | null>(
    () => (stageRect ? viewFor(stageRect.left, stageRect.top, stageRect.width, stageRect.height, 3.8, 2.3) : null),
    [stageRect],
  );
  const viewRef = useRef<StageView | null>(null);
  viewRef.current = view;

  const stateRef = useRef<ConvolutionsLightState>({ kernelId, useRelu, focusR, focusC });
  stateRef.current = { kernelId, useRelu, focusR, focusC };

  const field = useField();
  const form = useMemo(
    () => (field ? new ConvolutionsLightForm(field.capacity, () => viewRef.current, stateRef.current) : null),
    [field],
  );
  useLayoutEffect(() => {
    if (form) form.state = { kernelId, useRelu, focusR, focusC };
  }, [form, kernelId, useRelu, focusR, focusC]);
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

  const onMove = useCallback((clientX: number, clientY: number) => {
    const v = viewRef.current;
    if (!v) return;
    const [wx, wy] = pointerToStage(v, clientX, clientY);
    if (wx >= -3.15 && wx <= -0.45) {
      const c = Math.max(1, Math.min(SIZE - 2, Math.floor(((wx + 3.1) / 2.6) * SIZE)));
      const r = Math.max(1, Math.min(SIZE - 2, Math.floor(((1.3 - wy) / 2.6) * SIZE)));
      setFocusR(r);
      setFocusC(c);
    }
  }, []);

  return (
    <HudSceneLayout
      stage={
        <div
          ref={stageElRef}
          onPointerMove={(e) => onMove(e.clientX, e.clientY)}
          onPointerDown={(e) => onMove(e.clientX, e.clientY)}
          className="relative h-full w-full cursor-crosshair select-none touch-none"
        >
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full border border-hairline/70 bg-paper/55 px-4 py-1.5 backdrop-blur-md">
            <span className="font-display text-xs italic text-ink/90">
              {`3×3 ${kernels[kernelId].label}  ·  patch (${focusR}, ${focusC})  ·  amber (+) / cyan (−)`}
            </span>
          </div>
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-paper/45 px-3 py-1 font-mono text-[10px] tracking-wider uppercase text-ink-soft/75 backdrop-blur-sm">
            Sweep pointer across the input image (left) to aim the 3×3 spotlight pyramid
          </div>
        </div>
      }
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <Segmented
            label="Kernel"
            value={kernelId}
            onChange={setKernelId}
            options={kernelIds.map((id) => ({ value: id, label: kernels[id].label.split(" ")[0] }))}
          />
          <Toggle label="ReLU" checked={useRelu} onChange={setUseRelu} />
        </div>
      }
    />
  );
}
