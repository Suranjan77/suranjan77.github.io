"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { viewFor, type StageView } from "@/features/field/optics/stage";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { ActionButton, Slider } from "@/viz/kit/controls";
import { GaLightForm, type GaLightState } from "./form";
import { evolveGa } from "./model";

export default function GeneticAlgorithmScene() {
  const [generation, setGeneration] = useState(8);
  const [mutation, setMutation] = useState(0.25);
  const [seed, setSeed] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [stageRect, setStageRect] = useState<DOMRect | null>(null);
  const stageElRef = useRef<HTMLDivElement | null>(null);

  const view = useMemo<StageView | null>(
    () => (stageRect ? viewFor(stageRect.left, stageRect.top, stageRect.width, stageRect.height, 3.2, 2.5) : null),
    [stageRect],
  );
  const viewRef = useRef<StageView | null>(null);
  viewRef.current = view;

  const stateRef = useRef<GaLightState>({ generation, mutation, seed });
  stateRef.current = { generation, mutation, seed };

  const field = useField();
  const form = useMemo(
    () => (field ? new GaLightForm(field.capacity, () => viewRef.current, stateRef.current) : null),
    [field],
  );
  useLayoutEffect(() => {
    if (form) form.state = { generation, mutation, seed };
  }, [form, generation, mutation, seed]);
  useFieldForm(form, stageElRef);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setGeneration((g) => {
        if (g >= 30) { setPlaying(false); return 30; }
        return g + 1;
      });
    }, 180);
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

  const gen = useMemo(() => evolveGa(32, generation, mutation, seed), [generation, mutation, seed]);

  return (
    <HudSceneLayout
      stage={
        <div ref={stageElRef} className="relative h-full w-full select-none">
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full border border-hairline/70 bg-paper/55 px-4 py-1.5 backdrop-blur-md">
            <span className="font-display text-xs italic text-ink/90">
              {`Generation ${generation}  ·  best loss = ${gen.best.loss.toFixed(3)}  ·  diversity = ${gen.diversity.toFixed(2)}`}
            </span>
          </div>
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-paper/45 px-3 py-1 font-mono text-[10px] tracking-wider uppercase text-ink-soft/75 backdrop-blur-sm">
            Amber elite stars splice coordinates · raise Mutation to keep diversity alive
          </div>
        </div>
      }
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton
            variant="primary"
            onClick={() => {
              if (generation >= 30) setGeneration(0);
              setPlaying((p) => !p);
            }}
          >
            {playing ? "Pause" : "Evolve"}
          </ActionButton>
          <div className="w-36">
            <Slider label="Generation" value={generation} min={0} max={30} step={1} onChange={setGeneration} format={(v) => String(Math.round(v))} />
          </div>
          <div className="w-36">
            <Slider label="Mutation σ" value={mutation} min={0.02} max={0.9} step={0.02} onChange={setMutation} />
          </div>
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New seed</ActionButton>
        </div>
      }
    />
  );
}
