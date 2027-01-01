"use client";

import { useEffect, useRef, useState } from "react";
import { Figure, Press, useNarrow } from "@/viz/kit/Lesson";
import { useTidefall } from "@/viz/kit/Tide";
import { Library } from "./tide-counting-library";
import { deal, key, pairsOf, pairsState, remaining, remark, traysState, twinsAfter, type Pair } from "./model";
import { NameIt, number, Says, Sizes, Trays } from "./parts";
import type { Change, Work } from "./store";

/** Two at a time is slow work, so it starts with four cards: six pairs. */
const FEW = [4, 8, 16];

/** Every comparison leaves an arc between two cards, so the amount of work can be seen. */
export function PairsByHand({ work, change, go }: { work: Work; change: Change; go: (part: string) => void }) {
  const tide = useTidefall();
  const narrow = useNarrow();
  const [n, setN] = useState(4);
  const [held, setHeld] = useState<number | null>(null);
  const [last, setLast] = useState<Pair | null>(null);
  const tries = work.pairs[n] ?? [];
  const { tried, found, twins, comparisons } = pairsState(n, tries);
  const deck = deal(n, found ? twinsAfter(n, tries) : null, n);
  const next = FEW[FEW.indexOf(n) + 1];
  const known = FEW.filter(size => pairsState(size, work.pairs[size] ?? []).found);

  function size(to: number) { setN(to); setHeld(null); setLast(null); }
  function add(pairs: Pair[]) { change(w => ({ pairs: { ...w.pairs, [n]: [...(w.pairs[n] ?? []), ...pairs] } })); }
  function pick(card: number) {
    if (found) return;
    if (held === null || held === card) { setHeld(held === card ? null : card); setLast(null); return; }
    setLast([held, card]);
    add([[held, card]]);
  }

  const W = narrow ? 360 : 1000, H = narrow ? 220 : 318, gap = W / n;
  const wide = Math.min(gap * .8, narrow ? 62 : 104), tall = wide * 1.18, top = H - tall - (narrow ? 20 : 26);
  const x = (card: number) => gap * (card + .5);
  const arc = ([a, b]: Pair) => {
    const lift = (top - 14) * (.3 + .7 * Math.abs(a - b) / (n - 1)) * 1.32;
    return `M${x(a)} ${top}C${x(a)} ${top - lift} ${x(b)} ${top - lift} ${x(b)} ${top}`;
  };
  const drawn = new Map(tries.map(pair => [key(...pair), pair]));

  const half = work.pairs[n / 2] ?? [];
  const reference = n === 4 ? pairsOf(4) : pairsState(n / 2,half).found ? half.length : pairsOf(n / 2);
  function rest() { setHeld(null); setLast(null); add(remaining(n, tries)); }
  function reset() { change(w => { const { [n]: _, ...pairs } = w.pairs; return { pairs }; }); size(n); }
  return <>
    {tide ? <Library hand={{ mode:"pairs", deck, tries, held, pick, size, sizes:FEW, rest, reset, reference, code: () => go("pairs-code") }} /> : <>
    <header className="bn-job">
      <h2>Find two items that are the same</h2>
      <p>A computer cannot glance along a row. It can only compare two cards at a time. Press one card, then another.</p>
    </header>
    <div className="bn-bar"><Sizes n={n} sizes={FEW} onChange={size} />
      <span className="bn-count">Comparisons <b>{comparisons}</b> <small>of {pairsOf(n)}</small></span></div>
    <Figure size={[W, H]} className="bn-arcs" label={`${n} closed cards. ${tried.size} of ${pairsOf(n)} pairs compared.`}>
      {[...drawn].map(([k, pair], i) => {
        const now = last && !found && key(...last) === k, match = found && twins && key(...twins) === k;
        return <path key={k} d={arc(pair)} data-kind={match ? "match" : now ? "now" : undefined} style={{ animationDelay: `${tries.length - i > 1 && !last ? i * 14 : 0}ms` }} />;
      })}
      {deck.numbers.map((value, card) => {
        const twin = !!found && !!deck.twins?.includes(card), lit = held === card || (!found && !!last?.includes(card));
        const face = <g data-lit={lit || undefined} data-twin={twin || undefined}>
          <rect className="bn-arc-hit" x={-gap / 2} y={top - 6} width={gap} height={H - top + 6} />
          <rect className="bn-arc-card" x={-wide / 2} y={top} width={wide} height={tall} rx="4" />
          <text y={top + tall / 2} textAnchor="middle" dominantBaseline="central" style={{ fontSize: twin ? wide * .4 : wide * .44 }} className={twin ? "is-strong" : "is-quiet"}>{twin ? value : "?"}</text>
          <text y={H - 4} textAnchor="middle" className="is-quiet">{card}</text>
        </g>;
        return found ? <g key={card} transform={`translate(${x(card)} 0)`}>{face}</g>
          : <Press key={card} x={x(card)} label={held === null ? `Card ${card}` : held === card ? `Put card ${card} back` : `Compare card ${held} with card ${card}`} pressed={held === card} onPress={() => pick(card)}>{face}</Press>;
      })}
    </Figure>
    <div className="ls-below">
      <div className="ls-row">
        {!found ? <button type="button" className="bk-btn is-small is-main" onClick={rest}>{comparisons ? "Compare the rest for me" : "Compare them all for me"}</button>
          : next ? <button type="button" className="bk-btn is-small is-main" onClick={() => size(next)}>Now try {next} cards</button>
            : <button type="button" className="bk-btn is-small is-main" onClick={() => go("pairs-code")}>Write a loop that does this</button>}
        {comparisons > 0 && <button type="button" className="bk-btn is-small" onClick={reset}>Start again</button>}
      </div>
      <Says>{found ? <><strong>{number(comparisons)} comparisons</strong> to be sure about {n} cards. Each card meets {n - 1} others, and every pair is shared by two cards: {n} × {n - 1} ÷ 2 = {pairsOf(n)}.{comparisons > pairsOf(n) ? " You compared some pairs twice, and that work adds nothing." : ""}</>
        : held !== null && !last ? `Card ${held} is ready. Press a card to compare it with.`
          : remark(n, tries)}</Says>
    </div>
    {known.length > 0 && <div className="bn-grows">
      <h3>Twice the cards, about four times the work</h3>
      <ul>{FEW.map((size, i) => <li key={size} data-known={known.includes(size) || undefined}>
        <span>{size} cards</span><i style={{ width: `${known.includes(size) ? Math.max(4, pairsOf(size) / 1.2) : 0}%` }} />
        <b>{known.includes(size) ? <>{pairsOf(size)}{i > 0 && known.includes(FEW[i - 1]) && <small> × {(pairsOf(size) / pairsOf(FEW[i - 1])).toFixed(1)}</small>}</> : "?"}</b></li>)}</ul>
    </div>}
    </>}
    <NameIt title="What O(n²) means">
      <dl className="bn-terms">
        <dt>One step</dt><dd>Here a step is one comparison. We count steps and not seconds: a faster computer changes the seconds, but not the steps.</dd>
        <dt>O(n²)</dt><dd>Say “order n squared”. The work grows no faster than <i>n</i> × <i>n</i>, so twice the cards means about four times the work.</dd>
        <dt>Θ(n²)</dt><dd>Theta says more: the work grows like <i>n</i> × <i>n</i>, <b>no faster and no slower</b>. The worst case here is Θ(n²).</dd>
        <dt>The worst case</dt><dd>On this page the match is always the last pair you try. A search can be lucky, but you have to plan for this.</dd>
      </dl>
      <p>In 2021 a player found this in GTA Online. While loading, the game compared about 63,000 items with one another in this way: nearly two billion comparisons. <a className="bk-link" href="https://nee.lv/2021/02/28/How-I-cut-GTA-Online-loading-times-by-70/">Read what t0st found</a></p>
    </NameIt>
  </>;
}

