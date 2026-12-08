"use client";

import StepTrack from "@/components/cosmos/StepTrack";
import { LessonScene } from "@/viz/registry";
import { LessonContext } from "./context";
import { useLessonSteps } from "./useLessonSteps";

export interface StageStep {
  title: string;
  prompt: string;
  observe: string;
  predict?: { question: string; choices: readonly string[]; answer: number };
}

/**
 * The interactive heart of a lesson page: the step track, the step's prompt
 * and observation, and the scene (see useLessonSteps for the step state).
 */
export default function LessonStage({ slug, title, steps }: { slug: string; title: string; steps: readonly StageStep[] }) {
  const { step, setStep, ready, context } = useLessonSteps(slug, steps.length);
  const current = steps[step];

  return (
    <LessonContext.Provider value={context}>
      <div className="grid gap-6" data-scene-ready={ready ? "true" : undefined}>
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
