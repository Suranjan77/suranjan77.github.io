"use client";

import { useEffect, type ReactNode } from "react";
import { LessonScene } from "@/viz/registry";
import { LessonContext } from "./context";
import type { StageStep } from "./LessonStage";
import { useLessonSteps } from "./useLessonSteps";

export interface PlateLessonProps {
  slug: string;
  title: string;
  question: string;
  /** Rendered above the title; built by the server page. */
  breadcrumb: ReactNode;
  /** The one codex ("Explanation of the Plate" and the reference material), server-rendered. */
  codex: ReactNode;
  steps: readonly StageStep[];
}

/**
 * The lesson page for a plate: a title band, the plate with its margin (the
 * scene renders both), and the single codex below. It owns the step state, so
 * the pull, the margin, `?step=` and the body-level arrow keys are one state.
 * The `?` key moves focus to the codex.
 */
export default function PlateLesson({ slug, title, question, breadcrumb, codex, steps }: PlateLessonProps) {
  const { ready, context } = useLessonSteps(slug, steps.length);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "?" || event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      if ((event.target as HTMLElement | null)?.closest("input, textarea, select, [contenteditable=true], dialog")) return;
      event.preventDefault();
      const el = document.getElementById("plate-codex");
      el?.scrollIntoView({ behavior: "smooth", block: "start" });
      el?.focus({ preventScroll: true });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <LessonContext.Provider value={context}>
      <div className="plate-lesson" data-scene-ready={ready ? "true" : undefined}>
        <header className="plate-lesson-head">
          {breadcrumb}
          <h1>{title}</h1>
          <p>{question}</p>
        </header>
        <LessonScene slug={slug} />
        <section id="plate-codex" tabIndex={-1} aria-label={`${title}: codex`} className="plate-codex-page">
          {codex}
        </section>
      </div>
    </LessonContext.Provider>
  );
}
