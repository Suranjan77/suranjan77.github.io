"use client";

import { createContext, useContext } from "react";

/** What a scene tells the lesson about the current step (field lessons' observation log). */
export interface SceneStatus {
  /** Whether the step's challenge has been met. */
  met: boolean;
  /** Live observations, newest first. */
  notes: readonly string[];
  /** The scene waits for the reader: hold the observation back until `met` (docs/teaching.md). */
  guided?: boolean;
}

export interface LessonContextValue {
  slug: string;
  step: number;
  stepCount: number;
  setStep(step: number): void;
  /** Called by a scene once it has painted; sets data-scene-ready on the stage. */
  markReady(): void;
  /** Report the step's challenge and live notes; layouts without a log ignore it. */
  report(status: SceneStatus): void;
  /** How many times Show me has been pressed (scenes play the step's goal on each change). */
  showTick: number;
  /** Ask the scene to play the current step's goal. */
  show(): void;
}

export const LessonContext = createContext<LessonContextValue>({
  slug: "",
  step: 0,
  stepCount: 1,
  setStep: () => {},
  markReady: () => {},
  report: () => {},
  showTick: 0,
  show: () => {},
});

export function useLesson(): LessonContextValue {
  return useContext(LessonContext);
}
