"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { viewFor, type StageView } from "@/features/field/optics/stage";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { ActionButton, Slider, Toggle } from "@/viz/kit/controls";
import { BiasVarianceLightForm, type BiasVarianceLightState } from "./form";
import { ensemble, MAX_DEGREE } from "./model";

export default function BiasVarianceScene() {
  const [seed, setSeed] = useState(1);
  const [n, setN] = useState(14);
  const [degree, setDegree] = useState(5);
  const [lambdaLog, setLambdaLog] = useState(-5);
  const [showAll, setShowAll] = useState(true);
  const [stageRect, setStageRect] = useState<DOMRect | null>(null);
  const stageElRef = useRef<HTMLDivElement | null>(null);

  const lambda = lambdaLog <= -4.9 ? 0 : Math.pow(10, lambdaLog);
  const view = useMemo<StageView | null>(
    () => (stageRect ? viewFor(stageRect.left, stageRect.top, stageRect.width, stageRect.height, 3.4, 2.3) : null),
    [stageRect],
  );
  const viewRef = useRef<StageView | null>(null);
  viewRef.current = view;

  const stateRef = useRef<BiasVarianceLightState>({ seed, n, degree, lambda, showAll });
  stateRef.current = { seed, n, degree, lambda, showAll };

  const field = useField();
  const form = useMemo(
    () => (field ? new BiasVarianceLightForm(field.capacity, () => viewRef.current, stateRef.current) : null),
    [field],
  );
  useLayoutEffect(() => {
    if (form) form.state = { seed, n, degree, lambda, showAll };
  }, [form, seed, n, degree, lambda, showAll]);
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

  const stats = useMemo(() => ensemble(seed, n, degree, lambda, 18), [seed, n, degree, lambda]);

  return (
    <HudSceneLayout
      stage={
        <div ref={stageElRef} className="relative h-full w-full select-none">
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full border border-hairline/70 bg-paper/55 px-4 py-1.5 backdrop-blur-md">
            <span className="font-display text-xs italic text-ink/90">
              {`deg ${degree}  ·  bias² = ${stats.bias2.toFixed(3)}  ·  variance = ${stats.variance.toFixed(3)}  ·  test MSE = ${stats.test.toFixed(3)}`}
            </span>
          </div>
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-paper/45 px-3 py-1 font-mono text-[10px] tracking-wider uppercase text-ink-soft/75 backdrop-blur-sm">
            Dashed white: truth · Amber: ensemble mean · Cyan filaments: 18 independent training worlds
          </div>
        </div>
      }
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <div className="w-32">
            <Slider label="Degree" value={degree} min={0} max={MAX_DEGREE} step={1} onChange={setDegree} format={(v) => String(Math.round(v))} />
          </div>
          <div className="w-32">
            <Slider label="Samples n" value={n} min={8} max={32} step={2} onChange={setN} format={(v) => String(Math.round(v))} />
          </div>
          <div className="w-36">
            <Slider
              label="Ridge λ"
              value={lambdaLog}
              min={-5}
              max={0}
              step={0.25}
              onChange={setLambdaLog}
              format={() => (lambda === 0 ? "0" : lambda.toExponential(0))}
            />
          </div>
          <Toggle label="Show 18 fits" checked={showAll} onChange={setShowAll} />
          <ActionButton onClick={() => setSeed((s) => s + 1)}>Resample</ActionButton>
        </div>
      }
    />
  );
}
