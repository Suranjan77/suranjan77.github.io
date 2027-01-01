"use client";

import { useState } from "react";
import { Choices, Handle, Lesson, More, Press, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { Scene } from "@/viz/kit/scene/Scene";
import { useGame } from "@/viz/kit/scene/Game";
import { garden, locks, type State } from "./tide";

const n = (v: number) => String(Number(v.toFixed(3))).replace("-", "−");
const names = ["left", "middle", "right"];
const tips = [
  { title: "Bypass", prompt: "Compare the right flower with its brass pin.", observe: "The branch adds nothing. Each flower floats at its original height." },
  { title: "Move the weir", prompt: "Follow the middle flower down to the white mark.", observe: "The weir now acts on all three sums. The middle value equals the mean, so it lands at zero." },
  { title: "Change the branch", prompt: "Look at the arrows beside the pins.", observe: "The branch gets centred heights. Its middle input is zero, so the middle flower stays at 2." },
  { title: "Change the sum", prompt: "Compare the arrow tips with the flowers.", observe: "The weir uses the three tip heights together. The lowest two flowers now sit below zero." },
  { title: "Still water", prompt: "The three brass pins all stand at 2. Move the weir.", observe: "Three equal heights have no spread. With the weir after the join, all three flowers float at zero." },
];

export default function Tidefall({ state, set, reset }: { state: State; set: (patch: Partial<State>) => void; reset: () => void }) {
  const small = useNarrow(), { layout, gain, channel, constant } = state;
  const [opened, open] = useState(false), [plan, choose] = useState({ gain: 1, layout: 1 });
  const { x, active, pre, post } = locks(state), { mean, variance } = active.stats;
  const out = active.output[channel], where = layout ? "after the join" : "on the branch";
  const game = useGame("residuals-and-normalisation", replay => garden(state, replay, opened).map(({ start, won, target }, i) => ({
    name: ["Lift", "Level", "One flood"][i], won,
    start: () => { set(start); open(false); choose({ gain: 1, layout: 1 }); },
    goal: [
      <>Lift the {names[start.channel]} lotus back to its ring at {n(target)}. Move the gold weir so the original supply can bypass it.</>,
      "Float all three flowers at the white zero marks. You can move the weir and change the three supplies together.",
      <>Land the {names[start.channel]} lotus in the gold ring. Choose the weir and the pump direction before opening the locks.</>,
    ][i],
    why: [
      <>The weir acts only on the idle branch. The bypass still delivers {n(out)} to the {names[channel]} lotus.</>,
      <>Each supply equals the mean, {n(mean)}. Subtracting it brings all three flowers to zero.</>,
      <>From a supply of {n(x[channel])}, the {names[channel]} lotus {out > x[channel] ? "rose above its pin" : "fell below its pin"}. The weir centred {layout ? "the three sums" : "only the pump inputs"}.</>,
    ][i],
    lost: i === 2 && opened && !won && <>The flower landed {Math.abs(out - target) < .05 ? "just" : "about " + n(+Math.abs(out - target).toFixed(1)) + " units"} {out > target ? "above" : "below"} the ring. The weir centred {layout ? "the sums" : "the pump inputs"}.</>,
  })));
  const at = game.at, free = at === null, locked = game.won || game.lost || (at === 2 && opened);
  const target = free ? -9 : garden(state, game.replay, opened)[at].target;
  const swap = () => set({ layout: 1 - layout });
  const verb = layout ? "Weir to branch" : "Weir after join";
  const guide = at === 2 && !opened;
  return <Lesson tips={tips} game={game} reset={reset}
    ask="The brass pins show the original supplies. Move the gold weir. How far does each lotus move?"
    working={<>
      <p>Each lotus floats at one output of a residual block. The violet line marks the shared mean. The white marks mean zero, with room below for negative values. The brass pins show the bypass x. The pump on the other branch adds F, shown by arrows from the pins.</p>
      <p>Layer normalisation treats the three levels together. The weir takes {active.normInput.map(n).join(", ")}, subtracts their mean {n(mean)} and divides by √(variance + 0.00001). The variance here is {n(variance)}. The small extra term keeps the result finite even when all three inputs agree.</p>
      <p>The pump multiplies by { [gain, -.5 * gain, .75 * gain].map(n).join(", ") }. With the weir on the branch the output is x + F(LN(x)). After the join it is LN(x + F(x)). The bypass adds an identity term to the first derivative. It cannot guarantee stability through many blocks.</p>
      {at === 2 && <p>The {names[channel]} ring is at {n(target)}. The lotus is at {n(out)}.</p>}
      <table><thead><tr><th>Pin</th><th>Pump</th><th>Sum</th><th>Weir first</th><th>Weir last</th></tr></thead>
        <tbody>{x.map((v, i) => <tr key={i}><td>{n(v)}</td><td>{n(active.branch[i])}</td><td>{n(active.sum[i])}</td><td>{n(pre.output[i])}</td><td>{n(post.output[i])}</td></tr>)}</tbody></table>
    </>}>
    <Scene lesson="residuals-and-normalisation" size={small ? [360, 508] : [1000, 486]} onRest={game.rest}
      input={[+small, gain, layout, channel, constant, target, +game.won, free ? 0 : at + 1, +opened, plan.layout, plan.gain]}
      label={`Weir ${where}. Supplies ${x.join(", ")}. Mean ${n(mean)}. The three flowers float at ${active.output.map(n).join(", ")}.`}>
      {([gate, zero, ...ponds], moving) => <>
        <text x={zero.x} y={small ? 25 : 26} textAnchor="middle" className="is-strong ls-halo">Weir {where}{free && " · mean " + n(mean)}</text>
        {names.map((name, i) => {
          const [flower, pin, , change] = ponds.slice(i * 4);
          return <g key={name}>
            <text x={pin.x + (small ? 34 : 90)} y={small ? 111 : 105} textAnchor="middle" className="ls-halo is-strong">{n(pin.v)} {free ? (change.v < 0 ? "− " : "+ ") + n(Math.abs(change.v)) : change.v > 0 ? "↑" : change.v < 0 ? "↓" : ""}</text>
            <text x={flower.x} y={zero.y + (small ? 132 : 140)} className="ls-halo is-strong" textAnchor="middle" style={{ fill: i === channel ? "#9a321f" : "#252a23" }}>{i === channel && "◆ "}{free ? n(moving ? flower.v : active.output[i]) : names[i]}</text>
            {free && <Press x={flower.x} y={flower.y} label={"Follow " + name + " lotus"} pressed={i === channel} onPress={() => set({ channel: i })}><circle r={small ? 25 : 41} fill="transparent" /></Press>}
          </g>;
        })}
        {!locked && at !== 2 && <Handle x={gate.x} y={gate.y} axis="y" hit={26} label="Gold weir" text={where} min={0} max={1} now={1 - layout}
          onDrag={p => set({ layout: +(p.y > (zero.y + 60) / 2) })} onPress={swap} onStep={(_, dy) => set({ layout: layout - dy })}>
          <text textAnchor="middle" y="6" className="is-strong ls-halo">↕</text>
        </Handle>}
      </>}
    </Scene>
    <div className="ls-below">
      <div className="ls-row">
        {at === 2 ? <>
          <button disabled={locked} onClick={() => choose({ ...plan, layout: 1 - plan.layout })}>{plan.layout ? "After join" : "On branch"}</button>
          <button disabled={locked} onClick={() => choose({ ...plan, gain: -plan.gain })}>Pump {plan.gain > 0 ? "+1" : "−1"}</button>
          <button className="is-main" disabled={locked} onClick={() => { open(true); set(plan); }}>Open locks</button>
        </> : <>
          <button className="is-main" disabled={locked} onClick={swap}>{verb}</button>
          {at === 1 && <button disabled={locked} onClick={() => set({ constant: 1 - constant })}>{constant ? "Stagger supplies" : "Equal supplies"}</button>}
          {free && <button onClick={() => set({ gain: gain ? 0 : 1 })}>{gain ? "Stop pump" : "Start pump"}</button>}
        </>}
      </div>
      <Says><p>{guide ? "The pump multiplies by 1, −½ and ¾. Reverse it to flip all signs. After the join, the weir centres all three sums at zero."
        : !free ? <>The brass pins show the supplies. {layout ? "The weir centres the three heights on zero and adjusts their spread." : "The bypass carries the original supplies past the weir."}</>
        : <>The {names[channel]} pin is at {n(x[channel])}. {layout ? <>The weir subtracts {n(mean)} from each sum, then rescales all three.</> : <>The bypass keeps its height and the pump adds {n(active.branch[channel])}.</>} The lotus floats at <strong>{n(out)}</strong>.</>}</p></Says>
    </div>
    {free && <More>
      <Range label="Pump strength" min={-1} max={1} step={.05} value={gain} onChange={gain => set({ gain })} />
      <Choices label="Follow a lotus" options={names} value={channel} onChange={channel => set({ channel })} />
      <Choices label="Supplies" options={["1, 2, 3", "2, 2, 2"]} value={constant} onChange={constant => set({ constant })} />
    </More>}
  </Lesson>;
}
