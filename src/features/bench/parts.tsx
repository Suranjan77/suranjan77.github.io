"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTidefall } from "@/viz/kit/Tide";
import { Trace } from "./tide-counting-sheet";
import { key, traysState, type Deck, type Move, type Pair, type Put, type Verdict } from "./model";

export const number = (n: number) => n.toLocaleString("en-GB");

/** What just happened, in one or two sentences, under the picture. */
export function Says({ children, names, live = true }: { children: ReactNode; names?: readonly [string, string][]; live?: boolean }) {
  return <div className="ls-says bn-says" aria-live={live ? "polite" : "off"}>
    <p>{children}</p>
    {names && names.length > 0 && <p className="bn-vars">{names.map(([name, value]) => <code key={name}>{name} = {value}</code>)}</p>}
  </div>;
}

/** How big the job is. */
export function Sizes({ n, sizes, onChange, unit = "cards" }: { n: number; sizes: readonly number[]; onChange: (n: number) => void; unit?: string }) {
  return <div className="bn-sizes" role="group" aria-label={`How many ${unit}`}>
    {sizes.map((s) => <button key={s} type="button" aria-pressed={s === n} onClick={() => onChange(s)}>{s} {unit}</button>)}
  </div>;
}

/** A row of cards. Closed cards all have the same back: only the light box knows. */
export function Cards({ deck, open = false, lit = [], twins, away, onPick, label }: {
  deck: Deck; open?: boolean; lit?: readonly number[]; twins?: Pair | null; away?: ReadonlySet<number>;
  onPick?: (card: number) => void; label?: (card: number) => string;
}) {
  return (
    <ol className="bn-cards" data-many={deck.numbers.length > 16 || undefined} start={0}>
      {deck.numbers.map((value, i) => {
        const twin = !!twins?.includes(i);
        const face = <>
          <span className="bn-face" data-open={open || twin || undefined}>{open || twin ? value : ""}</span>
          <span className="bn-place">{i}</span>
        </>;
        const state = { "data-spot": `card-${i}`, "data-lit": lit.includes(i) || undefined, "data-twin": twin || undefined, "data-away": away?.has(i) || undefined };
        return <li key={i}>
          {onPick
            ? <button type="button" className="bn-card" {...state} disabled={away?.has(i)} aria-label={label?.(i) ?? `Card ${i}`} aria-pressed={lit.includes(i)} onClick={() => onPick(i)}>{face}</button>
            : <span className="bn-card" {...state}>{face}</span>}
        </li>;
      })}
    </ol>
  );
}

/** Every pair of cards is one square. What is tried is inked in, so the work can be seen as an area. */
export function PairGrid({ n, hand = [], program = [], missed = [], now, twins, label }: {
  n: number; hand?: readonly Pair[]; program?: readonly Pair[]; missed?: readonly Pair[]; now?: Pair | null; twins?: Pair | null; label: string;
}) {
  const own = new Set(hand.map((p) => key(...p))), his = new Set(program.map((p) => key(...p))), gone = new Set(missed.map((p) => key(...p)));
  const cells = [];
  for (let b = 1; b < n; b++) for (let a = 0; a < b; a++) {
    const k = key(a, b);
    const kind = gone.has(k) ? "missed" : own.has(k) && his.has(k) ? "both" : his.has(k) ? "program" : own.has(k) ? "hand" : "none";
    cells.push(<rect key={k} x={a * 10 + 0.7} y={(b - 1) * 10 + 0.7} width={8.6} height={8.6} data-kind={kind}
      data-now={(now && key(...now) === k) || undefined} data-twin={(twins && key(...twins) === k) || undefined} />);
  }
  return (
    <svg className="bn-grid" viewBox={`-9 -1 ${n * 10 + 1} ${n * 10 + 1}`} role="img" aria-label={label}>
      {cells}
      {n <= 16 && Array.from({ length: n - 1 }, (_, i) => <g key={i} aria-hidden="true">
        <text x={-2.5} y={i * 10 + 7.4} textAnchor="end">{i + 1}</text>
        <text x={i * 10 + 5} y={(n - 1) * 10 + 7} textAnchor="middle">{i}</text>
      </g>)}
    </svg>
  );
}

