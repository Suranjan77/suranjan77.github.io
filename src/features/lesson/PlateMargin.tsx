"use client";

import { useContext } from "react";
import { createPortal } from "react-dom";
import type { LessonStep } from "@/content/curriculum";
import { PlateLensSlot } from "./lensSlot";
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
 * sit beside the plate as one artifact. The codex ("Explanation of the
 * Plate") is NOT here: the page renders one, server-side (LessonCodex). Purely presentational: every input is a prop, so a mis-wired
 * composition is a compile error rather than a silent no-op. The Scene wires
 * it — `step`/`setStep` from `useLesson()` (the pull and the log are two views
 * of one state, session plan §4.2), `steps` from the curriculum, `status` from
 * the scene's live state.
 */
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

export default function PlateMargin({ steps, status, step, setStep }: PlateMarginProps) {
  // On a plate page the margin is the Observations lens of the HUD panel; elsewhere it stands where it is.
  const slot = useContext(PlateLensSlot);
  const body = (
    <aside aria-label="In the margin" className="plate-margin">
      {steps.length ? (
        <section aria-label="Observation log" className="plate-log">
          <div className="plate-log-head">
            <p className="plate-label">
              Step {step + 1} of {steps.length}
            </p>
            <div className="plate-stations" role="group" aria-label="Observations">
              {steps.map((s, i) => (
                <button
                  key={s.title}
                  type="button"
                  onClick={() => setStep(i)}
                  aria-label={`Observation ${i + 1}: ${s.title}`}
                  aria-current={i === step ? "step" : undefined}
                  className="plate-station"
                >
                  {ROMAN[i] ?? i + 1}
                </button>
              ))}
            </div>
          </div>

          <ol className="plate-observations">
            {steps.map((s, i) => (
              <li key={s.title} aria-current={i === step ? "step" : undefined} className="plate-observation">
                <h3 className="plate-observation-title">{s.title}</h3>
                <p className="plate-observation-body">{s.observe}</p>
                <p className={`plate-challenge${i === step ? " is-current" : ""}${i === step && status.met ? " is-met" : ""}`}>
                  <span aria-hidden="true">{i === step && status.met ? "✓" : "→"}</span>
                  <span>
                    {s.prompt}
                    {i === step && status.met ? <span className="sr-only"> Done.</span> : null}
                  </span>
                </p>
              </li>
            ))}
          </ol>

          <div className="plate-log-foot">
            <button type="button" onClick={() => setStep(step - 1)} disabled={step === 0} className="plate-step-button">
              ← Back
            </button>
            <button type="button" onClick={() => setStep(step + 1)} disabled={step === steps.length - 1} className="plate-step-button">
              Next →
            </button>
          </div>
        </section>
      ) : null}

      {status.notes.length ? (
        <section aria-label="Live notes" aria-live="polite" className="plate-marginalia" style={{ fontFamily: '"Pinyon Script", cursive' }}>
          {status.notes.map((note) => (
            <p key={note}>{note}</p>
          ))}
        </section>
      ) : null}
    </aside>
  );
  return slot ? createPortal(body, slot) : body;
}
