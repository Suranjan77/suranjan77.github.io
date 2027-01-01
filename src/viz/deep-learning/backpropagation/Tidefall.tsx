"use client";

import { useEffect, useState } from "react";
import { Lesson, More, Press, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { Scene } from "@/viz/kit/scene/Scene";
import { useGame } from "@/viz/kit/scene/Game";
import { bells, type State } from "./tide";
import { nudgeOne } from "./trace";

const n = (x: number) => String(Number(x.toPrecision(8))).replace("-", "−");
const tips = [
  { title: "Two springs", prompt: "Count the coloured intervals around the middle gear.", observe: "The narrow drum returns 1. The wide drum doubles both stretch and leverage, returning 4. The shaft feels 5." },
  { title: "A tiny turn", prompt: "Nudge the shaft by 0.001. Compare the estimated and actual energy changes.", observe: "The extra energy beyond the estimate is just 0.0000025." },
  { title: "Clutch out", prompt: "Nudge the disconnected shaft.", observe: "The handle turns freely below zero. Neither spring stretches." },
  { title: "Across zero", prompt: "Nudge from −0.005 to +0.005.", observe: "The initial pull is zero. The clutch catches halfway, so the springs still store energy." },
  { title: "Right at zero", prompt: "Look at the clutch, then nudge forward.", observe: "At zero we count the clutch as out. The first positive turn starts winding cord." },
];
const names = ["Shared shaft", "Left drum", "Right drum"];

export default function Tidefall({ state, set, reset }: { state: State; set: (v: Partial<State>) => void; reset: () => void }) {
  const small = useNarrow(), [fired, fire] = useState(false), { w, pick, delta } = state;
  const { now, loss, predicted, measured, blame } = nudgeOne(w, pick as 0 | 1 | 2, delta);
  useEffect(() => {
    const restore = () => fire(false);
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);
  const act = (patch: Partial<State>) => { fire(false); set(patch); };
  const game = useGame("backpropagation", replay => bells(state, replay, fired).map(({ start, target, won }, i) => ({
    name: ["Strike", "One drum", "One turn"][i], start: () => act(start), won,
    goal: ["Press the middle gear to unwind both springs and ring the bell.",
      <>Ring the bell with a {replay % 2 ? "short" : "long"} drop. Press one drum to shrink its radius by one tenth of a unit.</>,
      <>Drop the hammer {Math.round((now.loss - target) * 10)} marks to ring the bell. Set the turn, then strike once.</>][i],
    lost: i > 0 && fired && !won && <>The hammer stopped {loss > target ? "above" : "below"} the red mark. {i === 1
      ? "The right spring stretches twice as far, so it releases more energy."
      : <>The drop was {Number((-measured * 10).toFixed(1))} of the {Math.round((now.loss - target) * 10)} marks needed.</>}</>,
    why: ["Halving the stretch of both springs leaves a quarter of the energy.",
      <>{names[pick]} moved the hammer {pick === 1 ? "the shorter" : "the longer"} distance. Only its own spring changed.</>,
      <>{Math.round(-delta * 100)} clicks dropped the hammer {Math.round(-measured * 10)} marks. Both springs helped turn the shaft.</>][i],
  })));
  const round = game.at, free = round === null, locked = game.won || game.lost;
  const target = free ? 0 : bells(state, game.replay, fired)[round].target;
  const after = fired && (free || round === 1 || round === 2);
  const select = (i: number) => {
    if (round === 1) { set({ pick: i }); fire(true); }
    else if (round === 0) act({ w: w - now.gradient / 10 });
    else if (i === pick) fire(!fired);
    else act({ pick: i });
  };
  const action = round === 0 ? "Unwind both" : after ? free ? "Restore" : "Released" : round === 2 ? "Strike" : "Turn " + n(delta);
  const open = (pick === 0 && after ? w + delta : w) > 0;
  const shown = [w, 1, 2].map((v, i) => v + (after && i === pick ? delta : 0));
  const pulls = shown.slice(1).map(factor => Math.max(0, shown[0]) * factor * factor);
  const crossing = !pick && (w > 0) !== (w + delta > 0);
  return <Lesson game={game} tips={tips} reset={() => { fire(false); reset(); }}
    ask="The springs pull back on the shaft. Press the middle gear to turn it, or select a side gear to change just one drum."
    working={<>
      <p>The input is 1. The clutch transmits h = max(0, w). The springs stretch by h and 2h. Their stored energy is the loss L = ½(h² + (2h)²). Both targets are zero.</p>
      <p>Each drum winds its radius of cord per radian. Backwards, pull times radius gives torque. The middle collar counts one unit per interval. Its arcs show the left and right contributions in order. At the starting settings the springs return {n(now.returns[0])} + {n(now.returns[1])} = {n(now.gradient)}. This sum of rates is the gradient for the shared weight.</p>
      <p>The clutch represents ReLU. Its derivative is undefined at zero, where we choose zero. Below zero the handle is disconnected. For a side weight the rate is its spring stretch times h. The selected rate is {n(blame[pick])}.</p>
      {!free && <p>The bell marks energy {n(target)}. The hammer starts at {n(round === 0 ? target * 4 : now.loss)}. {round === 2 && "Each mark on the post is 0.1 energy. One click turns the shaft by −0.01."}</p>}
      <p>The centre pointer sets the turn in the final round. The estimate multiplies the initial rate by the turn. The exact change subtracts the two energies. A turn of {n(delta)} gives {n(predicted)} and {n(measured)}, a difference of {n(measured - predicted)}. A training step uses the original rate.</p>
    </>}>
    <Scene lesson="backpropagation" size={small ? [360, 451] : [1000, 497]} onRest={game.rest}
      input={[+small, w, delta, pick, +after, target, +game.won, free ? 0 : round + 1]}
      label={`The two springs return ${n(pulls[0])} and ${n(pulls[1])}. Energy ${n(after ? loss : now.loss)}. Clutch ${open ? "in" : "out"}.`}>
      {([hub, a, l, left, b, r, right, hammer, bell, floor, shaft], moving) => <>
        {[hub, a, b].map((gear, i) => <g key={i}>
          <text x={gear.x} y={small ? 26 : 24} textAnchor="middle" className="is-strong ls-halo">
            {i ? (i === 1 ? "Left × " : "Right × ") + n(+gear.v.toFixed(3)) : "w = " + n(+shaft.v.toFixed(3))}
          </text>
          {!locked && (free || (round === 0 && !i) || (round === 1 && !!i && !fired)) &&
            <Press x={gear.x} y={gear.y} label={names[i]} pressed={pick === i} onPress={() => select(i)}><circle r={small ? 50 : 131} fill="transparent" /></Press>}
        </g>)}
        {[l, r].map((tip, i) => <text key={i} x={tip.x + (small ? -19 : i ? 37 : -37)} y={tip.y + 5}
          textAnchor={!small && i ? "start" : "end"} className="is-strong ls-halo" style={{ fill: i ? "#1f5d49" : "#9a321f" }}>{small ? "" : "↕ "}{n(+tip.v.toFixed(3))}</text>)}
        <text x={small ? hub.x : hub.x - 86} y={small ? 174 : 345} textAnchor="middle" className="is-strong ls-halo">{hub.v > 0 ? moving || (small && r.y < 205) ? "Pull " + n(+bell.v.toFixed(2)) : "Pull " + n(+left.v.toFixed(3)) + " + " + n(+right.v.toFixed(3)) + (Math.round(left.v * 1000) + Math.round(right.v * 1000) === Math.round(bell.v * 1000) ? " = " : " ≈ ") + n(+bell.v.toFixed(3)) : "Clutch out"}</text>
        {(free || !small) && <text x={floor.x} y={floor.y + 25} textAnchor="middle" className="is-strong ls-halo">{free ? "Spring energy " + n(moving ? +hammer.v.toFixed(2) : after ? loss : now.loss) : "Temple bell"}</text>}
      </>}
    </Scene>
    <div className="ls-below">
      <div className="ls-row">
        {round === 2 && !fired && <><button disabled={delta <= -.1} onClick={() => act({ delta: delta - .01 })}>Unwind one</button><b>{Math.round(-delta * 100)} {delta === -.01 ? "click" : "clicks"}</b><button disabled={delta >= 0} onClick={() => act({ delta: delta + .01 })}>Wind back</button></>}
        {round === 1 ? [1, 2].map(i => <button key={i} disabled={fired} onClick={() => select(i)}>{names[i]}</button>)
          : <button className="is-main" disabled={locked || (!free && fired)} onClick={() => round === 0 ? select(0) : fire(!fired)}>{action}</button>}
        {free && <button disabled={!now.gradient} onClick={() => act({ w: w - now.gradient / 10 })}>Unwind by pull ÷ 10</button>}
      </div>
      <Says><p>{round === 0 ? <>The wide drum has twice the radius. Its spring stretches twice as far and returns four times the pull.</> : round === 2 ? "Each click turns the shaft by a hundredth. A pull of 5 drops the hammer about half a mark per click."
        : round === 1 ? "The hammer follows the energy in the springs. Which drum will let it fall further?"
        : <>{names[pick]} rate <strong>{n(blame[pick])}</strong>. Estimated change {n(predicted)}, actual {n(measured)}. {crossing ? "The turn crosses the clutch threshold." : !now.gate ? "At or below zero the clutch lets go." : !pick && "The wide drum doubles both stretch and leverage."}</>}</p></Says>
    </div>
    {free && <More>
      <Range label="Shaft setting" min={-2} max={2} step={.001} value={w} onChange={w => act({ w })} />
      <Range label="Turn" min={-.1} max={.1} step={.001} value={delta} onChange={delta => act({ delta })} />
      <button onClick={() => act({ w: -.005, delta: .01, pick: 0 })}>Start just below zero</button>
    </More>}
  </Lesson>;
}
