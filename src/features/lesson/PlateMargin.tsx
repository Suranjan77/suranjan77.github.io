"use client";

import type { LessonStep } from "@/content/curriculum";
import type { SceneStatus } from "./context";

export interface PlateMarginProps {
  /** The plate's observations: the lesson's steps, each with its checkable claim. */
  steps: readonly LessonStep[];
  /** The live state the scene reports — the challenge's met state and the notes. */
  status: SceneStatus;
  /** The observation the reader is on: the dots, the challenge line and Back/Next all read it. */
  step: number;
  /** Move to an observation. The dots and Back/Next hand every move here; the Scene wires it from useLesson(). */
  setStep(step: number): void;
}

/**
 * The plate's teaching margin — "inside the plate." The observation log, the
 * per-observation challenge (✓ when met), the live notes as script marginalia
 * and the codex ("Explanation of the Plate") sit beside the plate as one
 * artifact. Purely presentational: every input is a prop, so a mis-wired
 * composition is a compile error rather than a silent no-op. The Scene wires
 * it — `step`/`setStep` from `useLesson()` (the pull and the log are two views
 * of one state, session plan §4.2), `steps` from the curriculum, `status` from
 * the scene's live state. The codex region carries every claim the canvas
 * draws — the text alternative for search and for readers without the field.
 */
export default function PlateMargin({ steps, status, step, setStep }: PlateMarginProps) {
  const claims = steps.flatMap((s) => (s.claim ? [{ title: s.title, claim: s.claim }] : []));

  return (
    <aside aria-label="In the margin" className="plate-margin grid gap-6">
      {steps.length ? (
        <section aria-label="Observation log" className="hud-panel grid gap-3 p-4">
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

          <ol className="grid gap-4">
            {steps.map((s, i) => (
              <li key={s.title} aria-current={i === step ? "step" : undefined} className="grid gap-1.5">
                <h3 className="font-display text-xl leading-tight text-ink">{s.title}</h3>
                <p className="text-sm text-ink-muted text-pretty">{s.observe}</p>
                {i === step ? (
                  <p className={`flex gap-2 font-mono text-xs leading-relaxed ${status.met ? "text-accent" : "text-ink"}`}>
                    <span aria-hidden="true">{status.met ? "✓" : "→"}</span>
                    <span>
                      {s.prompt}
                      {status.met ? <span className="sr-only"> Done.</span> : null}
                    </span>
                  </p>
                ) : (
                  <p className="font-mono text-xs leading-relaxed text-ink-faint">{s.prompt}</p>
                )}
              </li>
            ))}
          </ol>

          <div className="flex items-center justify-between gap-2">
            <button type="button" onClick={() => setStep(step - 1)} disabled={step === 0} className="hud-step-button">
              ← Back
            </button>
            <button type="button" onClick={() => setStep(step + 1)} disabled={step === steps.length - 1} className="hud-step-button">
              Next →
            </button>
          </div>
        </section>
      ) : null}

      {status.notes.length ? (
        <section aria-label="Live notes" className="plate-marginalia grid gap-2" style={{ fontFamily: '"Pinyon Script", cursive' }}>
          {status.notes.map((note) => (
            <p key={note} className="text-lg leading-snug text-ink-muted">
              {note}
            </p>
          ))}
        </section>
      ) : null}

      {claims.length ? (
        <section aria-label="Explanation of the Plate" className="grid gap-3">
          <h2 className="instrument-label">Explanation of the Plate</h2>
          <ol className="grid gap-2.5">
            {claims.map((claim) => (
              <li key={claim.title} className="grid gap-0.5">
                <span className="instrument-label">{claim.title}</span>
                <p className="text-sm text-ink text-pretty">{claim.claim}</p>
              </li>
            ))}
          </ol>
        </section>
      ) : null}
    </aside>
  );
}
