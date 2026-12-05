"use client";

import { useEffect, type ReactNode, type Ref } from "react";
import { useLesson } from "@/features/lesson/context";

export interface HudSceneLayoutProps {
  /** Short accessible name for the figure. */
  label: string;
  /** A sentence describing what the figure currently shows (screen readers). */
  description: string;
  /** The interactive surface over the field: pointer handling, handles, labels. */
  surface: ReactNode;
  surfaceRef?: Ref<HTMLDivElement>;
  readouts?: ReactNode;
  controls?: ReactNode;
  note?: ReactNode;
}

/**
 * SceneLayout for field lessons (LessonHud): the stage is a transparent window
 * onto the field, and the scene's panel floats beside it.
 */
export function HudSceneLayout({ label, description, surface, surfaceRef, readouts, controls, note }: HudSceneLayoutProps) {
  const { markReady } = useLesson();
  useEffect(() => {
    const id = requestAnimationFrame(() => markReady());
    return () => cancelAnimationFrame(id);
  }, [markReady]);

  return (
    <>
      <figure className="relative m-0 min-h-[62svh] min-w-0 [grid-area:stage] lg:min-h-0" aria-label={label}>
        <div ref={surfaceRef} className="absolute inset-0 touch-none select-none">
          {surface}
        </div>
        <figcaption className="sr-only" aria-live="polite">
          {description}
        </figcaption>
      </figure>
      <aside aria-label="Controls" className="hud-panel grid content-start gap-6 self-stretch overflow-y-auto p-4 [grid-area:panel] sm:p-5">
        {readouts}
        {controls}
        {note ? <div className="text-sm text-ink-faint">{note}</div> : null}
      </aside>
    </>
  );
}
