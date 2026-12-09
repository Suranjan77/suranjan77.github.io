"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { LessonScene } from "@/viz/registry";
import { LessonContext } from "./context";
import type { StageStep } from "./LessonStage";
import type { PlateLens } from "./PlateLenses";
import { PlateLensSlot } from "./lensSlot";
import { useLessonSteps } from "./useLessonSteps";

export interface PlateLessonProps {
  slug: string;
  title: string;
  question: string;
  /** Shown at the head of the lens panel; built by the server page. */
  breadcrumb: ReactNode;
  /** The server-rendered lenses (Explanation, Maths, In AI, Reading). */
  lenses: readonly PlateLens[];
  steps: readonly StageStep[];
}

const OBSERVE = "observe";

/**
 * The lesson page for a plate: the plate fills the screen, and everything said
 * about it lives in a panel of lenses at the right edge, hidden until asked for,
 * like a game's HUD. Each lens is a different way of watching the same plate:
 * the observations (the steps, the challenge, the live notes), the explanation,
 * the equations, where it shows up in AI, and where to read next.
 *
 * Keys: L opens and closes the panel, 1–5 open a lens, ? opens the explanation,
 * Escape closes. It owns the step state, so the pull, the observations,
 * `?step=` and the body-level arrow keys are one state.
 */
export default function PlateLesson({ slug, title, question, breadcrumb, lenses, steps }: PlateLessonProps) {
  const { ready, status, context } = useLessonSteps(slug, steps.length);
  const [open, setOpen] = useState(false);
  const [lens, setLens] = useState(OBSERVE);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const all = [{ id: OBSERVE, label: "Observations", key: "1" }, ...lenses];

  const show = useCallback((id: string) => {
    setLens(id);
    setOpen(true);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      if ((event.target as HTMLElement | null)?.closest("input, textarea, select, [contenteditable=true], dialog")) return;
      const k = event.key;
      const byKey = all.find((l) => l.key === k);
      if (k === "l" || k === "L") setOpen((o) => !o);
      else if (k === "?") show("explain");
      else if (k === "Escape" && open) setOpen(false);
      else if (byKey) show(byKey.id);
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <LessonContext.Provider value={context}>
      <PlateLensSlot.Provider value={slot}>
        <div className="plate-lesson" data-scene-ready={ready ? "true" : undefined} data-lenses={open ? "open" : "closed"}>
          <h1 className="sr-only">
            {title}: {question}
          </h1>
          <LessonScene slug={slug} />

          <button type="button" className="plate-lens-toggle" aria-expanded={open} aria-controls="plate-lenses" onClick={() => setOpen((o) => !o)}>
            <span>{open ? "Close" : "Lenses"}</span>
            <kbd>L</kbd>
            {status.met && !open ? <span className="plate-lens-met" aria-label="The challenge is met">✓</span> : null}
          </button>

          <aside id="plate-lenses" aria-label={`${title}: lenses`} className="plate-lenses" hidden={!open}>
            <div className="plate-lenses-head">{breadcrumb}</div>
            <div role="tablist" aria-label="Lenses" className="plate-lens-tabs">
              {all.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  role="tab"
                  id={`plate-lens-tab-${l.id}`}
                  aria-selected={lens === l.id}
                  aria-controls={`plate-lens-${l.id}`}
                  onClick={() => setLens(l.id)}
                  className="plate-lens-tab"
                >
                  {l.label}
                  <kbd>{l.key}</kbd>
                </button>
              ))}
            </div>
            <div id={`plate-lens-${OBSERVE}`} role="tabpanel" aria-labelledby={`plate-lens-tab-${OBSERVE}`} hidden={lens !== OBSERVE} className="plate-lens" ref={setSlot} />
            {lenses.map((l) => (
              <section key={l.id} id={`plate-lens-${l.id}`} role="tabpanel" aria-labelledby={`plate-lens-tab-${l.id}`} hidden={lens !== l.id} className="plate-lens">
                {l.body}
              </section>
            ))}
          </aside>
        </div>
      </PlateLensSlot.Provider>
    </LessonContext.Provider>
  );
}
