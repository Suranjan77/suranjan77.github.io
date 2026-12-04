"use client";

import { createContext, useContext } from "react";

export interface LessonContextValue {
  slug: string;
  step: number;
  stepCount: number;
  setStep(step: number): void;
  /** Called by a scene once it has painted; sets data-scene-ready on the stage. */
  markReady(): void;
}

export const LessonContext = createContext<LessonContextValue>({
  slug: "",
  step: 0,
  stepCount: 1,
  setStep: () => {},
  markReady: () => {},
});

export function useLesson(): LessonContextValue {
  return useContext(LessonContext);
}
