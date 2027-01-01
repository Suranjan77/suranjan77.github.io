"use client";

import { grain, Tide } from "@/viz/kit/Tide";
import { key, samePair, type Deck, type Move, type Pair, type Put } from "./model";
import { pockets, sheet } from "./tide-counting";
import "./tide-counting.css";

const ink = "#252a23", green = "#25594e", gold = "#d99a2b", red = "#9f3e2b", cream = "#fbf1d9";

export function Pack({ deck, lit, twins, pick, label, open }: {
  deck: Deck; lit: readonly number[]; twins?: Pair | null; pick?: (i: number) => void;
  label?: (i: number) => string; open?: boolean;
}) {
  return <div className="tc-pack" data-closed={!open || undefined} data-size={deck.numbers.length}>
    {deck.numbers.map((v, i) => {
      const twin = twins?.includes(i), face = <>
        <span className="tc-face">{open || twin ? v : "?"}</span>
        <b>{i}</b>
      </>;
      const state = { "data-lit": lit.includes(i) || undefined, "data-match": twin || undefined };
      return pick ? <button key={i} type="button" {...state} aria-label={label?.(i) ?? `Card ${i}`} aria-pressed={lit.includes(i)} onClick={() => pick(i)}>{face}</button>
        : <span key={i} {...state}>{face}</span>;
    })}
  </div>;
}

type SheetProps = {
  n: number; compared: readonly Pair[]; held?: number | null; now?: Pair | null; twins?: Pair | null;
  puts?: readonly Put[]; missed?: readonly Pair[]; title?: string; plain?: boolean;
};

export function Sheet({ n, compared, held, now, twins, puts, missed, title, plain }: SheetProps) {
  const cells = pockets(n, compared, puts);
  const { dx, dy, x, y, height } = sheet(n);
  const hits = cells.filter(c => c.hits).length, apart = cells.filter(c => c.apart && !c.hits).length;
  const errors = new Set(missed?.map(pair => key(...pair)));
  const self = compared.filter(([a, b]) => a === b).length, repeats = compared.length - hits - self;
  const count = missed ? cells.length - missed.length : hits;
  const heading = title ?? (missed ? "Placements found" : "Pairs checked");
  const note = missed ? `${missed.length} failed` : self ? `${self} with itself`
    : repeats ? `${repeats} repeat${repeats === 1 ? "" : "s"}` : puts ? `${apart} kept apart`
    : held != null ? `Holding ${held}` : twins ? `Twins ${twins.join(", ")}` : now ? `${now.join(" and ")}` : "";
  const r = dy * .32, pad = n > 16 ? .45 : 1.1;
  return <Tide size={[360, height]} label={`${heading}, ${count} of ${cells.length}. ${note}`} use={plain ? [] : ["oak"]}>
    <g textAnchor="middle" dominantBaseline="central" className="is-number">
      <text x="276" y="18" style={{ fontSize: 16 }}>{heading}</text>
      <text x="276" y="45" style={{ fontSize: 27, fontWeight: 700, fill: green }}>{count} / {cells.length}</text>
      <text x={n === 4 ? 298 : 276} y="78" style={{ fontSize: n === 4 ? 15 : 16 }}>{note}</text>
      {Array.from({ length: n - 1 }, (_, i) => <g key={i}>
        {(n <= 16 || i % 2 === 0) && <>
          <text x={x(i)} y={height - 13} style={{ fontSize: 16, fontWeight: i === held || now?.includes(i) ? 700 : 400 }}>{i}</text>
          <text x={16} y={y(i + 1)} style={{ fontSize: 16, fontWeight: i + 1 === held || now?.includes(i + 1) ? 700 : 400 }}>{i + 1}</text>
        </>}
      </g>)}
      {cells.map(({ a, b, hits, apart }) => {
        const id = key(a, b), active = now && samePair(now, [a, b]), twin = twins && samePair(twins, [a, b]);
        const lost = errors.has(id), punched = hits > 0 && !lost, ready = a === held || b === held;
        const edge = active || twin ? red : ready ? ink : "#8a5f34";
        const w = dx - 2 * pad, h = dy - 2 * pad;
        return <g key={id} transform={`translate(${x(a)} ${y(b)})`}>
          <title>{`Cards ${a} and ${b}. ${missed ? lost ? "Failed" : "Found" : hits ? `Compared ${hits} times` : apart ? "In different trays" : "Unchecked"}`}</title>
          <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={r * .24} fill={lost ? "#ffe0c5" : active || twin || ready ? "#ffcf67" : punched ? green : apart ? "#efe3c6" : "#dcb475"}
            stroke={edge} strokeWidth={active || twin || ready ? Math.min(2.6, dy / 6) : .7} />
          {!plain && !punched && !apart && n <= 8 && <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={3} fill={grain.oak} opacity=".32" />}
          {lost || (twin && !punched) ? <path d={`M${-r} ${-r}L${r} ${r}M${-r} ${r}L${r} ${-r}`} stroke={red} strokeWidth={r * .45} />
            : punched ? <>
              <circle r={r} fill={active || twin || ready ? ink : cream} stroke="#153a32" strokeWidth={r * .18} />
              {twin ? <path d={`M${-r * .65} ${-r * .25}h${r * 1.3}m0 ${r * .5}h${-r * 1.3}`} stroke={cream} strokeWidth={r * .22} />
                : hits > 1 && <circle r={r * .48} fill={gold} />}
            </> : apart ? <path d={`M${-w * .32} ${r}L${w * .32} ${-r}`} stroke="#806449" strokeWidth={Math.min(1.8, r * .4)} />
              : <>
                <path d={`M${-w * .42} ${-h * .42}h${w * .84}`} stroke={cream} strokeWidth={Math.min(2, dy * .09)} />
                {n === 4 ? <text style={{ fontSize: 18, fontWeight: 600 }}>{a} &amp; {b}</text>
                  : <circle r={r * .65} fill="none" stroke="#74502f" strokeDasharray={n <= 8 ? "2 2" : undefined} />}
              </>}
        </g>;
      })}
    </g>
  </Tide>;
}

