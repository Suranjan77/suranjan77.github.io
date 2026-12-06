"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { viewFor, type StageView } from "@/features/field/optics/stage";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { ActionButton, Segmented, Slider } from "@/viz/kit/controls";
import { makeMoons, makeTwoBlobs } from "../shared/data";
import { SvmLightForm, type SvmLightState } from "./form";
import { kernels, trainSvm, type KernelId } from "./model";

export default function SvmScene() {
  const [dataset, setDataset] = useState<"blobs" | "moons">("blobs");
  const [seed, setSeed] = useState(1);
  const [kernelId, setKernelId] = useState<KernelId>("linear");
  const [cLog, setCLog] = useState(0);
  const [gamma, setGamma] = useState(0.6);
  const [stageRect, setStageRect] = useState<DOMRect | null>(null);
  const stageElRef = useRef<HTMLDivElement | null>(null);

  const C = Math.pow(10, cLog);
  const points = useMemo(
    () => (dataset === "blobs" ? makeTwoBlobs(seed, 11, 2.2, 0.55) : makeMoons(seed, 11, 0.18)),
    [dataset, seed],
  );
  const svm = useMemo(() => trainSvm(points, { id: kernelId, gamma, degree: 3 }, C, 1e-3, 180), [points, kernelId, gamma, C]);
  const svCount = svm.alpha.filter((a) => a > 1e-3).length;

  const view = useMemo<StageView | null>(
    () => (stageRect ? viewFor(stageRect.left, stageRect.top, stageRect.width, stageRect.height, 3.2, 2.5) : null),
    [stageRect],
  );
  const viewRef = useRef<StageView | null>(null);
  viewRef.current = view;

  const stateRef = useRef<SvmLightState>({ points, kernelId, C, gamma });
  stateRef.current = { points, kernelId, C, gamma };

  const field = useField();
  const form = useMemo(
    () => (field ? new SvmLightForm(field.capacity, () => viewRef.current, stateRef.current) : null),
    [field],
  );
  useLayoutEffect(() => {
    if (form) form.state = { points, kernelId, C, gamma };
  }, [form, points, kernelId, C, gamma]);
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

  return (
    <HudSceneLayout
      stage={
        <div ref={stageElRef} className="relative h-full w-full select-none">
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full border border-hairline/70 bg-paper/55 px-4 py-1.5 backdrop-blur-md">
            <span className="font-display text-xs italic text-ink/90">
              {`${kernelId.toUpperCase()} kernel  ·  C = ${C.toFixed(2)}  ·  ${svCount} / ${points.length} support vectors (ringed)`}
            </span>
          </div>
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-paper/45 px-3 py-1 font-mono text-[10px] tracking-wider uppercase text-ink-soft/75 backdrop-blur-sm">
            Dark corridor: margin |f(x)| &lt; 1 · White line: f(x) = 0 · Ringed stars hold the boundary
          </div>
        </div>
      }
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <Segmented
            label="Data"
            value={dataset}
            onChange={setDataset}
            options={[
              { value: "blobs", label: "Two blobs" },
              { value: "moons", label: "Moons" },
            ]}
          />
          <Segmented
            label="Kernel"
            value={kernelId}
            onChange={setKernelId}
            options={kernels.map((k) => ({ value: k, label: k.toUpperCase() }))}
          />
          <div className="w-32">
            <Slider label="Softness C" value={cLog} min={-1.3} max={1.5} step={0.1} onChange={setCLog} format={() => C.toFixed(2)} />
          </div>
          {kernelId !== "linear" && (
            <div className="w-28">
              <Slider label="γ" value={gamma} min={0.1} max={2.5} step={0.05} onChange={setGamma} />
            </div>
          )}
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New data</ActionButton>
        </div>
      }
    />
  );
}
