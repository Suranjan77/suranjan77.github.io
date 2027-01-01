"use client";

import { useRef, useState } from "react";
import { Handle, Lesson, More, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { Painted } from "@/viz/kit/paint/Painted";
import { useGame } from "@/viz/kit/scene/Game";
import { cargo, draw, ferry } from "./draw";
import { moveCard, slowest, total } from "./model";
import { cells, job, machine, names, ordered, sorts } from "./tide";

const tips = [
  { title: "Three ferries", prompt: "Run one pass. Watch which crates tip together.", observe: "Insertion fits the next crate into the left end. Selection brings the smallest remaining crate left. Bubble sends a large crate right." },
  { title: "Already sorted", prompt: "Count the chalk marks on each ferry.", observe: "Insertion and Bubble need seven checks each. Selection still uses all 28." },
  { title: "One at the back", prompt: "Run another pass. Follow crate 1 on each ferry.", observe: "Bubble moves 1 left once per pass. Insertion moves it all the way in the last pass." },
  { title: "Eight at the front", prompt: "Find crate 8 on Bubble after one pass.", observe: "It travelled all the way right. The next pass finds no swaps, so Bubble stops at 13 checks." },
  { title: "Back to front", prompt: "Look for an empty spot on any tally board.", observe: "All three use 28 checks. Each new crate in Insertion passes every crate before it." },
];

const larger = (n: number) => n === 1 ? "1 larger crate" : `${n} larger crates`;

type Props = { cards: number[]; round: number; set: (state: { cards?: number; round?: number }) => void; reset: () => void; shuffle: () => number[] };

export default function Tidefall({ cards, round, set, reset, shuffle }: Props) {
  const labels = useRef<SVGGElement>(null);
  const phone = useNarrow(), [pick, select] = useState(1), [check, inspect] = useState(0);
  const [run, start] = useState({ id: 0, from: 0 });
  const rows = sorts(cards), totals = rows.map(total), [first, , last] = totals;
  const late = slowest(cards);
  function stop() { start({ id: 0, from: 0 }); inspect(0); }
  function put(next: number[], pass = round) { stop(); set({ cards: Number(next.join("")), round: pass }); }
  function play(from: number, to: number) {
    inspect(0);
    start(previous => ({ id: previous.id + 1, from }));
    set({ round: to });
  }
  const game = useGame("sorting", replay => ["Unjam", "Tally", "One run"].map((name, i) => {
    const { start, card, cap, budget, places, won } = job(replay, i);
    return { name, start: () => { select(i ? 1 : card); put(start, i === 2 ? 0 : 7); }, won: won(cards, round),
      goal: i === 0 ? `Drag crate ${card} home on the quay. Get Insertion and Bubble down to seven checks each.`
        : i === 1 ? `Make Bubble use all 28 checks and Insertion at most ${cap}. Try moving a small crate right.`
        : `Move crate 1 right. You get one run. Aim for exactly ${6 + places} checks on Insertion and ${budget} on Bubble.`,
      lost: i === 2 && round === 7 && !won(cards, round) && `Crate 1 passed ${larger(cards.indexOf(1))}. Insertion used ${first} checks and Bubble ${last}. Each place after the first adds one Insertion check.`,
      why: i === 0 ? "Insertion checked seven neighbours. Bubble finished in one pass. Selection still used 28 checks."
        : `Crate ${late.card} had ${larger(late.larger)} ahead. Bubble moved it left once per pass and used ${last} checks. Insertion used ${first}.` };
  }));
  const final = game.at === 2, blind = final && !round, locked = game.won || game.lost || (final && round > 0);
  const movable = (card: number) => !locked && (!final || card === 1);
  const move = (card: number, at: number) => {
    if (!movable(card)) return;
    select(card);
    if (at !== cards.indexOf(card)) put(moveCard(cards, cards.indexOf(card), at));
  };
  const place = cards.indexOf(pick);
  const readout = rows.map((row, i) => {
    const pass = row[round - 1], count = pass ? Math.min(check || pass.compares, pass.compares) : 0;
    const deck = pass?.checks[count]?.before ?? pass?.cards ?? cards;
    const pair = pass?.checks[count - 1]?.pair;
    return `${names[i]} has ${deck.join(", ")}. ${pair ? "Checked " + pair.join(" and ") + ". " : ""}${total(row.slice(0, Math.max(0, round - 1))) + count} of ${totals[i]} checks.`;
  });
  const label = `Quay, ${cards.join(", ")}. ${blind ? "Ready for one run." : readout.join(" ")}`;
  return <Lesson className="tf-paper" game={game} tips={tips} reset={() => { stop(); select(1); reset(); }}
    ask="Drag a crate on the quay. Each ferry sorts that row. A pair tips for each check."
    working={<>
      <p>Each ferry sorts the same eight crates from smallest to largest. A check compares two numbers. For example, Bubble swaps 7 and 2. It leaves 2 and 7 alone. Either way the ferry gets one chalk mark.</p>
      <p>Insertion slides the next crate left until it fits. The check that stops it counts too. Selection checks every remaining crate to find the smallest, then puts it at the left. Bubble checks neighbours from left to right and stops after a pass without a swap.</p>
      <p>Each board has 7 + 6 + 5 + 4 + 3 + 2 + 1 = 28 places. The first number counts checks so far. The second gives the total for the full run. Moving a crate adds no checks.</p>
      {!blind && <><table><thead><tr><th>Pass</th>{ordered.slice(0, 7).map(k => <th key={k}>{k}</th>)}<th>Total</th></tr></thead><tbody>
        {rows.map((row, i) => <tr key={i}><th scope="row">{names[i]}</th>{row.map((r, k) => <td key={k}>{r.compares}</td>)}<td>{totals[i]}</td></tr>)}
      </tbody></table>
      {round > 0 && <><p>Pairs checked in pass {round}, in order.</p>
        {rows.map((row, i) => <p key={i}><strong>{names[i]}</strong> · {row[round - 1].checks.map(c => c.pair.join(" and ")).join(", ") || "already stopped"}</p>)}</>}
      </>}
    </>}>
    <Painted cells={cells} lesson="sorting" scene="sorting" draw={look => draw(look, labels.current)} size={[phone ? 360 : 1000, 500]} onRest={game.rest}
      input={machine(cards, round, run.from, run.id, phone, game.won, pick, blind, check)} label={label}>
      {marks => <g ref={labels}>
        {names.map((name, lane) => {
          const j = ferry(lane), { x, y, v } = marks[j], count = marks[j + 1].v;
          return <g key={name} data-deck={lane} textAnchor="middle" aria-hidden="true">
            <text x={x - (phone ? 99 : 0)} y={y - (phone ? 16 : 58)} className="paint-name" style={{ fontSize: phone ? 17 : 21 }}>{name}</text>
            <text x={x + (phone ? 110 : 50)} y={y - (phone ? 16 : 31)} className="paint-name" style={{ fontSize: phone ? 17 : 16 }}>{blind ? "?" : count + "/" + v}</text>
            {cargo(marks, phone, lane, pick).sort((a, b) => a.id - b.id).map(c =>
              <text key={c.id} data-crate={c.id} transform={`translate(${c.cx} ${c.cy})`} visibility={c.hidden ? "hidden" : "visible"} y={phone ? 5 : 7} className="paint-name" data-on={c.side || undefined} style={{ fontSize: phone ? 16 : 21 }}>{c.id}</text>)}
          </g>;
        })}
        {cargo(marks, phone, -1, pick).sort((a,b) => a.id - b.id).map(({ id, x, cy, hidden }) => {
          const at = cards.indexOf(id);
          const number = <text data-crate={id} visibility={hidden ? "hidden" : "visible"} textAnchor="middle" y={phone ? 6 : 9} className="paint-name" data-on={id === pick || undefined} style={{ fontSize: phone ? 20 : 27 }}>{id}</text>;
          return movable(id) ? <Handle key={id} x={x} y={cy} hit={phone ? 27 : 39} axis="x" label={`Crate ${id}`} now={at + 1} min={1} max={8} text={`place ${at + 1} of 8`}
            onPress={() => select(id)} onStep={dx => move(id, at + dx)}
            onDrag={to => move(id, Math.round((to.x - (phone ? 22.5 : 199)) / (phone ? 45 : 86)))}>{number}</Handle>
            : <g key={id} transform={`translate(${x} ${cy})`}>{number}</g>;
        })}
        {!locked && <text x={phone ? 180 : 90} y={phone ? 373 : 421} textAnchor="middle" className="paint-name" style={{ fontSize: phone ? 18 : 21 }}>↔ Drag {final ? 1 : pick}</text>}
      </g>}
    </Painted>
    <div className="ls-below">
      <div className="ls-row">
        <button type="button" disabled={locked} className="is-main" onClick={() => final || round === 7 ? play(0, 7) : play(round, round + 1)}>{final ? "Commit and run" : round === 7 ? "Run again" : "Run one pass"}</button>
        <button type="button" aria-label={`Move crate ${pick} left`} disabled={!movable(pick) || place === 0} onClick={() => move(pick, place - 1)}>← {pick}</button>
        <button type="button" aria-label={`Move crate ${pick} right`} disabled={!movable(pick) || place === 7} onClick={() => move(pick, place + 1)}>{pick} →</button>
      </div>
      <Says><p>{blind ? `Crate 1 has ${larger(place)} ahead. Insertion needs at least one check per pass.`
        : <>{run.id && !run.from && round === 7 ? "Full run" : round ? `Pass ${round}` : "Start"}{check ? `, check ${check}` : ""}. {!late.larger ? "Already sorted. Bubble stops after one pass." : first === 28 ? "Every larger crate starts ahead of every smaller one." : `Crate ${late.card} has ${larger(late.larger)} ahead. Bubble can move it left once per pass.`} <strong>Insertion {first}, Selection 28, Bubble {last}.</strong></>}</p></Says>
    </div>
    <More label="Inspect a pass">
      {!final && !locked && <>
        <Range label="Show pass" value={round} min={0} max={7} step={1} onChange={p => { stop(); set({ round: p }); }} />
        {!!round && <Range label="Check within pass" min={0} max={Math.max(...rows.map(row => row[round - 1].compares))} value={check} step={1}
          format={v => v ? String(v) : "end"} onChange={v => { stop(); inspect(v); }} />}
        <button type="button" onClick={() => play(0, 7)}>Run all passes</button>
        {game.at === null && <>
          <button type="button" onClick={() => put(shuffle())}>Shuffle</button>
          <button type="button" onClick={() => put(ordered)}>In order</button>
          <button type="button" onClick={() => put(ordered.toReversed())}>Back to front</button>
        </>}
        <div className="ls-row" style={{ gap: 4 }}>{ordered.map(id => <button type="button" key={id} style={{ minWidth: 44, minHeight: 44 }} aria-pressed={id === pick} aria-label={`Select crate ${id}`} onClick={() => select(id)}>{id}</button>)}</div>
      </>}
      <p>Tap a crate on the quay, then use the arrows. A gold rope marks the sorted stretch. Gold strokes count this pass. White strokes count earlier passes. Each board shows checks so far and the full total.</p>
    </More>
  </Lesson>;
}