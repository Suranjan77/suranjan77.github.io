"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { viewFor, type StageView } from "@/features/field/optics/stage";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { ActionButton, Slider } from "@/viz/kit/controls";
import { EntropyLightForm, type EntropyLightState } from "./form";
import { crossEntropy, entropy, FLOOR, kl, outcomes, perplexity, setProbability } from "./model";

const DEFAULT_P = [0.45, 0.25, 0.2, 0.07, 0.03];
const DEFAULT_Q = [0.2, 0.2, 0.2, 0.2, 0.2];

export default function EntropyScene() {
  const [p, setP] = useState<number[]>(DEFAULT_P);
  const [q, setQ] = useState<number[]>(DEFAULT_Q);
  const [stageRect, setStageRect] = useState<DOMRect | null>(null);
  const stageElRef = useRef<HTMLDivElement | null>(null);

  const view = useMemo<StageView | null>(
    () => (stageRect ? viewFor(stageRect.left, stageRect.top, stageRect.width, stageRect.height, 3.6, 2.3) : null),
    [stageRect],
  );
  const viewRef = useRef<StageView | null>(null);
  viewRef.current = view;

  const stateRef = useRef<EntropyLightState>({ p, q });
  stateRef.current = { p, q };

  const field = useField();
  const form = useMemo(
    () => (field ? new EntropyLightForm(field.capacity, () => viewRef.current, stateRef.current) : null),
    [field],
  );
  useLayoutEffect(() => {
    if (form) form.state = { p, q };
  }, [form, p, q]);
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

  const H = entropy(p);
  const CE = crossEntropy(p, q);
  const KL = kl(p, q);
  const ppl = perplexity(p, q);

  return (
    <HudSceneLayout
      stage={
        <div ref={stageElRef} className="relative h-full w-full select-none">
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full border border-hairline/70 bg-paper/55 px-4 py-1.5 backdrop-blur-md">
            <span className="font-display text-xs italic text-ink/90">
              {`H(p) = ${H.toFixed(2)} bits  ·  H(p, q) = ${CE.toFixed(2)} bits  ·  KL(p‖q) = ${KL.toFixed(2)}  ·  perplexity = ${ppl.toFixed(2)}`}
            </span>
          </div>

          {view && stageRect && outcomes.map((word, k) => {
            const wx = -2.4 + k * 1.2;
            const px = (view.cx - stageRect.left) + wx * view.unit;
            const py = (view.cy - stageRect.top) + 1.72 * view.unit;
            return (
              <div
                key={word}
                style={{ left: `${px}px`, top: `${py}px` }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 text-center"
              >
                <div className="font-display text-xs text-ink">{word}</div>
                <div className="font-mono text-[10px] text-ink-soft/80">
                  {`${Math.round(p[k] * 100)}% / ${Math.round(q[k] * 100)}%`}
                </div>
              </div>
            );
          })}
        </div>
      }
      controls={
        <div className="flex flex-wrap items-center gap-3">
          {outcomes.slice(0, 4).map((word, idx) => (
            <div key={word} className="w-28">
              <Slider
                label={`q(${word})`}
                value={q[idx]}
                min={FLOOR}
                max={0.95}
                step={0.01}
                onChange={(val) => setQ((prev) => setProbability(prev, idx, val, FLOOR))}
                format={(v) => `${Math.round(v * 100)}%`}
              />
            </div>
          ))}
          <ActionButton onClick={() => setQ([...p])}>Match q = p</ActionButton>
          <ActionButton onClick={() => { setP(DEFAULT_P); setQ(DEFAULT_Q); }}>Reset</ActionButton>
        </div>
      }
    />
  );
}
