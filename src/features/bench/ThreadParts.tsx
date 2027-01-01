"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useTidefall } from "@/viz/kit/Tide";
import { Yard, type YardProps } from "./tide-threads-yard";
import { Says } from "./parts";
import { memoryAt, visits, type Memory, type ThreadMove, type ThreadReply, type ThreadVerdict } from "./threads";

const quiet = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const wait = (step: number) => (step < 4 ? 1250 : step < 12 ? 850 : step < 30 ? 480 : 160);

/** The memory that everybody can see. */
export function Boards({ memory, lit, away, yard }: { memory: YardProps["memory"]; lit?: string | null; away?: boolean; yard?: Omit<YardProps,"memory"> }) {
  if (useTidefall() && yard && Object.values(memory).flat().every(p=>typeof p.value==="number" && Number.isInteger(p.value) && Math.abs(p.value)<1000) &&
      yard.moves.every(m=>m.value===null || String(m.value).length<5)) return <Yard memory={memory} {...yard}/>;
  return (
    <div className="bn-boards" data-many={Object.values(memory).flat().length > 4 || undefined} data-away={away || undefined}>
      {Object.entries(memory).map(([name, places]) => <ol key={name} start={0} aria-label={`The shared memory ${name}`}>
        {places.map((p, i) => <li key={i} className="bn-board" data-spot={`${name}-${i}`} data-lit={lit === `${name}-${i}` || undefined} data-old={!p.written || undefined}>
          <strong>{p.value}</strong><span>{name}[{i}]{!p.written && <span className="sr-only">, old value</span>}</span>
        </li>)}
      </ol>)}
    </div>
  );
}

/** One square for each order that was tried. */
export function Orders({ results, complete }: { results: readonly boolean[]; complete: boolean }) {
  const tide = useTidefall();
  const bad = results.filter((r) => !r).length;
  const across = results.length <= 24 ? 12 : 30;
  return (
    <figure className="bn-orders">
      <svg viewBox={`0 0 ${across * 10} ${Math.ceil(results.length / across) * 10}`} role="img" aria-label={`${results.length} orders tried, ${bad} of them give a wrong answer.`}>
        {results.map((ok, i) => <g key={i}><rect x={(i % across) * 10 + 0.7} y={Math.floor(i / across) * 10 + 0.7} width={8.6} height={8.6} data-kind={ok ? "program" : "missed"} />{tide && !ok && <path transform={`translate(${(i%across)*10} ${Math.floor(i/across)*10})`} stroke="#fff8df" strokeWidth={1.5} d="M3 3L7 7M7 3L3 7"/>}</g>)}
      </svg>
      <figcaption>One square for each order{complete ? "" : ", drawn by chance"}. <i data-kind="program" /> right: {results.length - bad} <i data-kind="missed" /> wrong: {bad}</figcaption>
    </figure>
  );
}

/** The workers, side by side: who has just moved, and what each one knows. */
export function Desks({ count, name = "Worker", active, children }: { count: number; name?: string; active?: number | null; children: (worker: number) => ReactNode }) {
  return <ol className="bn-desks" start={0}>{Array.from({ length: count }, (_, t) => <li key={t} className="bn-desk" data-on={t === active || undefined}><b>{name} {t}</b>{children(t)}</li>)}</ol>;
}

