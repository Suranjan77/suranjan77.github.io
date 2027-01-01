"use client";

import { useRef, useState } from "react";
import { Handle, Lesson, More, Press, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import type { spec } from "./Explorer";
import { parcels, stock } from "./model";
import { digits, order, search, wheelInput } from "./tide";

type State = Record<keyof typeof spec, number>;
type Props = { state: State; set: (patch: Partial<State>) => void; reset: () => void };
const tips = [
  { title: "A crowded shelf", prompt: "Run the code for 5410 and watch the reading arm climb.", observe: "Eight codes add to 10. The wheel finds shelf 0 straight away, but 5410 is the eighth parcel." },
  { title: "Multiply first", prompt: "Follow the four totals with the red wheel at ×2.", observe: "5 becomes 14, then 29, then 58. The wheel brings shelf 8 to the foot. No shelf has more than two parcels." },
  { title: "Ten teeth", prompt: "With ×10, tap any of the first three digits.", observe: "Multiplying by ten clears the units digit before the next digit arrives. Only the last one chooses the shelf." },
  { title: "A missing parcel", prompt: "Run 1900. Follow the labels in the centre.", observe: "The last label on shelf 0 is 5410. None matches, so the search ends there." },
  { title: "An empty shelf", prompt: "Look where 5000 stops at ×2.", observe: "Its total is 40. Shelf 0 is empty, so the arm reads no labels." },
];
const labels = (n: number) => n === 1 ? "1 label" : `${n} labels`;

export default function Tidefall({ state, set, reset }: Props) {
  const phone = useNarrow(), code = digits(state.code), { times } = state;
  const { all, shelf, row, sums, found, read, fullest } = search(code, times);
  const initial = useRef(times);
  const [leaf, inspect] = useState<{ key: string; n: number } | null>(null);
  const [serial, startRun] = useState(0), [pick, choose] = useState(0), [sent, send] = useState(false);
  const key = `${code}-${times}`, n = leaf?.key === key ? Math.min(leaf.n, read) : read;
  const act = (patch: Partial<State>) => { inspect(null); set(patch); };
  const run = () => { inspect(null); startRun(serial + 1); };
  const game = useGame("hash-tables", replay => [0, 1, 2].map(i => {
    const { start, done, limit } = order(i, replay);
    const won = done(code, times, sent ? pick : null);
    return {
      name: ["Unjam", "Skip", "Dispatch"][i], start: () => { act(start); send(false); choose(0); }, won,
      goal: i === 0 ? `Eight parcels jam one shelf. Turn the red wheel to leave at most ${limit} on every shelf.`
        : i === 1 ? "Send this missing code to an empty shelf. Tap the last digit to save the clerk every comparison."
        : `Collect ${digits(start.code)} in one stop. Use ×${start.times} before each addition. Pick a shelf, then dispatch.`,
      lost: i === 2 && sent && !won && `You stopped at ${pick}. The final total is ${sums[2]} × ${times} + ${code[3]} = ${sums[3]}, so the parcel is on ${shelf}.`,
      why: i === 0 ? `With ×${times}, digit order matters. The largest stack fell from eight to ${fullest}. ${code} now takes ${labels(read)}.`
        : i === 1 ? `${code} gives ${sums[3]}. Shelf ${shelf} is empty, so one stop and no labels rule it out.`
        : `${sums[3]} ends in ${shelf}. Only shelf ${shelf} needed checking. The arm read ${labels(read)} to find ${code}.`,
    };
  }));
  const free = game.at === null, aim = game.at === 2 && !sent;
  const turn = free || (game.at === 0 && !game.won);
  const editable = (i: number) => free || (game.at === 1 && i === 3 && !game.won);
  const change = (i: number) => {
    const next = [...code];
    next[i] = String((+next[i] + 1) % 10);
    act({ code: Number(next.join("")) });
  };
  const multi = (times: number) => act({ times });
  const note = times === 10 ? " Only the last digit matters at ×10." : "";
  const message = aim ? `Shelf ${pick} ready. The last digit of the total turns the wheel.`
    : !read ? `Shelf ${shelf} is empty. No labels to read. ${code} is missing.`
    : n < read ? `Shelf ${shelf}, label ${n} is ${row[n - 1]}. Keep reading until a match or the end of the stack.`
    : `${labels(read)} on shelf ${shelf}. ${found ? `Found ${code}.` : `No match for ${code}. Stop here.`} The fullest shelf holds ${fullest}.`;
  const width = phone ? 360 : 1000;
  return <Lesson reset={() => { inspect(null); reset(); }} game={game} tips={tips}
    ask="The last digit of the total brings one shelf to the foot of the wheel. Turn the red multiplier to spread the parcels."
    working={<>
      <p>Start with zero. For each digit multiply the last total by {times}, then add the digit. {aim ? "Use the last digit of your answer to choose a shelf." : <>For {code} this gives {sums.join(", ")}. The remainder when {sums[3]} is divided by 10 is {shelf}.</>}</p>
      <p>The rule is a hash function. Two codes sharing a shelf are a collision. Each stack fills from the bottom in arrival order. Reading stops at the first match, or at the end of that shelf.</p>
      {!aim && <><p>Shelf {shelf} holds {row.join(", ") || "no parcels"}. {message}</p>
        <table><thead><tr><th>Multiplier</th>{all.map((_, i) => <th key={i}>{i + 1}</th>)}</tr></thead>
          <tbody><tr><th>Largest stack</th>{all.map((_, i) => <td key={i}>{Math.max(...stock(parcels, i + 1).map(r => r.length))}</td>)}</tr></tbody></table></>}
    </>}>
    <Scene lesson="hash-tables" size={[width, phone ? 519 : 490]} onRest={game.rest}
      input={wheelInput(phone, state.code, times, n, game.won, aim ? pick : -1, serial)}
      label={`Look for ${code}. Multiply by ${times} before adding each digit. ${message}`}>
      {(marks, moving) => {
        const [gear] = marks, hub = marks[9], scanner = marks[32], pointer = marks[33];
        const phase = hub.v, checking = pointer.v;
        return <g className="is-strong" textAnchor="middle">
          {turn ? <g onPointerDownCapture={() => { initial.current = times; }}><Handle x={gear.x} y={gear.y} hit={phone ? 31 : 55} axis="y" min={1} max={10} now={times} text={`multiply by ${times}`} label="Red multiplier"
            onDrag={to => multi(initial.current + (gear.y - to.y) / (phone ? 12 : 19))} onStep={(_, d) => multi(times + d)} onPress={() => multi(times % 10 + 1)}>
            <text className="is-light" y={phone ? 5 : 9} style={{ fontSize: phone ? 16 : 30 }}>×{times}</text>
          </Handle></g> : <text x={gear.x} y={gear.y + 6} className="is-light">×{times}</text>}
          {!phone && turn && <text x={gear.x} y={gear.y + 102} className="ls-halo">↕ Turn or tap</text>}
          {[...code].map((digit, i) => {
            const p = marks[1 + 2 * i], total = marks[2 + 2 * i];
            const face = <text y={phone ? 6 : 11} style={{ fontSize: phone ? 24 : 37 }}>{digit}</text>;
            return <g key={i}>
              {editable(i) ? <Press x={p.x} y={p.y} label={`Digit ${i + 1} is ${digit}. Make it ${(+digit + 1) % 10}`} onPress={() => change(i)}>
                <rect x={phone ? -24 : -36} y={phone ? -24 : -36} width={phone ? 48 : 72} height={phone ? 48 : 72} className="ls-hit" />{face}</Press>
                : <g transform={`translate(${p.x} ${p.y})`}>{face}</g>}
              <text x={total.x} y={total.y + (phone ? 5 : 7)} style={{ fill: total.v ? "#252a23" : "#fff9e8", fontSize: phone ? 15 : 22 }}>{aim || i >= phase ? "?" : total.v && p.v >= 10 ? <>{Math.floor(p.v / 10)}<tspan textDecoration="underline">{p.v % 10}</tspan></> : p.v}</text>
            </g>;
          })}
          <text x={phone ? 180 : 224} y={phone ? 131 : 32} className="ls-halo">{aim ? `Total × ${times} + next digit` : `${sums[phase - 2] ?? 0} × ${times} + ${code[phase - 1]} = ${sums[phase - 1]}`}</text>
          {all.map((stack, i) => {
            const p = marks[10 + i];
            const face = <text className="is-light" y={phone ? 5 : 6} style={{ fontSize: phone ? 14 : 18 }}>{i}</text>;
            return <g key={i} transform={`translate(${p.x} ${p.y})`}>
              {aim || (free && stack.length) ? <Press label={aim ? `Choose shelf ${i}` : `Shelf ${i}, look for ${stack[0]}`} pressed={aim ? i === pick : undefined}
                onPress={() => aim ? choose(i) : act({ code: +stack[0] })}>
                <rect x="-24" y="-25" width="48" height="48" className="ls-hit" />{face}</Press> : face}
            </g>;
          })}
          <g transform={`translate(${hub.x} ${hub.y})`}>
            <text className="is-light" y={phone ? -13 : -19} style={{ fontSize: phone ? 12 : 16 }}>{aim ? "Stop" : checking ? `Label ${checking}` : phase < 4 || moving ? "Total" : "Shelf"}</text>
            <text className="is-light" y={phone ? 13 : 16} style={{ fontSize: phone ? 21 : 30 }}>{aim ? pick : scanner.v >= 0 ? digits(scanner.v) : phase < 4 || moving ? sums[phase - 1] : shelf}</text>
          </g>
        </g>;
      }}
    </Scene>
    <div className="ls-below"><div className="ls-row">
      {(game.won || game.lost) && <button type="button" onClick={game.leave}>Look around</button>}
      {turn && <Range label="Before adding a digit, multiply by" value={times} min={1} max={10} step={1} onChange={multi} />}
      {free && <button type="button" className="is-main" onClick={run}>Run code</button>}
      {free && read > 1 && <button type="button" onClick={() => inspect({ key, n: n % read + 1 })}>{n === read ? "First label" : "Next label"}</button>}
      {aim && <button type="button" className="is-main" onClick={() => { send(true); run(); }}>Dispatch to {pick}</button>}
      {game.at === 1 && <button type="button" disabled={game.won} onClick={() => change(3)}>Turn last digit</button>}
    </div><Says><p>{message}{!aim && note}</p></Says></div>
    {free && <More label="Find a parcel">
      <div className="ls-row">{parcels.map(p => <button key={p} type="button" aria-pressed={p === code} onClick={() => act({ code: +p })}>{p}</button>)}</div>
      <p>Tap a digit to change it. Tap a shelf to look for the first parcel on it.</p>
    </More>}
  </Lesson>;
}
