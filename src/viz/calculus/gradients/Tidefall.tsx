"use client";

import { useState } from "react";
import { Choices, Handle, Lesson, More, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import { clampPin, defaultInputs, evaluate, normalizeAngle, type GradientInputs } from "./experiment";
import { lock } from "./tide";

type State = Omit<GradientInputs, "showGradient"> & { grad: number };
const say = (n: number) => String(+n.toFixed(2)).replace("-", "−");
const start = ({ showGradient, ...rest }: GradientInputs) => ({ ...rest, grad: +showGradient });
const tips = [
  { title: "East along the rail", prompt: "Look at the brass slide on the right of the pin.", observe: "It sits two marks towards the red end. Going east, the slope is 2." },
  { title: "Straight uphill", prompt: "Follow the green arrow across the shore.", observe: "The slide reaches the arrowhead at 4.47. This is the steepest climb." },
  { title: "Along the water", prompt: "Find the slide under the pin.", observe: "The two parts cancel. The rail is level here even though the bank curves away." },
  { title: "Part of the climb", prompt: "Trace the brass link from the green tip to the slide.", observe: "The rail takes only part of the climb, about 3.73." },
  { title: "At the saddle", prompt: "Turn the red end where the two shores cross.", observe: "Every starting slope is zero. Further on, east climbs and north drops." },
];

export default function Tidefall({ state, set }: { state: State; set: (patch: Partial<State>) => void }) {
  const narrow = useNarrow(), [sent, send] = useState(false);
  const { surface, x, y, angle, grad } = state;
  const input = { surface, x, y, angle, showGradient: !!grad };
  const ev = evaluate(input), slope = ev.directionalSlope, flat = ev.gradNorm === 0;
  const game = useGame("gradients", replay => ["Climb", "Balance", "Release"].map((name, i) => {
    const gate = lock(i, replay);
    return { name, start: () => { send(false); set(start(gate.start)); }, won: (i < 2 || sent) && gate.caught(input),
      goal: i === 0 ? <>Turn the red end uphill. Fit the whole slide on the gold strip to light both lamps.</>
        : i === 1 ? <>Fit the whole slide on the gold strip at the pin. Try turning along the shore.</>
        : <>Aim downhill and release once. Land the whole slide on the gold strip behind the pin.</>,
      lost: i === 2 && sent && <>At {say(angle)}° the slide reached {say(slope)}. The strip is at {say(gate.target)}. Aim across the shore into the water.</>,
      why: i === 1 ? <>East contributes {say(ev.eastContribution)} and north {say(ev.northContribution)}. The slope is {say(slope)}, close to level.</>
        : <>At {say(angle)}° the slide reached {say(slope)}. The steepest ways up and down cross the shore at right angles.</> };
  }));
  const free = game.at === null, blind = game.at === 2 && !sent, held = game.won || game.lost || (game.at === 2 && sent);
  const gate = free ? null : lock(game.at!, game.replay);
  const move = (a: number, b: number) => set({ x: clampPin(a), y: clampPin(b) });
  function turn(degrees: number) {
    if (held) return;
    const near = [ev.steepestAngle, ev.levelAngle].flatMap(a => a === null ? [] : [a, a + 180])
      .find(a => Math.abs(normalizeAngle(degrees - a + 180) - 180) <= 2.5);
    set({ angle: normalizeAngle(near ?? degrees) });
  }
  const exact = Math.abs(slope) < 1e-12;
  const reading = exact ? "level" : Math.abs(slope) < .005 ? "almost level" : say(slope);
  return <Lesson reset={() => set(start(defaultInputs))} game={game} tips={tips}
    ask="Turn the red end of the rail. How far can the brass slide travel towards it as you face uphill?"
    working={<>
      <p>Water reaches the pin at height {say(ev.height)} on {surface === "bowl" ? "x² + 2y²" : "x² − y²"}. All along that shore the height is the same.</p>
      <p>At ({say(x)}, {say(y)}), the east and north slopes are {say(ev.fx)} and {say(ev.fy)}. Together they give the gradient. The green arrow points uphill and spans {say(ev.gradNorm)} marks.</p>
      <p>One step towards red goes {say(ev.ux)} east and {say(ev.uy)} north. The brass link meets the rail at a right angle. Its foot measures the part of the gradient along the rail, {say(ev.fx)} × {say(ev.ux)} + {say(ev.fy)} × {say(ev.uy)} ≈ {say(slope)}.</p>
      <p>This measures the starting slope. After one whole step the height changes by {say(slope + ev.secondDerivative / 2)} because the ground bends. Training a model uses the opposite of the gradient to head downhill.</p>
    </>}>
    <Scene lesson="gradients" size={narrow ? [360, 430] : [1000, 500]} onRest={game.rest}
      input={[+narrow, x, y, angle, +(surface === "saddle"), grad, gate?.target ?? 99, +!blind, +game.won, gate?.tolerance ?? 0]}
      label={`Shore at (${say(x)}, ${say(y)}). The rail faces ${say(angle)} degrees. ${gate ? `Gold strip at ${say(gate.target)}.` : ""} ${blind ? "Slide held at the pin." : "Starting slope " + reading + ", steepest climb " + say(ev.gradNorm)}`}>
      {([pin, end, , shoe, , scale], moving) => <>
        <text style={{ fontSize: narrow ? 15 : 19 }} x={narrow ? 180 : 500} y={narrow ? 25 : 30} textAnchor="middle" className="ls-halo is-strong">
          {surface === "bowl" ? "Bowl" : "Saddle"} · ({say(x)}, {say(y)}) · {say(angle)}° from east
        </text>
        <text style={{ fontSize: narrow ? 15 : 19 }} x={narrow ? 180 : 500} y={narrow ? 412 : 482} textAnchor="middle" className="ls-halo is-strong">
          {blind ? "Slide held" : moving ? `Slope ${say(shoe.v)}` : `East ${say(ev.eastContribution)}  +  north ${say(ev.northContribution)}  ≈  ${say(slope)}`}
        </text>
        {free && <Handle x={pin.x} y={pin.y} hit={28} label="Shore pin" text={`(${say(x)}, ${say(y)})`}
          onDrag={to => move((to.x - (narrow ? 180 : 500)) / scale.x, ((narrow ? 212 : 255) - to.y) / scale.y)}
          onStep={(dx, dy) => move(x + dx * .1, y + dy * .1)} />}
        <Handle x={end.x} y={end.y} hit={29} label="Rail direction" text={`${say(angle)} degrees from east`} now={angle} min={0} max={360} axis="x"
          onDrag={to => turn(Math.atan2(pin.y - to.y, to.x - pin.x) * 180 / Math.PI)} onStep={dx => turn(angle + dx * 5)}>
          <text textAnchor="middle" x={Math.abs(end.y - pin.y) > (narrow ? 87 : 136) ? 42 : 0} y={Math.abs(end.y - pin.y) > (narrow ? 87 : 136) ? 5 : end.y < pin.y ? -24 : 34} className="ls-halo is-strong" style={{ fill: "#9a321f", fontSize: narrow ? 15 : 19 }}>Turn</text>
        </Handle>
      </>}
    </Scene>
    <div className="ls-below">
      <div className="ls-row">
        {(game.won || game.lost) && <button type="button" onClick={game.leave}>Look around</button>}
        {game.at === 2 ? <button type="button" className="is-main" disabled={sent} onClick={() => send(true)}>Release slide</button>
          : (free || game.at === 0) && <button type="button" className="is-main" disabled={flat || held || ev.steepestAngle === angle} onClick={() => set({ angle: ev.steepestAngle ?? angle, grad: 1 })}>Face uphill</button>}
        <button type="button" disabled={held} onClick={() => turn(angle - 5)}>−5°</button>
        <button type="button" disabled={held} onClick={() => turn(angle + 5)}>+5°</button>
      </div>
      <Says><p>{blind ? "Water covers the lower ground. The shore is level."
        : flat ? `Every direction starts level. ${surface === "saddle" ? "Further north the ground drops." : "This is the bottom of the bowl."}`
        : exact ? "The slide is centred. The rail is level here, though the ground can bend away."
        : <>{slope > 0 ? "Towards red is uphill" : "Towards red is downhill"}. Each mark is one unit of slope. {free && "Drag the pin to move the shore."}</>}</p></Says>
    </div>
    <More>
      <button type="button" disabled={held} onClick={() => turn(angle + 180)}>Reverse</button>
      {free && <>
        <Choices label="Ground" options={["Bowl", "Saddle"]} value={+(surface === "saddle")} onChange={i => set({ surface: i ? "saddle" : "bowl" })} />
        <button type="button" aria-pressed={!!grad} onClick={() => set({ grad: 1 - grad })}>Show uphill arrow</button>
        <button type="button" onClick={() => move(0, 0)}>Centre pin</button>
        <Range label="East" value={x} min={-2.2} max={2.2} step={.01} onChange={a => move(a, y)} />
        <Range label="North" value={y} min={-2.2} max={2.2} step={.01} onChange={b => move(x, b)} />
      </>}
    </More>
  </Lesson>;
}
