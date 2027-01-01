"use client";

import { useState } from "react";
import { useTidefall } from "@/viz/kit/Tide";
import { Pack, Sheet } from "./tide-counting-sheet";
import { PythonStatus } from "./CodeDesk";
import { deal, judge, pairsOf, type Deck, type Pair, type Reply, type Verdict } from "./model";
import { Cards, PairGrid, Replay, Says } from "./parts";
import { PAIRS_START, RIVALS } from "./programs";
import type { Change, Work } from "./store";
import { usePython } from "./usePython";

const N = 8;
const everyRow: (Pair | null)[] = [null, ...Array.from({ length: N }, (_, b) => Array.from({ length: b }, (_, a) => [a, b] as Pair)).flat()];

/** The student deals the cards, and tries to beat a program that is wrong somewhere. */
export default function BreakIt({ work, change }: { work: Work; change: Change }) {
  const python = usePython();
  const [who, setWho] = useState(RIVALS[0].id);
  const [picked, setPicked] = useState<number[]>([]);
  const [run, setRun] = useState<{ id: number; deck: Deck; reply: Reply; verdict: Verdict } | null>(null);
  const [missed, setMissed] = useState<Pair[] | null>(null);
  const [noMatchOK, setNoMatchOK] = useState(false);
  const [stopped, setStopped] = useState(false);
  const own = work.pairsCode !== PAIRS_START;
  const rival = RIVALS.find((r) => r.id === who);
  const code = rival?.code ?? work.pairsCode;
  const twins = picked.length === 2 ? ([Math.min(...picked), Math.max(...picked)] as const) : null;
  const deck = deal(N, twins);
  const running = python.state === "running";
  const busy = running || python.state === "loading";
  const clear = () => { setRun(null); setMissed(null); setStopped(false); };

  function pick(card: number) { clear(); setPicked((p) => (p.includes(card) ? p.filter((c) => c !== card) : p.length === 2 ? [card] : [...p, card])); }
  async function go() {
    clear();
    const replies = await python.run({ desk: "cards" as const, code, numbers: deck.numbers, closed: true, keep: 4000 });
    if (!replies) { setStopped(true); return; }
    const verdict = judge(deck, replies[0]);
    setRun({ id: Date.now(), deck, reply: replies[0], verdict });
    if (verdict.kind !== "works" && rival) change((w) => ({ beaten: [...new Set([...w.beaten, rival.id])] }));
  }
  async function all() {
    const replies = await python.run(...everyRow.map((t) => ({ desk: "cards" as const, code, numbers: deal(N, t).numbers, closed: true, keep: 200 })));
    if (!replies) { setStopped(true); return; }
    setNoMatchOK(judge(deal(N, null), replies[0]).kind === "works");
    setMissed(everyRow.filter((t, i): t is Pair => !!t && judge(deal(N, t), replies[i]).kind !== "works"));
  }
  const beaten = run && run.verdict.kind !== "works";
  const error = run?.verdict.kind === "error";
  const tide = useTidefall();

  return <>
    <header className="bn-job">
      <h2>Hide a pair where the program does not look</h2>
      <p>Each program has a mistake, so it skips some pairs. Read the loops, then put two matching cards where it will miss them.</p>
    </header>
    <div className="bn-columns is-code">
      <div>
        <div className="bn-sizes" role="group" aria-label="Which program">
          {RIVALS.map((r) => <button key={r.id} type="button" disabled={running} aria-pressed={who === r.id} onClick={() => { setWho(r.id); clear(); }}>{r.name}{work.beaten.includes(r.id) && <span aria-label=", beaten"> ✓</span>}</button>)}
          <button type="button" aria-pressed={who === "own"} disabled={!own || running} onClick={() => { setWho("own"); clear(); }}>Yours</button>
        </div>
        <pre className="bn-code">{code}</pre>
        <p className="bn-note">{rival ? "The numbers under the cards are positions. Python’s range stops before the ending number. For example, range(3) gives 0, 1 and 2." : "This is your saved pair search. Edit it under Write the loops, then come back to test a different placement."}</p>
        <PythonStatus state={python.state} start={python.start} />
        {stopped && <p className="bn-python" role="alert">The test stopped before it finished. Check that each loop can end, then retry.</p>}
      </div>
      <div className="bn-result">
        {!run && <>
          <div className="bn-stage">
            {tide ? <div className="tc-trace">
              <Pack deck={deck} lit={picked} twins={twins} pick={running ? undefined : pick} label={i => `Put a matching card at ${i}`} />
              <Sheet n={N} compared={[]} held={picked.length === 1 ? picked[0] : null} now={twins} title="Pairs checked" />
            </div> : <Cards deck={deck} lit={picked} twins={twins} onPick={running ? undefined : pick} label={(i) => `Put a matching card at ${i}`} />}
            <Says>{twins ? `Only positions ${twins[0]} and ${twins[1]} match. Run the search to see if it checks that pair.` : picked.length ? `You chose position ${picked[0]}. Choose a second position to make the match.` : "Pick two positions for a match. You can also run the search with no match to test what it returns."}</Says>
          </div>
          <div className="bn-controls"><button type="button" className="bk-btn is-small is-main" disabled={busy || picked.length === 1} onClick={go}>Run it</button></div>
        </>}
        {run && <Replay key={run.id} deck={run.deck} moves={run.reply.moves} verdict={run.verdict} showPairs={!missed}>
          {!missed && <p>{error ? "Fix the error under Write the loops before comparing search results."
            : rival && twins ? beaten ? rival.skips : `${rival.checks} This pair worked. Deal again and try two positions outside that pattern.`
            : beaten ? "Review what your function returns when it finds a match and when it reaches the end."
            : twins ? "One success only tests this placement. Test all the other pairs to check the loop bounds."
            : "The search correctly reported no match. Deal again to test a row with a matching pair."}</p>}
          {!error && !missed && <p>Testing every row checks all 28 possible pairs and the case with no match.</p>}
          {missed && <section className="bn-comparison">
            <h3>Testing all 28 placements</h3>
            <p role="status">{missed.length === 0 ? "All 28 placements worked." : `${28 - missed.length} placements worked. ${rival?.skips ?? "Check the first missed pair against your loop bounds."} For example, the search failed at positions ${missed[0].join(" and ")}.`} {noMatchOK ? "The no-match row returned the expected result." : "The row with no matching cards failed too."}</p>
            {tide ? <Sheet n={N} compared={everyRow.filter((p): p is Pair => !!p)} missed={missed} /> : <figure className="bn-figure">
              <PairGrid n={N} program={everyRow.filter((p): p is Pair => !!p)} missed={missed} label={`One square for each place the twins can lie. The program misses ${missed.length} of ${pairsOf(N)}.`} />
              <figcaption>Each square is one pair of positions. <i data-kind="program" /> found <i data-kind="missed" /> missed: {missed.length} of {pairsOf(N)} places for the twins</figcaption>
            </figure>}
          </section>}
          <div className="bn-controls">
            <button type="button" className="bk-btn is-small" disabled={busy} onClick={() => { clear(); setPicked([]); }}>Deal again</button>
            {missed && <button type="button" className="bk-link" onClick={() => setMissed(null)}>Review the original row</button>}
            {!error && !missed && <button type="button" className="bk-btn is-small" disabled={busy} onClick={all}>{running ? "Checking placements…" : "Try every row"}</button>}
          </div>
        </Replay>}
      </div>
    </div>
  </>;
}
