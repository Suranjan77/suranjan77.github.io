"use client";

import { useRef, useState, type ReactNode } from "react";
import { PythonStatus } from "./CodeDesk";
import Editor from "./Editor";
import { Hints, type Hint } from "./parts";
import { gapLine } from "./programs";
import { PATIENCE } from "./python";
import { judgeThreads, type ThreadReply, type ThreadRequest, type ThreadVerdict } from "./threads";
import { ThreadReplay } from "./ThreadParts";
import { usePython } from "./usePython";

type Job = Omit<ThreadRequest, "desk" | "code" | "order" | "explore" | "keep">;

/** One program, many threads: what one worker does is written once, and all of them do it at the same time. */
export default function ThreadDesk({ title, job, of, hints, code, onCode, start, wrong, tryNext, after, below }: {
  title: string; job: ReactNode; of: Job; hints: Hint[]; code: string; onCode: (code: string) => void; start: string;
  wrong: (shared: ThreadReply["shared"]) => string;
  tryNext: string;
  /** Shown under a right answer. */
  after: (reply: ThreadReply, run: (jobs: Job[]) => Promise<ThreadReply[] | null>) => ReactNode;
  below?: ReactNode;
}) {
  const python = usePython();
  const [run, setRun] = useState<{ id: number; reply: ThreadReply; verdict: ThreadVerdict } | null>(null);
  const [stopped, setStopped] = useState(false);
  const [gap, setGap] = useState(0);
  const [line, setLine] = useState(0);
  const result = useRef<HTMLDivElement>(null);
  const busy = python.state === "running" || python.state === "loading";

  async function go() {
    if (busy) return;
    const hole = gapLine(code);
    setGap(hole);
    if (hole) return;
    setRun(null); setStopped(false); setLine(0);
    const replies = await python.run({ desk: "threads" as const, ...of, code, order: null, explore: true, keep: 400 }).catch(() => null);
    if (!replies) { setStopped(true); return; }
    setRun({ id: Date.now(), reply: replies[0], verdict: judgeThreads(replies[0], wrong) });
    requestAnimationFrame(() => {
      const box = result.current?.getBoundingClientRect();
      if (box && box.top > innerHeight * 0.75) result.current!.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    });
  }
  function edit(next: string) { onCode(next); setGap(0); setRun(null); setStopped(false); setLine(0); }
  const measure = (jobs: Job[]) => python.run(...jobs.map((j) => ({ desk: "threads" as const, ...j, code, order: null, explore: false, keep: 0 })));

  return <>
    <header className="bn-job"><h2>{title}</h2><p>{job}</p></header>
    <div className="bn-columns is-code">
      <div>
        <Editor code={code} onChange={edit} line={gap || (run?.verdict.kind === "error" ? run.reply.error!.line : line)} trouble={gap > 0 || (!!run && run.verdict.kind !== "works")} onRun={go} />
        <div className="bn-controls">
          <button type="button" className="bk-btn is-small is-main" disabled={busy} onClick={go}>{python.state === "running" ? "Testing orders…" : "Run it"}</button>
          {python.state === "running" && <button type="button" className="bk-btn is-small" onClick={python.stop}>Stop</button>}
          {code !== start && <button type="button" className="bk-link bn-reset" onClick={() => { if (confirm("Throw away this program and start again?")) edit(start); }}>Start again</button>}
        </div>
        {gap > 0 && <p className="bn-python" role="alert">Replace <code>____</code> on line {gap} before running. {start.includes("____") ? <>Add one person to <code>count[0]</code> during each turn. Two workers count twice each, so check for a total of four in every order.</> : "Finish the edit before testing the workers in different orders."}</p>}
        <PythonStatus state={python.state} start={python.start} />
        {stopped && python.state !== "failed" && <p className="bn-python" role="alert">The run stopped. If it reached the {PATIENCE / 1000}-second limit, check whether every loop can end, then run it again.</p>}
        {run?.reply.said && <div className="bn-said"><h3>It printed</h3><pre>{run.reply.said}</pre></div>}
        <Hints hints={hints} onUse={edit} />
      </div>
      <div ref={result} className="bn-result">
        {!run && <p className="bn-empty">Run the code to test different orders of the workers’ steps. The replay will show an order that fails if the tests find one.</p>}
        {run && <ThreadReplay key={run.id} start={of.shared} reply={run.reply} verdict={run.verdict} threads={of.threads} onLine={setLine}>
          {run.verdict.kind === "works" ? after(run.reply, measure) : run.verdict.kind === "missed" && <p>{tryNext}</p>}
        </ThreadReplay>}
      </div>
    </div>
    {below}
  </>;
}
