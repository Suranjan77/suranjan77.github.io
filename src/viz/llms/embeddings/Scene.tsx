"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { viewFor, type StageView } from "@/features/field/optics/stage";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { Segmented, Slider, Toggle } from "@/viz/kit/controls";
import { EmbeddingsLightForm, type EmbeddingsLightState } from "./form";
import { analogy, nearestWords, VOCAB } from "./model";

export default function EmbeddingsScene() {
  const [selected, setSelected] = useState("king");
  const [showAnalogy, setShowAnalogy] = useState(true);
  const [yaw, setYaw] = useState(-0.3);
  const [stageRect, setStageRect] = useState<DOMRect | null>(null);
  const stageElRef = useRef<HTMLDivElement | null>(null);

  const view = useMemo<StageView | null>(
    () => (stageRect ? viewFor(stageRect.left, stageRect.top, stageRect.width, stageRect.height, 3.2, 2.5) : null),
    [stageRect],
  );
  const viewRef = useRef<StageView | null>(null);
  viewRef.current = view;

  const stateRef = useRef<EmbeddingsLightState>({ selected, showAnalogy, yaw });
  stateRef.current = { selected, showAnalogy, yaw };

  const field = useField();
  const form = useMemo(
    () => (field ? new EmbeddingsLightForm(field.capacity, () => viewRef.current, stateRef.current) : null),
    [field],
  );
  useLayoutEffect(() => {
    if (form) form.state = { selected, showAnalogy, yaw };
  }, [form, selected, showAnalogy, yaw]);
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

  const sel = VOCAB.find((w) => w.word === selected) ?? VOCAB[0];
  const top3 = useMemo(() => nearestWords(sel.v, [sel.word]).slice(0, 3), [sel]);
  const an = useMemo(() => analogy("king", "man", "woman"), []);

  return (
    <HudSceneLayout
      stage={
        <div ref={stageElRef} className="relative h-full w-full select-none">
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full border border-hairline/70 bg-paper/55 px-4 py-1.5 backdrop-blur-md">
            <span className="font-display text-xs italic text-ink/90">
              {`nearest to "${selected}": ${top3.map((t) => `${t.word} (${t.sim.toFixed(2)})`).join(", ")}  ·  king − man + woman → ${an.best}`}
            </span>
          </div>
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-paper/45 px-3 py-1 font-mono text-[10px] tracking-wider uppercase text-ink-soft/75 backdrop-blur-sm">
            Amber: royalty · Cyan: animals · Mint: cities · White arrow completes the analogy parallelogram
          </div>
        </div>
      }
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <Segmented
            label="Word"
            value={selected}
            onChange={setSelected}
            options={[
              { value: "king", label: "king" },
              { value: "queen", label: "queen" },
              { value: "cat", label: "cat" },
              { value: "paris", label: "paris" },
            ]}
          />
          <div className="w-36">
            <Slider label="Orbit yaw" value={yaw} min={-1.4} max={1.4} step={0.05} onChange={setYaw} />
          </div>
          <Toggle label="Analogy arrow" checked={showAnalogy} onChange={setShowAnalogy} />
        </div>
      }
    />
  );
}
