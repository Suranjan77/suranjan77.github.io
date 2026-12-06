"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { viewFor, type StageView } from "@/features/field/optics/stage";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { ActionButton, Slider } from "@/viz/kit/controls";
import { makeBlobs } from "../shared/data";
import { RandomForestLightForm, type RandomForestLightState } from "./form";
import { predictForest, trainForest } from "./model";

export default function RandomForestsScene() {
  const [seed, setSeed] = useState(1);
  const [numTrees, setNumTrees] = useState(12);
  const [splitsPerTree, setSplitsPerTree] = useState(5);
  const [stageRect, setStageRect] = useState<DOMRect | null>(null);
  const stageElRef = useRef<HTMLDivElement | null>(null);

  const points = useMemo(() => makeBlobs(seed, 14, 0.85), [seed]);
  const forest = useMemo(() => trainForest(points, numTrees, splitsPerTree, seed + 17), [points, numTrees, splitsPerTree, seed]);
  const acc = useMemo(
    () => points.filter((p) => predictForest(forest, p.x, p.y) === p.c).length / Math.max(1, points.length),
    [forest, points],
  );

  const view = useMemo<StageView | null>(
    () => (stageRect ? viewFor(stageRect.left, stageRect.top, stageRect.width, stageRect.height, 3.2, 2.5) : null),
    [stageRect],
  );
  const viewRef = useRef<StageView | null>(null);
  viewRef.current = view;

  const stateRef = useRef<RandomForestLightState>({ points, numTrees, splitsPerTree, seed: seed + 17 });
  stateRef.current = { points, numTrees, splitsPerTree, seed: seed + 17 };

  const field = useField();
  const form = useMemo(
    () => (field ? new RandomForestLightForm(field.capacity, () => viewRef.current, stateRef.current) : null),
    [field],
  );
  useLayoutEffect(() => {
    if (form) form.state = { points, numTrees, splitsPerTree, seed: seed + 17 };
  }, [form, points, numTrees, splitsPerTree, seed]);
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
              {`${numTrees} bootstrap trees  ·  ${splitsPerTree} splits each  ·  train accuracy = ${(acc * 100).toFixed(0)}%`}
            </span>
          </div>
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-paper/45 px-3 py-1 font-mono text-[10px] tracking-wider uppercase text-ink-soft/75 backdrop-blur-sm">
            Slide Trees from 1 to 24 · watch jagged single-tree boxes melt into a smooth consensus field
          </div>
        </div>
      }
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <div className="w-36">
            <Slider label="Trees" value={numTrees} min={1} max={24} step={1} onChange={setNumTrees} format={(v) => String(Math.round(v))} />
          </div>
          <div className="w-36">
            <Slider label="Splits / tree" value={splitsPerTree} min={1} max={10} step={1} onChange={setSplitsPerTree} format={(v) => String(Math.round(v))} />
          </div>
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New blobs</ActionButton>
        </div>
      }
    />
  );
}
