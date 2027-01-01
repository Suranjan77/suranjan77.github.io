"use client";

import { useState } from "react";
import { useTidefall } from "@/viz/kit/Tide";
import { Trials } from "./tide-counting-measures";
import { answer, BOXES, doubled, GROWTHS, type Growth, type Run } from "./boxes";
import { NameIt, number, Says } from "./parts";
import type { Change, Work } from "./store";
import styles from "./mystery-boxes.module.css";

const WORDS: Record<Growth, string> = { "O(1)": "stayed the same", "O(log n)": "grew by a few", "O(n)": "doubled", "O(n²)": "became four times as many" };

/** Five closed programs. The student chooses what to feed them, sees only the number of steps, and names the growth. */
export default function MysteryBoxes({ work, change }: { work: Work; change: Change }) {
  const [id, setId] = useState("A");
  const [n, setN] = useState("");
  const [said, setSaid] = useState<string | null>(null);
  const box = BOXES.find((b) => b.id === id)!;
  const runs = work.boxRuns[id] ?? [];
  const open = work.opened.includes(id);
  const last = runs[runs.length - 1];
  const invalid = n !== "" && !(Number(n) >= 1 && Number(n) <= 1_000_000);

  function choose(next: string) { setId(next); setSaid(null); }
  function run(size: number) {
    if (!(size >= 1 && size <= 1_000_000)) return;
    const next: Run = { n: size, steps: box.steps(size) };
    change((w) => ({ boxRuns: { ...w.boxRuns, [id]: [...(w.boxRuns[id] ?? []), next] } }));
    setN(""); setSaid(null);
  }
  function guess(g: Growth) {
    setSaid(answer(box, runs, g));
    if (g === box.growth && doubled(runs)) change((w) => ({ opened: [...new Set([...w.opened, id])] }));
  }
  const pair = doubled(runs);
  const nextSize = !last ? 100 : last.n <= 500_000 ? last.n * 2 : last.n % 2 === 0 ? last.n / 2 : 100;
  const nextBox = BOXES.find(b => !work.opened.includes(b.id));

  const most = Math.max(1, ...runs.map((r) => r.steps));
  const tide = useTidefall();
  const say = said ?? (!last ? `Box ${id} is closed. Give it 100 cards and see how many steps it takes.`
    : `${number(last.n)} cards took ${number(last.steps)} steps. ${open ? "" : pair ? "What happened to the steps when the cards doubled?" : `Now try ${number(nextSize)} cards.`}`);

  return <>
    <header className="bn-job">
      <h2>What happens when the job gets twice as big?</h2>
      <p>Each box hides a program. Give it some cards, then twice as many, and see how its steps grow.</p>
    </header>
    <ol className={styles.boxes}>
      {BOXES.map((b) => <li key={b.id}><button type="button" aria-pressed={b.id === id} data-open={work.opened.includes(b.id) || undefined} onClick={() => choose(b.id)} aria-label={`Box ${b.id}${work.opened.includes(b.id) ? `, ${b.growth}` : ""}`}>
        <strong>{b.id}</strong><span>{work.opened.includes(b.id) ? b.growth : "?"}</span></button></li>)}
    </ol>
    {tide ? <Trials runs={runs} id={id} /> : <ul className={styles.runs} aria-label={`Steps that box ${id} took`}>
      {runs.slice(-6).map((r, i) => <li key={i}><span>{number(r.n)} cards</span><i style={{ width: `${Math.max(.6, 100 * r.steps / most)}%` }} /><b>{number(r.steps)} steps</b></li>)}
      {!runs.length && <li data-empty><span>100 cards</span><i /><b>? steps</b></li>}
    </ul>}
    <div className="ls-below">
      <div className="ls-row">
        {open ? nextBox && <button className="bk-btn is-small is-main" type="button" onClick={() => choose(nextBox.id)}>Test box {nextBox.id}</button>
          : <button type="button" className={`bk-btn is-small${pair ? "" : " is-main"}`} onClick={() => run(nextSize)}>Try {number(nextSize)} cards</button>}
        <form className="bn-feed" onSubmit={(e) => { e.preventDefault(); run(Number(n)); }}>
          <label>or <input inputMode="numeric" value={n} onChange={(e) => setN(e.target.value.replace(/\D/g, "").slice(0, 7))} aria-label="How many cards"
            aria-invalid={invalid || undefined} aria-describedby={invalid ? "box-size-error" : undefined} /> cards</label>
          <button type="submit" className="bk-btn is-small" disabled={!n || invalid}>Run</button>
        </form>
        {invalid && <p id="box-size-error" role="status">Enter between 1 and 1,000,000 cards.</p>}
      </div>
      <Says>{say}</Says>
    </div>
    {pair && !open && <div className={styles.names} role="group" aria-label="Name the growth">
      <p>From {number(pair[0].n)} to {number(pair[1].n)} cards, the steps went from <b>{number(pair[0].steps)}</b> to <b>{number(pair[1].steps)}</b>. They:</p>
      {GROWTHS.map((g) => <button key={g} type="button" onClick={() => guess(g)} aria-label={g}><b>{WORDS[g]}</b><span>{g}</span></button>)}
    </div>}
    {open && <div className="bn-verdict" data-kind="works"><h3>Inside box {id}: {box.growth}</h3><p>{box.explanation}</p><pre className="bn-code">{box.code}</pre>
      {!nextBox && <p>Box B takes fewer steps than A at 100 cards but more at 1,000. How the work grows matters when the input gets bigger.</p>}</div>}
    <NameIt title="How to read a doubling test">
      <dl className="bn-terms">
        <dt>Doubling test</dt><dd>Divide the new step count by the old one. At large inputs the typical patterns are unchanged for constant work, a fixed increase for logarithmic work, close to ×2 for linear work, and close to ×4 for quadratic work.</dd>
        <dt>Large numbers</dt><dd>With few cards a fixed cost can hide the growth. Test where the numbers are large.</dd>
        <dt>What the name leaves out</dt><dd>At 100 cards, box A takes 10,000 steps and box B takes 4,950. At 1,000 cards, A takes 100,000 and B takes 499,500.</dd>
      </dl>
    </NameIt>
  </>;
}
