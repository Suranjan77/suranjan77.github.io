"use client";

import type { ReactNode } from "react";
import { useHydrated } from "./urlStore";

export { Choices, Range, useExperiment } from "./experiment";

/** The old fixed spread. New lessons use Lesson and choose their own composition. */
export function Notebook({ question, reset, children, controls, reading, working }: {
  question: string; reset: () => void; children: ReactNode; controls: ReactNode; reading: ReactNode; working: ReactNode;
}) {
  const hydrated = useHydrated();
  return (
    <div className={hydrated ? "nb-workbench" : undefined} data-scene-ready={hydrated ? "true" : undefined}>
      <div className="nb-question"><p>{question}</p><button type="button" onClick={reset}>Reset</button></div>
      <div className="nb-spread">
        <div className="nb-visual">{children}</div>
        <div className="nb-side">
          <div className="nb-controls">{controls}</div>
          <div className="nb-reading" aria-live="polite" aria-atomic="true">{reading}</div>
        </div>
      </div>
      <details className="nb-working">
        <summary>See the working</summary>
        <div className="nb-stack">{working}</div>
      </details>
    </div>
  );
}
