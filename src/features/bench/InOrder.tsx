"use client";

import { useState } from "react";
import { PythonStatus } from "./CodeDesk";
import { ORDER_JOB, ORDER_LINES, orderCode } from "./thread-programs";
import { judgeThreads, type ThreadReply, type ThreadVerdict } from "./threads";
import { ThreadReplay } from "./ThreadParts";
import type { ThreadChange, ThreadWork } from "./ThreadSession";
import { usePython } from "./usePython";

const phase = ["Count the new votes together", "Wait for all workers", "Send the subtotals to count", "Clear the old vote counts", "Wait for all workers"];

/** The right lines in the wrong order. The student sorts them, and the order really runs. */
export default function InOrder({ work, change }: { work: ThreadWork; change: ThreadChange }) {
  const python = usePython();
  const [run, setRun] = useState<{ id: number; reply: ThreadReply; verdict: ThreadVerdict } | null>(null);
  const [line, setLine] = useState(0);
  const [moved, setMoved] = useState("");
  const [stopped, setStopped] = useState(false);
  const { lines } = work;
  const busy = python.state === "running" || python.state === "loading";
  const code = orderCode(lines);

  function move(at: number, by: number) {
    const next = [...lines];
    [next[at], next[at + by]] = [next[at + by], next[at]];
    change({ lines: next });
    setRun(null); setLine(0); setStopped(false);
    const position = at + by;
    setMoved(`${phase[next[position]]} is now step ${position + 1} of ${next.length}.`);
    const direction = position === 0 ? "down" : position === next.length - 1 ? "up" : by < 0 ? "up" : "down";
    requestAnimationFrame(() => document.getElementById(`line-${next[position]}-${direction}`)?.focus());
  }
  async function go() {
    setRun(null); setMoved(""); setLine(0); setStopped(false);
    const r = await python.run({ desk: "threads" as const, ...ORDER_JOB, code, order: null, explore: true, keep: 400 }).catch(() => null);
    if (r) setRun({ id: Date.now(), reply: r[0], verdict: judgeThreads(r[0], (s) => `There are 8 votes. The counters say ${s.count.join(", ")}.`) });
    else setStopped(true);
  }
  // The first line of each block in the finished program, to light the block that is running.
  const from = lines.map((_, i) => 2 + lines.slice(0, i).reduce((sum, l) => sum + ORDER_LINES[l].split("\n").length, 0));

  return <>
    <header className="bn-job">
      <h2>Clearing, counting and combining votes</h2>
      <p>Four workers share a table called <code>mine</code>. It still holds [6, 2, 9] from an old vote. The eight new votes should give [4, 2, 2] in <code>count</code>. Each <code>barrier()</code> makes all four wait for one another. Use the arrows to reorder the steps.</p>
    </header>
    <div className="bn-columns is-code">
      <div>
        <pre className="bn-code">def work(me, count, mine, votes):</pre>
        <ol className="bn-lines">
          {lines.map((l, i) => {
            const size = ORDER_LINES[l].split("\n").length, lit = line >= from[i] && line < from[i] + size;
            return <li key={l} data-lit={lit || undefined}>
              <pre>{ORDER_LINES[l]}</pre>
              <button id={`line-${l}-up`} type="button" disabled={busy || i === 0} onClick={() => move(i, -1)} aria-label={`Move up: ${ORDER_LINES[l]}`}>↑</button>
              <button id={`line-${l}-down`} type="button" disabled={busy || i === lines.length - 1} onClick={() => move(i, 1)} aria-label={`Move down: ${ORDER_LINES[l]}`}>↓</button>
            </li>;
          })}
        </ol>
        <p className="bn-note" role="status">{moved || "Think about what must happen before a worker counts, then what must happen before a worker combines the totals."}</p>
        <div className="bn-controls"><button type="button" className="bk-btn is-small is-main" disabled={busy} onClick={go}>{python.state === "running" ? "Testing orders…" : "Run it"}</button></div>
        <PythonStatus state={python.state} start={python.start} />
        {stopped && python.state !== "failed" && <p role="alert">The run stopped before checking the totals. Run this order again.</p>}
      </div>
      <div className="bn-result">
        {!run ? <p className="bn-empty">Run the current order of lines to see what happens when the four workers take their steps in different orders.</p>
          : <ThreadReplay key={run.id} start={ORDER_JOB.shared} reply={run.reply} verdict={run.verdict} threads={ORDER_JOB.threads} onLine={setLine}>
            {run.verdict.kind === "works" ? <p>The final counters read {run.reply.shared.count.join(", ")}. The first wait protects the new votes from a late reset. The second makes sure all votes are counted before the subtotals go into <code>count</code>.</p>
              : run.verdict.kind === "missed" && <p>Check when workers touch <code>mine</code>. Counting before every slot is cleared can erase votes. Combining before everyone finishes can leave votes out.</p>}
          </ThreadReplay>}
      </div>
    </div>
  </>;
}
