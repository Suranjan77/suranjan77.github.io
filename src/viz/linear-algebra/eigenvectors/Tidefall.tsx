"use client";

import { useState } from "react";
import { Choices, Handle, Lesson, More, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import { lock, shutter, type State } from "./tide";

const say = (n: number) => (Math.abs(n) < 1e-12 ? "0" : Math.abs(n) < .001 ? n.toExponential(2) : String(+n.toFixed(4))).replaceAll("-", "−");
const signed = (n: number) => (n > 1e-12 ? "+" : "") + say(n);
const moves = ["Double sideways, reverse vertically", "Double across, flatten vertically", "Lean to the right", "Quarter turn", "Triple every length"];
const tips = [
  { title: "A pin off the slot", prompt: "Turn the gold knob. Watch the spring between the pin and the slot.", observe: "The spring measures the sideways miss. At the horizontal the pin fits two marks along." },
  { title: "Point up, land below", prompt: "Find the red pin on the vertical slot.", observe: "It sits at −1, opposite the white arrow. Reversing direction keeps the same line." },
  { title: "At the hub", prompt: "Look at the centre of the shutter.", observe: "The vertical arrow is flattened to zero. The pin fits at the hub and has no direction to start from." },
  { title: "A sideways lean", prompt: "Turn the knob until the spring vanishes.", observe: "Only the horizontal works. Every other arrow has a vertical part that shifts its tip sideways." },
  { title: "A quarter turn", prompt: "Try several angles.", observe: "The spring stays one unit long. No real line survives a quarter turn." },
  { title: "Three times as long", prompt: "Turn the knob anywhere.", observe: "The pin always lands at +3. Every direction works." },
];

export default function Tidefall({ state, set, reset }: { state: State; set: (p: Partial<State>) => void; reset: () => void }) {
  const small = useNarrow(), { matrix, iteration } = state;
  const [held, hold] = useState(false), [fired, fire] = useState(false);
  const act = (patch: Partial<State>, drag = false) => { hold(drag); set(patch); };
  const { m, v, angle, previous, image, across, along, gone, fits } = lock(state);
  const result = gone ? "The pin lands at zero. The image has no direction." : fits
    ? `The pin fits at ${signed(along)}${along < 0 ? ", behind the hub" : ""}.`
    : `The pin lands ${signed(along)} along and ${signed(across)} across the slot.`;
  const game = useGame("eigenvectors", replay => [0, 1, 2].map(i => {
    const { start, target, opens } = shutter(i, replay);
    return {
      name: ["Unlock", "Return", "One shot"][i],
      goal: [`Turn the gold knob to seat the red pin in the green ring at ${signed(target)}. Open the observatory.`,
        target ? "Open the shutter from behind the hub. Make the pin land opposite the white arrow." : "Open the shutter with the pin exactly at the hub.",
        `${moves[start.matrix]}. Aim the slot so the pin lands at ${signed(target)}. Then release it once.`][i],
      start: () => { fire(false); act(start); },
      won: opens(state) && (i !== 2 || fired),
      lost: i === 2 && fired && !opens(state) && `The pin went ${signed(along)} along and ${signed(across)} across. It needed ${signed(target)} along and zero across.`,
      why: gone ? "The vertical part vanished. The pin fits at 0, so the eigenvalue is zero." :
        `At ${say(angle)}° the sideways miss is zero. The pin fits at ${signed(along)}, ${along < 0 ? "opposite the white arrow" : "on the same side as the arrow"}. That signed stretch is the eigenvalue.`,
    };
  }));
  const free = game.at === null, aiming = game.at === 2 && !fired;
  const locked = game.won || game.lost || (game.at === 2 && fired);
  const target = game.at === null ? 0 : shutter(game.at, game.replay).target;
  const turn = (degrees: number, drag = false) => {
    if (!locked) act({ degrees: degrees >= 0 && degrees <= 180 ? degrees : (degrees % 180 + 180) % 180, iteration: 0 }, drag);
  };
  const line = angle < 0 ? angle + 180 : angle;
  const size = small ? [360, 420] as const : [1000, 500] as const;
  return <Lesson reset={reset} tips={tips} game={game}
    ask="The matrix sends the white arrow’s tip to the red pin. Turn the gold knob until the pin slips into the slot and opens the shutter."
    working={<>
      <p>The white arrow v = ({v.map(say).join(", ")}) has length 1. The matrix has rows [{m.slice(0, 2).map(say).join(", ")}] and [{m.slice(2).map(say).join(", ")}]. Its image Av = ({image.map(say).join(", ")}).</p>
      <p>Along the slot, v · Av = {say(along)}. Across it, v₁(Av)₂ − v₂(Av)₁ = {say(across)}. Positive means towards the left of the arrow as you look along it. Only zero across makes v an eigenvector. Then Av = λv and the signed distance along is λ.</p>
      <p>Each new start divides Av by its length. For a symmetric matrix with one eigenvalue largest in magnitude, the line approaches its direction if the start has a component there. A zero image cannot be divided by its length.</p>
    </>}>
    <Scene lesson="eigenvectors" size={size} onRest={game.rest}
      input={[+small, angle, matrix, +held, +(free ? fits : game.won), +!aiming, previous, +!free, target]}
      label={`${moves[matrix]}. White arrow at ${say(angle)} degrees. ${aiming ? "The pin is held back." : result}`}>
      {([c, grip, pin, slider, unit], moving) => {
        const dx = (unit.x - c.x) / c.v, dy = (unit.y - c.y) / c.v;
        const offset = (pin.v > 1e-10 ? -1 : 1) * (small ? 29 : 33);
        const live = !aiming && unit.v > .999;
        return <>
          <g className="ls-halo is-strong is-number" textAnchor="middle">
            {[-3, -2, -1, 0, 1, 2, 3].map(n => <text key={n} x={c.x + n * dx * c.v + dy * offset}
              y={c.y + n * dy * c.v - dx * offset + 5} style={{ fontSize: small ? 13 : 16 }}>{signed(n)}</text>)}
            <text x={small ? 180 : 135} y={small ? 20 : 105} style={{ fontSize: small ? 15 : 20 }}>{say(moving ? +grip.v.toFixed(1) : angle)}°</text>
            <text x={small ? 90 : 864} y={small ? 410 : 104} style={{ fontSize: small ? 14 : 20 }}>Along {live ? signed(moving ? +slider.v.toFixed(3) : along) : "?"}</text>
            <text x={small ? 270 : 864} y={small ? 410 : 140} style={{ fontSize: small ? 14 : 20 }}>Across {live ? signed(moving ? +pin.v.toFixed(3) : across) : "?"}</text>
          </g>
          {!locked && <Handle label="Direction of the slot" x={grip.x} y={grip.y} hit={26} axis="x" now={line} min={0} max={180}
            text={`${say(angle)} degrees`} onStep={dx => turn(line + dx)}
            onDrag={p => {
              const d = Math.atan2(c.y - p.y, p.x - c.x) * 180 / Math.PI;
              const rounded = Math.round(d / 90) * 90;
              const snapped = Math.abs(rounded - d) < 2 ? rounded : d;
              turn(snapped === -180 ? 180 : snapped, true);
            }} />}
        </>;
      }}
    </Scene>
    <div className="ls-below">
      <div className="ls-row">
        {game.won || game.lost ? <button type="button" onClick={game.leave}>Look around</button> : <>
          <button type="button" disabled={locked} onClick={() => turn(0)}>Horizontal</button>
          <button type="button" disabled={locked} onClick={() => turn(90)}>Vertical</button>
          {free && <button type="button" className="is-main" disabled={gone || iteration >= 8} onClick={() => act({ iteration: iteration + 1 })}>Start from pin</button>}
          {game.at === 2 && <button type="button" className="is-main" disabled={fired} onClick={() => fire(true)}>Release pin</button>}
        </>}
      </div>
      <Says><p>{aiming ? "The white arrow is one unit long. The green ring marks the catch. A sideways miss keeps the shutter closed." :
        <>{result} {fits ? <><strong>Eigenvalue {say(along)}.</strong> {matrix === 4 && "Every line fits."}</> :
          matrix === 3 ? "A quarter turn always leaves a full unit across." : Math.abs(across) < .01 ? "Very close. The spring still has length." : "The spring spans the sideways miss."}</>}</p></Says>
    </div>
    {!locked && <More>
      <Range label="Turn the slot" min={0} max={180} step={.1} value={line} format={n => say(n) + "°"} onChange={a => turn(a)} />
      {free && <Choices label="What the matrix does" options={moves} value={matrix} onChange={matrix => act({ matrix, iteration: 0 })} />}
    </More>}
  </Lesson>;
}
