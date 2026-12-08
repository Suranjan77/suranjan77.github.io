"use client";

import { useRef, useState, type ReactNode } from "react";
import { useField } from "@/features/field/FieldProvider";
import { LessonScene } from "@/viz/registry";
import { LessonContext } from "./context";
import type { StageStep } from "./LessonStage";
import { useLessonSteps } from "./useLessonSteps";

export interface LessonHudProps {
  slug: string;
  title: string;
  question: string;
  /** Rendered above the title; built by the server page. */
  breadcrumb: ReactNode;
  /** The reference material (maths, AI, simplifications, reading), built by the server page. */
  codex: ReactNode;
  steps: readonly StageStep[];
}

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * The lesson as a heads-up display over the field. The title and the
 * observation log float on the left, the scene's instruments on the right,
 * and the world fills the middle. Each step is an observation: what the field
 * is showing, a challenge, and live notes the scene reports as you play. The
 * codex holds the reference material.
 */
export default function LessonHud({ slug, title, question, breadcrumb, codex, steps }: LessonHudProps) {
  const { step, setStep, ready, status, context, show, shown } = useLessonSteps(slug, steps.length);
  const [guesses, setGuesses] = useState<Record<number, number>>({});
  const field = useField();
  const [projector, setProjector] = useState(false);
  const codexRef = useRef<HTMLDialogElement | null>(null);
  const current = steps[step];

  const toggleProjector = () => {
    const next = !projector;
    setProjector(next);
    field?.setProjectorMode(next);
  };

  return (
    <LessonContext.Provider value={context}>
      <div className="hud-frame" data-scene-ready={ready ? "true" : undefined} data-projector={projector ? "" : undefined}>
        <header className="site-chrome [grid-area:title] hud-panel self-start p-4">
          {breadcrumb}
          <h1 className="mt-3 font-display text-[clamp(1.7rem,2.6vw,2.4rem)] leading-none tracking-tight text-balance">{title}</h1>
          <p className="mt-2 text-sm text-accent text-pretty">{question}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className="instrument-button" onClick={() => codexRef.current?.showModal()}>
              <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true">
                <path d="M3 2.5h7.5L13 5v8.5H3z M10.5 2.5V5H13 M5.5 8h5 M5.5 10.5h5" fill="none" stroke="currentColor" strokeWidth="1.1" />
              </svg>
              Codex
            </button>
            <button type="button" className="instrument-button" aria-pressed={projector} onClick={toggleProjector} title="Boost line contrast and exposure for classroom projectors">
              <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true">
                <circle cx="8" cy="8" r="3" fill="none" stroke="currentColor" strokeWidth="1.2" />
                <path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M12.6 3.4l-1.4 1.4M4.8 11.2l-1.4 1.4" stroke="currentColor" strokeWidth="1.1" />
              </svg>
              Projector
            </button>
          </div>
        </header>

        {current ? (
          <section aria-label="Observation log" className="[grid-area:steps] hud-panel self-end p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="instrument-label">
                Step {step + 1} of {steps.length}
              </p>
              <div className="flex gap-1" role="group" aria-label="Observations">
                {steps.map((s, i) => (
                  <button
                    key={s.title}
                    type="button"
                    onClick={() => setStep(i)}
                    aria-label={`Observation ${i + 1}: ${s.title}`}
                    aria-current={i === step ? "step" : undefined}
                    className={`h-1.5 rounded-pill transition-all ${i === step ? "w-5 bg-accent shadow-[0_0_8px_var(--accent-glow)]" : i < step ? "w-2.5 bg-ink-faint" : "w-2.5 bg-line-strong"}`}
                  />
                ))}
              </div>
            </div>

            <StepCard
              key={step}
              step={current}
              met={status.met}
              guided={!!status.guided}
              shown={shown}
              guess={guesses[step]}
              onGuess={(choice) => setGuesses((g) => ({ ...g, [step]: choice }))}
              onShow={show}
            />

            {status.notes.length ? (
              <ol className="mt-3 grid gap-1 border-t border-line pt-3" aria-label="Live notes">
                {status.notes.map((note, i) => (
                  <li key={note} className={`log-entry-enter font-mono text-[0.7rem] leading-snug ${i === 0 ? "text-ink-muted" : "text-ink-faint"}`}>
                    <span className="text-accent" aria-hidden="true">
                      ·{" "}
                    </span>
                    {note}
                  </li>
                ))}
              </ol>
            ) : null}

            <div className="mt-4 flex items-center justify-between gap-2">
              <button type="button" onClick={() => setStep(step - 1)} disabled={step === 0} className="hud-step-button">
                ← Back
              </button>
              <button type="button" onClick={() => setStep(step + 1)} disabled={step === steps.length - 1} className="hud-step-button">
                Next →
              </button>
            </div>
          </section>
        ) : null}

        <LessonScene slug={slug} />
      </div>

      <dialog ref={codexRef} className="codex" aria-label={`${title}: codex`} onClick={(event) => event.target === codexRef.current && codexRef.current?.close()}>
        <div className="grid gap-8 p-6 sm:p-8">
          <header className="flex items-start justify-between gap-4">
            <div>
              <p className="instrument-label">Codex</p>
              <p className="mt-1 font-display text-3xl leading-none">{title}</p>
            </div>
            <button type="button" className="instrument-icon" aria-label="Close the codex" onClick={() => codexRef.current?.close()}>
              <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true">
                <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </button>
          </header>
          {codex}
        </div>
      </dialog>
    </LessonContext.Provider>
  );
}