export function Trays({ trays, numbers, onPut, marks }: { trays: number[][]; numbers: readonly number[]; onPut?: (tray: number) => void; marks?: readonly number[] }) {
  return (
    <ol className="bn-trays" start={0} data-many={trays.length > 10 || undefined}>
      {trays.map((cards, i) => {
        const inside = <>
          <span className="bn-tray-cards">{cards.map((c) => <span key={c} data-mark={marks?.includes(c) || undefined}>{numbers[c]}</span>)}</span>
          <span className="bn-tray-name">{i}</span>
        </>;
        return <li key={i}>
          {onPut
            ? <button type="button" className="bn-tray" data-spot={`tray-${i}`} onClick={() => onPut(i)} aria-label={`Tray ${i}, ${cards.length} inside`}>{inside}</button>
            : <span className="bn-tray" data-spot={`tray-${i}`}>{inside}</span>}
        </li>;
      })}
    </ol>
  );
}

export type Hint = readonly [name: string, text: string, code?: string];
/** From a nudge to a whole way. Nothing is counted: a hint is there to be used. */
export function Hints({ hints, onUse }: { hints: readonly Hint[]; onUse: (code: string) => void }) {
  return <div className="bn-hints">{hints.map(([name, text, code]) => <NameIt key={name} title={name}>
    <pre>{text}</pre>{code && <button type="button" className="bk-btn is-small" onClick={() => onUse(code)}>Put it in my program</button>}
  </NameIt>)}</div>;
}

/** Names and background: closed until somebody wants them. */
export function NameIt({ title, children }: { title: string; children: ReactNode }) {
  return <details className="bn-name"><summary>{title}</summary><div>{children}</div></details>;
}

const quiet = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const wait = (step: number) => (step < 3 ? 950 : step < 8 ? 560 : step < 18 ? 260 : step < 50 ? 95 : 26);

/** What the line of the program has just done. */
const line = (m: Move, deck: Deck) =>
  m.kind === "same" ? (m.a === m.b ? `It compares card ${m.a} with itself.` : `Cards ${m.a} and ${m.b}: ${m.same ? "the same." : "different."}`)
    : m.kind === "put" ? `Card ${m.card} goes into tray ${m.tray} so later cards can be checked against it.`
      : m.kind === "open" ? `It opens tray ${m.tray} to see which cards are inside.`
        : m.kind === "read" ? `Card ${m.card} holds ${deck.numbers[m.card]}. Its last digit is ${deck.numbers[m.card] % 10}.` : `It calculates a hash for card ${m.card}, which says where the card belongs in the set.`;

const LAST: Record<Verdict["kind"], string> = {
  works: "The run is complete. The result below is for this row of cards.",
  broken: "This step explains the error. Check the highlighted line.",
  missed: "The program stopped without finding the matching pair.",
  wrong: "This is the answer that the code gave.",
  error: "The program cannot do this line.",
};

