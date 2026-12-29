"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Argued } from "./store";
import type { Case } from "./Choose";
import "@/viz/kit/lesson.css";
import "./bench.css";

type Parts = readonly (readonly [id: string, name: string])[];

/** What was chosen and argued, for the saved text. */
export function argued(of: Case, work: Argued): string[] {
  if (!work.choice && !work.why && !work.cost && !work.decisions) return [];
  const size = of.sizes.find(s => s.n === work.size) ?? of.sizes[0];
  return ["", `Example: ${size.name}`, `I choose: ${of.ways.find((w) => w.id === work.choice)?.name ?? "Undecided"}`, `Because: ${work.why}`, `It costs: ${work.cost}`,
    ...Object.entries(work.answers).filter(([, a]) => a).flatMap(([q, a]) => ["", `Objection: ${q}`, `Me: ${a}`]),
    ...Object.entries(work.decisions ?? {}).filter(([, a]) => a).flatMap(([question, answer]) => ["", question, answer])];
}

/** The page of a session. The menu shows a few numbered stages, and only the steps of the stage that is open. */
export default function Session({ title, goals, parts, chapters, file, text, onClear, children }: {
  title: string; goals: Readonly<Record<string, string>>; parts: Parts;
  /** Names of the stages, and how many steps each holds, in order. */
  chapters: readonly (readonly [name: string, steps: number])[];
  file: string; text: () => string[]; onClear: () => void;
  children: (part: string, go: (part: string) => void) => ReactNode;
}) {
  // Only the browser knows the bookmark. Never show the first task while resolving a deep link.
  const [part, setPart] = useState<string | null>(null);
  const content = useRef<HTMLElement>(null);
  const previous = useRef(part);
  useEffect(() => {
    if (previous.current && previous.current !== part) content.current?.focus({ preventScroll: true });
    previous.current = part;
  }, [part]);
  useEffect(() => {
    const read = () => {
      const hash = location.hash.slice(1);
      setPart(parts.find(([id]) => id === hash)?.[0] ?? parts[0][0]);
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [parts]);
  if (part === null) return <div className="bn-page bk-wrap" aria-busy="true">
    <div className="bn-title"><h1>{title}</h1></div>
  </div>;
  const at = parts.findIndex(([id]) => id === part);
  const next = parts[at + 1];
  const stages = chapters.map(([name, steps], i) => {
    const from = chapters.slice(0, i).reduce((sum, [, n]) => sum + n, 0);
    return { name, steps: parts.slice(from, from + steps), open: at >= from && at < from + steps };
  });
  const open = stages.findIndex(stage => stage.open), stage = stages[open];
  const newStage = next && !stage.steps.includes(next) ? stages[open + 1].name : null;
  function go(id: string) {
    if (part !== id) {
      setPart(id);
      history.pushState(null, "", `#${id}`);
    }
    window.scrollTo({ top: 0 });
  }
  function save() {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([[title, "", ...text()].join("\n") + "\n"], { type: "text/plain" }));
    link.download = file;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  return (
    <div className="bn-page bk-wrap" data-scene-ready="true">
      <div className="bn-title"><h1>{title}</h1></div>
      <nav className="bn-path" aria-label="Stages">
        <ol>{stages.map((s, i) => <li key={s.name}>
          <button type="button" aria-current={s.open ? "true" : undefined} onClick={() => go(s.steps[0][0])} aria-label={`Stage ${i + 1}: ${s.name}`}>
            <i>{i + 1}</i><span>{s.name}</span>
          </button></li>)}</ol>
        <p aria-hidden="true">{stage.name}</p>
      </nav>
      {stage.steps.length > 1 && <nav className="bn-steps" aria-label={`Steps in ${stage.name}`}>
        <ol>{stage.steps.map(([id, name]) => <li key={id}><button type="button" aria-current={id === part ? "step" : undefined} onClick={() => go(id)}>{name}</button></li>)}</ol>
      </nav>}
      <p className="bn-purpose lesson-purpose" id="purpose">{goals[part]}</p>
      <section ref={content} tabIndex={-1} aria-describedby="purpose" aria-label={parts[at][1]} className="bn-part" key={part}>{children(part, go)}</section>
      {next && <p className="bn-next"><button type="button" onClick={() => go(next[0])}><small>{newStage ? `Stage ${open + 2}: ${newStage}` : "Next step"}</small>{next[1]} <span aria-hidden="true">→</span></button></p>}
      <footer className="bn-foot">
        <p>Your work stays in this tab. Nothing is sent anywhere.</p>
        <div className="bn-controls">
          <button type="button" className="bk-btn is-small" onClick={save}>Save my work</button>
          <button type="button" className="bk-link" onClick={() => { if (confirm("Clear everything on this page?")) { onClear(); go(parts[0][0]); } }}>Clear the page</button>
        </div>
      </footer>
    </div>
  );
}