/**
 * One step of the observation log. In a guided scene (docs/teaching.md) the task comes first and
 * the observation waits until the reader has done it, or pressed Show me; a prediction, if the
 * step has one, is asked before the task and answered after it.
 */
function StepCard({ step, met, guided, shown, guess, onGuess, onShow }: {
  step: StageStep;
  met: boolean;
  guided: boolean;
  shown: boolean;
  guess: number | undefined;
  onGuess(choice: number): void;
  onShow(): void;
}) {
  const revealed = !guided || met || shown;
  const predict = guided ? step.predict : undefined;
  const task = (
    <div className={`mt-3 flex items-start gap-2 font-mono text-xs leading-relaxed ${met ? "text-accent" : "text-ink"}`}>
      <span aria-hidden="true">{met ? "✓" : "→"}</span>
      <span className="min-w-0 flex-1">
        {step.prompt}
        {met ? <span className="sr-only"> Done.</span> : null}
      </span>
      {guided && !met ? (
        <button type="button" className="hud-show-button" onClick={onShow}>
          Show me
        </button>
      ) : null}
    </div>
  );
  return (
    <div className="log-entry-enter" aria-live="polite">
      <h2 className="mt-3 font-display text-2xl leading-tight text-ink">{step.title}</h2>
      {!guided ? <p className="mt-2 text-sm text-ink-muted text-pretty">{step.observe}</p> : null}
      {predict ? (
        <div className="mt-3 rounded-lg border border-line p-2.5">
          <p className="text-sm text-ink text-pretty">
            <span className="instrument-label mr-1.5">Predict</span>
            {predict.question}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Your prediction">
            {predict.choices.map((choice, i) => (
              <button
                key={choice}
                type="button"
                aria-pressed={guess === i}
                disabled={guess !== undefined && revealed}
                onClick={() => onGuess(i)}
                className={`hud-guess ${revealed && guess !== undefined && i === predict.answer ? "is-answer" : ""}`}
              >
                {choice}
              </button>
            ))}
          </div>
          {revealed && guess !== undefined ? (
            <p className="mt-2 text-xs text-accent">{guess === predict.answer ? "You called it." : `Not quite: ${predict.choices[predict.answer].toLowerCase()}.`}</p>
          ) : null}
        </div>
      ) : null}
      {task}
      {guided ? (
        revealed ? (
          <p className="log-entry-enter mt-3 text-sm text-ink-muted text-pretty">{step.observe}</p>
        ) : (
          <p className="mt-3 text-xs text-ink-faint">{predict && guess === undefined ? "Make a guess, then try it." : "Try it: what you see comes next."}</p>
        )
      ) : null}
    </div>
  );
}
