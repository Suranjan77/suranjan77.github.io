"use client";

import { useEffect, useRef, useState } from "react";
import { Choices, Handle, Lesson, More, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import type { Vec2 } from "@/viz/kit/math/vec";
import { aim, identity, weave, type State } from "./tide";

const say = (n: number) => String(+n.toFixed(4)).replace("-", "−");
const pair = ([x, y]: Vec2) => `(${say(x)}, ${say(y)})`;
const tips = [
  { title: "A star in the weave", prompt: "Pull the round pin up. Follow the star from its old corner.", observe: "The star takes two red steps and one green. Moving the red pin up by one lifts the star by two." },
  { title: "A leaning crane", prompt: "Compare the sloping seams with the old outline.", observe: "Every row has slid sideways. The base and height stay the same, so the area stays the same." },
  { title: "The reverse", prompt: "Look at the R and the snowy peaks.", observe: "The cloth has turned over. The peaks point down and the signed area of a square is now −1." },
  { title: "Edge on", prompt: "Look along the pins. Where did the crane go?", observe: "Both steps run along one line. The whole banner fits on that line, losing its area." },
  { title: "Turn then lean", prompt: "Find the round pin after the turn and the sideways lean.", observe: "The turn took it to (0, 1). The lean then carried it to (1, 1)." },
  { title: "Lean then turn", prompt: "Look for the same pin after swapping the moves.", observe: "The lean leaves (1, 0) alone. The turn then takes it to (0, 1)." },
];
const presets = [
  { name: "Lean", bx: .7 }, { name: "Turn", ax: 0, ay: 1, bx: -1, by: 0 },
  { name: "Mirror", ax: -1 }, { name: "Grow", ax: 1.5, by: 1.5 }, { name: "Flatten", ay: .5, bx: 1, by: .5 },
];

export default function Tidefall({ state, set, reset }: { state: State; set: (patch: Partial<State>) => void; reset: () => void }) {
  const narrow = useNarrow();
  const [held, hold] = useState(false), [sent, send] = useState(false), [pin, select] = useState(0);
  const scale = useRef(1);
  const { a, b, area, star } = weave(state);
  const flat = Math.abs(area) < 1e-10;
  const game = useGame("matrices-as-transformations", replay => ["Catch", "Reverse", "Unfurl"].map((name, i) => {
    const { target, fits } = aim(i, replay);
    const won = fits(state) && (i !== 2 || sent);
    return { name, start: () => { hold(false); send(false); select(+(i === 1)); set(identity); }, won,
      goal: i === 0 ? <>Move the round red pin to bring the star into the ring at {pair(target)}. Each red step counts twice.</> :
        i === 1 ? <>Turn the banner over with the green diamond. Catch the ring at {pair(target)} on the reverse.</> :
        <>Aim both pins for the ring at {pair(target)}. The star takes two red steps and one green. Unfurl once.</>,
      why: i === 1 ? <>The diamond crossed the red line. Each square now has signed area {say(area)} and the star is at {pair(star)}.</> :
        <>Two steps of {pair(a)} and one of {pair(b)} carried the star to {pair(star)}.</>,
      lost: i === 2 && sent && !won && <>You landed at {pair(star)}. The missing move was {pair([target[0] - star[0], target[1] - star[1]])}. Each red adjustment counts twice.</> };
  }));
  const free = game.at === null, last = game.at === 2, furled = last && !sent;
  const locked = game.won || game.lost || (last && sent);
  const target = game.at === null ? [0, 0] : aim(game.at, game.replay).target;
  const steps = [a, b], unit = free ? .05 : .5;
  const can = (k: number) => !locked && (free || last || game.at === k);
  const pull = (k: number, x: number, y: number, drag = false) => {
    if (!can(k)) return;
    const snap = (v: number) => Math.round(v / unit) * unit;
    hold(drag); select(k);
    set(k ? { ax: a[0], ay: a[1], bx: snap(x), by: snap(y), order: 0 } : { ax: snap(x), ay: snap(y), bx: b[0], by: b[1], order: 0 });
  };
  const shift = (k: number, dx: number, dy: number, amount: number) => pull(k, steps[k][0] + dx * amount, steps[k][1] + dy * amount);
  const size = narrow ? [360, 426] as const : [1000, 500] as const;
  useEffect(() => {
    const leave = game.leave;
    window.addEventListener("popstate", leave);
    return () => window.removeEventListener("popstate", leave);
  }, [game.leave]);

  return <Lesson game={game} tips={tips} reset={() => { hold(false); select(0); reset(); }}
    ask="Pull either pin. The star follows two red steps and one green. Can you turn the crane upside down?"
    working={<>
      <p>Each pin sets one column of the matrix. The round pin takes a step right to {pair(a)}. The diamond takes a step up to {pair(b)}. A stitch at (x, y) takes x copies of the first step and y of the second.</p>
      <p>The star starts at (2, 1), so its new position is 2 × {pair(a)} + {pair(b)} = {pair(star)}. The pale outline shows the original cloth at the same scale. The view widens for a long stretch.</p>
      <p>The determinant is {say(a[0])} × {say(b[1])} − {say(a[1])} × {say(b[0])} = {say(area)}. Its magnitude gives the area of one transformed square. A negative sign means the cloth has turned over. At zero, different stitches land together and the original cannot be recovered.</p>
      <p>A linear layer in a neural network uses the same rule for many more columns, before adding its bias.</p>
    </>}>
    <Scene lesson="matrices-as-transformations" size={size} input={[+narrow, ...a, ...b, +held, +!furled, +game.won, +!free, ...target]} onRest={game.rest}
      label={`Round pin ${pair(a)}, diamond ${pair(b)}. ${furled ? "Banner furled." : "Star at " + pair(star) + ". Signed area per square " + say(area) + "."}`}>
      {([o, red, green, , end], moving) => <g textAnchor="middle">
        <text x={o.x} y={narrow ? 22 : 25} className="is-strong ls-halo">{furled ? "Two red steps + one green" : "Star  " + pair(moving ? [+((end.x - o.x) / o.v).toFixed(2), +((o.y - end.y) / o.v).toFixed(2)] : star)}</text>
        <text x={o.x} y={size[1] - 10} className="is-strong ls-halo">Round {pair(a)}　 Diamond {pair(b)}</text>
        {[1 - pin, pin].map(k => {
          const p = k ? green : red;
          return can(k) && <g key={k} onPointerDownCapture={() => { scale.current = o.v; }}>
            <Handle x={p.x} y={p.y} hit={27} label={k ? "Green diamond" : "Round red pin"} now={steps[k][0]} min={-1.5} max={1.5} text={pair(steps[k])}
              onPress={() => select(k)} onDrag={q => pull(k, (q.x - o.x) / scale.current, (o.y - q.y) / scale.current, true)}
              onStep={(dx, dy) => shift(k, dx, dy, unit)}>
              <circle r={k === pin ? 17 : 14} fill="none" stroke="#fff" strokeWidth={k === pin ? 3 : 1.5} />
            </Handle>
          </g>;
        })}
      </g>}
    </Scene>
    <div className="ls-below">
      <div className="ls-row">
        {(game.won || game.lost) && <button onClick={game.leave}>Look around</button>}
        {(free || last) && <button disabled={locked} onClick={() => select(1 - pin)}>{pin ? "Use round pin" : "Use diamond"}</button>}
        {[[0, 1], [0, -1], [-1, 0], [1, 0]].map(([dx, dy], i) => <button key={i} disabled={!can(pin) || steps[pin][0] * dx + steps[pin][1] * dy >= 1.5}
          aria-label={`Move ${pin ? "diamond" : "round pin"} ${["up", "down", "left", "right"][i]} by 0.5`} onClick={() => shift(pin, dx, dy, .5)}>{["↑", "↓", "←", "→"][i]}</button>)}
        {last && <button className="is-main" disabled={locked} onClick={() => { hold(false); send(true); }}>Unfurl</button>}
      </div>
      <Says><p>{narrow && (game.won || game.lost) ? game.words : furled ? "Set the two steps before opening the cloth. The white ring marks the pin you control." : flat ? <>Area <strong>zero</strong>. {a.every(v => !v) && b.every(v => !v) ? "Every stitch is at the centre." : "All stitches lie on one line."}</> :
        <>Signed area per square <strong>{say(area)}</strong>. {area < 0 ? "The R has turned over." : state.order ? "Swap the order and follow the round pin." : "Move only the round pin and the star moves twice as far."}</>}</p></Says>
    </div>
    {free && <More>
      <fieldset className="nb-options"><legend>Try a move</legend><div className="nb-row">{presets.map(({ name, ...move }) => <button key={name} onClick={() => { hold(false); set({ ...identity, ...move }); }}>{name}</button>)}</div></fieldset>
      <Choices label="Order" options={["One move", "Turn, then lean", "Lean, then turn"]} value={state.order} onChange={order => { hold(false); set({ order }); }} />
      {steps.map(([x, y], k) => <div key={k}>
        <Range label={(k ? "Diamond" : "Round pin") + " x"} min={-1.5} max={1.5} step={.05} value={x} onChange={v => pull(k, v, y)} />
        <Range label={(k ? "Diamond" : "Round pin") + " y"} min={-1.5} max={1.5} step={.05} value={y} onChange={v => pull(k, x, v)} />
      </div>)}
    </More>}
  </Lesson>;
}
