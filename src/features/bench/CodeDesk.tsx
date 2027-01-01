"use client";

import { useRef, useState } from "react";
import { useTidefall } from "@/viz/kit/Tide";
import { GrowthMeasures } from "./tide-counting-measures";
import { Pack, Sheet } from "./tide-counting-sheet";
import Editor from "./Editor";
import { comparisons, deal, firstDifference, firstOtherTray, growth, judge, steps, type Deck, type Pair, type Put, type Reply, type Verdict } from "./model";
import { Hints, number, Replay, type Hint } from "./parts";
import { gapLine } from "./programs";
import { PATIENCE } from "./python";
import { usePython, type PythonState } from "./usePython";

export const BIGGER = [100, 200, 400, 800];
/** Rows with no twins: every program has to do all of its work. */
export const bigger = (n: number) => deal(n, null, n, 1000, 999_999).numbers;

export function PythonStatus({ state, start }: { state: PythonState; start: () => void }) {
  if (state === "loading") return <p className="bn-python" role="status">Fetching Python, about 6 MB. This happens once.</p>;
  if (state === "failed") return <p className="bn-python" role="alert">Python did not arrive. <button type="button" className="bk-link" onClick={start}>Try again</button></p>;
  return null;
}

export function Growth({ rows }: { rows: { n: number; steps: number }[] }) {
  const tide = useTidefall();
  if (tide) return <GrowthMeasures rows={rows} />;
  const ratio = rows.length > 1 ? rows[rows.length - 1].steps / Math.max(1, rows[rows.length - 2].steps) : 0;
  return <table className="bn-growth">
    <thead><tr><th scope="col">Cards</th><th scope="col">Steps</th><th scope="col">Ratio</th></tr></thead>
    <tbody>{rows.map((r, i) => <tr key={r.n}><th scope="row">{number(r.n)}</th><td>{number(r.steps)}</td><td>{i > 0 && `× ${(r.steps / Math.max(1, rows[i - 1].steps)).toFixed(1)}`}</td></tr>)}</tbody>
    {ratio > 0 && <tfoot><tr><td colSpan={3}>{growth(ratio).text}</td></tr></tfoot>}
  </table>;
}