/** What the program did, one step after another, on the same cards. */
export function Replay({ deck, moves, verdict, trays = 0, hand, showPairs = true, onLine, children }: {
  deck: Deck; moves: readonly Move[]; verdict: Verdict; trays?: number; hand?: readonly Pair[]; showPairs?: boolean; onLine?: (line: number) => void; children?: ReactNode;
}) {
  const end = Math.min(verdict.at, moves.length);
  const [at, setAt] = useState(() => (quiet() ? end : 0));
  const [playing, setPlaying] = useState(() => !quiet());
  const [asking, setAsking] = useState(false);
  const [reply, setReply] = useState<{ at: number; right: boolean | null } | null>(null);
  const over = at >= end;
  const now = at > 0 ? moves[at - 1] : null;
  const shown = trays > 0 && trays <= 40;

  // What can be guessed: the next card on a table of cards, the next tray where there are trays.
  const upcoming = moves.findIndex((m, i) => i >= at && i < end && (shown ? m.kind === "open" || m.kind === "put" : m.kind === "same"));
  const canAsk = !over && at > 0 && upcoming >= 0 && deck.numbers.length <= 16 && !(trays > 0 && !shown);

  useEffect(() => {
    if (!playing || over || asking) return;
    const timer = setTimeout(() => setAt((a) => Math.min(end, a + 1)), reply?.at === at ? 1900 : at === 0 ? 350 : wait(at));
    return () => clearTimeout(timer);
  }, [at, playing, over, end, asking, reply]);
  useEffect(() => { onLine?.(over && verdict.kind === "works" ? 0 : now?.line ?? 0); }, [at, over]);

  function ask() { if (canAsk) { setAsking(true); setReply(null); } }
  function guess(card: number | null) {
    const next = moves[upcoming];
    const before = now?.kind === "same" ? [now.a, now.b] : [];
    const right = card === null ? null : next.kind === "same" ? [next.a, next.b].includes(card) && (!before.includes(card) || [next.a, next.b].every((c) => before.includes(c)))
      : next.kind === "open" || next.kind === "put" ? next.tray === card : false;
    setAsking(false);
    setPlaying(false);
    setReply({ at: upcoming + 1, right });
    setAt(upcoming + 1);
  }

  const done = moves.slice(0, at);
  const compared = done.flatMap((m): Pair[] => (m.kind === "same" ? [[m.a, m.b]] : []));
  const puts = done.flatMap((m): Put[] => (m.kind === "put" && m.tray < trays ? [{ card: m.card, tray: m.tray }] : []));
  const lit = now?.kind === "same" ? [now.a, now.b] : now && "card" in now ? [now.card] : [];

  const answered = reply?.at === at ? reply : null;
  const feedback = answered && now ? <>
    <b>{answered.right === null ? "Next step. " : answered.right ? "Yes. " : "Here’s what the code did. "}</b>
    {line(now, deck)} {now.kind === "same" && now.names?.length ? "The loop positions below show how it chose this pair." : ""}
    {!over && " Choose Go on to resume."}
  </> : null;
  const twins = over ? deck.twins : null;
  const home = over && verdict.kind !== "broken";
  const tide = useTidefall();

  return (
    <div className="bn-replay">
      <div className="bn-stage">
        {tide ? <Trace deck={deck} done={done} compared={compared} puts={puts} trays={trays} lit={home ? [] : lit}
          twins={twins} hand={hand} guess={asking ? guess : undefined} show={showPairs || !over} /> : <>
        <Cards deck={deck} open={trays > 0} lit={home ? [] : lit} twins={twins} away={shown ? new Set(puts.map((p) => p.card).filter((c) => !over && !lit.includes(c))) : undefined} onPick={asking && !shown ? guess : undefined} label={(i) => `Card ${i} is next`} />
        {shown && <Trays trays={traysState(deck.numbers, puts, trays).trays} numbers={deck.numbers} marks={lit} onPut={asking ? guess : undefined} />}
        </>}
        <Says live={!playing || over || asking || !!answered} names={home ? undefined : now?.names}>
          {asking ? <><b>{shown ? "Which tray comes next?" : "Which card comes next?"}</b>{" "}
            {shown ? "Use the current card’s number and the code to predict the next tray." : "Follow the loop to the next comparison. Select a card that joins the pair."}</>
            : feedback ? feedback
            : over ? <>{!home && now && <><b>Step {at}.</b> {line(now, deck)} </>}{LAST[verdict.kind]}</>
              : now ? <><b>Step {at} of {end}. </b>{line(now, deck)}</>
                : "Ready to run your code on these cards."}
        </Says>
      </div>
      <div className="bn-controls">
        {asking ? <button type="button" className="bk-btn is-small" onClick={() => guess(null)}>Just show me</button> : <>
          <button type="button" className="bk-btn is-small" disabled={!end} onClick={() => (over ? (setAt(0), setReply(null), setPlaying(!quiet())) : (setReply(null), setPlaying((p) => !p)))}>{over ? "Again" : playing ? "Pause" : "Go on"}</button>
          <button type="button" className="bk-btn is-small" disabled={!end} onClick={() => { setPlaying(false); setReply(null); setAt(a => a >= end ? 1 : a + 1); }}>{over ? "Review from step 1" : "One step"}</button>
          <button type="button" className="bk-btn is-small" disabled={over} onClick={() => setAt(end)}>To the end</button>
          {canAsk && <button type="button" className="bk-link" onClick={ask}>Let me guess</button>}
        </>}
        {(tide || trays > 0) && <span className="bn-count">Comparisons <b>{number(compared.length)}</b></span>}
      </div>
      {over && <div className="bn-verdict" data-kind={verdict.kind} role="status">
        <h3>{verdict.title}</h3>
        {verdict.text.map((t) => <p key={t}>{t}</p>)}
        {children}
      </div>}
      {!tide && !trays && (showPairs || !over) && <figure className="bn-figure">
        <PairGrid n={deck.numbers.length} hand={hand} program={compared} now={over ? null : now?.kind === "same" ? [now.a, now.b] : null} twins={twins}
          label={`One square for each pair of cards. The program has compared ${new Set(compared.map((p) => key(...p))).size} pairs.`} />
        <figcaption>Each square represents a possible pair. An empty square means the pair was never checked.<span className="bn-count">Comparisons <b>{number(compared.length)}</b></span><i data-kind="program" /> compared by the code{hand && hand.length > 0 && <> <i data-kind="hand" /> only by hand <i data-kind="both" /> both</>}</figcaption>
      </figure>}
    </div>
  );
}
