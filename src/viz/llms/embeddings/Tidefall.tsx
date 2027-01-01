"use client";

import { useState } from "react";
import { Choices, Handle, Lesson, More, Press, Says, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Painted } from "@/viz/kit/paint/Painted";
import { draw } from "./draw";
import { compareRows, lookup, names } from "./experiment";
import { aligned, input, sights } from "./tide";
import type { spec } from "./Explorer";
import styles from "./room.module.css";

const f = (x: number | null) => x === null ? "undefined" : Number(x.toFixed(2)).toString().replace("-", "−");
const vector = (row: number[]) => "(" + row.map(f).join(", ") + ")";
type State = Record<keyof typeof spec, number>;
const tips = [
  { title: "One behind the other", prompt: "Find the car behind the cat. Slide the green stone.", observe: "Cat and car have the same height and width. From the front their link points straight at you." },
  { title: "See the missing length", prompt: "Look at the link from the side, then turn back towards the front.", observe: "The bead halfway along marks one step. Both steps were there even when the link was hidden." },
];

export default function Tidefall({ s, set, reset }: { s: State; set: (patch: Partial<State>) => void; reset: () => void }) {
  const narrow = useNarrow();
  const [aim, point] = useState(45), [fired, fire] = useState(false);
  const rows = lookup(s.scale);
  const other = s.row === s.other ? (s.row + 1) % rows.length : s.other;
  const pair = compareRows(rows[s.row], rows[other], s.angle);
  const ranking = rows.map((row, i) => {
    const result = compareRows(rows[s.row], row, s.angle);
    return { i, score: s.metric ? result.dot : result.cosine };
  }).filter(item => item.i !== s.row).sort((a, b) => (b.score ?? -Infinity) - (a.score ?? -Infinity));
  const widest = Math.max(1, ...ranking.map(item => Math.abs(item.score ?? 0)));

  const gap = pair.screen > 1e-8 && pair.screen < .005 ? "under 0.005" : f(pair.screen);
  const game = useGame("embeddings", replay => sights(replay).map((goal, i) => {
    const ready = i !== 2 || fired;
    const hit = aligned(s.row, other, s.scale, s.angle, goal);
    const target = goal.target === 0 ? "share one ring" : `fill both rings, ${goal.target} step${goal.target === 1 ? "" : "s"} apart`;
    return {
      name: ["Split", "Eclipse", "One turn"][i],
      start: () => { point(goal.angle); fire(false); set({ row: goal.row, other: goal.other, angle: goal.angle, scale: 1 }); },
      goal: i === 2 ? `Aim first. You have one turn to make cat and car ${target}. Front hides the link, side shows it all.`
        : `Turn the green stone until ${names[goal.row]} and ${names[goal.other]} ${target}.`,
      won: ready && hit,
      lost: i === 2 && fired && !hit && `At ${s.angle}° the gap was ${f(pair.screen)} steps. You needed ${goal.target}. More turn reveals more of the two steps.`,
      why: `At ${s.angle}° you see ${gap} of the ${f(pair.distance)} steps. Turning changes how much of the link points towards you.`,
    };
  }));
  const aiming = game.at === 2 && !fired, dial = aiming ? aim : s.angle;
  const turn = (angle: number) => {
    if (game.won) game.leave();
    if (aiming) point(Math.max(0, Math.min(90, Math.round(angle))));
    else set({ angle });
  };
  const locked = game.at === 2 && fired;
  const target = game.at === null ? -1 : sights(game.replay)[game.at].target;
  const measure = `${names[s.row]} and ${names[other]} look ${gap} ${gap === "1" ? "step" : "steps"} apart. Their full distance is ${f(pair.distance)}.`;
  return <Lesson reset={reset} game={game} tips={tips} className="tf-paper"
    ask="Slide the green stone to turn the hall. Watch the hidden link between the cat and the car come into view."
    working={<>
      <p>Each word has three coordinates for height, width and depth. {names[s.row]} is {vector(rows[s.row])} and {names[other]} is {vector(rows[other])}. A real model uses hundreds of numbers, so every flat picture of them hides something.</p>
      <table><thead><tr><th>Word</th><th>Height</th><th>Across</th><th>Back</th></tr></thead><tbody>{[s.row, other].map(i =>
        <tr key={i}><th>{names[i]}</th>{rows[i].map((v, j) => <td key={j}>{f(v)}</td>)}</tr>)}
        <tr><th>Multiplied</th>{pair.terms.map((v, j) => <td key={j}>{f(v)}</td>)}</tr></tbody></table>
      <p>Adding the products gives a dot product of {f(pair.dot)}. Divide by both lengths, {f(Math.hypot(...rows[s.row]))} and {f(Math.hypot(...rows[other]))}, to get a cosine of {f(pair.cosine)}{pair.cosine === null ? ", because a row of zeros has no direction" : ""}. The view does not enter either sum.</p>
      <p>From the front you see “across”. From the side you see “back”. In between, at {s.angle}°, a word appears at across × cos {s.angle}° + back × sin {s.angle}°. These are hand-set embeddings. A model learns its input rows, then adjusts its representation of each word in context.</p>
    </>}>

    <Painted scene="stars" lesson="embeddings" draw={draw} size={narrow ? [360, 376] : [1000, 500]} label={measure + " Each bead marks a quarter step."}
      input={input(narrow, s.row, other, s.scale, s.angle, dial, game.won, target, fired)} onRest={game.rest}>
      {marks => {
        const [knob, left, right] = marks.slice(6, 9);
        const labels = names.map((name, i) => {
          const p = marks[i], twin = marks.slice(0, 6).findIndex((m, j) => i !== j && Math.abs(p.y-m.y) < 2);
          const side = twin < 0 ? (p.x < (narrow ? 85 : 260) ? -1 : 1) : (p.x < marks[twin].x || (p.x === marks[twin].x && i > twin)) ? -1 : 1;
          const reach = narrow ? 24 : 45;
          const edge = narrow ? 24 : 50;
          const x = Math.max(edge, Math.min((narrow ? 360 : 1000)-edge, p.x + side*(reach+name.length*(narrow ? 3.6 : 5))));
          return { x, y: p.y, name };
        });
        return <g textAnchor="middle">
          {labels.map(({ x, y, name }, i) => {
            const active = i === s.row || i === other, p = marks[i];
            const text = <text dy=".32em" className="paint-name" data-on={i === s.row || i === other || undefined} style={{ fontSize: narrow ? 14 : 19 }}>{name}</text>;
            return <g key={name}>
              <path d={`M${p.x} ${p.y}H${x}`} stroke="#ffe7b8" strokeWidth="1" strokeOpacity={active ? .7 : .35} />
              {game.at === null && i !== s.row ? <Press x={x} y={y} label={"Compare " + name} pressed={i === other} onPress={() => set({other:i})}>
                <rect x="-24" y="-22" width="48" height="44" fill="transparent" />{text}
              </Press> : <g transform={`translate(${x} ${y})`}>{text}</g>}
            </g>;
          })}
          {[left, right].map((p, i) => <text key={i} x={p.x} y={p.y+39} className="paint-name">{i ? "Side" : "Front"}</text>)}
          {!locked && <Handle x={knob.x} y={knob.y} axis="x" now={dial} min={0} max={90} text={dial+" degrees"} label="Turn the green stone"
            onStep={dx => turn(dial + dx)} onDrag={p => turn((p.x-left.x)*90/(right.x-left.x))}>
            <text y="6" className="paint-name">↔</text>
          </Handle>}
          <text x={(left.x+right.x)/2} y={knob.y+39} className="paint-name">{aiming ? "Aim " : ""}{dial}°</text>
        </g>;
      }}
    </Painted>
    <div className="ls-below">
      <div className="ls-row">
        {!locked && <button type="button" aria-label="Turn back one degree" disabled={!dial} onClick={() => turn(dial-1)}>−</button>}
        {!locked && [0, 30, 60, 90].map(a => <button type="button" key={a} aria-pressed={dial===a} onClick={() => turn(a)}>{a}°</button>)}
        {!locked && <button type="button" aria-label="Turn one degree" disabled={dial===90} onClick={() => turn(dial+1)}>+</button>}
        {aiming && <button type="button" className="is-main" onClick={() => { fire(true); set({angle: aim}); }}>Turn once</button>}
      </div>
      <Says><p>{measure} {game.at === null && <>The view hides {f(Math.sqrt(Math.max(0, pair.distance**2-pair.screen**2)))} steps of depth. Cosine {f(pair.cosine)}.</>}</p></Says>
    </div>
    <More label="Word rows">
      <div style={{ maxHeight: "54vh", overflow: "auto", display: "grid", gap: 8 }}>
      {game.at !== null && <button type="button" onClick={game.leave}>Explore all the controls</button>}
      <Choices label="Start from" options={names} value={s.row} onChange={row => { game.leave(); set({ row, other: row === other ? s.row : other }); }} />
      <fieldset className={styles.rank}><legend>Closest to {names[s.row]}, by all three numbers</legend>
        {ranking.map(({ i, score }) => <button type="button" key={i} aria-pressed={i === other} onClick={() => { game.leave(); set({ other: i }); }}><span>{names[i]}</span>
          <span className={styles.bar}><i style={{ left: `${50 + Math.min(0, score ?? 0) / widest * 50}%`, width: `${Math.abs(score ?? 0) / widest * 50}%` }} /></span><span>{score === null ? "none" : f(score)}</span></button>)}
      </fieldset>
      <Choices label="Score by" options={["Direction only (cosine)", "Direction and length (dot product)"]} value={s.metric} onChange={metric => set({ metric })} />
      <button type="button" aria-pressed={s.scale === 2} onClick={() => { game.leave(); set({ scale: 3 - s.scale }); }}>Make car’s numbers twice as big</button>
      </div>
    </More>

  </Lesson>;
}
