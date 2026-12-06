"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { viewFor, type StageView } from "@/features/field/optics/stage";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { Segmented, Slider, Toggle } from "@/viz/kit/controls";
import { SelfAttentionLightForm, tokenArcPos, type SelfAttentionLightState } from "./form";
import { attentionWeights, TOKENS } from "./model";

export default function SelfAttentionScene() {
  const [queryIdx, setQueryIdx] = useState(2);
  const [scale, setScale] = useState(1.2);
  const [causal, setCausal] = useState(false);
  const [stageRect, setStageRect] = useState<DOMRect | null>(null);
  const stageElRef = useRef<HTMLDivElement | null>(null);

  const view = useMemo<StageView | null>(
    () => (stageRect ? viewFor(stageRect.left, stageRect.top, stageRect.width, stageRect.height, 3.4, 2.3) : null),
    [stageRect],
  );
  const viewRef = useRef<StageView | null>(null);
  viewRef.current = view;

  const stateRef = useRef<SelfAttentionLightState>({ queryIdx, scale, causal });
  stateRef.current = { queryIdx, scale, causal };

  const field = useField();
  const form = useMemo(
    () => (field ? new SelfAttentionLightForm(field.capacity, () => viewRef.current, stateRef.current) : null),
    [field],
  );
  useLayoutEffect(() => {
    if (form) form.state = { queryIdx, scale, causal };
  }, [form, queryIdx, scale, causal]);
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

  const weights = useMemo(() => attentionWeights(queryIdx, scale, causal), [queryIdx, scale, causal]);

  return (
    <HudSceneLayout
      stage={
        <div ref={stageElRef} className="relative h-full w-full select-none">
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full border border-hairline/70 bg-paper/55 px-4 py-1.5 backdrop-blur-md">
            <span className="font-display text-xs italic text-ink/90">
              {`Query "${TOKENS[queryIdx]}"  ·  softmax(Q·Kᵀ / √d)  ·  ${causal ? "Causal mask ON" : "Bidirectional"}`}
            </span>
          </div>

          {view && stageRect && TOKENS.map((tok, i) => {
            const [wx, wy] = tokenArcPos(i);
            const px = (view.cx - stageRect.left) + wx * view.unit;
            const py = (view.cy - stageRect.top) - wy * view.unit;
            return (
              <button
                key={`${i}-${tok}`}
                type="button"
                onClick={() => setQueryIdx(i)}
                style={{ left: `${px}px`, top: `${py}px` }}
                className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 text-center"
              >
                <div className={`font-display text-xs ${i === queryIdx ? "font-semibold text-accent" : "text-ink"}`}>{tok}</div>
                <div className="font-mono text-[10px] text-ink-soft/85">{`${Math.round(weights[i] * 100)}%`}</div>
              </button>
            );
          })}
        </div>
      }
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <Segmented
            label="Query token"
            value={String(queryIdx)}
            onChange={(v) => setQueryIdx(Number(v))}
            options={TOKENS.map((t, i) => ({ value: String(i), label: t }))}
          />
          <div className="w-32">
            <Slider label="Sharpness" value={scale} min={0.3} max={3.0} step={0.1} onChange={setScale} />
          </div>
          <Toggle label="Causal mask" checked={causal} onChange={setCausal} />
        </div>
      }
    />
  );
}