/** The student's program: write it, watch what it does, compare it with the hand, then give it more cards. */
export default function CodeDesk({ kind, title, job, hints, deck, code, onCode, start, hand, handPuts, onDoubled, afterDoubling }: {
  kind: "pairs" | "trays"; title: string; job: string; hints: Hint[]; deck: Deck;
  code: string; onCode: (code: string) => void; start: string;
  hand?: readonly Pair[]; handPuts?: readonly Put[];
  onDoubled: (rows: { n: number; steps: number }[]) => void; afterDoubling: React.ReactNode;
}) {
  const python = usePython();
  const [run, setRun] = useState<{ id: number; reply: Reply; verdict: Verdict } | null>(null);
  const [stopped, setStopped] = useState(false);
  const [gap, setGap] = useState(0);
  const [line, setLine] = useState(0);
  const [rows, setRows] = useState<{ n: number; steps: number }[] | null>(null);
  const [largerError, setLargerError] = useState("");
  const result = useRef<HTMLDivElement>(null);
  const closed = kind === "pairs";
  const busy = python.state === "running" || python.state === "loading";

  async function go() {
    if (busy) return;
    const hole = gapLine(code);
    setGap(hole);
    if (hole) return;
    setRun(null); setRows(null); setStopped(false); setLine(0);
    const replies = await python.run({ desk: "cards" as const, code, numbers: deck.numbers, closed, keep: 4000 });
    if (!replies) { setStopped(true); return; }
    const verdict = judge(deck, replies[0]);
    setRun({ id: Date.now(), reply: replies[0], verdict });
    requestAnimationFrame(() => {
      const box = result.current?.getBoundingClientRect();
      if (box && box.top > innerHeight * 0.75) result.current!.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    });
  }
  async function double() {
    const replies = await python.run(...BIGGER.map((n) => ({ desk: "cards" as const, code, numbers: bigger(n), closed, keep: 0 }))).catch(() => null);
    if (!replies) { setLargerError("The larger test stopped without a result. Check that both loops finish, then retry."); return; }
    const failed = replies.findIndex(r => r.error || r.answer?.kind !== "none");
    if (failed >= 0) {
      const reply = replies[failed];
      setLargerError(`At ${BIGGER[failed]} cards, ${reply.error ? reply.error.text : "the program reported a match where there was none"}. Check what happens when the loop ends without finding a pair, then run again.`);
      return;
    }
    setLargerError("");
    const found = replies.map((r, i) => ({ n: BIGGER[i], steps: steps(r.counts) }));
    setRows(found);
    onDoubled(found);
  }
  function edit(next: string) { onCode(next); setLargerError(""); setGap(0); setRun(null); setRows(null); setStopped(false); setLine(0); }

  const program = run ? comparisons(run.reply.moves) : [];
  const other = run && hand?.length ? firstDifference(hand, program) : null;
  const tray = run && handPuts?.length ? firstOtherTray(handPuts, run.reply.moves) : null;
  const trouble = !!run && run.verdict.kind !== "works";
  const tide = useTidefall();

  return <>
    <header className="bn-job"><h2>{title}</h2><p>{job}</p></header>
    <div className="bn-columns is-code">
      <div>
        <Editor code={code} onChange={edit} line={gap || (run?.verdict.kind === "error" ? run.reply.error!.line : line)} trouble={trouble || gap > 0} onRun={go} />
        <div className="bn-controls">
          <button type="button" className="bk-btn is-small is-main" disabled={busy} onClick={go}>Run it</button>
          {python.state === "running" && <button type="button" className="bk-btn is-small" onClick={python.stop}>Stop</button>}
          {code !== start && <button type="button" className="bk-link bn-reset" onClick={() => { if (confirm("Throw away this program and start again?")) edit(start); }}>Start again</button>}
        </div>
        {gap > 0 && <p className="bn-python" role="alert">Line {gap} still has a gap. Replace ____ with {closed
          ? code.split("\n")[gap - 1].includes("range") ? "the stopping position for j. It must skip the current card." : "the earlier card to compare with cards[i]."
          : code.split("\n")[gap - 1].includes("trays[") ? "the last digit of the current number. The % operator gives a remainder." : "the current card to compare with the one stored in the tray."}</p>}
        <PythonStatus state={python.state} start={python.start} />
        {stopped && <p className="bn-python" role="alert">Stopped. A program that runs for {PATIENCE / 1000} seconds is probably in a loop that never ends.</p>}
        {run?.reply.said && <div className="bn-said"><h3>It printed</h3><pre>{run.reply.said}</pre></div>}
        <Hints hints={hints} onUse={edit} />
      </div>
      <div ref={result} className="bn-result">
        {tide && !run && <div className="tc-trace">
          <Pack deck={deck} lit={[]} open={!closed} />
          <Sheet n={deck.numbers.length} compared={[]} title="Pairs in code" />
        </div>}
        {!run && <p className="bn-empty">Eight cards are ready. Run the program to see which cards it compares and whether it finds the matching pair.</p>}
        {run && <Replay key={run.id} deck={deck} moves={run.reply.moves} verdict={run.verdict} hand={hand} trays={closed ? 0 : run.reply.counts.trays} onLine={setLine}>
          {run.verdict.kind === "missed" && <p>{closed ? "Check where each loop starts and stops. Does it include both positions in the missing pair?" : "Check the tray number and the comparison inside the loop. Equal cards must reach the same tray."}</p>}
          {tray && <p>You put card {tray.card}, number {deck.numbers[tray.card]}, in tray {tray.hand}. Your code chose tray {tray.program}.</p>}
          {run.verdict.kind === "works" && hand && hand.length > 0 && <p>
            By hand you made {hand.length} comparisons. {other ? `At step ${other.step} you tried cards ${other.hand.join(" and ")}, and the program tried ${other.program.join(" and ")}. The program can find the pair in a different order.` : "You went the same way."}
          </p>}
          {run.verdict.kind === "works" && <div className="bn-more">
            <p>Try larger rows with no matches so an early return can’t shorten the search. {closed ? "For the pair loop, one comparison is one step." : "Opening a tray, comparing two cards and storing a card each cost one step."}</p>
            {largerError && <p role="alert">{largerError}</p>}
            {!rows && <button type="button" className="bk-btn is-small" disabled={busy} onClick={double}>{busy ? "Counting steps…" : "Give it more cards"}</button>}
            {rows && <><p>Each ratio divides this row’s steps by the previous row’s steps.</p><Growth rows={rows} />{afterDoubling}</>}
          </div>}
        </Replay>}
      </div>
    </div>
  </>;
}
