"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { viewFor, type StageView } from "@/features/field/optics/stage";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { ActionButton, Segmented, Slider } from "@/viz/kit/controls";
import { makeBlobs } from "../shared/data";
import { DecisionTreeLightForm, type DecisionTreeLightState } from "./form";
import { criteria, growTree, impurity, type Criterion, type TreeNode } from "./model";

function weightedImpurity(node: TreeNode, criterion: Criterion, total: number): number {
  if (!node.left || !node.right) return (node.idx.length / Math.max(1, total)) * impurity(node.counts, criterion);
  return weightedImpurity(node.left, criterion, total) + weightedImpurity(node.right, criterion, total);
}

export default function DecisionTreesScene() {
  const [seed, setSeed] = useState(1);
  const [splits, setSplits] = useState(4);
  const [criterion, setCriterion] = useState<Criterion>("gini");
  const [stageRect, setStageRect] = useState<DOMRect | null>(null);
  const stageElRef = useRef<HTMLDivElement | null>(null);

  const points = useMemo(() => makeBlobs(seed, 14, 0.8), [seed]);
  const root = useMemo(() => growTree(points, splits, criterion), [points, splits, criterion]);
  const imp = weightedImpurity(root, criterion, points.length);

  const view = useMemo<StageView | null>(
    () => (stageRect ? viewFor(stageRect.left, stageRect.top, stageRect.width, stageRect.height, 3.4, 2.5) : null),
    [stageRect],
  );
  const viewRef = useRef<StageView | null>(null);
  viewRef.current = view;

  const stateRef = useRef<DecisionTreeLightState>({ points, splits, criterion });
  stateRef.current = { points, splits, criterion };

  const field = useField();
  const form = useMemo(
    () => (field ? new DecisionTreeLightForm(field.capacity, () => viewRef.current, stateRef.current) : null),
    [field],
  );
  useLayoutEffect(() => {
    if (form) form.state = { points, splits, criterion };
  }, [form, points, splits, criterion]);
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
              {`${splits} guillotine splits  ·  ${criterion} impurity = ${imp.toFixed(3)}`}
            </span>
          </div>
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-paper/45 px-3 py-1 font-mono text-[10px] tracking-wider uppercase text-ink-soft/75 backdrop-blur-sm">
            White lines slice the plane · pure leaves glow saturated, mixed leaves wash white
          </div>
        </div>
      }
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <div className="w-36">
            <Slider label="Splits" value={splits} min={0} max={14} step={1} onChange={setSplits} format={(v) => String(Math.round(v))} />
          </div>
          <Segmented
            label="Criterion"
            value={criterion}
            onChange={setCriterion}
            options={criteria.map((c) => ({ value: c, label: c === "gini" ? "Gini" : "Entropy" }))}
          />
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New blobs</ActionButton>
        </div>
      }
    />
  );
}
