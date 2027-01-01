"use client";

import { useEffect, useRef, useState } from "react";
import { Lesson, More, Press, Says, useNarrow } from "@/viz/kit/Lesson";
import { roundsWon, useWon } from "@/features/tidefall/progress";
import { useGame } from "@/viz/kit/scene/Game";
import { Painted } from "@/viz/kit/paint/Painted";
import { draw } from "./draw";
import { balanced, call, chimes, clock, encode, keys } from "./tide";

const tips = [
  { title: "Seven landings", prompt: "Press 18:00 to repeat the climb.", observe: "Each new alarm was later than the last. Every flight goes right. The ringer checks all seven bells." },
  { title: "Middle first", prompt: "Press 18:00 and watch the earlier bells.", observe: "At 09:00 the ringer can rule out all three earlier alarms. Now 18:00 takes three checks." },
  { title: "First bell", prompt: "Find 09:00.", observe: "It went in first. The search ends at the lowest bell." },
  { title: "Reverse order", prompt: "Press 05:00.", observe: "Every turn goes left. The climb still takes seven checks." },
  { title: "Three spaces left", prompt: "Press a green + key to add a bell.", observe: "The ringer follows the earlier or later flight at each fork. The old bells keep their places." },
];

const count = (n: number) => n + (n === 1 ? " check" : " checks");

// A single struck bronze sound. Only a deliberate key press starts audio.
function Ring({ audio, alarm }: { audio: AudioContext | null; alarm: number }) {
  useEffect(() => {
    if (!audio || audio.state !== "running") return;
    const t = audio.currentTime;
    for (const [ratio, strength, decay] of [[1,.042,1.3],[2.01,.033,1],[2.69,.017,.68],[4.13,.012,.32],[5.45,.01,.14]]) {
      const tone = audio.createOscillator(), gain = audio.createGain();
      tone.frequency.value = (205 + alarm*19)*ratio;
      gain.gain.setValueAtTime(0,t);
      gain.gain.linearRampToValueAtTime(strength,t+.006);
      gain.gain.exponentialRampToValueAtTime(.00001,t+decay);
      tone.connect(gain).connect(audio.destination);
      tone.start(t);
      tone.stop(t+decay);
    }
  }, [audio,alarm]);
  return null;
}

