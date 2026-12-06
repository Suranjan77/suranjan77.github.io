"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { viewFor, type StageView } from "@/features/field/optics/stage";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { Slider } from "@/viz/kit/controls";
import { RlhfLightForm, type RlhfLightState } from "./form";
import { RESPONSES, rlhfPolicy } from "./model";

export default function RlhfScene() {
  const [beta, setBeta] = useState(1.0);
  const [stageRect, setStageRect] = useState<DOMRect | null>(null);
  const stageElRef = useRef<HTMLDivElement | null>(null);

  const view = useMemo<StageView | null>(
    () => (stageRect ? viewFor(stageRect.left, stageRect.top, stageRect.width, stageRect.height, 3.6, 2.3) : null),
    [stageRect],
  );
  const viewRef = useRef<StageView | null>(null);
  viewRef.current = view;

  const stateRef = useRef<RlhfLightState>({ beta });
  stateRef.current = { beta };

  const field = useField();
  const form = useMemo(
    () => (field ? new RlhfLightForm(field.capacity, () => viewRef.current, stateRef.current) : null),
    [field],
  );
  useLayoutEffect(() => {
    if (form) form.state = { beta };
  }, [form, beta]);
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

  const res = useMemo(() => rlhfPolicy(beta), [beta]);

  return (
    <HudSceneLayout
      stage={
        <div ref={stageElRef} className="relative h-full w-full select-none">
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full border border-hairline/70 bg-paper/55 px-4 py-1.5 backdrop-blur-md">
            <span className="font-display text-xs italic text-ink/90">
              {`KL penalty β = ${beta.toFixed(2)}  ·  E[reward] = ${res.expectedReward.toFixed(2)}  ·  KL(π ‖ π_ref) = ${res.klDiv.toFixed(2)} nats`}
            </span>
          </div>

          {view && stageRect && RESPONSES.map((r, k) => {
            const wx = -2.4 + k * 1.2;
            const px = (view.cx - stageRect.left) + wx * view.unit;
            const py = (view.cy - stageRect.top) + 1.72 * view.unit;
            return (
              <div
                key={r.label}
                style={{ left: `${px}px`, top: `${py}px` }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 text-center"
              >
                <div className="font-display text-xs text-ink">{r.label}</div>
                <div className="font-mono text-[10px] text-ink-soft/80">{`r=${r.reward.toFixed(1)} · ${Math.round(res.policy[k] * 100)}%`}</div>
              </div>
            );
          })}
        </div>
      }
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <div className="w-52">
            <Slider label="KL penalty β" value={beta} min={0.15} max={4.0} step={0.05} onChange={setBeta} />
          </div>
        </div>
      }
    />
  );
}