export function Rack({ trays, numbers, put, marks, active }: {
  trays: number[][]; numbers: readonly number[]; put?: (tray: number) => void; marks?: readonly number[]; active?: number;
}) {
  return <div><div className="tc-rack">{trays.map((cards, i) => {
    const visible = cards.length <= 6 ? cards : cards.filter((c, j) => j >= cards.length - 4 || marks?.includes(c)).slice(-6);
    const contents = <>
      <span>
        {visible.length < cards.length && <small>+{cards.length - visible.length}</small>}
        {visible.map((c, j) => <span key={j} data-match={marks?.includes(c) || undefined}>{numbers[c]}</span>)}
      </span>
      <b>{i}</b>
    </>;
    return put ? <button type="button" key={i} aria-label={`Tray ${i}, ${cards.length} inside`} onClick={() => put(i)}>{contents}</button>
      : <span key={i} data-lit={active === i || undefined}>{contents}</span>;
  })}</div>
    {trays.map((cards, i) => cards.length > 6 && <details key={i} className="bn-name">
      <summary>All {cards.length} cards in tray {i}</summary>
      <p>{cards.map(c => numbers[c]).join(", ")}</p>
    </details>)}
  </div>;
}

export function Trace({ deck, done, compared, puts, trays, lit, twins, hand, guess, show }: {
  deck: Deck; done: readonly Move[]; compared: readonly Pair[]; puts: readonly Put[]; trays: number; lit: number[];
  twins: Pair | null; hand?: readonly Pair[]; guess?: (card: number) => void; show: boolean;
}) {
  const last = done.at(-1), now: Pair | null = last?.kind === "same" ? [last.a, last.b] : null;
  const hashes = done.filter(m => m.kind === "hash");
  const rack = trays > 0 && trays <= 40;
  const contents: number[][] = Array.from({ length: rack ? trays : 0 }, () => []);
  if (rack) for (const { card, tray } of puts) contents[tray].push(card);
  const n = deck.numbers.length;
  return <div className="tc-trace">
    <Pack deck={deck} lit={lit} twins={twins} open={trays > 0} pick={rack ? undefined : guess} label={i => `Card ${i} is next`} />
    {rack && <Rack trays={contents} numbers={deck.numbers} marks={lit} put={guess} active={last && "tray" in last ? last.tray : undefined} />}
    {hashes.length > 0 && <div className="tc-hashes">
      <strong>{hashes.length} hash calculations</strong>
      {deck.numbers.map((_, i) => {
        const count = hashes.filter(m => "card" in m && m.card === i).length;
        return <span key={i}>{i}<b>{count > 2 ? count : "●".repeat(count)}</b></span>;
      })}
    </div>}
    {show && <div className="tc-sheets">
      <Sheet n={n} compared={compared} puts={rack ? puts : undefined} now={now} twins={twins} title="Pairs in code" />
      {!!hand?.length && <Sheet n={n} compared={hand} now={now ? hand[compared.length - 1] : null} title="Pairs by hand" plain />}
    </div>}
  </div>;
}