const PILES = [8, 16, 32];

/** The cards can be read now, and the last digit decides which of ten trays a card goes into. */
export function TraysByHand({ work, change, go }: { work: Work; change: Change; go: (part: string) => void }) {
  const tide = useTidefall();
  const [n, setN] = useState(8);
  const deck = deal(n, [Math.floor(n / 3), n - 1], n + 40);
  const puts = work.puts[n] ?? [];
  const state = traysState(deck.numbers, puts);
  const inHand = state.finished ? null : deck.numbers.findIndex((_, i) => !state.placed.has(i));
  const lastPut = puts.at(-1);
  const save = (next: typeof puts) => change(w => ({ puts: { ...w.puts, [n]: next } }));

  function put(tray: number) { if (inHand !== null) save([...puts, { card: inHand, tray }]); }
  const latest = useRef(put);
  useEffect(() => { latest.current = put; });
  useEffect(() => {
    if (tide) return;
    const digits = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) latest.current(Number(e.key));
    };
    window.addEventListener("keydown", digits);
    return () => window.removeEventListener("keydown", digits);
  }, [tide]);
  function rest() {
    const all = [...puts];
    for (let card = 0; card < n; card++) {
      if (traysState(deck.numbers, all).finished) break;
      if (!all.some(p => p.card === card)) all.push({ card, tray: deck.numbers[card] % 10 });
    }
    save(all);
  }

  const wrong = puts.findIndex(p => deck.numbers[p.card] % 10 !== p.tray);
  const misplaced = wrong >= 0 ? puts[wrong] : null;
  const next = PILES[PILES.indexOf(n) + 1];
  const text = (card: number) => String(deck.numbers[card]);

  return <>
    {tide ? <Library hand={{ mode:"trays", deck, puts, save, size:setN, sizes:PILES, rest, reset:() => save([]), reference:pairsOf(n), code:() => go("trays-code") }} /> : <>
    <header className="bn-job">
      <h2>Sort first, then compare less</h2>
      <p>Put each card in the tray that matches its <strong>last digit</strong>. Two equal numbers always end up in the same tray, so only the cards in that tray need comparing.</p>
    </header>
    <div className="bn-bar"><Sizes n={n} sizes={PILES} onChange={setN} />
      <span className="bn-count">Comparisons <b>{state.comparisons}</b></span></div>
    <div className="bn-sort">
      <div className="bn-next-card" aria-live="polite">
        <span>{inHand !== null ? "Next card" : state.found ? "The match" : "No match"}</span>
        <b>{inHand !== null ? <>{text(inHand).slice(0, -1)}<em>{text(inHand).slice(-1)}</em></> : state.found ? text(state.found[1]) : "–"}</b>
        <small>{state.finished ? `${puts.length} of ${n} put away` : `${n - puts.length} left`}</small>
      </div>
      <Trays trays={state.trays} numbers={deck.numbers} onPut={state.finished ? undefined : put} marks={state.found ?? []} />
    </div>
    <div className="ls-below">
      <div className="ls-row">
        {!state.finished ? <button type="button" className="bk-btn is-small is-main" onClick={rest}>Sort the rest for me</button>
          : !state.found ? <button type="button" className="bk-btn is-small is-main" onClick={() => save(puts.slice(0, wrong))}>Go back to the wrong tray</button>
            : next ? <button type="button" className="bk-btn is-small is-main" onClick={() => setN(next)}>Now try {next} cards</button>
              : <button type="button" className="bk-btn is-small is-main" onClick={() => go("trays-code")}>Write this in Python</button>}
        {puts.length > 0 && !state.finished && <button type="button" className="bk-btn is-small" onClick={() => save(puts.slice(0, -1))}>Undo</button>}
        {puts.length > 0 && <button type="button" className="bk-btn is-small" onClick={() => save([])}>Start again</button>}
      </div>
      <Says>{state.found ? <><strong>Found after {state.comparisons} {state.comparisons === 1 ? "comparison" : "comparisons"}.</strong> Comparing every pair of {n} cards takes up to {pairsOf(n)}. The price is space: ten trays, and a place for every card.</>
        : state.finished ? <><strong>The two equal cards never met.</strong> {misplaced && `${deck.numbers[misplaced.card]} went into tray ${misplaced.tray}, and its last digit is ${deck.numbers[misplaced.card] % 10}.`}</>
          : misplaced && lastPut === misplaced ? `${deck.numbers[misplaced.card]} ends in ${deck.numbers[misplaced.card] % 10}, but you chose tray ${misplaced.tray}. If its double comes along, the two will not meet. Undo, or carry on and see.`
            : lastPut ? (state.last ? `Compared with ${state.last} ${state.last === 1 ? "card" : "cards"} in tray ${lastPut.tray}, and with none in the other trays.` : `Tray ${lastPut.tray} was empty, so there was nothing to compare.`)
              : "Press the tray, or type its number."}</Says>
    </div>
    </>}
    <NameIt title="Trays, space and hash functions">
      <dl className="bn-terms">
        <dt>Extra space</dt><dd>The places a method needs besides the cards themselves. Comparing every pair needs none that grows: O(1). Trays hold every card again: O(n).</dd>
        <dt>Time for space</dt><dd>The extra storage can save comparisons. If every number ends in the same digit, one tray holds them all and the saving disappears.</dd>
        <dt>Hash function</dt><dd>A rule that always sends the same card to the same place. “Take the last digit” is a very simple one.</dd>
      </dl>
    </NameIt>
  </>;
}
