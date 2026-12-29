"use client";

import { useState, type ReactNode } from "react";
import { NameIt } from "./parts";
import type { Argued } from "./store";

export type Case = {
  title: string; job: string;
  sizes: { n: number; name: string }[];
  /** Each way, with what is known about it at a size. */
  ways: { id: string; name: string; facts: (n: number) => ReactNode[]; against: string[] }[];
  note?: string;
  interpret: (choice: string, n: number) => string;
  reconsider: string[];
  twistTitle: string; twists: string[];
  paper: { question: string; conditions: string; points: string[] };
};

/** The case: choose, defend, and change your mind for a good reason. Some of the objections are good, and some have a hole. */
export default function Choose({ of, work, change }: { of: Case; work: Argued; change: (next: Partial<Argued>) => void }) {
  const size = of.sizes.find(s => s.n === work.size) ?? of.sizes[0];
  const n = size.n;
  const twist = of.twists.indexOf(work.scenario ?? "");
  const [turn, setTurn] = useState(0);
  const way = of.ways.find(w => w.id === work.choice);
  const against = way?.against ?? [];
  const point = against[turn % against.length];
  return <>
    <header className="bn-job"><h2>{of.title}</h2><p>{of.job}</p></header>
    {of.note && <p className="bn-note">{of.note}</p>}
    {of.sizes.length > 1 && <div className="bn-sizes" role="group" aria-label="How much work">{of.sizes.map((s) => <button key={s.n} type="button" aria-pressed={s.n === n} onClick={() => change({ size: s.n })}>{s.name}</button>)}</div>}
    <p className="bn-instruction" id="compare-choices">Choose a method for <strong>{size.name}</strong>. Switch sizes to see whether the same choice still works.</p>
    <div className="bn-ways" role="radiogroup" aria-label="Your choice" aria-describedby="compare-choices">
      {of.ways.map((w) => <label key={w.id} data-on={work.choice === w.id || undefined}>
        <input type="radio" name="way" checked={work.choice === w.id} onChange={() => { change({ choice: w.id }); setTurn(0); }} />
        <b>{w.name}</b>
        {w.facts(n).map((f, i) => <span key={i}>{f}</span>)}
      </label>)}
    </div>
    {way && <p className="bn-insight" role="status"><strong>{way.name} · {size.name}</strong><br />{of.interpret(way.id, n)}</p>}
    {point && <section className="bn-against">
      <h3>Somebody disagrees <small>({turn % against.length + 1} of {against.length})</small></h3>
      <blockquote aria-live="polite">{point}</blockquote>
      <div className="bn-write">
        <label>Your answer<textarea rows={2} value={work.answers[point] ?? ""} onChange={(e) => change({ answers: { ...work.answers, [point]: e.target.value } })} /></label>
        <button type="button" className="bk-btn is-small" onClick={() => setTurn((t) => t + 1)}>Next objection</button>
      </div>
    </section>}
    {way && <section className="bn-against bn-twist">
      <h3>{of.twistTitle}</h3>
      <p aria-live="polite">{twist < 0 ? "Would you still choose the same method if the job were different?" : of.twists[twist]}</p>
      {twist >= 0 && <NameIt key={twist} title="What changes here?"><p>{of.reconsider[twist]}</p></NameIt>}
      <button type="button" className="bk-btn is-small" onClick={() => change({ scenario: of.twists[(twist + 1) % of.twists.length] })}>{twist < 0 ? "Change the job" : "Change it again"}</button>
    </section>}
    <NameIt title="Keep notes on your choice"><div className="bn-write">
      <label>I choose it because<textarea rows={3} value={work.why} onChange={(e) => change({ why: e.target.value })} /></label>
      <label>It costs me<textarea rows={2} value={work.cost} onChange={(e) => change({ cost: e.target.value })} /></label>
    </div></NameIt>
    <section className="bn-paper">
      <NameIt title="Try the written question">
      <blockquote>{of.paper.question}</blockquote>
      <p>{of.paper.conditions}</p>
      <div className="bn-write"><label>My answer<textarea rows={3} value={work.decisions?.[of.paper.question] ?? ""} onChange={event => change({ decisions: { ...work.decisions, [of.paper.question]: event.target.value } })} /></label></div>
      <NameIt title="Check your reasoning"><ol>{of.paper.points.map((p) => <li key={p}>{p}</li>)}</ol></NameIt>
      </NameIt>
    </section>
  </>;
}
