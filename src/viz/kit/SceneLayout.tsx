"use client";

import { useEffect, type ReactNode } from "react";
import { useLesson } from "@/features/lesson/context";

export interface SceneLayoutProps {
  /** Short accessible name for the figure. */
  label: string;
  /** A sentence describing what the figure currently shows (screen readers). */
  description: string;
  stage: ReactNode;
  controls?: ReactNode;
  readouts?: ReactNode;
  /** Extra notes under the controls. */
  note?: ReactNode;
}

/**
 * The frame every scene uses: the stage, and a rail of controls and readouts
 * (beside the stage on wide screens, below it on narrow ones).
 */
export function SceneLayout({ label, description, stage, controls, readouts, note }: SceneLayoutProps) {
  const { markReady } = useLesson();
  useEffect(() => {
    const id = requestAnimationFrame(() => markReady());
    return () => cancelAnimationFrame(id);
  }, [markReady]);

  return (
    <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-6">
      <figure className="relative m-0 min-w-0 self-start overflow-hidden rounded-card hairline bg-void" aria-label={label}>
        {stage}
        <figcaption className="sr-only" aria-live="polite">
          {description}
        </figcaption>
      </figure>
      {controls || readouts || note ? (
        <div className="grid content-start gap-6 rounded-card hairline bg-surface/60 p-4 sm:p-5">
          {readouts}
          {controls}
          {note ? <div className="text-sm text-ink-faint">{note}</div> : null}
        </div>
      ) : null}
    </div>
  );
}
