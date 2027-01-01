"use client";

import { useEffect, useState } from "react";
import { Choices, Handle, Lesson, More, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import { examples, projection, type Experiment } from "./experiment";
import { queryAtAngle, rankByDot, rankBySimilarity, words } from "./model";
import { challenge, stars } from "./tide";

const say = (n: number) => String(n && Math.abs(n) < .005 ? +n.toPrecision(2) : +n.toFixed(2)).replace("-", "−");
const tips = [
  { title: "The sunshade", prompt: "Follow the red pole down to the dark strip. Count the rows of cloth.", observe: "The shadow is about 1.56 wide. Two rows give about 3.12 square units." },
  { title: "Straight up", prompt: "Look for the cloth under the upright pole.", observe: "The tip is directly above zero. With no width there is no area." },
  { title: "Past noon", prompt: "Which side of the hinge does the shade cover?", observe: "It spreads to the left. Its area counts as negative, about −2.31." },
  { title: "A short pole", prompt: "Open “More to change” and lengthen the pole at 30°.", observe: "Twice the length gives twice the shadow. The angle stays the same." },
  { title: "The word stars", prompt: "At 120°, find the gold star and the ring.", observe: "Both mark chord. It reaches furthest along the pointer and is closest in direction." },
  { title: "A longer reach", prompt: "At 100°, compare arch and line with the red pointer.", observe: "Line is closer in direction. Arch is further out and casts the longer shadow." },
];
const limit = (n: number, min = 0, max = 180) => Math.min(max, Math.max(min, n));

export default function Tidefall({ state, set }: { state: Experiment; set: (p: Partial<Experiment>) => void }) {
  const narrow = useNarrow(), { length, base, angle } = state, search = state.mode === "search";
  const [held, hold] = useState(false);
  const [cast, release] = useState(false);
  const { shadow, dot, cosine } = projection(state);
  const act = (patch: Partial<Experiment>, drag = false) => { hold(drag); set(patch); };
  const game = useGame("vectors-and-dot-product", replay => ["Sunrise", "West", "Eclipse"].map((name, i) => {
    const { start, matches, target } = challenge(i, replay);
    const won = matches(state) && (i !== 2 || cast);
    return { name, start: () => { release(false); act(start); }, won,
      goal: i === 2 ? <>Light the hidden beacon with a signed area of {say(target)}. Aim first. The rod doubles to 2 when you release the shade.</> :
        <>Turn the red pole until the end of its shadow reaches the gold light at {say(target)}.</>,
      why: i === 2 ? <>Your shadow of {say(shadow)} spread over 2 rows gives {say(dot)}. That lights the beacon.</> :
        <>At {angle}° the shadow reaches {say(shadow)}. It falls {i ? "left of zero, so its sign is negative" : "along the rod, so its sign is positive"}.</>,
      lost: i === 2 && cast && !won && <>You cast {say(shadow)} × 2, about {say(dot)}. For {say(target)} you needed a shadow of {say(target / 2)}.</> };
  }));
  const last = game.at === 2, locked = game.won || game.lost || (last && cast);
  const turn = (a: number, drag = false) => { if (!locked) act({ angle: limit(Math.round(a)) }, drag); };
  const resize = (b: number, drag = false) => { if (game.at === null) act({ base: limit(Math.round(b * 20) / 20, .5, 2.5) }, drag); };
  const query = queryAtAngle(angle), ranking = rankByDot(query), best = ranking[0], close = rankBySimilarity(query)[0];
  const target = game.at === null || (last && !cast) ? 0 : challenge(game.at, game.replay).target / (last ? 2 : 1);
  const input = [+narrow, angle, length, base, +held, +game.won, +(!last || cast), target];
  const size = narrow ? [360, search ? 452 : 412] as const : [1000, 510] as const;
  useEffect(() => {
    const leave = game.leave;
    window.addEventListener("popstate", leave);
    return () => window.removeEventListener("popstate", leave);
  }, [game.leave]);

  return <Lesson game={game} tips={tips} reset={() => act(examples[search ? 5 : 0])}
    ask={search ? "Turn the red pointer. Which word reaches furthest along it, and which points most nearly the same way?" : "Turn the red pole through upright. Its shadow sets the width of the shade. Which side of zero gets covered?"}
    working={search ? <>
      <p>Each star stands for a made-up word vector. Its dot product is its shadow along the pointer times 1.5. Cosine divides out both lengths, leaving just the direction match.</p>
      <table><thead><tr><th>Word</th><th>Dot product</th><th>Cosine</th></tr></thead><tbody>{ranking.map(w => <tr key={w.word}><th>{w.word}</th><td>{w.dot.toFixed(4)}</td><td>{w.cosine.toFixed(4)}</td></tr>)}</tbody></table>
    </> : <>
      <p>The sun shines straight down. The pole reaches {say(length)} × cos({say(angle)}°) ≈ {say(shadow)} along the green rod. The rod points right. A shadow on the left counts as negative.</p>
      <p>The shade unrolls one row for every unit of rod. The faint outline marks the starting shade. Each full square is one unit across and one deep, seen from above at an angle. Signed area = shadow × rod length ≈ {say(dot)}. The cloth itself always has positive area when open.</p>
      <p>Multiplying matching coordinates gives the same result. The pole’s horizontal part multiplies {say(base)} and its vertical part multiplies zero. {length ? "Dividing by both lengths gives the cosine similarity, " + say(cosine) + "." : "With no pole there is no direction, so cosine similarity is undefined."}</p>
    </>}>
    <Scene key={state.mode} lesson="vectors-and-dot-product" size={size} onRest={game.rest}
      input={search ? [...input, words.findIndex(w => w.word === best.word), words.findIndex(w => w.word === close.word), ...stars] : input}
      label={search ? `At ${angle} degrees ${best.word} leads by dot product and ${close.word} by cosine.` : `The pole casts a signed shadow of ${say(shadow)}. The rod measures ${say(base)}. Dot product ${say(dot)}.`}>
      {([o, tip, ...marks], moving) => {
        const [foot, rod, zero, corner] = marks;
        const top = words.findIndex(w => w.word === best.word) * 2;
        const x = size[0] / 2;
        return <g textAnchor="middle" className="ls-halo">
          {search ? <>
            {words.map(({ word }, k) => {
              const p = marks[2 * k], left = k >= 4 && k !== 6;
              return <text key={word} x={p.x + (k < 4 ? 0 : left ? -14 : 14)} y={p.y + ([-16, -15, 26, 26, -6, 12, 6, 6, 6, -6][k])} textAnchor={k < 4 ? "middle" : left ? "end" : "start"} className="is-strong" style={{ fontSize: narrow ? 14 : 18, pointerEvents: "none" }}>{word}</text>;
            })}
            <line x1={marks[top].x} y1={marks[top].y} x2={marks[top + 1].x} y2={marks[top + 1].y} stroke="#fff" strokeDasharray="4 3" />
            <text x={x} y={size[1] - 8} className="is-strong">Gold star · {best.word}　 Ring · {close.word}</text>
          </> : <>
            <line x1={tip.x} y1={Math.min(foot.y, tip.y + 15)} x2={foot.x} y2={foot.y} stroke="#342919" strokeWidth="2" strokeDasharray="5 5" />
            <text x={x} y={narrow ? 24 : 21} className="is-strong" style={{ fill: "#9a321f" }}>{length ? `Pole ${say(length)} · ${say(tip.v)}°` : "No pole"}</text>
            <text x={x} y={rod.y - (narrow ? 26 : 32)} className="is-strong" style={{ fontSize: narrow ? 16 : 24 }}>{last && (!cast || moving) ? "Shadow " + say(foot.v) : `${say(foot.v)} × ${say(rod.v)} ≈ ${say(moving ? corner.v : dot)}`}</text>
            <text x={x - 17} y={rod.y + 5} textAnchor="end" className="is-strong" style={{ fill: "#1f5d49" }}>Rod {say(rod.v)}</text>
            {game.at === null && <Handle x={rod.x} y={rod.y} axis="x" label="Green rod length" text={say(base)} now={base} min={.5} max={2.5}
              onDrag={p => resize((p.x - zero.x) / o.v, true)} onStep={dx => resize(base + dx * .05)}><circle r={narrow ? 10 : 16} fill="none" stroke="#fff" strokeWidth="2" /></Handle>}
          </>}
          {!locked && <Handle x={tip.x} y={tip.y} axis="x" hit={28} label={search ? "Query arrow" : "Turn the pole"} text={angle + " degrees"} now={angle} min={0} max={180}
            onDrag={p => turn(Math.atan2(Math.max(0, o.y - p.y), p.x - o.x) * 180 / Math.PI, true)} onStep={dx => turn(angle - dx)}>
            <circle r={narrow ? 12 : 17} stroke="#fff7cb" strokeWidth="3" fill="none" />
          </Handle>}
        </g>;
      }}
    </Scene>
    <div className="ls-below">
      <div className="ls-row">
        {(game.won || game.lost) && <button onClick={game.leave}>Look around</button>}
        <button disabled={locked || angle >= 180} onClick={() => turn(angle + 5)}>← 5°</button>
        <button disabled={locked || angle <= 0} onClick={() => turn(angle - 5)}>5° →</button>
        {last ? <button disabled={locked} className="is-main" onClick={() => { release(true); act({ base: 2 }); }}>Release shade</button> :
          <button className="is-main" disabled={locked} onClick={() => turn(search ? angle === 100 ? 120 : 100 : angle === 90 ? 135 : 90)}>{search ? angle === 100 ? "120°" : "100°" : angle === 90 ? "Turn past 90°" : "Stand upright"}</button>}
      </div>
      <Says><p>{narrow && (game.won || game.lost) ? game.words : search ? <>At {angle}°, <strong>{best.word}</strong> casts the longest shadow. {best.word === close.word ? "It also points closest to the query." : close.word + " points closer to the query."}</> :
        !length ? "The pole has no length. Its dot product is zero and its cosine is undefined." :
        <>Shadow <strong>{say(shadow)}</strong>. {last && !cast ? "The shade is rolled up. Allow 0.04 either way." : angle === 90 ? "No width means zero area at every rod length." : `The rod gives ${say(base)} rows. ${shadow < 0 ? "Left of zero counts as negative." : "Cosine " + say(cosine) + " ignores both lengths."}`}</>}</p></Says>
    </div>
    {!locked && <More>
      <Range label="Direction in degrees" value={angle} min={0} max={180} step={1} onChange={turn} />
      {game.at === null && <>
        {!search && <>
          <Range label="Pole length" value={length} min={0} max={2.5} step={.05} onChange={length => act({ length })} />
          <Range label="Rod length" value={base} min={.5} max={2.5} step={.05} onChange={resize} />
        </>}
        <Choices label="What to compare" options={["Sunshade", "A query and ten words"]} value={+search} onChange={i => act(examples[i ? 5 : 0])} />
      </>}
    </More>}
  </Lesson>;
}
