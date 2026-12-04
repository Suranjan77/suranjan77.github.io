"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import StepTrack from "@/components/cosmos/StepTrack";
import { LessonScene } from "@/viz/registry";
import { LessonContext } from "./context";

export interface StageStep {
  title: string;
  prompt: string;
  observe: string;
}

/**
 * The interactive heart of a lesson page: the step track, the step's prompt
 * and observation, and the scene. The step lives in ?step= so a link can
 * point at a moment in the lesson. ←/→ move between steps when focus is not
 * in a control.
 */
export default function LessonStage({ slug, title, steps }: { slug: string; title: string; steps: readonly StageStep[] }) {
  const [step, setStepState] = useState(0);
  const [ready, setReady] = useState(false);
  const root = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const raw = Number.parseInt(new URLSearchParams(window.location.search).get("step") ?? "", 10);
    if (Number.isFinite(raw) && raw >= 1 && raw <= steps.length) setStepState(raw - 1);
  }, [steps.length]);

  const setStep = useCallback(
    (next: number) => {
      const clamped = Math.max(0, Math.min(steps.length - 1, next));
      setStepState(clamped);
      const url = new URL(window.location.href);
      if (clamped === 0) url.searchParams.delete("step");
      else url.searchParams.set("step", String(clamped + 1));
      window.history.replaceState(window.history.state, "", url);
    },
    [steps.length],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [role=slider], [role=radiogroup], [contenteditable=true], dialog")) return;
      if (event.key === "ArrowRight") {
        event.preventDefault();
        setStep(step + 1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        setStep(step - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step, setStep]);

  const markReady = useCallback(() => setReady(true), []);
  const context = useMemo(() => ({ slug, step, stepCount: steps.length, setStep, markReady }), [slug, step, steps.length, setStep, markReady]);
  const current = steps[step];

  return (
    <LessonContext.Provider value={context}>
      <div ref={root} className="grid gap-6" data-scene-ready={ready ? "true" : undefined}>
        {steps.length ? (
          <div className="grid gap-5 rounded-card hairline bg-surface/50 p-4 sm:p-5 lg:grid-cols-[minmax(0,18rem)_minmax(0,1fr)] lg:items-center lg:gap-8">
            <StepTrack titles={steps.map((s) => s.title)} current={step} onSelect={setStep} />
            <div aria-live="polite" className="min-w-0">
              <p className="label-mono text-accent">
                Step {step + 1} of {steps.length} · {current.title}
              </p>
              <p className="mt-1.5 text-ink text-pretty">{current.prompt}</p>
              <p className="mt-1 text-sm text-ink-muted text-pretty">{current.observe}</p>
            </div>
          </div>
        ) : null}
        <section aria-label={`${title}: interactive visualisation`}><LessonScene slug={slug} /></section>
        {steps.length > 1 ? (
          <div className="site-chrome flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setStep(step - 1)}
              disabled={step === 0}
              className="inline-flex min-h-10 items-center gap-2 rounded-pill hairline px-4 text-sm text-ink-muted hover:text-ink disabled:opacity-30"
            >
              ← Previous step
            </button>
            <span className="hidden font-mono text-xs text-ink-faint sm:inline">← → to move between steps</span>
            <button
              type="button"
              onClick={() => setStep(step + 1)}
              disabled={step === steps.length - 1}
              className="inline-flex min-h-10 items-center gap-2 rounded-pill hairline px-4 text-sm text-ink-muted hover:text-ink disabled:opacity-30"
            >
              Next step →
            </button>
          </div>
        ) : null}
      </div>
    </LessonContext.Provider>
  );
}
