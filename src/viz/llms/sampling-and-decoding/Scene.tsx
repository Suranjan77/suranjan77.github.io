"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { viewFor, type StageView } from "@/features/field/optics/stage";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { Slider } from "@/viz/kit/controls";
import { SamplingLightForm, type SamplingLightState } from "./form";
import { CANDIDATES, decodeDistribution } from "./model";

export default function SamplingDecodingScene() {
  const [temperature, setTemperature] = useState(0.9);
  const [topK, setTopK] = useState(6);
  const [topP, setTopP] = useState(0.9);
  const [stageRect, setStageRect] = useState<DOMRect | null>(null);
  const stageElRef = useRef<HTMLDivElement | null>(null);

  const view = useMemo<StageView | null>(
    () => (stageRect ? viewFor(stageRect.left, stageRect.top, stageRect.width, stageRect.height, 3.6, 2.3) : null),
    [stageRect],
  );
  const viewRef = useRef<StageView | null>(null);
  viewRef.current = view;

  const stateRef = useRef<SamplingLightState>({ temperature, topK, topP });
  stateRef.current = { temperature, topK, topP };

  const field = useField();
  const form = useMemo(
    () => (field ? new SamplingLightForm(field.capacity, () => viewRef.current, stateRef.current) : null),
    [field],
  );
  useLayoutEffect(() => {
    if (form) form.state = { temperature, topK, topP };
  }, [form, temperature, topK, topP]);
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

  const res = useMemo(() => decodeDistribution(temperature, topK, topP), [temperature, topK, topP]);

  return (
    <HudSceneLayout
      stage={
        <div ref={stageElRef} className="relative h-full w-full select-none">
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full border border-hairline/70 bg-paper/55 px-4 py-1.5 backdrop-blur-md">
            <span className="font-display text-xs italic text-ink/90">
              {`T = ${temperature.toFixed(2)}  ·  top-k = ${topK}  ·  top-p = ${topP.toFixed(2)}  ·  entropy = ${res.entropyBits.toFixed(2)} bits`}
            </span>
          </div>

          {view && stageRect && CANDIDATES.map((c, k) => {
            const wx = -2.7 + k * 0.6;
            const px = (view.cx - stageRect.left) + wx * view.unit;
            const py = (view.cy - stageRect.top) - 1.48 * view.unit;
            return (
              <div
                key={c.token}
                style={{ left: `${px}px`, top: `${py}px` }}
                className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 text-center ${res.kept[k] ? "text-ink" : "text-ink-faint/40"}`}
              >
                <div className="font-display text-[11px]">{c.token}</div>
                <div className="font-mono text-[9px]">{`${Math.round(res.probs[k] * 100)}%`}</div>
              </div>
            );
          })}
        </div>
      }
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <div className="w-36">
            <Slider label="Temperature T" value={temperature} min={0.1} max={2.0} step={0.05} onChange={setTemperature} />
          </div>
          <div className="w-32">
            <Slider label="Top-k" value={topK} min={1} max={10} step={1} onChange={setTopK} format={(v) => String(Math.round(v))} />
          </div>
          <div className="w-36">
            <Slider label="Top-p" value={topP} min={0.2} max={1.0} step={0.05} onChange={setTopP} />
          </div>
        </div>
      }
    />
  );
}
