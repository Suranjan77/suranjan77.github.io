"use client";

import { useEffect, useState } from "react";
import { Handle, Lesson, More, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import { rescue, touch, type State } from "./tide";

const say = (n: number) => String(n && Math.abs(n) < .005 ? +n.toPrecision(2) : +n.toFixed(2)).replace("-", "−");
const rules = ["Straight", "King", "Streets"];
const tips = [
  { title: "Thin ice", prompt: "Look at the ice around the cabin.", observe: "It shows every place within 0.55 of home. The centre rail is still beyond reach." },
  { title: "Streets", prompt: "Follow the route from the cabin to the railway.", observe: "The tip of the diamond touches first. Going straight down costs 1.5." },
  { title: "A king’s move", prompt: "Find the corner of the square that touches first.", observe: "The king can move across and down together. One diagonal move takes it to the rail." },
  { title: "Straight across", prompt: "Look at the angle between the red path and the track.", observe: "The circle touches at a right angle. The walk costs about 1.34." },
  { title: "Two stops or more", prompt: "Slide the sledge along the gold edge of the diamond.", observe: "A longer walk across saves just as much going down. Every stop along the edge costs 0.5." },
  { title: "A level railway", prompt: "Try all three rules. Where can the sledge stop?", observe: "All three cost 2.5. The king can reach a whole stretch of track for that price." },
];

export default function Tidefall({ state, set, reset }: { state: State; set: (patch: Partial<State>) => void; reset: () => void }) {
  const narrow = useNarrow();
  const [foot, move] = useState(.5);
  const { norm, x, y, slope, offset, contact, radius } = state;
  const { points: [a, b], radius: first } = touch(state);
  const reached = !!contact || radius >= first - 1e-10, tie = b[0] > a[0] + 1e-10;
  const stop = a[0] + foot * (b[0] - a[0]);
  const game = useGame("norms-and-projections", replay => ["Rescue", "Twins", "Last ice"].map((name, i) => {
    const { start, targets, wins } = rescue(i, replay);
    const won = wins(state);
    return { name, start: () => { move(.5); set(start); }, won,
      goal: i === 0 ? "Grow the ice from the cabin until it reaches the railway signal." : i === 1 ?
        "Light both signals at first contact. Choose a rule that brings a whole edge to the centre rail." :
        <>One freeze left. Choose how to walk so the ice first touches the signal at x = {say(targets[0])}. Then send the sledge.</>,
      why: i === 1 ? <>Both signals lie on the same edge. Every stop from x = {say(a[0])} to {say(b[0])} costs {say(first)}.</> :
        <>{rules[norm]} reached x = {say(stop)} after {say(first)}. {["The path meets the track at a right angle.", "A diagonal saves a separate step across.", "The diamond reached the rail with its tip."][norm]}</>,
      lost: i === 2 && !!contact && !won && <>Your {rules[norm].toLowerCase()} route reached x = {say(stop)}, {say(Math.abs(stop - targets[0]))} {stop < targets[0] ? "left" : "right"} of the signal. It cost {say(first)}.</> };
  }));
  const targets = game.at === null ? [] : rescue(game.at, game.replay).targets;
  const free = game.at === null, last = game.at === 2, locked = game.won || game.lost || (last && !!contact);
  const slide = (t: number) => move(Math.max(0, Math.min(1, t)));
  const size = narrow ? [360, 420] as const : [1000, 500] as const;
  const report = first < 1e-10 ? "The cabin already lies on the rail. The walk costs zero." : !reached ? "Ice reaches " + say(radius) + " from home." : tie ? `Every stop from x = ${say(a[0])} to ${say(b[0])} costs ${say(first)}.` : `Nearest stop at x = ${say(stop)} costs ${say(first)}.`;
  useEffect(() => {
    const leave = game.leave;
    window.addEventListener("popstate", leave);
    return () => window.removeEventListener("popstate", leave);
  }, [game.leave]);

  return <Lesson tips={tips} game={game} reset={() => { move(.5); reset(); }}
    ask="The ice shows how far you can walk from the cabin. Grow it to the centre rail, then change how you walk."
    working={<>
      <p>Home is at ({say(x)}, {say(y)}). The railway follows y = {say(slope)}x {offset < 0 ? "−" : "+"} {say(Math.abs(offset))}. Only the gold centre line counts. The pale circle compares the straight walk.</p>
      <p>For gaps of a across and b up or down, streets cost a + b. The unit mark adjusts when the track moves. A king moves diagonally and pays the larger gap. A straight walk costs √(a² + b²). Only that rule always gives a perpendicular path, the same projection used in least squares.</p>
      <table><thead><tr><th>Rule</th><th>Cost</th><th>Nearest x</th></tr></thead><tbody>{rules.map((name, norm) => {
        const { points: [p, q], radius } = touch({ ...state, norm });
        return <tr key={name}><th>{name}</th><td>{say(radius)}</td><td>{say(p[0])}{q[0] !== p[0] && " to " + say(q[0])}</td></tr>;
      })}</tbody></table>
    </>}>
    <Scene lesson="norms-and-projections" size={size} input={[+narrow, x, y, slope, offset, norm, radius, contact, foot, +game.won, targets.length, targets[0] ?? 0, targets[1] ?? 0]}
      label={`Home at (${x}, ${y}). ${rules[norm]}. ${report}`} onRest={game.rest}>
      {([o, home, left, right, sled], moving) => <g className="ls-halo" textAnchor="middle">
        <path d={`M20 28v8m0 -4h${o.v}m0 -4v8`} stroke="#fff" strokeWidth="2" />
        <text x={20 + o.v / 2} y={22} className="is-strong">1 unit</text>
        <text x={home.x} y={Math.max(28, home.y - (narrow ? 36 : 55))} className="is-strong">{rules[norm]} · {say(home.v)}</text>
        {free && <Handle x={home.x} y={home.y} label="Cabin" text={`Home at ${x}, ${y}`} now={x} min={1} max={3}
          onDrag={p => set({ x: (p.x - o.x) / o.v, y: (o.y - p.y) / o.v })} onStep={(dx, dy) => set({ x: x + dx * .05, y: y + dy * .05 })} />}
        {reached && !moving && <>
          <text x={Math.max(45, Math.min(size[0] - 45, sled.x))} y={sled.y + (narrow ? 30 : 39)} className="is-strong">x = {say(stop)}</text>
          {tie && <Handle x={sled.x} y={sled.y} label="Sledge on the tied edge" axis="x" text={"x = " + say(stop)} now={stop} min={a[0]} max={b[0]}
            onDrag={p => slide((p.x - left.x) / (right.x - left.x))} onStep={dx => slide(foot + dx * .05)}>
            <circle r="14" stroke="#fff" fill="none" strokeWidth="2" />
          </Handle>}
        </>}
      </g>}
    </Scene>
    <div className="ls-below">
      <div className="ls-row">
        {(game.won || game.lost) && <button onClick={game.leave}>Look around</button>}
        {game.at !== 1 && <button className="is-main" disabled={locked || first < 1e-10} onClick={() => set(reached ? { contact: 0, radius: 0 } : { contact: 1 })}>{last ? "Send sledge" : reached ? "Thaw" : "Grow ice"}</button>}
        {game.at !== 0 && rules.map((name, i) => <button key={name} disabled={locked} aria-pressed={i === norm} onClick={() => { move(.5); set({ norm: i }); }}>{name}</button>)}
        {tie && reached && <button onClick={() => slide(foot < 1 ? 1 : 0)}>Other end</button>}
      </div>
      <Says><p>{narrow && (game.won || game.lost) ? game.words : last && !reached ? "Straight takes the perpendicular. A king cuts diagonally. Streets allow only horizontal and vertical steps." : <>{report} {first < 1e-10 ? "Move the cabin away to try a walk." : reached ? tie ? "Slide the sledge along the edge." : ["The path meets the rail at a right angle.", "The king can cut diagonally.", "Streets allow horizontal and vertical steps."][norm] : "The shape stops at first contact."}</>}</p></Says>
    </div>
    {free && <More>
      <Range label="Walk budget" value={reached ? first : radius} min={0} max={6} step={.01} onChange={radius => set({ radius, contact: 0 })} format={say} />
      <Range label="Railway slope" value={slope} min={-1} max={1} step={.01} onChange={slope => set({ slope })} />
      <Range label="Railway height at zero" value={offset} min={-1} max={1} step={.05} onChange={offset => set({ offset })} />
      <Range label="Cabin x" value={x} min={1} max={3} step={.05} onChange={x => set({ x })} />
      <Range label="Cabin y" value={y} min={.5} max={2} step={.05} onChange={y => set({ y })} />
    </More>}
  </Lesson>;
}
