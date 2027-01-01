"use client";

import { useState } from "react";
import { Lesson, More, Press, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import { bottom, error, inside, slope } from "./experiment";
import { challenge, picture, race, type State } from "./tide";

const names = ["Plain", "Momentum", "Adam"];
const inks = ["#9a321f", "#2b5480", "#623975"];
const say = (n: number) => String(+n.toFixed(2)).replace("-", "−");
const tips = [
  { title: "First tracks", prompt: "Take a step. Compare the first two lanes.", observe: "Plain and Momentum land together. On the first step neither has any speed saved." },
  { title: "The long shelf", prompt: "Look at the spacing of Plain’s tracks after 20 steps.", observe: "The snow is nearly level here. The slope gives only a tiny push." },
  { title: "Carried along", prompt: "Watch Momentum pass the shelf. Compare its next landing with a fresh start.", observe: "It keeps nine tenths of its last move. Even a small push can carry it past the flags." },
  { title: "Adam on the shelf", prompt: "Compare Adam’s marks with Plain’s.", observe: "Adam scales its average slope by the size of recent slopes. Its steps shrink less on the shelf." },
  { title: "Too far", prompt: "Watch Plain for two more steps, then reduce the step size.", observe: "At size 2 it jumps across the valley and back. A smaller push lets it settle." },
];

export default function Tidefall({ state, set, reset }: { state: State; set: (patch: Partial<State>) => void; reset: () => void }) {
  const narrow = useNarrow(), [compare, show] = useState(false);
  const { selected, count, rate } = state;
  const { runs, now, next, cleared } = race(state), name = names[selected];
  const at = now.at, delta = now.time ? at - runs[selected][now.time - 1].at : 0;
  const game = useGame("gradient-descent-optimisers", index => ["First tracks", "Brake", "Last hop"].map((title, i) => {
    const { initial, target, width, turns, won } = challenge(i, index);
    const end = i === 2 && count === turns;
    return { name: title, start: () => { show(false); set(initial); }, won: won(state),
      goal: i === 0 ? <>Step all three balls. Land Plain’s centre on the gold strip.</>
        : i === 1 ? <>Momentum gets {turns} steps. Reduce the step size to land its centre on the gold strip.</>
        : <>Pick a lane by name. You have one hop to land your ball’s centre on the gold strip.</>,
      lost: end && <>{name} moved {say(delta)} to {say(at)}. The strip starts at {say(target - width)} and ends at {say(target + width)}.</>,
      why: i === 0 ? <>Plain reached {say(at)}. Its latest hop was {say(delta)}, smaller as the slope eased.</>
        : i === 1 ? <>At size {rate}, Momentum’s last hop of {say(delta)} landed at {say(at)}. It adds nine tenths of its previous hop.</>
        : <>{name} moved {say(delta)} to {say(at)}. {selected === 1 ? "Its stored speed carried it into the strip." : "Its average slope still pointed towards the strip."}</> };
  }));
  const free = game.at === null, aim = game.at === 2, finish = challenge(game.at ?? 1, game.replay);
  const locked = game.won || game.lost || (aim && count === finish.turns);
  const pick = (i: number) => { if (!locked && (free || aim)) set({ selected: i }); };
  const size = (v: number) => !locked && set({ rate: +Math.max(.1, Math.min(2, v)).toFixed(1) });
  const full = count === 60 || !inside(next.next.at);
  const focus = selected === 0 ? `Slope ${say(slope(at))} gives a push of ${say(next.move)}.`
    : selected === 1 ? `Keep ${say(next.kept)} and add ${say(next.move - next.kept)} from the slope.`
    : `Adam scales its average slope. Next move ${say(next.move)}.`;
  return <Lesson game={game} tips={tips} reset={() => { show(false); reset(); }}
    ask="Three balls start together. Take a step, then tap a lane name to see how it crosses the flat snow."
    working={<>
      <p>Each lane has the same height at the same setting. Height measures error. The bottom is at {say(bottom)}. Dents mark landings. Only the landings count as steps.</p>
      <p>{name} is at {say(at)}. The slope here is {say(slope(at))}. Step size {rate} gives a plain push of {say(-rate * slope(at))}. Changing the size reruns all previous steps from 0.4.</p>
      <p>Momentum adds 0.9 times the previous move. Adam keeps two averages, retaining 0.9 of its slope average and 0.999 of its squared slope average. At step t, divide by 1 − 0.9ᵗ and 1 − 0.999ᵗ to correct their zero starts.</p>
      <p>Adam multiplies the corrected slope average by −{rate} and divides by the square root of the corrected squared average plus 10⁻⁸. Its steps can shrink or reverse.</p>
      <p>The comparison clears both averages, speed and step number on a copy. {name} would land at {say(cleared.next.at)} with a fresh start and {say(next.next.at)} with its history.</p>
      <table><thead><tr><th>Lane</th><th>Steps</th><th>Setting</th><th>Error</th></tr></thead><tbody>
        {runs.map((run, i) => <tr key={i}><th scope="row">{names[i]}</th><td>{run.length - 1}</td><td>{say(run.at(-1)!.at)}</td><td>{say(error(run.at(-1)!.at))}</td></tr>)}
      </tbody></table>
    </>}>
    <Scene lesson="gradient-descent-optimisers" size={narrow ? [360, 435] : [1000, 500]} onRest={game.rest}
      input={picture(state, narrow, game.at, game.replay, game.won, free && compare)}
      label={`After ${count} steps at size ${rate}. ${runs.map((r, i) => names[i] + " at " + say(r.at(-1)!.at)).join(", ")}. Gold strip centred at ${say(finish.target)}.`}>
      {(marks, moving) => <>
        {names.map((label, i) => {
          const ball = marks[1 + 3 * i], base = marks[3 + 3 * i];
          const words = <text textAnchor="middle" className="is-strong" y={-5} style={{ fill: inks[i], fontSize: narrow ? 15 : 18 }}>{label}<tspan x="0" dy={narrow ? 16 : 18}>{say(ball.v)}</tspan></text>;
          const { x, y } = base;
          return free || aim ? <Press key={label} label={label} pressed={selected === i} x={x} y={y} onPress={() => pick(i)}>
            <rect x={narrow ? -43 : -70} y="-24" width={narrow ? 86 : 140} height="54" fill="transparent" />
            {words}
          </Press> : <g key={label} transform={`translate(${x} ${y})`}>{words}</g>;
        })}
        <text style={{ fontSize: narrow ? 15 : 19 }} x={narrow ? 180 : 500} y={narrow ? 25 : 34} textAnchor="middle" className="ls-halo is-strong">
          Step {Math.floor(marks[10].v)} · size {rate} · {name}
        </text>
        <text x={marks[0].x} y={marks[0].y + (narrow ? 23 : 29)} textAnchor="middle" className="ls-halo is-strong" style={{ fill: "#7a4a00", fontSize: narrow ? 15 : 19 }}>
          {game.at === 0 ? "Aim" : "Bottom"} {say(marks[0].v)}
        </text>
        {!moving && free && compare && <text style={{ fontSize: narrow ? 15 : 19 }} x={narrow ? 180 : 500} y={narrow ? 49 : 64} textAnchor="middle" className="is-strong ls-halo">
          Gold ring {say(next.next.at)} · fresh start {say(cleared.next.at)}
        </text>}
      </>}
    </Scene>
    <div className="ls-below">
      <div className="ls-row">
        {(game.won || game.lost) && <button type="button" onClick={game.leave}>Look around</button>}
        {game.at !== 1 && <button type="button" className="is-main" disabled={locked || full} onClick={() => set({ count: count + 1 })}>{aim ? "Last hop" : "Take a step"}</button>}
        {free && <button type="button" disabled={full} onClick={() => set({ count: Math.min(count + 10, 60) })}>Take ten</button>}
        {!aim && game.at !== 1 && <button type="button" disabled={locked || !count} onClick={() => set({ count: 0 })}>Restart</button>}
        {game.at === 1 && !locked && <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button type="button" disabled={locked || rate === .1} onClick={() => size(rate - .1)}>−0.1</button>
          <Range label="Step size" min={.1} max={2} step={.1} value={rate} onChange={size} />
          <button type="button" disabled={locked || rate === 2} onClick={() => size(rate + .1)}>+0.1</button>
        </div>}
      </div>
      <Says><p>{name} at {say(at)}. {aim ? `Last move ${say(delta)}. Slope here ${say(slope(at))}.`
        : game.at === 1 ? `The last hop moved ${say(delta)}. Changing size replays all ${count} hops.`
        : free && compare ? `Next move ${say(next.move)}. With no memory, ${say(cleared.move)}.`
        : selected === 0 && rate > 1.4 && at > 6.2 ? "Too much push sends it back across the bottom. Reduce the step size."
        : focus}</p></Says>
    </div>
    <More>
      {free && <>
        <Range label="Step size" min={.1} max={2} step={.1} value={rate} onChange={size} />
        <button type="button" aria-pressed={compare} onClick={() => show(!compare)}>Compare with a fresh start</button>
        <button type="button" disabled={!count} onClick={() => set({ count: count - 1 })}>Back one step</button>
      </>}
      <p>All three start at 0.4. Plain follows the local slope. Momentum keeps speed. Adam scales its moves using recent slopes.</p>
    </More>
  </Lesson>;
}
