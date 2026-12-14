import type { ReactNode } from "react";
import Link from "next/link";
import CopyButton from "@/components/cosmos/CopyButton";
import { lessonPath, trackPath, type Lesson } from "@/content/curriculum";
import { Tex } from "@/viz/kit/Tex";

/** One way of looking at the plate: a tab of the lens panel. */
export interface PlateLens {
  id: string;
  label: string;
  /** The key that opens this lens straight away (shown on the tab). */
  key: string;
  body: ReactNode;
}

/**
 * The plate's long explanations as lenses of the HUD panel, each a different way
 * of watching the same plate: what it says, where it shows up in AI, and where to
 * go next. The short things (the challenge, the notes, the equations) are written
 * on the plate itself. Server-rendered, so every lens is in the page for search
 * and for readers without the plate.
 */
export function plateLenses(lesson: Lesson, prerequisites: readonly Lesson[], next: readonly Lesson[], embed: string): PlateLens[] {
  const neighbour = (item: Lesson) => (
    <li key={item.slug}>
      <Link href={item.status === "live" ? lessonPath(item) : trackPath(item.track)}>{item.title}</Link>
    </li>
  );
  const lenses: PlateLens[] = [];

  lenses.push({
    id: "explain",
    label: "Explanation",
    key: "1",
    body: (
      <section aria-label="Explanation">
        <p className="plate-lens-lead">{lesson.summary}</p>
        {lesson.codex?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        {lesson.maths?.length ? (
          <section aria-label="Equations">
            <h3 className="plate-label">Equations</h3>
            <dl className="plate-lens-maths">
              {lesson.maths.map((line) => (
                <div key={line.label}>
                  <dt>{line.label}</dt>
                  <dd>
                    <Tex tex={line.tex} display />
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ) : null}
        {lesson.steps?.some((s) => s.claim) ? (
          <section aria-label="What each step shows">
            <h3 className="plate-label">What each step shows</h3>
            <ol className="plate-lens-claims">
              {lesson.steps.map((step) => (step.claim ? (
                <li key={step.title}>
                  <span className="plate-lens-claim-title">{step.title}</span> {step.claim}
                </li>
              ) : null))}
            </ol>
          </section>
        ) : null}
      </section>
    ),
  });

  lenses.push({
    id: "ai",
    label: "In AI",
    key: "2",
    body: (
      <>
        <p className="plate-lens-lead">{lesson.inAI}</p>
        {lesson.assumptions?.length ? (
          <section aria-label="What this lesson simplifies">
            <h3 className="plate-label">What this lesson simplifies</h3>
            <ul className="plate-lens-list">
              {lesson.assumptions.map((item) => <li key={item}>{item}</li>)}
            </ul>
          </section>
        ) : null}
      </>
    ),
  });

  lenses.push({
    id: "reading",
    label: "Reading",
    key: "3",
    body: (
      <>
        <section aria-label="Builds on">
          <h3 className="plate-label">Builds on</h3>
          {prerequisites.length ? <ul className="plate-lens-list">{prerequisites.map(neighbour)}</ul> : <p>Nothing: this is a starting point.</p>}
        </section>
        {next.length ? (
          <section aria-label="Leads to">
            <h3 className="plate-label">Leads to</h3>
            <ul className="plate-lens-list">{next.map(neighbour)}</ul>
          </section>
        ) : null}
        {lesson.references?.length ? (
          <section aria-label="Further reading">
            <h3 className="plate-label">Further reading</h3>
            <ul className="plate-lens-list">
              {lesson.references.map((reference) => (
                <li key={reference.href}>
                  <a href={reference.href} rel="noopener">
                    {reference.label}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        <section aria-label="Share or embed">
          <h3 className="plate-label">Share or embed</h3>
          <div className="plate-lens-share">
            <CopyButton label="Copy link" />
            <CopyButton text={embed} label="Copy embed code" />
          </div>
        </section>
      </>
    ),
  });

  return lenses;
}

/** The lesson's equations, server-rendered, for the plate's legend (written on the plate itself). */
export function plateMaths(lesson: Lesson): ReactNode {
  if (!lesson.maths?.length) return null;
  return (
    <dl className="plate-legend-maths" aria-label="The equations">
      {lesson.maths.map((line) => (
        <div key={line.label}>
          <dt>{line.label}</dt>
          <dd>
            <Tex tex={line.tex} />
          </dd>
        </div>
      ))}
    </dl>
  );
}
