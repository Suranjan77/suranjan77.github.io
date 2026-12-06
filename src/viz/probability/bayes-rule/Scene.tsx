"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { viewFor, type StageView } from "@/features/field/optics/stage";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { ActionButton, Segmented, Slider } from "@/viz/kit/controls";
import { BayesLightForm, type BayesLightState } from "./form";
import { betaMean, expectedCounts, posteriorPositive, updateBeta, type TestSetup } from "./model";

export default function BayesRuleScene() {
  const [mode, setMode] = useState<"sieve" | "beta">("sieve");
  const [setup, setSetup] = useState<TestSetup>({ prevalence: 0.02, sensitivity: 0.95, specificity: 0.9 });
  const [alpha, setAlpha] = useState(2);
  const [beta, setBeta] = useState(2);
  const [heads, setHeads] = useState(7);
  const [tails, setTails] = useState(3);
  const [stageRect, setStageRect] = useState<DOMRect | null>(null);
  const stageElRef = useRef<HTMLDivElement | null>(null);

  const view = useMemo<StageView | null>(
    () => (stageRect ? viewFor(stageRect.left, stageRect.top, stageRect.width, stageRect.height, 3.6, 2.3) : null),
    [stageRect],
  );
  const viewRef = useRef<StageView | null>(null);
  viewRef.current = view;

  const stateRef = useRef<BayesLightState>({ mode, setup, alpha, beta, heads, tails });
  stateRef.current = { mode, setup, alpha, beta, heads, tails };

  const field = useField();
  const form = useMemo(
    () => (field ? new BayesLightForm(field.capacity, () => viewRef.current, stateRef.current) : null),
    [field],
  );
  useLayoutEffect(() => {
    if (form) form.state = { mode, setup, alpha, beta, heads, tails };
  }, [form, mode, setup, alpha, beta, heads, tails]);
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

  const postPos = posteriorPositive(setup);
  const counts = expectedCounts(setup, 1000);
  const postBeta = updateBeta(alpha, beta, heads, tails);

  return (
    <HudSceneLayout
      stage={
        <div ref={stageElRef} className="relative h-full w-full select-none">
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full border border-hairline/70 bg-paper/55 px-4 py-1.5 backdrop-blur-md">
            <span className="font-display text-xs italic text-ink/90">
              {mode === "sieve"
                ? `P(condition | +) = ${(postPos * 100).toFixed(1)}%  ·  ${counts.truePositive} true + (amber) vs ${counts.falsePositive} false + (cyan)`
                : `Beta(${alpha}, ${beta}) + (${heads}H, ${tails}T) → Beta(${postBeta.alpha}, ${postBeta.beta})  ·  mean = ${betaMean(postBeta.alpha, postBeta.beta).toFixed(3)}`}
            </span>
          </div>
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-paper/45 px-3 py-1 font-mono text-[10px] tracking-wider uppercase text-ink-soft/75 backdrop-blur-sm">
            {mode === "sieve"
              ? "Above the dashed line: everyone who tested positive (1,000-person sieve)"
              : "Cyan: prior Beta(α, β) · Amber: posterior after coin flips"}
          </div>
        </div>
      }
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <Segmented
            label="View"
            value={mode}
            onChange={setMode}
            options={[
              { value: "sieve", label: "Test sieve" },
              { value: "beta", label: "Beta updating" },
            ]}
          />
          {mode === "sieve" ? (
            <>
              <div className="w-32">
                <Slider
                  label="Base rate"
                  value={setup.prevalence}
                  min={0.005}
                  max={0.5}
                  step={0.005}
                  onChange={(prevalence) => setSetup((s) => ({ ...s, prevalence }))}
                  format={(v) => `${(v * 100).toFixed(1)}%`}
                />
              </div>
              <div className="w-32">
                <Slider
                  label="Sensitivity"
                  value={setup.sensitivity}
                  min={0.5}
                  max={0.995}
                  step={0.005}
                  onChange={(sensitivity) => setSetup((s) => ({ ...s, sensitivity }))}
                  format={(v) => `${(v * 100).toFixed(1)}%`}
                />
              </div>
              <div className="w-32">
                <Slider
                  label="Specificity"
                  value={setup.specificity}
                  min={0.5}
                  max={0.995}
                  step={0.005}
                  onChange={(specificity) => setSetup((s) => ({ ...s, specificity }))}
                  format={(v) => `${(v * 100).toFixed(1)}%`}
                />
              </div>
            </>
          ) : (
            <>
              <div className="w-24">
                <Slider label="Prior α" value={alpha} min={1} max={10} step={1} onChange={setAlpha} format={(v) => String(Math.round(v))} />
              </div>
              <div className="w-24">
                <Slider label="Prior β" value={beta} min={1} max={10} step={1} onChange={setBeta} format={(v) => String(Math.round(v))} />
              </div>
              <ActionButton onClick={() => setHeads((h) => h + 1)}>+ Head</ActionButton>
              <ActionButton onClick={() => setTails((t) => t + 1)}>+ Tail</ActionButton>
              <ActionButton onClick={() => { setHeads(0); setTails(0); }}>Reset</ActionButton>
            </>
          )}
        </div>
      }
    />
  );
}
