"use client";

import { useState } from "react";
import { Handle, Lesson, More, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import { moveCard, slowest, total } from "./model";
import { job, machine, names, ordered, sorts } from "./tide";

const tips = [
  { title: "Three copies", prompt: "Run one pass. Watch the brass fingers pick out pairs of cards.", observe: "Insertion grows a sorted stretch on the left. Selection puts the smallest remaining card on the left. Bubble pushes a large card to the right." },
  { title: "Already sorted", prompt: "Read the three totals. Look at the dark sockets.", observe: "Insertion and Bubble use seven comparisons each. Selection still uses all 28." },
  { title: "One at the back", prompt: "Run another pass and follow 1 on all three shelves.", observe: "Bubble can move 1 left just once per pass. Insertion moves it all the way in the last pass." },
  { title: "Eight at the front", prompt: "Look for 8 on the Bubble shelf after one pass.", observe: "It travelled all the way right. The next pass confirms the order, so Bubble stops at 13 comparisons." },
  { title: "Back to front", prompt: "Look for a spare socket on any shelf.", observe: "All three use 28 comparisons. Each new card in Insertion passes every card before it." },
];
const encode = (cards: number[]) => Number(cards.join(""));
type Props = { cards: number[]; round: number; set: (state: { cards?: number; round?: number }) => void; reset: () => void; shuffle: () => number[] };

export default function Tidefall({ cards, round, set, reset, shuffle }: Props) {
  const phone = useNarrow(), [pick, select] = useState(1), [check, inspect] = useState(0);
  const [run, start] = useState({ id: 0, from: 0 });
  const rows = sorts(cards), totals = rows.map(total), [first, , last] = totals;
  const late = slowest(cards);
  function stop() { start({ id: 0, from: 0 }); inspect(0); }
  function put(next: number[], pass = round) { stop(); set({ cards: encode(next), round: pass }); }
  function play(from: number, to: number) {
    inspect(0);
    start(previous => ({ id: previous.id + 1, from }));
    set({ round: to });
  }
  const game = useGame("sorting", replay => ["Unjam", "Wear", "One run"].map((name, i) => {
    const { start, card, cap, budget, places, won } = job(replay, i);
    return { name, start: () => { select(i ? 1 : card); put(start, i === 2 ? 0 : 7); }, won: won(cards, round),
      goal: i === 0 ? `Card ${card} is at the wrong end. Slide it home so Insertion and Bubble need only seven pins each.`
        : i === 1 ? `Use up all 28 pins on Bubble while spending at most ${cap} on Insertion. Try sending a small card towards the back.`
        : `Slide 1 to the right. You get one run. Spend exactly ${6 + places} pins on Insertion and ${budget} on Bubble.`,
      lost: i === 2 && round === 7 && !won(cards, round) && `Card 1 passed ${cards.indexOf(1)} cards. Insertion spent ${first} pins and Bubble ${last}. Each extra place costs Insertion one more after the first.`,
      why: i === 0 ? `Insertion checked seven neighbours. Bubble needed one clean pass. Selection still spent ${totals[1]} pins.`
        : `Card ${late.card} had ${late.larger} larger cards ahead. Bubble moves it left just once per pass, spending ${last} pins. Insertion spent ${first}.` };
  }));
  const final = game.at === 2, blind = final && !round, locked = game.won || game.lost || (final && round > 0);
  const movable = (card: number) => !locked && (!final || card === 1);
  const move = (card: number, at: number) => {
    if (!movable(card)) return;
    select(card);
    const from = cards.indexOf(card);
    if (at !== from) put(moveCard(cards, from, at));
  };
  const place = cards.indexOf(pick);
  const stride = phone ? 45 : 82;
  const label = `Cards ${cards.join(", ")}. ${blind ? "Ready for one run." : names.map((name, i) => name + " needs " + totals[i] + " comparisons").join(". ")}`;
  return <Lesson game={game} tips={tips} reset={() => { stop(); select(1); reset(); }}
    ask="Drag a top card to change all three copies. Each comparison costs one pin. Run a pass to see which pair the brass fingers check."
    working={<>
      <p>Insertion slides one card left until it fits. It pays for the comparison that stops it. Selection scans every remaining card for the smallest, then swaps it into place. Bubble swaps neighbours from left to right and stops after a clean pass.</p>
      <p>These machines count comparisons, whatever the cost of moving a card. Each has 7 + 6 + 5 + 4 + 3 + 2 + 1 = 28 sockets. Dark sockets are comparisons saved.</p>
      {!blind && <><table><thead><tr><th>Pass</th>{ordered.slice(0, 7).map(k => <th key={k}>{k}</th>)}<th>Total</th></tr></thead><tbody>
        {rows.map((row, i) => <tr key={i}><th scope="row">{names[i]}</th>{row.map((r, k) => <td key={k}>{r.compares}</td>)}<td>{totals[i]}</td></tr>)}
      </tbody></table>
      {round > 0 && <><p>Pairs checked in pass {round}, in order. A pair still costs one pin if the cards stay put.</p>
        {rows.map((row, i) => <p key={i}><strong>{names[i]}</strong> · {row[round - 1].checks.map(c => c.pair.join(" and ")).join(", ") || "already stopped"}</p>)}</>}
      </>}
    </>}>
    <Scene lesson="sorting" size={phone ? [360, 552] : [1000, 492]} onRest={game.rest}
      input={machine(cards, round, run.from, run.id, phone, game.won, pick, blind, check)} label={label}>
      {(marks, moving) => <>
        {ordered.map((card, i) => {
          const m = marks[i], at = cards.indexOf(card);
          const occluded = moving && card !== pick && marks.slice(0, 8).some((other, k) => (k + 1 === pick || k > i) && Math.abs(other.x - m.x) < (phone ? 17 : 26));
          const number = !occluded && <text textAnchor="middle" y={phone ? 7 : 10} className="is-strong" style={{ fontSize: phone ? 21 : 29 }}>{card}</text>;
          return movable(card) ? <Handle key={card} x={m.x} y={m.y} hit={phone ? 22 : 36} axis="x" label={`Card ${card}`} now={at + 1} min={1} max={8} text={`place ${at + 1} of 8`}
            onPress={() => select(card)} onStep={dx => move(card, at + dx)}
            onDrag={to => move(card, Math.round((to.x - (phone ? 22.5 : 211)) / stride))}>{number}</Handle>
            : <g key={card} transform={`translate(${m.x} ${m.y})`}>{number}</g>;
        })}
        {names.map((name, j) => {
          const base = 8 + j * 10, sign = marks[base], gear = marks[base + 1];
          const count = sign.v ? `${sign.v} pins` : "Ready";
          return <g key={name} textAnchor="middle">
            <text x={sign.x} y={sign.y + (phone ? 6 : -7)} className="is-light is-strong" style={{ fontSize: phone ? 15 : 19 }}>{name}{phone && ` · ${count}${blind ? "" : " · " + gear.v + " used"}`}</text>
            {!phone && <><text x={sign.x} y={sign.y + 20} className="is-light is-strong">{count}</text>
              <text x={gear.x} y={gear.y + 5} className="is-light is-strong">{blind ? "?" : gear.v}</text></>}
            {ordered.map((key, i) => {
              const m = marks[base + 2 + i];
              if (moving && marks.slice(base + 2, base + 10).some((other, k) => (other.y < m.y || (other.y === m.y && k > i)) && Math.abs(other.x - m.x) < 17 && Math.abs(other.y - m.y) < 20)) return null;
              return <text key={key} x={m.x} y={m.y + 6} className="is-strong" style={{ fontSize: phone ? 17 : 21 }}>{key}</text>;
            })}
          </g>;
        })}
        {!phone && !moving && <text x={95} y={56} textAnchor="middle" className="is-light is-strong">↔ Move</text>}
        {!phone && <text x={913} y={56} textAnchor="middle" className="is-light is-strong">{blind ? "Ready" : `Pass ${round}`}</text>}
      </>}
    </Scene>
    <div className="ls-below">
      <div className="ls-row">
        <button type="button" disabled={locked} className="is-main" onClick={() => final || round === 7 ? play(0, 7) : play(round, round + 1)}>{final ? "Commit and run" : round === 7 ? "Run again" : "Run one pass"}</button>
        <button type="button" disabled={!movable(pick) || place === 0} onClick={() => move(pick, place - 1)}>← {pick}</button>
        <button type="button" disabled={!movable(pick) || place === 7} onClick={() => move(pick, place + 1)}>{pick} →</button>
      </div>
      <Says><p>{blind ? `Card 1 has ${place} larger cards ahead. Insertion spends at least one pin on each of the seven passes.`
        : <>Pass {round}{check ? `, check ${check}` : ""}. {first === 7 ? "Already in order. Bubble stops after one pass." : first === 28 ? "Every socket is full. All three spend 28 pins." : `Card ${late.card} has ${late.larger} larger cards ahead. Bubble moves it left once per pass.`} <strong>{first} · 28 · {last} pins in total.</strong></>}</p></Says>
    </div>
    <More label="Inspect a pass">
      {!final && !locked && <>
        <Range label="Show round" value={round} min={0} max={7} step={1} onChange={p => { stop(); set({ round: p }); }} />
        {!!round && <Range label="Check within pass" min={0} max={Math.max(...rows.map(row => row[round - 1].compares))} value={check} step={1}
          format={v => v ? String(v) : "end"} onChange={v => { stop(); inspect(v); }} />}
        <button type="button" onClick={() => play(0, 7)}>Run all passes</button>
        {game.at === null && <>
          <button type="button" onClick={() => put(shuffle())}>Shuffle</button>
          <button type="button" onClick={() => put(ordered)}>In order</button>
          <button type="button" onClick={() => put(ordered.toReversed())}>Back to front</button>
        </>}
      </>}
      <p>Tap a card to select it, then use the arrows. The brass fingers hold the last pair compared. Gold pins were used this pass, white pins come later and dark sockets stay empty.</p>
    </More>
  </Lesson>;
}
