"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { LessonScene } from "@/viz/registry";
import { LessonContext } from "./context";
import type { StageStep } from "./LessonStage";
import type { PlateLens } from "./PlateLenses";
import { PlateLegendSlot } from "./lensSlot";
import { useLessonSteps } from "./useLessonSteps";

export interface PlateLessonProps {
  slug: string;
  title: string;
  question: string;
  /** Shown at the head of the lens panel; built by the server page. */
  breadcrumb: ReactNode;
  /** Where the corner link leads (the lesson's track). */
  back: { href: string; label: string };
  /** The server-rendered long explanations (Explanation, In AI, Reading). */
  lenses: readonly PlateLens[];
  /** The server-rendered equations, written on the plate itself (the scene says where). */
  maths: ReactNode;
  steps: readonly StageStep[];
}

/**
 * The lesson page for a plate. The plate takes the whole screen (no site header or
 * footer); the short things are written on the plate itself: the challenge and the
 * notes in its caption, the equations in its legend. The long explanations live in
 * a panel at the right edge, hidden until asked for, like a game's HUD: one lens
 * per way of watching the plate.
 *
 * Keys: L opens and closes the panel, 1–3 open a lens, ? opens the explanation,
 * Escape closes. It owns the step state, so the pull, `?step=` and the body-level
 * arrow keys are one state.
 */
export default function PlateLesson({ slug, title, question, breadcrumb, back, lenses, maths, steps }: PlateLessonProps) {
  const { ready, context } = useLessonSteps(slug, steps.length);
  const [open, setOpen] = useState(false);
  const [lens, setLens] = useState(lenses[0]?.id ?? "");
  const [legend, setLegend] = useState<HTMLElement | null>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      if ((event.target as HTMLElement | null)?.closest("input, textarea, select, [contenteditable=true], dialog")) return;
      const k = event.key;
      const byKey = lenses.find((l) => l.key === k);
      if (k === "l" || k === "L") setOpen((o) => !o);
      else if (k === "?" && lenses[0]) { setLens(lenses[0].id); setOpen(true); }
      else if (k === "Escape" && open) setOpen(false);
      else if (byKey) { setLens(byKey.id); setOpen(true); }
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lenses, open]);

  return (
    <LessonContext.Provider value={context}>
      <PlateLegendSlot.Provider value={setLegend}>
        <div className="plate-lesson" data-scene-ready={ready ? "true" : undefined} data-lenses={open ? "open" : "closed"}>
          <h1 className="sr-only">
            {title}: {question}
          </h1>
          <LessonScene slug={slug} />
          {legend && maths ? createPortal(<div className="plate-legend-inner">{maths}</div>, legend) : null}

          <Link href={back.href} className="plate-back">
            ← {back.label}
          </Link>
          <button type="button" className="plate-lens-toggle" aria-expanded={open} aria-controls="plate-lenses" onClick={() => setOpen((o) => !o)}>
            <span>{open ? "Close" : "Explanations"}</span>
            <kbd>L</kbd>
          </button>

          <aside id="plate-lenses" aria-label={`${title}: explanations`} className="plate-lenses" hidden={!open}>
            <div className="plate-lenses-head">{breadcrumb}</div>
            <div role="tablist" aria-label="Lenses" className="plate-lens-tabs">
              {lenses.map((l) => (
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
            {lenses.map((l) => (
              <section key={l.id} id={`plate-lens-${l.id}`} role="tabpanel" aria-labelledby={`plate-lens-tab-${l.id}`} hidden={lens !== l.id} className="plate-lens">
                {l.body}
              </section>
            ))}
          </aside>
        </div>
      </PlateLegendSlot.Provider>
    </LessonContext.Provider>
  );
}
