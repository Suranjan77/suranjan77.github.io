"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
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
  const { step, setStep, ready, context, status } = useLessonSteps(slug, steps.length);
  const equations = useRef<HTMLDialogElement>(null);
  const [view, setView] = useState("Whole");
  const [open, setOpen] = useState(false);
  const [lens, setLens] = useState(lenses[0]?.id ?? "");
  const [legend, setLegend] = useState<HTMLElement | null>(null);

  useEffect(() => {
    if (!legend || typeof ResizeObserver === "undefined") return;
    const lines = legend.querySelectorAll<HTMLElement>(".plate-legend-maths > div");
    const fit = () => {
      const box = legend.getBoundingClientRect();
      lines.forEach((line) => {
        const rect = line.getBoundingClientRect();
        line.style.visibility = rect.right <= box.right && rect.bottom <= box.bottom ? "visible" : "hidden";
      });
    };
    const observer = new ResizeObserver(fit);
    observer.observe(legend);
    lines.forEach((line) => observer.observe(line));
    return () => observer.disconnect();
  }, [legend, maths]);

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
          <div className="plate-view" role="group" aria-label="Diagram view">
            {["Left", "Whole", "Right"].map((side) => (
              <button type="button" key={side} aria-pressed={view === side} onClick={() => setView(side)}>{side}</button>
            ))}
          </div>
          <div className="plate-frame" data-view={view}>
            <LessonScene slug={slug} />
          </div>
          {legend && maths ? createPortal(
            <div className="plate-legend-inner">
              <button type="button" onClick={() => equations.current?.showModal()} aria-label="Open all equations">Equations ↗</button>
              <div>{maths}</div>
            </div>, legend
          ) : null}
          {maths && <button type="button" className="plate-mobile-maths" onClick={() => equations.current?.showModal()}>Equations</button>}
          <dialog className="plate-equations" ref={equations} aria-label="Equations">
            <form method="dialog"><strong>{title}</strong><button>Close</button></form>
            <div>{maths}</div>
          </dialog>
          <div className="plate-guide">
            <div><strong>{status.met ? "✓ Done" : "Try it"}</strong> {steps[step]?.prompt}</div>
            <output>{status.notes[0] ?? (status.met ? steps[step]?.observe : null)}</output>
          </div>

          <Link href={back.href} className="plate-back">
            ← {back.label}
          </Link>
          {steps.length > 0 ? (
            <nav className="plate-steps" aria-label="Lesson steps">
              <button
                type="button"
                className="plate-step-btn"
                onClick={() => setStep(step - 1)}
                disabled={step === 0}
                aria-label="Previous step"
              >
                ←
              </button>
              <span className="plate-step-status">
                Step {step + 1} of {steps.length}
                {steps[step]?.title ? <span className="plate-step-title"> · {steps[step].title}</span> : null}
              </span>
              <span className="plate-step-pips" role="group" aria-label="Jump to step">
                {steps.map((s, i) => (
                  <button
                    key={s.title}
                    type="button"
                    className={`plate-step-pip${i === step ? " is-current" : ""}`}
                    onClick={() => setStep(i)}
                    aria-label={`Step ${i + 1}: ${s.title}`}
                    aria-current={i === step ? "step" : undefined}
                  />
                ))}
              </span>
              <button
                type="button"
                className="plate-step-btn"
                onClick={() => setStep(step + 1)}
                disabled={step === steps.length - 1}
                aria-label="Next step"
              >
                →
              </button>
            </nav>
          ) : null}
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
