"use client";

import { useState } from "react";
import { Lesson, More, Press, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import { memoryTrace, recurrentPulse } from "./intervention";
import { round, type State } from "./tide";

const tips = [
  { title: "One fill", prompt: "Follow the oil down the line from lamp 0.", observe: "Each step keeps four fifths. The flame above gets shorter as the oil falls." },
  { title: "Close a shutter", prompt: "Compare lamp 3 with lamp 4.", observe: "The shutter hides the flame, but the oil below still feeds lamp 4." },
  { title: "Empty the lamp", prompt: "Look below the dark windows.", observe: "Emptying lamp 3 leaves nothing for later lamps. White rings show the previous levels." },
  { title: "Keep more", prompt: "Follow the oil past the shutter to the last lamp.", observe: "With 95% kept each time, almost seven tenths of the first fill survives." },
  { title: "A late drain", prompt: "Compare lamps 5, 6 and 7.", observe: "Only lamp 6 and its successors lose their oil. The earlier lamps keep theirs." },
];
const fmt = (v: number) => v && v < .01 ? "<.01" : String(+v.toFixed(2));
const pct = (v: number) => Math.round(100*v) + "%";

export default function Tidefall({ state, set, reset }: { state: State; set: (next: Partial<State>) => void; reset: () => void }) {
  const small = useNarrow(), { t, f, mode } = state;
  const [sent, send] = useState(false);
  const cells = memoryTrace(f, t, mode), simple = recurrentPulse(f);
  const game = useGame("rnn-lstm", replay => [0,1,2].map(i => {
    const { start, win, low, high } = round(i, replay);
    const band = `${pct(low)} to ${pct(high)}`;
    return {
      name: ["Hide", "Reserve", "Night run"][i],
      start: () => { send(false); set(start); },
      goal: [`Darken lamp ${start.t} for one step. Keep lamp ${start.t + 1} alight.`,
        `Save oil for one step so the last lamp reaches the gold band (${band}). Each step usually keeps ${pct(start.f)}.`,
        `Choose how much oil passes each step. Send ${band} of the first fill to lamp 7 past a shut window.`][i],
      won: win(state, sent),
      lost: i === 2 && sent && !win(state, sent) && `Seven passes at ${pct(f)} left ${pct(cells[7].c)}. Pass ${cells[7].c < low ? "more" : "less"} each time to land at ${band}.`,
      why: i === 0 ? `The shutter hid the flame. The store kept ${fmt(cells[t].c)}, so lamp ${t+1} still shows ${fmt(cells[t+1].h)}.`
        : `${i === 1 ? "One full pass leaves six reductions" : "A shutter costs no oil"} so ${pct(f)} kept ${i === 1 ? "six" : "seven"} times leaves ${pct(cells[7].c)}.`,
    };
  }));
  const final = game.at === 2, aim = round(game.at ?? 0, game.replay);
  const held = final && !sent, free = game.at === null, locked = game.won || final && sent;
  const change = (mode: number, step = t) => { if (!locked && !final) set({ t: step, mode }); };
  const reading = held ? "Only lamp 0 is filled." : `Lamp ${t} shows ${fmt(cells[t].h)} and holds ${fmt(cells[t].c)}. Lamp ${t+1} shows ${fmt(cells[t+1].h)}.`;
  const share = <Range label="Oil passed each step" min={0} max={1} step={.05} value={f} format={pct} onChange={f => set({ f })} />;
  return <Lesson game={game} tips={tips} reset={reset}
    ask="Each lamp shows one step in a network’s memory. Tap a flame to hide it. Does the oil underneath still reach the next lamp?"
    working={held ? <p>Lamp 0 starts full. Multiply by the retained fraction seven times to find the last oil depth. The flame shows tanh of the oil depth when the shutter is open.</p> : <>
      <p>The oil depth is memory c. Each lamp is a snapshot of the same store at a later step. Beginning at 1, each step retains f times the previous depth. Nothing new is added. The flame height uses the same scale and shows o × tanh(c), with o = 0 for a shut window and 1 otherwise. The shutter changes the view without using oil.</p>
      <p>We set the gates by hand. An LSTM normally learns gates from the input and previous output, so later gates can also change. In general cₜ = fₜcₜ₋₁ + iₜgₜ. Here the new write iₜgₜ is zero after the first pulse.</p>
      <div style={{overflowX:"auto"}}><table><thead><tr>{["Step","Keeps","Open","Memory","Shown","Simple RNN"].map(h => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{cells.map((a,i) => <tr key={i}><td>{i}</td><td>{a.f}</td><td>{a.o}</td><td>{+a.c.toPrecision(5)}</td><td>{+a.h.toPrecision(5)}</td><td>{+simple[i].toPrecision(5)}</td></tr>)}</tbody></table></div>
      <p>The simple network starts at tanh(1) and feeds its output back through tanh({f} × previous output). It has no separate store.</p>
    </>}>
    <Scene lesson="rnn-lstm" size={small ? [360, 393] : [1000, 494]} onRest={game.rest}
      input={[+small, held ? 0 : f, t, mode, +(final && sent), +game.won, aim.low, aim.high]} label={reading}>
      {marks => cells.map((cell,i) => {
        const wick = marks[4*i], tank = marks[4*i+1], step = small ? 45 : 121;
        const numbers = <g className="is-strong ls-halo" textAnchor="middle" style={{pointerEvents:"none"}}>
          <text x={wick.x} y={wick.y-(small ? 110 : 155)}>{i}</text>
          <text x={wick.x} y={wick.y+6}>{held && i ? "?" : fmt(wick.v)}</text>
          <text x={tank.x} y={tank.y+9} style={{fill:"#1f5d49"}}>{held && i ? "?" : fmt(tank.v)}</text>
        </g>;
        return <g key={i}>{numbers}
          {i>0 && i<7 && !locked && !final && <Press label={`Window at step ${i}, shows ${fmt(cell.h)}`} pressed={!cell.o} x={wick.x} y={wick.y}
            onPress={() => change(cell.o ? 1 : 0,i)}><rect x={-step/2} y={small ? -98 : -140} width={step} height={small ? 112 : 155} fill="transparent" /></Press>}
        </g>;
      })}
    </Scene>
    <div className="ls-below">
      <div className="nb-row">
        {(game.won || game.lost) && <button onClick={game.leave}>Look around</button>}
        {final ? <>{held && share}<button disabled={sent} onClick={() => send(true)}>Send oil</button></> :
          ["Open", "Shut", "Drain", "Keep all"].map((name,i) => <button key={name} aria-pressed={mode === i} disabled={locked} onClick={() => change(i)}>{name} {t}</button>)}
      </div>
      <Says>{held ? "Seven passes. A shutter hides only the flame." : <>{reading} {mode === 2 ? "No oil enters later lamps." : mode === 1 ? "The shutter costs no oil." : `Normally each step keeps ${pct(f)}.`}</>}</Says>
    </div>
    {free && <More>{share}<Range label="Lamp to change" min={1} max={6} step={1} value={t} onChange={t => set({t})} /></More>}
  </Lesson>;
}
