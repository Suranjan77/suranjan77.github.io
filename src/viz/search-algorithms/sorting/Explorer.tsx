"use client";

import { Figure, Handle, Lesson, Range, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { bubble, insertion, moveCard, selection, slowest, total } from "./model";

const n = 8, mixed = 47281536;
// The cards are a row of digits, each from 1 to 8 once.
const spec = { cards: [mixed, 12345678, 87654321, 1], round: [3, 0, n - 1, 1] } as const;
const presets = [{}, { cards: 12345678, round: 7 }, { cards: 23456781, round: 1 }, { cards: 81234567, round: 1 }, { cards: 87654321, round: 7 }];
const inOrder = [1, 2, 3, 4, 5, 6, 7, 8];

/** A number from the address may not be a full set of cards. */
function read(value: number): number[] {
  const cards = [...String(value)].map(Number);
  return inOrder.every(card => cards.includes(card)) ? cards : [...String(mixed)].map(Number);
}

function shuffled(cards: readonly number[]): number[] {
  const next = [...cards];
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

export default function Explorer() {
  const narrow = useNarrow();
  const { state, set, reset } = useExperiment(spec, presets);
  const cards = read(state.cards), round = state.round;
  const put = (next: readonly number[]) => set({ cards: Number(next.join("")) });
  const sorts = [
    { name: "Insertion", rounds: insertion(cards), rule: "Slide the next card left until it fits.", settled: (i: number) => i <= round },
    { name: "Selection", rounds: selection(cards), rule: "Look for the smallest card that is left.", settled: (i: number) => i < round || round === n - 1 },
    { name: "Bubble", rounds: bubble(cards), rule: "Swap neighbours that are the wrong way round.", settled: (i: number) => i >= n - round || round === n - 1 },
  ].map(sort => ({ ...sort, compares: total(sort.rounds) }));
  const [first, , last] = sorts.map(sort => sort.compares);
  const late = slowest(cards);
  const s = narrow ? { w: 360, h: 304, cx: 23, dx: 45, cy: 32, cw: 38, ch: 50, col: 121, x: 8, head: 88, top: 128, gap: 15.4, dot: 5, mini: 14, my: 258 }
    : { w: 1000, h: 432, cx: 185, dx: 90, cy: 40, cw: 70, ch: 74, col: 345, x: 26, head: 108, top: 170, gap: 25, dot: 8.5, mini: 34, my: 370 };

  return (
    <Lesson reset={reset} ask="Three ways to sort the same eight cards. Each filled dot is one compare. Drag a card to another place and watch which dots turn into empty rings."
      working={<>
        <table><thead><tr><th>Round</th>{inOrder.slice(0, -1).map(k => <th key={k}>{k}</th>)}<th>Total</th></tr></thead><tbody>{sorts.map(sort =>
          <tr key={sort.name}><th scope="row">{sort.name}</th>{sort.rounds.map((r, k) => <td key={k}>{r.compares}</td>)}<td>{sort.compares}</td></tr>)}</tbody></table>
        <p>With {n} cards there are {n} × {n - 1} ÷ 2 = {n * (n - 1) / 2} pairs, and none of these sorts compares more often than that. An empty ring is a compare that the sort didn’t need.</p>
      </>}>
      <Figure size={[s.w, s.h]} label={`Cards ${cards.join(", ")}. ${sorts.map(sort => `${sort.name}: ${sort.compares} compares`).join(". ")}.`}>
        {/* Always drawn from 1 to 8, so a card keeps the pointer while it changes places. */}
        {inOrder.map(card => {
          const at = cards.indexOf(card);
          return <Handle key={card} axis="x" x={s.cx + at * s.dx} y={s.cy} hit={narrow ? 23 : 36} label={`Card ${card}`} text={`place ${at + 1} of ${n}`} now={at + 1} min={1} max={n}
            onDrag={to => { const next = Math.max(0, Math.min(n - 1, Math.round((to.x - s.cx) / s.dx))); if (next !== at) put(moveCard(cards, at, next)); }}
            onStep={dx => put(moveCard(cards, at, at + dx))}>
            <g data-tf={630} data-values={[s.cw, s.ch, card, at, s.dx].join(" ")} />
            <rect data-paper="" x={-s.cw / 2} y={-s.ch / 2} width={s.cw} height={s.ch} rx="5" fill="#fffaf0" stroke="#382e27" strokeWidth="2.5" />
            <text data-ride="" y={narrow ? 8 : 12} textAnchor="middle" className="is-strong" style={{ fontSize: narrow ? 23 : 36 }}>{card}</text>
          </Handle>;
        })}
        {sorts.map((sort, j) => <g key={sort.name} transform={`translate(${s.x + j * s.col} 0)`}>
          <text x="0" y={s.head} className="is-strong">{sort.name}</text>
          <text x="0" y={s.head + (narrow ? 19 : 28)}>{sort.compares} compares</text>
          {round > 0 && <rect x={-s.gap * .55} y={s.top + (round - 1.5) * s.gap} width={(n - 1) * s.gap + s.gap * .1} height={s.gap} rx={s.gap / 2} fill="#f6dfae" stroke="#8a5a14" strokeWidth="1.5" />}
          {sort.rounds.map((r, k) => Array.from({ length: r.most }, (_, i) => <g key={`${k}-${i}`}><g data-tf={631} data-values={[i * s.gap, s.top + k * s.gap, s.dot, +(i < r.compares), +(k + 1 === round)].join(" ")} /><circle data-paper="" cx={i * s.gap} cy={s.top + k * s.gap} r={i < r.compares ? s.dot : s.dot * .7}
            fill={i < r.compares ? "#28584e" : "none"} stroke={i < r.compares ? "#28584e" : "#a4937f"} strokeWidth="1.4" /></g>))}
          {(round ? sort.rounds[round - 1].cards : cards).map((card, i) => <g key={i} transform={`translate(${(i - .5) * s.mini + s.mini / 2} ${s.my})`}>
            <rect x={-s.mini / 2 + 1} y={narrow ? -12 : -19} width={s.mini - (narrow ? 1 : 3)} height={narrow ? 24 : 38} fill={sort.settled(i) && round ? "#f0b64b" : "#fffaf0"} stroke="#382e27" strokeWidth="1.2" />
            <text y={narrow ? 5 : 7} textAnchor="middle">{card}</text>
          </g>)}
        </g>)}
        <text x={s.x - s.gap * .4} y={s.h - (narrow ? 14 : 12)} className="is-quiet">{round ? `the cards after round ${round}, the gold row` : "the cards before round 1"}</text>
      </Figure>
      <Says>
        <p>{first === n - 1 && last === n - 1 ? <>The cards are already in order. Insertion and bubble notice that after <strong>{first} compares</strong>. Selection still looks at everything.</>
          : first === 28 ? <>Every card has to pass all the cards before it, so all three sorts need <strong>28 compares</strong>.</>
          : last - first >= 8 ? <>Bubble needs <strong>{last - first} more compares</strong> than insertion. Card {late.card} has {late.larger} larger cards in front of it. Bubble gets it past one of them in each round, and insertion past all of them in one go.</>
          : first === last ? <>Insertion and bubble both need <strong>{first} compares</strong>. Selection never stops early, so it always needs 28.</>
          : <>Insertion needs <strong>{first} compares</strong> and bubble {last}. Insertion stops as soon as a card fits. Selection never stops early, so it always needs 28.</>}</p>
      </Says>
      <div className="ls-row">
        <button type="button" onClick={() => put(shuffled(cards))}>Shuffle</button>
        <button type="button" onClick={() => put(inOrder)}>In order</button>
        <button type="button" onClick={() => put(inOrder.toReversed())}>Back to front</button>
        <Range label="Show round" value={round} min={0} max={n - 1} step={1} onChange={next => set({ round: next })} />
      </div>
      <details className="ls-more"><summary>What each sort does</summary><dl className="ls-more-body">{sorts.map(sort => <div key={sort.name}><dt><strong>{sort.name}</strong></dt><dd>{sort.rule}</dd></div>)}</dl></details>
    </Lesson>
  );
}
