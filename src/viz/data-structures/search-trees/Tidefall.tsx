"use client";

import { useState } from "react";
import { Lesson, More, Press, Says, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import { balanced, call, chimes, clock, encode, keys } from "./tide";

const tips = [
  { title: "Seven shutters", prompt: "Tap 18:00 to drop the striker again.", observe: "Each alarm was added later than the last. The striker has to pass every shutter." },
  { title: "Middle first", prompt: "Follow the gold path down to 18:00.", observe: "09:00 rules out the three earlier alarms at once. The same search takes three checks." },
  { title: "First strike", prompt: "Find 09:00 in the cabinet.", observe: "It went in first. Its bell catches the striker before any shutter opens." },
  { title: "Reverse order", prompt: "Drop the striker at 05:00.", observe: "Every check sends it through the earlier side. There are still seven checks." },
  { title: "Three spaces left", prompt: "Fit the remaining alarms with the green keys.", observe: "Each bell fits under the shutter for its own range. Those already in place stay put." },
];

type Props = { order: number[]; look: number; set: (state: { order: number; look: number }) => void; reset: () => void };
export default function Tidefall({ order, look, set, reset }: Props) {
  const phone = useNarrow(), [strike, release] = useState(0);
  const { path, gates, deep } = chimes(order, look);
  function load(next: number[], key: number) {
    release(n => n + 1);
    set({ order: encode(next), look: key });
  }
  const game = useGame("search-trees", replay => ["Ring", "Shorten", "Second beat"].map((name, round) => {
    const { start, target, won, queue } = call(replay, round);
    const hit = won(order, look);
    return { name, start: () => load(start, start.at(-1) ?? 0), won: hit,
      goal: round === 0 ? `Press the key for ${clock(target)} to ring its bell. Watch which shutters let the striker through.`
        : round === 1 ? `Ring ${clock(target)} again. Rebuild the cabinet so every bell rings within three checks.`
        : `Ring ${clock(target)} on the second check. Choose the first bell. The rest load automatically, ${queue[0] === 1 ? "earliest" : "latest"} first.`,
      lost: round === 2 && order.length === 7 && !hit && `The striker took ${path.length} checks through ${path.map(clock).join(" → ")}. The first bell on the target’s side is checked second.`,
      why: round === 1 ? `With ${clock(order[0])} first, three alarms fit on each side. Even the deepest bell takes only ${deep} checks.`
        : `${path.map(clock).join(" → ")}. The striker passed ${path.length - 1} ${path.length === 2 ? "shutter" : "shutters"} before it struck ${clock(target)}.` };
  }));
  const last = game.at === 2, locked = (last && order.length > 0) || game.won;
  function press(k: number) {
    if (locked) return;
    const trial = call(game.replay, 2);
    if (last) load(trial.load(k), trial.target);
    else load(order.includes(k) ? order : [...order, k], k);
  }
  const target = game.at === 1 ? call(game.replay, 1).target : 7;
  const trace = path.map(clock).join(" → ");
  return <Lesson game={game} tips={tips} reset={reset}
    ask="Tap an alarm key. Each shutter checks one time and opens on the earlier or later side. Try the middle alarm first to shorten the fall."
    working={<>
      <p>The first alarm becomes the root of a binary search tree. Every earlier alarm goes left, every later one right. Repeat at the next shutter. An exact match stops the search.</p>
      <p>The seven lanes show rank, with equal spacing between consecutive alarms. A shutter spans all possible ranks on its side. One storey is one comparison, regardless of how many hours separate the alarms.</p>
      <p>Insertion order: {order.map(clock).join(", ") || "empty"}. A tree of height h holds at most 2ʰ − 1 alarms. Three levels can hold seven.</p>
      <table><thead><tr><th>Alarm</th><th>Comparisons</th><th>Possible range</th></tr></thead><tbody>{order.map(k => {
        const [n, a, b] = gates[k - 1];
        return <tr key={k}><th scope="row">{clock(k)}</th><td>{n}</td><td>{clock(a)} to {clock(b)}</td></tr>;
      })}</tbody></table>
    </>}>
    <Scene lesson="search-trees" size={phone ? [360, 500] : [1000, 500]} onRest={game.rest}
      input={[+phone, look, +game.won, strike, ...gates.flat()]} label={look ? `${clock(look)} rings after ${path.length} ${path.length === 1 ? "check" : "checks"}. ${trace}. Deepest bell takes ${deep}.` : "Empty cabinet. The first alarm you fit will be checked first."}>
      {(marks, moving) => keys.map((k, i) => {
        const key = marks[i * 2], bell = marks[i * 2 + 1], fitted = order.includes(k);
        const face = phone ? clock(k).slice(0, 2) : clock(k);
        const cap = <text y={6} className={fitted ? "is-strong" : "is-strong is-light"} textAnchor="middle" style={{ fontSize: phone ? 15 : 19 }}>{fitted ? "" : "+"}{face}</text>;
        return <g key={k}>
          {locked ? <g transform={`translate(${key.x} ${key.y})`}>{cap}</g> : <Press x={key.x} y={key.y} label={`${fitted ? "Find" : "Add"} ${clock(k)}`} onPress={() => press(k)} pressed={look === k}>
            <rect x={phone ? -22 : -52} width={phone ? 44 : 104} y={-22} height={44} fill="transparent" />{cap}
          </Press>}
          {bell.v > 0 && fitted && <g transform={`translate(${bell.x} ${bell.y})`}>
            <text y={6} textAnchor="middle" className="is-strong" style={{ fontSize: phone ? 14 : 16 }}>{clock(k).slice(0, 2)}</text>
            {!moving && path.includes(k) && !phone && <text x={k === 7 ? -44 : 44} y={-16} textAnchor="middle" className="ls-halo is-strong" style={{ fontSize: 15 }}>#{path.indexOf(k) + 1}</text>}
          </g>}
        </g>;
      })}
    </Scene>
    <div className="ls-below">
      <div className="ls-row">
        {!last && <>
          <button type="button" className="is-main" disabled={locked} onClick={() => load(balanced, target)}>Middle one first</button>
          <button type="button" disabled={locked || !order.length} onClick={() => load([], 0)}>Empty the tree</button>
          <button type="button" disabled={locked} onClick={() => load(keys, target)}>Add in time order</button>
        </>}
      </div>
      <Says><p>{look ? <><strong>{path.length} {path.length === 1 ? "check" : "checks"}</strong> · {trace}. {order.length < 7 ? "Tap + to fit another bell." : `Deepest bell takes ${deep}.`}</> : "Tap a green key. The first bell catches its striker in one check."}</p></Says>
    </div>
    <More label="Check each bell"><p>Every search starts at {order.length ? clock(order[0]) : "the first alarm you add"}.</p>
      {order.map(k => <button key={k} type="button" disabled={locked} onClick={() => press(k)}>{clock(k)} · {gates[k - 1][0]}</button>)}
    </More>
  </Lesson>;
}
