"use client";

import { useEffect, useState } from "react";
import { PythonStatus } from "./CodeDesk";
import { SEAT_JOB, SEATS } from "./thread-programs";
import { memoryAt, type ThreadReply } from "./threads";
import { Says } from "./parts";
import { Boards, Desks, Orders } from "./ThreadParts";
import type { ThreadChange, ThreadWork } from "./ThreadSession";
import { usePython } from "./usePython";

const step = (kind: string, name: string | null, place: number | null) => kind === "read" ? `reads ${name}[${place}]` : kind === "write" ? `writes ${name}[${place}]` : `adds to ${name}[${place}]`;
const plans: Record<string, string> = {
  plain: "Each seller checks the counter first, then uses a separate read and write to subtract one. Try letting both check before either subtracts.",
  half: "Each seller still checks first, but subtracts in one step. Try letting both check before either subtracts again.",
  whole: "Each seller subtracts first and checks the value that their own atomic update found. Try both sellers’ first steps and compare what they found.",
};

/** One seat is left. The student runs the program move by move, and tries to sell it twice. */
export default function LastSeat({ work, change }: { work: ThreadWork; change: ThreadChange }) {
  const python = usePython();
  const { run } = python;
  const [who, setWho] = useState(SEATS[0].id);
  const [order, setOrder] = useState<number[]>([]);
  const [now, setNow] = useState<ThreadReply | null>(null);
  const [every, setEvery] = useState<ThreadReply["orders"]>(null);
  const program = SEATS.find((p) => p.id === who)!;
  const busy = python.state === "running" || python.state === "loading";

  useEffect(() => {
    let live = true;
    void run({ desk: "threads" as const, ...SEAT_JOB, code: program.code, order, explore: false, keep: 100 }).then((r) => {
      if (!live || !r) return;
      setNow(r[0]);
      if (r[0].finished && !r[0].ok) change((w) => (w.sold.includes(program.id) ? {} : { sold: [...w.sold, program.id] }));
    }).catch(() => { /* PythonStatus offers a retry. */ });
    return () => { live = false; };
  }, [program, order, run, change]);

  function restart(id = who) { setWho(id); setOrder([]); setEvery(null); setNow(null); }
  async function all() {
    const r = await run({ desk: "threads" as const, ...SEAT_JOB, code: program.code, order: null, explore: true, keep: 0 }).catch(() => null);
    if (r) setEvery(r[0].orders);
  }
  const moves = now?.moves ?? [], last = moves.at(-1);
  const seller = last && `Seller ${last.thread}`;
  const over = !!now?.finished;
  const twice = over && !now.ok;
  const says = !now ? (python.state === "failed" ? "The program could not start." : "Getting the two sellers ready.")
    : !last ? "One seat is left. Press the first step of either seller, then choose who goes next."
      : last.kind === "read" ? (last.line === 2 ? `${seller} read ${last.value}. ${Number(last.value) > 0 ? "There is a seat, so this seller goes on to sell it." : "There is no seat, so this seller stops."}` : `${seller} read ${last.value} again, to work out what to write back.`)
        : last.name === "sold" ? `${seller} records a sale. The sold slots show how many tickets are out.`
          : last.kind === "atomic" ? `${seller} took one away in a single step: ${Number(last.value) + 1} became ${last.value}.${who === "whole" ? Number(last.value) >= 0 ? " The old value was above zero, so this seller may sell." : " The old value was zero, so this seller stops." : " The earlier check still decides about the sale."}`
            : `${seller} writes ${last.value}, and can now record the sale.`;

  return <>
    <header className="bn-job">
      <h2>Can you sell the last seat twice?</h2>
      <p>One seat is left, and two sellers run the same program. You decide whose step comes next. Try to make both of them sell it.</p>
    </header>
    <div className="bn-columns is-code">
      <div>
        <div className="bn-sizes" role="group" aria-label="Which program">
          {SEATS.map((p) => <button key={p.id} type="button" disabled={busy} aria-pressed={who === p.id} onClick={() => restart(p.id)}>{p.name}{work.sold.includes(p.id) && <span aria-label=", beaten"> ✓</span>}</button>)}
        </div>
        <pre className="bn-code">{program.code.trimEnd().split("\n").map((l, i) => <span key={i} data-other={now?.next.some((n) => n?.line === i + 1) || undefined}>{l}{"\n"}</span>)}</pre>
        <p className="bn-note">{plans[who]} The marked lines show each seller’s next step.</p>
        <PythonStatus state={python.state} start={() => restart()} />
      </div>
      <div className="bn-result">
        <div className="bn-stage is-threads">
          <Boards yard={{workers:2,moves,seller:true}} memory={memoryAt(SEAT_JOB.shared, moves, moves.length)} lit={last && !over ? `${last.name}-${last.place}` : null} />
          <Says>{says}</Says>
          <Desks count={2} name="Seller" active={last?.thread ?? null}>{(t) => {
            const next = now?.next[t];
            return <button type="button" className="bk-btn is-small is-main" disabled={busy || !next || !now} onClick={() => setOrder((o) => [...o, t])}>{next ? step(next.kind, next.name, next.place) : now ? "finished" : "Getting ready"}</button>;
          }}</Desks>
        </div>
        <div className="bn-controls">
          <button type="button" className="bk-btn is-small" disabled={busy || !order.length || over} onClick={() => setOrder((o) => o.slice(0, -1))}>Undo</button>
          <button type="button" className="bk-btn is-small" disabled={busy || !order.length} onClick={() => restart()}>Start again</button>
          {(over || work.sold.includes(who)) && !every && <button type="button" className="bk-btn is-small" disabled={busy} onClick={all}>Try every order</button>}
        </div>
        {over && <div className="bn-verdict" data-kind={twice ? "missed" : "works"} role="status">
          <h3>{twice ? "Sold twice" : "Sold once"}</h3>
          <p>{twice ? "Both sold slots show 1. Both sellers passed their check before the counter changed, so both went ahead." : "The sold slots add up to 1 in this run. Try every order to see whether the program can ever sell twice."}</p>
        </div>}
        {every && <Orders {...every} />}
        {every && <p className="bn-note" role="status">{every.results.every(Boolean) ? "Each seller sees the value from their own atomic decrease. The first gets 1 and sells, the next gets 0 and does not sell. A negative counter counts extra attempts here. The sold slots show that only one sale went through." : who === "half" ? "The subtraction is atomic, but both sellers can pass the earlier check. Try Program C to make the sale depend on the atomic step." : "Both sellers can read 1 before either changes the seat counter. Try Program B to see whether an atomic subtraction alone fixes it."}</p>}
      </div>
    </div>
  </>;
}
