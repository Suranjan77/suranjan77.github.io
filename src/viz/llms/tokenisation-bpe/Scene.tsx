"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { viewFor, type StageView } from "@/features/field/optics/stage";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { Segmented, Slider } from "@/viz/kit/controls";
import { BpeLightForm, type BpeLightState } from "./form";
import { SAMPLE_TEXTS, trainBpe, type SampleId } from "./model";

export default function TokenisationBpeScene() {
  const [sampleId, setSampleId] = useState<SampleId>("observatory");
  const [merges, setMerges] = useState(5);
  const [stageRect, setStageRect] = useState<DOMRect | null>(null);
  const stageElRef = useRef<HTMLDivElement | null>(null);

  const text = SAMPLE_TEXTS[sampleId];
  const trace = useMemo(() => trainBpe(text, 14), [text]);
  const tokens = useMemo(() => trace.tokensAt(merges), [trace, merges]);
  const lastMerge = merges > 0 ? trace.merges[Math.min(merges, trace.merges.length) - 1] : null;

  const view = useMemo<StageView | null>(
    () => (stageRect ? viewFor(stageRect.left, stageRect.top, stageRect.width, stageRect.height, 3.6, 2.2) : null),
    [stageRect],
  );
  const viewRef = useRef<StageView | null>(null);
  viewRef.current = view;

  const stateRef = useRef<BpeLightState>({ tokens, rawLength: text.length });
  stateRef.current = { tokens, rawLength: text.length };

  const field = useField();
  const form = useMemo(
    () => (field ? new BpeLightForm(field.capacity, () => viewRef.current, stateRef.current) : null),
    [field],
  );
  useLayoutEffect(() => {
    if (form) form.state = { tokens, rawLength: text.length };
  }, [form, tokens, text.length]);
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
              {`${text.length} chars → ${tokens.length} tokens (${Math.round((tokens.length / text.length) * 100)}%)`}
              {lastMerge ? `  ·  merged "${lastMerge.pair[0]}" + "${lastMerge.pair[1]}" → "${lastMerge.merged}"` : ""}
            </span>
          </div>

          <div className="pointer-events-none absolute inset-x-8 top-1/2 flex -translate-y-1/2 flex-wrap justify-center gap-1.5">
            {tokens.map((tok, i) => (
              <span
                key={`${i}-${tok}`}
                className={`rounded-md border px-2 py-1 font-mono text-xs ${
                  tok.length > 1
                    ? "border-accent/70 bg-accent/15 text-ink"
                    : "border-hairline/60 bg-paper/50 text-ink-soft"
                }`}
              >
                {tok === " " ? "·" : tok}
              </span>
            ))}
          </div>
        </div>
      }
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <Segmented
            label="Text"
            value={sampleId}
            onChange={(id) => {
              setSampleId(id);
              setMerges(4);
            }}
            options={[
              { value: "observatory", label: "Suffixes" },
              { value: "neural", label: "AI words" },
              { value: "numbers", label: "Numbers" },
            ]}
          />
          <div className="w-44">
            <Slider
              label="BPE merges"
              value={Math.min(merges, trace.merges.length)}
              min={0}
              max={Math.max(1, trace.merges.length)}
              step={1}
              onChange={setMerges}
              format={(v) => String(Math.round(v))}
            />
          </div>
        </div>
      }
    />
  );
}