type Props = { order: number[]; look: number; set: (state: { order: number; look: number }) => void; reset: () => void };
export default function Tidefall({ order, look, set, reset }: Props) {
  const wins = roundsWon(useWon()["search-trees"]);
  const phone = useNarrow(), [strike, release] = useState(0);
  const [audio, sound] = useState<AudioContext | null>(null), [muted, mute] = useState(false);
  const context = useRef<AudioContext | null>(null);
  useEffect(() => () => { void context.current?.close(); }, []);
  const { path, gates, deep, input } = chimes(order, look);
  const trace = path.map(clock).join(" → ");
  function load(next: number[], key: number, ring = false) {
    if (ring && !muted && typeof AudioContext !== "undefined") {
      context.current ??= new AudioContext();
      void context.current.resume().catch(() => {});
      sound(context.current);
    } else sound(null);
    release(n => n + 1);
    set({ order: encode(next), look: key });
  }
  const game = useGame("search-trees", replay => ["Ring", "Shorten", "Second beat"].map((name, round) => {
    const { start, target, won, queue } = call(replay, round);
    const hit = won(order, look);
    return { name, start: () => load(start, start.at(-1) ?? 0), won: hit,
      goal: round === 0 ? `Press ${clock(target)}. Watch the ringer turn left for earlier times or right for later ones.`
        : round === 1 ? `Ring ${clock(target)}. Change the order so every bell takes at most three checks.`
        : `Ring ${clock(target)} on check 2. Pick the first bell. The others go up automatically, ${queue[0] === 1 ? "earliest" : "latest"} first.`,
      lost: round === 2 && order.length === 7 && !hit && (path.length === 1
        ? `${clock(target)} went in first. Pick a different first bell so the ringer needs a second check.`
        : `${trace} took ${count(path.length)}. The first bell added on the target’s side gets checked second.`),
      why: round === 1 ? `With ${clock(order[0])} first, three fit on each side. The longest climb takes ${count(deep)}.`
        : `${trace}. The ringer reached ${clock(target)} in ${count(path.length)}.` };
  }));
  const last = game.at === 2, locked = (last && order.length > 0) || game.won;
  function press(k: number) {
    if (locked) return;
    const trial = call(game.replay, 2);
    if (last) load(trial.load(k), trial.target, true);
    else load(order.includes(k) ? order : [...order, k], k, true);
  }
  const target = game.at === 1 ? call(game.replay, 1).target : 7;
  const action = (k: number) => (order.includes(k) ? "Find " : "Add ") + clock(k);
  const face = (k: number) => phone ? clock(k).slice(0,2) : clock(k);
  const empty = "Press a green + key. The first bell goes on the lowest landing.";
  return <Lesson game={game} tips={tips} reset={reset} className="tf-paper"
    ask={look ? "Press an alarm key. Earlier times go left, later times go right. Try Middle first to shorten the climb." : empty}
    working={<>
      <p>The first alarm is the root of a binary search tree. The ringer starts there. A match ends the search. For an earlier alarm, go left and skip the whole right branch. For a later one, go right and skip the left branch.</p>
      <p>To add an alarm, follow the same rule until a flight is missing. Put the new bell there. Each landing adds one comparison, however long the flight. The lanes show the order of the times, not the hours between them.</p>
      <p>Added in this order — {order.map(clock).join(", ") || "none yet"}. A tree with h levels holds at most 2ʰ − 1 bells. Three levels can hold 1 + 2 + 4 = 7.</p>
      <table><thead><tr><th>Alarm</th><th>Checks</th><th>Possible range</th></tr></thead><tbody>{order.map(k => {
        const [n, a, b] = gates[k - 1];
        return <tr key={k}><th scope="row">{clock(k)}</th><td>{n}</td><td>{clock(a)} to {clock(b)}</td></tr>;
      })}</tbody></table>
    </>}>
    <Painted scene="search-trees" lesson="search-trees" draw={draw} size={[phone ? 360 : 1000,500]} onRest={game.rest}
      input={input(phone,strike,wins)} label={look ? `${clock(look)} rings after ${count(path.length)}. ${trace}. Longest climb takes ${count(deep)}.` : empty}>
      {marks => <g textAnchor="middle">
        {marks[29].v>=.06 && marks[29].v<.5 && !muted && <Ring audio={audio} alarm={look} />}
        {keys.map((k,i) => {
          const [key, floor, swing] = marks.slice(i*4,i*4+3), fitted = order.includes(k);
          const cap = <text y={6} className="paint-name" data-on={look===k || undefined} style={{fontSize:phone?16:19}}>{fitted ? "" : "+"}{face(k)}</text>;
          const ringer = marks[28], tag = floor.y+(phone?22:27);
          const near = Math.abs(ringer.x-floor.x)<(phone?31:56) && ringer.y>tag-14 && ringer.y<tag+(phone?51:73);
          const summit = floor.v===7 && !phone;
          const checkX = floor.x+(summit?Math.sign(ringer.v)*38:0);
          const checkY = floor.y-(phone?57:summit?54:74);
          const passing = Math.abs(ringer.x-checkX)<(phone?31:39) && ringer.y>checkY-12 && ringer.y<checkY+(phone?55:80);
          return <g key={k}>
            {locked ? <g transform={`translate(${key.x} ${key.y})`}>{cap}</g> :
              <Press x={key.x} y={key.y} label={action(k)} onPress={() => press(k)} pressed={look===k}>
                <path d={phone ? "M-26.1 -27h52.2v54h-52.2Z" : "M-56 -23h112v46h-112Z"} fill="transparent" />{cap}
              </Press>}
            {!!floor.v && tag<387 && !near && <text x={floor.x} y={tag} className="paint-name" style={{fontSize:phone?14:16}}>{face(k)}</text>}
            {swing.v>0 && !passing && <text x={checkX} y={checkY} className="paint-name" data-on="" style={{fontSize:phone?15:18}}>#{swing.v}</text>}
          </g>;
        })}
      </g>}
    </Painted>
    <div className="ls-below" style={{ minHeight: 60 }}>
      {!last && <div className="ls-row">
        <button type="button" className="is-main" disabled={locked} onClick={() => load(balanced,target,true)}>Middle first</button>
        <button type="button" disabled={locked || !order.length} onClick={() => load([],0)}>Empty</button>
        <button type="button" disabled={locked} onClick={() => load(keys,target,true)}>Time order</button>
      </div>}
      <Says><p>{look ? <><strong>{count(path.length)}</strong> · {trace}. {order.length<7 ? "Press + to add a bell." : `Longest climb takes ${count(deep)}.`}</> : last ? "The first bell sets the fork." : "The ringer starts at the first bell you add. Each landing adds one check."}</p></Says>
    </div>
    <More label="Alarm keys">
      <p>{order.length ? `Start at ${clock(order[0])}. The numbers count checks.` : "Choose the first alarm."}</p>
      {keys.map(k => <button key={k} type="button" disabled={locked} onClick={event => {
        // The drawer covers the later times on a laptop. Clear it for the climb.
        const drawer = event.currentTarget.closest("details");
        if (drawer) {
          drawer.open = false;
          drawer.querySelector("summary")?.focus();
        }
        press(k);
      }}>{action(k)}{order.includes(k) && " · "+count(gates[k-1][0])}</button>)}
      <button type="button" aria-pressed={muted} onClick={() => mute(!muted)}>Mute bell</button>
    </More>
  </Lesson>;
}
