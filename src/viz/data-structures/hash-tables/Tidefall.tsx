"use client";

import { useRef, useState } from "react";
import { Handle, Lesson, More, pointIn, Press, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Painted } from "@/viz/kit/paint/Painted";
import { align, draw, plaque, slateY } from "./draw";
import type { spec } from "./Explorer";
import { parcels, stock } from "./model";
import { digits, order, search, teeth, wheelInput } from "./tide";

type State = Record<keyof typeof spec, number>;
type Props = { state: State; set: (patch: Partial<State>) => void; reset: () => void };
const tips = [
  { title: "A crowded bay", prompt: "Run the code for 5410 and watch the owl climb.", observe: "Eight codes add to 10. The wheel finds bay 0 straight away, but 5410 is the eighth parcel." },
  { title: "Multiply first", prompt: "Follow the four totals with the red wheel at ×2.", observe: "5 becomes 14, then 29, then 58. Bay 8 comes to the front. No bay has more than two parcels." },
  { title: "Ten teeth", prompt: "With ×10, tap any of the first three digits.", observe: "Multiplying by ten clears the units digit before the next digit arrives. Only the last one chooses the bay." },
  { title: "A missing parcel", prompt: "Run 1900. Read the stack from the bottom.", observe: "The last label in bay 0 is 5410. None matches, so the search ends there." },
  { title: "An empty bay", prompt: "Look where 5000 stops at ×2.", observe: "Its total is 40. Bay 0 is empty, so the owl reads no labels." },
];
const labels = (n: number) => n === 1 ? "1 label" : `${n} labels`;

