"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { viewFor, type StageView } from "@/features/field/optics/stage";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { Segmented, Toggle } from "@/viz/kit/controls";
import { TransformerBlockLightForm, type TransformerBlockLightState } from "./form";
import { BLOCK_STAGES, BLOCK_TOKENS } from "./model";

export default function TransformerBlockScene() {
  const [causal, setCausal] = useState(true);
  const [stage, setStage] = useState(2);
  const [stageRect, setStageRect] = useState<DOMRect | null>(null);
  const stageElRef = useRef<HTMLDivElement | null>(null);

  const view = useMemo<StageView | null>(
    () => (stageRect ? viewFor(stageRect.left, stageRect.top, stageRect.width, stageRect.height, 3.4, 2.3) : null),
    [stageRect],
  );
  const viewRef = useRef<StageView | null>(null);
  viewRef.current = view;

  const stateRef = useRef<TransformerBlockLightState>({ causal, stage });
  stateRef.current = { causal, stage };

  const field = useField();
  const form = useMemo(
    () => (field ? new TransformerBlockLightForm(field.capacity, () => viewRef.current, stateRef.current) : null),
    [field],
  );
  useLayoutEffect(() => {
    if (form) form.state = { causal, stage };
  }, [form, causal, stage]);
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
              {`Stage: ${BLOCK_STAGES[stage]}  ·  ${causal ? "Causal mask (left-to-right only)" : "Bidirectional mixing"}`}
            </span>
          </div>
          {view && stageRect && BLOCK_TOKENS.map((tok, i) => {
            const wx = -2.1 + i * 1.4;
            const px = (view.cx - stageRect.left) + wx * view.unit;
            const py = (view.cy - stageRect.top) + 1.82 * view.unit;
            return (
              <div
                key={tok}
                style={{ left: `${px}px`, top: `${py}px` }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 font-display text-xs text-ink"
              >
                {tok}
              </div>
            );
          })}
        </div>
      }
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <Segmented
            label="Focus"
            value={String(stage)}
            onChange={(v) => setStage(Number(v))}
            options={[
              { value: "2", label: "Attention" },
              { value: "3", label: "Residual" },
              { value: "4", label: "MLP vaults" },
            ]}
          />
          <Toggle label="Causal mask" checked={causal} onChange={setCausal} />
        </div>
      }
    />
  );
}
