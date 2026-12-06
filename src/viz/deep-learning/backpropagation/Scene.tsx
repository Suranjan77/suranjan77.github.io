"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { viewFor, type StageView } from "@/features/field/optics/stage";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { ActionButton } from "@/viz/kit/controls";
import { BackpropLightForm, type BackpropLightState } from "./form";
import { accuracy, batchLoss, INITIAL, train, type Params } from "./model";

export default function BackpropagationScene() {
  const [params, setParams] = useState<Params>(() => train(INITIAL, 120, 1.0));
  const [epochs, setEpochs] = useState(120);
  const [playing, setPlaying] = useState(false);
  const [stageRect, setStageRect] = useState<DOMRect | null>(null);
  const stageElRef = useRef<HTMLDivElement | null>(null);

  const view = useMemo<StageView | null>(
    () => (stageRect ? viewFor(stageRect.left, stageRect.top, stageRect.width, stageRect.height, 3.8, 2.3) : null),
    [stageRect],
  );
  const viewRef = useRef<StageView | null>(null);
  viewRef.current = view;

  const stateRef = useRef<BackpropLightState>({ params });
  stateRef.current = { params };

  const field = useField();
  const form = useMemo(
    () => (field ? new BackpropLightForm(field.capacity, () => viewRef.current, stateRef.current) : null),
    [field],
  );
  useLayoutEffect(() => {
    if (form) form.state = { params };
  }, [form, params]);
  useFieldForm(form, stageElRef);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setParams((p) => train(p, 8, 1.0));
      setEpochs((e) => e + 8);
    }, 50);
    return () => window.clearInterval(id);
  }, [playing]);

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

  const loss = batchLoss(params);
  const acc = accuracy(params);

  return (
    <HudSceneLayout
      stage={
        <div ref={stageElRef} className="relative h-full w-full select-none">
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full border border-hairline/70 bg-paper/55 px-4 py-1.5 backdrop-blur-md">
            <span className="font-display text-xs italic text-ink/90">
              {`epoch ${epochs}  ·  XOR loss = ${loss.toFixed(3)}  ·  accuracy = ${(acc * 100).toFixed(0)}%`}
            </span>
          </div>
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-paper/45 px-3 py-1 font-mono text-[10px] tracking-wider uppercase text-ink-soft/75 backdrop-blur-sm">
            Left: XOR decision sheet · Right: 2-2-1 weight chords (amber +, cyan −)
          </div>
        </div>
      }
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton variant="primary" onClick={() => setPlaying((p) => !p)}>
            {playing ? "Pause" : "Train"}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setParams((p) => train(p, 20, 1.0));
              setEpochs((e) => e + 20);
            }}
          >
            +20 steps
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setParams(INITIAL);
              setEpochs(0);
            }}
          >
            Reset
          </ActionButton>
        </div>
      }
    />
  );
}