export default function Tidefall({ state, set, reset }: Props) {
  const phone = useNarrow(), code = digits(state.code), { times } = state;
  const { all, shelf: bay, row, sums, found, read, fullest } = search(code, times);
  const [grip, hold] = useState(0);
  const drag = useRef({ dx: 0, dy: 0, angle: 0, value: times });
  const layer = useRef<SVGGElement>(null);
  const [running, setRunning] = useState(false);
  const [leaf, inspect] = useState<{ key: string; n: number } | null>(null);
  const [serial, startRun] = useState(0), [pick, choose] = useState(0), [sent, send] = useState(false);
  const key = `${code}-${times}`, n = leaf?.key === key ? Math.min(leaf.n, read) : read;
  const act = (patch: Partial<State>) => { setRunning(false); inspect(null); set(patch); };
  const run = () => { setRunning(true); inspect(null); startRun(serial + 1); };
  const game = useGame("hash-tables", replay => [0, 1, 2].map(i => {
    const { start, done, limit } = order(i, replay);
    const won = done(code, times, sent ? pick : null);
    return {
      name: ["Unjam", "Skip", "Dispatch"][i], start: () => { act(start); send(false); choose(0); }, won,
      goal: i === 0 ? `Eight parcels jam one bay. Turn the red wheel to leave at most ${limit} in every bay.`
        : i === 1 ? "Send this missing code to an empty bay. Turn the last digit until the owl skips every label."
        : `Collect ${digits(start.code)} in one stop. Use ×${start.times} before each addition. Pick a bay, then dispatch.`,
      lost: i === 2 && sent && !won && `You chose bay ${pick}. The final total is ${sums[2]} × ${times} + ${code[3]} = ${sums[3]}, so the parcel is in bay ${bay}.`,
      why: i === 0 ? `With ×${times}, digit order matters. The largest stack fell from eight to ${fullest}. ${code} now takes ${labels(read)}.`
        : i === 1 ? `${code} gives ${sums[3]}. Bay ${bay} is empty, so one stop and no labels rule it out.`
        : `${sums[3]} ends in ${bay}. Only bay ${bay} needed checking. The owl read ${labels(read)} to find ${code}.`,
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
  const multi = (next: number) => act({ times: Math.max(1, Math.min(10, Math.round(next))) });
  const message = running ? `Reading ${code}. Multiply by ${times}, then add each digit.` : aim ? `Bay ${pick} selected. Which digit will the last total end in?`
    : !read ? `Bay ${bay} is empty. No labels to read. ${code} is missing.`
    : n < read ? `Bay ${bay}, label ${n} reads ${row[n - 1]}. No match yet. Read the next label.`
    : `Bay ${bay}. ${found ? "Found " + code + " after " + labels(read) : "Read " + labels(read) + " without finding " + code}. Largest stack ${fullest}.`;
  const tapBay = (i: number) => aim ? choose(i) : act({ code: +all[i][0] });
  const digitLabel = (i: number) => `Digit ${i + 1} is ${code[i]}. Make it ${(+code[i] + 1) % 10}`;
  const bayLabel = (i: number) => aim ? `Choose bay ${i}` : `Bay ${i}, look for ${all[i][0]}`;
  const hit = phone ? 27 : 32;
  return <Lesson className="tf-paper hash-yard" reset={() => { inspect(null); reset(); }} game={game} tips={tips}
    ask="The last digit of the total picks a bay. Press Run code to watch the owl read the labels."
    working={<>
      <p>Start at zero. Multiply the running total by {times}, then add the next digit.
        {aim ? " Use the last digit of the final total to choose a bay." :
          ` For ${code} the totals are ${sums.join(", ")}. Dividing ${sums[3]} by 10 leaves remainder ${bay}. That’s the bay number.`}</p>
      <p>This rule is a hash function. Each bay is a bucket. When two codes land in the same bucket, that’s a collision.
        The first parcel sits at the bottom. The owl reads upwards until it finds the code or runs out of labels.</p>
      {!aim && <><p>Bay {bay} holds {row.join(", ") || "no parcels"}. {message}</p>
        <table><thead><tr><th>Multiplier</th>{all.map((_, i) => <th key={i}>{i + 1}</th>)}</tr></thead>
          <tbody><tr><th>Largest stack</th>{all.map((_, i) => <td key={i}>{Math.max(...stock(parcels, i + 1).map(r => r.length))}</td>)}</tr></tbody></table></>}
    </>}>
    <style>{`
      .hash-yard .ls-below .ls-row > .nb-range {flex: 0 1 130px}
      .hash-yard .ls-below .ls-row {flex-wrap: nowrap}
      .hash-yard .ls-below button {white-space: nowrap}
      .hash-yard .ls-more button {min-width: 44px}
      @media(min-width:901px) {
        .hash-yard .ls-below {min-height: 88px}
        .hash-yard .ls-stage .ls-ask {min-height: 61px}
      }
      @media(max-width:700px) {
        .hash-yard .ls-below .ls-row > .nb-range {flex: 1 1 100px; min-width: 94px}
        .hash-yard .ls-below .ls-row {flex-wrap: wrap}
        .hash-yard .ls-below {min-height: 116px}
      }
    `}</style>
    <Painted scene="hash-tables" lesson="hash-tables" size={[phone ? 360 : 1000, 500]} draw={look => {
        draw(look);
        align(layer.current, look.marks, look.phone);
      }} onRest={() => { setRunning(false); game.rest(); }}
      input={wheelInput(phone, state.code, times, n, game.won, aim ? pick : -1, serial, turn ? grip : 0)}
      label={`Look for ${code}. Multiply by ${times} before adding each digit. ${aim ? "" : "Totals " + sums.join(", ") + ". "}${message}`}>
      {m => {
        const gear = m[0], phase = m[9].v, stop = m[48], belt = m[47].v;
        const spin = m[phase * 2].v;
        const fields = (step: number) => [sums[step - 2] ?? 0, "×", times, "+", code[step - 1], "=", sums[step - 1]].map(String);
        const last = fields(phase === 1 ? 4 : phase - 1);
        const font = phone ? 14 : 20, sy = slateY(m[1].y, m[46].v);
        const chalk = { className: "paint-name", style: { fontSize: font, strokeWidth: 1.5 } };
        const crank = <text className="paint-name" dy=".33em" style={{ fontSize: phone ? 16 : 24 }}>×{times}</text>;
        return <g ref={layer} textAnchor="middle">
          {turn ? <g onPointerDownCapture={event => {
            const p = pointIn(event.currentTarget.ownerSVGElement!, event);
            if (!p) return;
            const dx = p.x - gear.x, dy = p.y - gear.y;
            drag.current = { dx, dy, angle: Math.atan2(dy, dx), value: times };
          }} onLostPointerCapture={() => hold(0)} onPointerUpCapture={() => hold(0)} onPointerCancel={() => hold(0)}>
            <Handle x={gear.x} y={gear.y} hit={phone ? 35 : 59} axis="y" min={1} max={10} now={times} text={`multiply by ${times}`} label="Red multiplier"
              onDrag={to => {
                const d = drag.current;
                const angle = Math.atan2(to.y - gear.y + d.dy, to.x - gear.x + d.dx);
                const next = Math.hypot(d.dx, d.dy) < (phone ? 15 : 24) ?
                  d.value + (gear.y - to.y) / (phone ? 12 : 19) : d.value + teeth(d.angle, angle);
                const value = Math.max(1, Math.min(10, next));
                if (Math.hypot(d.dx, d.dy) >= (phone ? 15 : 24)) Object.assign(d, { angle, value });
                hold(value);
                if (Math.round(value) !== times) multi(value);
              }} onStep={(_, d) => multi(times + d)}
              onPress={() => multi(times % 10 + 1)}>
              <circle className="ls-hit" r={28} cx={phone ? 40 : 78}
                transform={`rotate(${(gear.v - 1) * 36})`} />{crank}</Handle>
          </g> : <g transform={`translate(${gear.x} ${gear.y})`}>{crank}</g>}
          {[...code].map((digit, i) => {
            const p = m[1 + 2 * i], drum = m[2 + 2 * i], spin = drum.v;
            const roll = spin < .5 ? spin : spin - 1;
            const face = <text className="raft-name" dy=".34em" y={roll * (phone ? 20 : 35)}
              style={{ fontSize: phone ? 25 : 36, fill: "#301a25", stroke: "none", opacity: 1 - Math.abs(roll) }}>{digit}</text>;
            return <g key={i}>
              {editable(i) ? <Press x={p.x} y={p.y} label={digitLabel(i)} onPress={() => change(i)}>
                <path className="ls-hit" d={`M-${hit} -${hit}h${2 * hit}v${2 * hit}h-${2 * hit}Z`} />{face}</Press>
                : <g transform={`translate(${p.x} ${p.y})`}>{face}</g>}
              <text x={drum.x} y={drum.y + roll * 9} dy=".32em" className="paint-name" data-on={phase === i + 1 || undefined}
                style={{ fontSize: phone ? 14 : 18 }}>
                {aim ? "?" : spin < .5 ? "" : i === 3 ? <>{String(p.v).slice(0, -1)}<tspan textDecoration="underline">{p.v % 10}</tspan></> : p.v}
              </text>
            </g>;
          })}
          <svg x={(m[1].x + m[7].x) / 2 - 125} y={sy - font * .67} width={250} height={font * 1.34} overflow="hidden">
            <g>
              {aim ? <text {...chalk} x={125} y={font * .67} dy=".32em">Total × {times} + digit</text> :
                fields(phase).map((value, i) => {
                  const x = 125 + font * [-4.55, -2.84, -1.39, 0, 1.18, 2.32, 4.36][i];
                  const roll = last[i] !== value && spin < 1;
                  return <g key={i} transform={`translate(${x} ${font * .67})`}>
                    {roll && <text {...chalk} y={-spin * font * 1.34} dy=".32em">{last[i]}</text>}
                    <text {...chalk} y={roll ? (1 - spin) * font * 1.34 : 0} dy=".32em">{value}</text>
                  </g>;
                })}
            </g>
          </svg>
          {all.map((stack, i) => {
            const p = m[10 + i], x = plaque(m, i, phone);
            const face = <text className="paint-name" data-on={stop.v === i || undefined} dy=".32em" style={{ fontSize: phone ? 15 : 20 }}>{i}</text>;
            return <g key={i} data-bay={i} transform={`translate(${x} ${p.y})`}>
              {x !== p.x && <path d={`M${p.x - x} 0H0`} stroke="#ffdb8c" strokeWidth="2" />}
              {aim || (free && stack.length) ? <Press label={bayLabel(i)} pressed={aim ? i === pick : undefined} onPress={() => tapBay(i)}>
                <circle r={hit} className="ls-hit" />{face}</Press>
                : face}
            </g>;
          })}
          {stop.v >= 0 && all[stop.v].map((id, i) => {
            const box = m[20 + parcels.findIndex(p => p === id)];
            return <text key={id} x={box.x} y={box.y} dy=".33em" className="raft-name"
              style={{ fill: "#251521", stroke: "#ffedbf", strokeWidth: 1.3, fontSize: phone ? 13 : 17 }}>{id}</text>;
          })}
          {belt > 0 && belt < 1 && <text data-ticket="" transform={`translate(${stop.x} ${stop.y})`} dy=".32em" className="paint-name" style={{ fontSize: 17 }}>{bay}</text>}
        </g>;
      }}
    </Painted>
    <div className="ls-below"><div className="ls-row">
      {(game.won || game.lost) && <button type="button" onClick={game.leave}>Look around</button>}
      {turn && <Range label="Multiplier" value={times} min={1} max={10} step={1} onChange={multi} format={x => "×" + x} />}
      {free && <button type="button" className="is-main" onClick={run}>Run code</button>}
      {free && read > 1 && <button type="button" disabled={running} onClick={() => inspect({ key, n: n % read + 1 })}>{n === read ? "First label" : "Next label"}</button>}
      {aim && <button type="button" className="is-main" onClick={() => { send(true); run(); }}>Dispatch to {pick}</button>}
      {game.at === 1 && <button type="button" disabled={game.won} onClick={() => change(3)}>Turn last digit</button>}
    </div><Says><p>{message}{!aim && times === 10 && " At ×10 only the last digit matters."}</p></Says></div>
    {(free || aim || turn) && <More label={aim ? "Choose a bay" : free ? "Codes & bays" : "Turn the wheel"}>
      {turn && <div className="ls-row">
        <button type="button" disabled={times === 1} onClick={() => multi(times - 1)}>Multiplier −1</button>
        <button type="button" disabled={times === 10} onClick={() => multi(times + 1)}>Multiplier +1</button>
      </div>}
      {free && <><div className="ls-row">{[...code].map((d, i) =>
        <button key={i} type="button" aria-label={digitLabel(i)} onClick={() => change(i)}>{d} +1</button>)}</div>
        <div className="ls-row">{parcels.map(p => <button key={p} type="button" aria-pressed={p === code} onClick={() => act({ code: +p })}>{p}</button>)}</div></>}
      {(free || aim) && <div className="ls-row">{all.map((stack, i) => aim || stack.length ?
        <button key={i} type="button" aria-label={bayLabel(i)} aria-pressed={aim ? i === pick : undefined} onClick={() => tapBay(i)}>Bay {i}</button> : null)}</div>}
    </More>}
  </Lesson>;
}
