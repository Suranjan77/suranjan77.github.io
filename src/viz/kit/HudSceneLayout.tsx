"use client";

import { useEffect, type ReactNode, type Ref } from "react";
import { useLesson } from "@/features/lesson/context";

export interface HudSceneLayoutProps {
  /** Short accessible name for the figure. */
  label?: string;
  /** A sentence describing what the figure currently shows (screen readers). */
  description?: string;
  /** The interactive surface over the field: pointer handling, handles, labels. */
  surface?: ReactNode;
  /** Wide-stage alias: puts controls in a floating bottom bar so the optical bench fills the viewport. */
  stage?: ReactNode;
  surfaceRef?: Ref<HTMLDivElement>;
  readouts?: ReactNode;
  controls?: ReactNode;
  note?: ReactNode;
}

/**
 * SceneLayout for field lessons (LessonHud): the stage is a transparent window
 * onto the field, and the scene's panel floats beside it (or docks at the bottom
 * when `stage` is provided so the bench takes the full wide stage).
 */
export function HudSceneLayout({
  label = "Interactive optical bench",
  description = "Interactive WebGL light visualisation.",
  surface,
  stage,
  surfaceRef,
  readouts,
  controls,
  note,
}: HudSceneLayoutProps) {
  const { markReady } = useLesson();
  useEffect(() => {
    const id = requestAnimationFrame(() => markReady());
    return () => cancelAnimationFrame(id);
  }, [markReady]);

  const wideStage = Boolean(stage);
  const hasPanel = !wideStage && Boolean(readouts || controls || note);

  return (
    <>
      <figure className="relative m-0 min-h-[60svh] min-w-0 [grid-area:stage] lg:min-h-0" aria-label={label}>
        <div ref={surfaceRef} className="absolute inset-0 touch-none select-none">
          {stage ?? surface}
          {wideStage && controls ? (
            <div className="pointer-events-auto absolute right-3 bottom-10 left-3 z-20 mx-auto flex max-w-4xl flex-wrap items-center justify-center gap-3 rounded-2xl border border-hairline/70 bg-paper/75 px-4 py-2.5 backdrop-blur-md">
              {controls}
            </div>
          ) : null}
        </div>
        <figcaption className="sr-only" aria-live="polite">
          {description}
        </figcaption>
      </figure>
      {hasPanel ? (
        <aside data-hud-panel aria-label="Controls" className="hud-panel grid content-start gap-6 self-stretch overflow-y-auto p-4 [grid-area:panel] sm:p-5">
          {readouts}
          {controls}
          {note ? <div className="text-sm text-ink-faint">{note}</div> : null}
        </aside>
      ) : null}
    </>
  );
}
