"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { LessonContextValue, SceneStatus } from "./context";

/**
 * Step state shared by every lesson layout. The step lives in ?step= so a link
 * can point at a moment in the lesson; ←/→ move between steps when focus is
 * not in a control.
 */
export function useLessonSteps(slug: string, stepCount: number) {
  const [step, setStepState] = useState(0);
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState<SceneStatus>({ met: false, notes: [] });
  const [showTick, setShowTick] = useState(0);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const raw = Number.parseInt(new URLSearchParams(window.location.search).get("step") ?? "", 10);
    if (Number.isFinite(raw) && raw >= 1 && raw <= stepCount) setStepState(raw - 1);
  }, [stepCount]);

  const setStep = useCallback(
    (next: number) => {
      const clamped = Math.max(0, Math.min(stepCount - 1, next));
      setStepState(clamped);
      setShown(false);
      setStatus((current) => ({ met: false, notes: [], guided: current.guided }));
      const url = new URL(window.location.href);
      if (clamped === 0) url.searchParams.delete("step");
      else url.searchParams.set("step", String(clamped + 1));
      window.history.replaceState(window.history.state, "", url);
    },
    [stepCount],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [role=slider], [role=radiogroup], [contenteditable=true], dialog, [data-keys]")) return;
      if (event.key === "ArrowRight") {
        event.preventDefault();
        setStep(step + 1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        setStep(step - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step, setStep]);

  const markReady = useCallback(() => setReady(true), []);
  const report = useCallback((next: SceneStatus) => {
    const same = (a: SceneStatus) => a.met === next.met && !!a.guided === !!next.guided && a.notes.length === next.notes.length && a.notes.every((note, i) => note === next.notes[i]);
    setStatus((current) => (same(current) ? current : next));
  }, []);
  const show = useCallback(() => {
    setShown(true);
    setShowTick((n) => n + 1);
  }, []);
  const context = useMemo<LessonContextValue>(() => ({ slug, step, stepCount, setStep, markReady, report, showTick, show }), [slug, step, stepCount, setStep, markReady, report, showTick, show]);
  return { step, setStep, ready, status, context, show, shown };
}