/** What several workers did when they ran the program, in one order of steps. */
export function ThreadReplay({ start, reply, verdict, threads, onLine, children }: {
  start: Memory; reply: ThreadReply; verdict: ThreadVerdict; threads: number; onLine?: (line: number) => void; children?: ReactNode;
}) {
  const { moves } = reply;
  const end = Math.min(verdict.at, moves.length);
  const [at, setAt] = useState(() => (quiet() ? end : 0));
  const [playing, setPlaying] = useState(() => !quiet());
  const [asking, setAsking] = useState(false);
  const [answer, setAnswer] = useState<{ at: number; right: boolean } | null>(null);
  const over = at >= end;
  const now = at > 0 ? moves[at - 1] : null;
  const next = moves[at];
  // A write is worth guessing: that is where a count is lost.
  const canAsk = !over && next?.kind === "write" && typeof next.value === "number";

  useEffect(() => {
    if (!playing || over || asking) return;
    const timer = setTimeout(() => setAt((a) => Math.min(end, a + 1)), answer?.at === at ? 2100 : at === 0 ? 450 : wait(at));
    return () => clearTimeout(timer);
  }, [at, playing, over, end, asking, answer]);
  useEffect(() => { onLine?.(over && verdict.kind === "works" ? 0 : now?.line ?? 0); }, [at, over]);

  const memory = memoryAt(start, moves, at);
  const speaker = asking && next ? next.thread : now?.thread ?? 0;
  const place = now && now.name !== null ? `${now.name}-${now.place}` : null;
  const waiting = new Set<number>();
  for (const m of moves.slice(0, at)) {
    if (m.kind === "barrier") waiting.add(m.thread);
    if (waiting.size === threads) waiting.clear();
  }
  const stopped = over && verdict.kind === "broken";
  const guesses = canAsk || asking ? choices(next as ThreadMove & { value: number }) : [];
  const slot = now?.name != null && now.place !== null ? `${now.name}[${now.place}]` : null;
  const previous = now?.name != null && now.place !== null && (now.kind === "write" || now.kind === "atomic")
    ? memoryAt(start, moves, at - 1)[now.name][now.place].value : null;
  const description = !now ? "The boards show shared memory before the first step."
    : now.kind === "read" ? `Worker ${now.thread} reads ${now.value} from ${slot}.${now.unwritten ? " That value is left over from before this run." : " The board stays the same."}`
      : now.kind === "write" ? `Worker ${now.thread} writes ${now.value} to ${slot}. ${previous === now.value ? "The slot already held that value." : `The previous value was ${previous}.`}`
        : now.kind === "atomic" ? `Worker ${now.thread} changes ${slot} from ${previous} to ${now.value} in one step. No worker can step in during that update.`
          : waiting.size ? `Worker ${now.thread} reaches the barrier. ${waiting.size} of ${threads} workers are waiting here.` : `All ${threads} workers reached the barrier. They can go on.`;

  return (
    <div className="bn-replay">
      <div className="bn-stage is-threads">
        <Boards memory={memory} yard={{workers:threads,moves:moves.slice(0,at),waiting}} lit={over && !stopped ? null : place} />
        <Says live={!playing || over || asking || !!answer}>
          {asking && next ? <><b>What will {next.name}[{next.place}] say after the next step?</b> Follow the highlighted worker’s last read and the next line of code.</>
            : <><b>{answer?.at === at ? (answer.right ? "Yes. " : "Here’s what happened. ") : at > 0 ? `Step ${at}. ` : ""}</b>{description}</>}
        </Says>
        <Desks count={threads} active={over ? null : speaker}>{(t) => {
          const mine = moves.slice(0, at).filter((m) => m.thread === t).at(-1);
          return <>
            <span className="bn-did">{waiting.has(t) ? "waits" : !mine ? "ready" : mine.kind === "barrier" ? "goes on" : `${{ read: "read", write: "wrote", atomic: "changed to" }[mine.kind]} ${mine.value}`}</span>
            <span className="bn-vars">{mine?.names.map(([n, v]) => <code key={n}>{n} = {v}</code>)}</span>
          </>;
        }}</Desks>
      </div>
      <div className="bn-controls">
        {asking ? <>{guesses.map((g) => <button key={g} type="button" className="bk-btn is-small" aria-label={`It will say ${g}`} onClick={() => {
          setAsking(false); setPlaying(false); setAnswer({ at: at + 1, right: g === next!.value }); setAt(at + 1);
        }}>{g}</button>)} <button type="button" className="bk-link" onClick={() => { setAsking(false); setPlaying(false); setAt(at + 1); }}>Show the step</button></> : <>
          <button type="button" className="bk-btn is-small" onClick={() => (over ? (setAt(0), setAnswer(null), setPlaying(!quiet())) : setPlaying((p) => !p))}>{over ? "Again" : playing ? "Pause" : "Go on"}</button>
          <button type="button" className="bk-btn is-small" disabled={over} onClick={() => { setPlaying(false); setAt((a) => Math.min(end, a + 1)); }}>One step</button>
          <button type="button" className="bk-btn is-small" disabled={over} onClick={() => setAt(end)}>To the end</button>
          {canAsk && <button type="button" className="bk-link" onClick={() => { setAsking(true); setAnswer(null); }}>Let me guess</button>}
        </>}
        <span className="bn-count">Shared memory visits <b>{visits(moves.slice(0, at))}</b></span>
      </div>
      {!over && !asking && <p className="bn-note">{answer?.at === at && !playing ? "Choose Go on to resume, or One step to inspect the next change." : "Use One step to match the highlighted line with its effect on shared memory."}</p>}
      {over && <div className="bn-verdict" data-kind={verdict.kind} role="status">
        <h3>{verdict.title}</h3>
        {verdict.text.map((t) => <p key={t}>{t}</p>)}
        {reply.orders && reply.orders.results.length > 1 && <Orders {...reply.orders} />}
        {children}
      </div>}
    </div>
  );
}

/** The right number and its neighbours, always in the same order. */
function choices({ value }: { value: number }) { return [value - 1, value, value + 1]; }
