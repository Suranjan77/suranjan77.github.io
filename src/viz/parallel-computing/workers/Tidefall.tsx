"use client";

import { useState } from "react";
import { Handle, Lesson, More, Says, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import type { spec } from "./Explorer";
import { laneLoads } from "./model";
import { lanesOf, minutes, rounds } from "./tide";

const tips = [
  { title: "Two files each", prompt: "Find the stack holding the press up.", observe: "Worker 1 has 10 + 9 minutes. The other three finish early and wait under the springs." },
  { title: "An even load", prompt: "Look along the underside of the press.", observe: "Every stack touches at 10 minutes. There are no gaps left to close." },
];

type State = Record<keyof typeof spec, number>;

export default function Tidefall({ state, set, reset }: { state: State; set: (patch: Partial<State>) => void; reset: () => void }) {
  const narrow = useNarrow(), lanes = lanesOf(state.share);
  const loads = laneLoads(minutes, lanes, 4), end = Math.max(...loads);
  const [run, drop] = useState(false), [file, pick] = useState(1);
  const game = useGame("workers", replay => rounds(replay).map(({ share, limit }, i) => ({
    name: ["Bales", "Overload", "One drop"][i],
    start: () => { drop(false); pick(1); set({ share }); },
    goal: [`Drag a bale to bring the press down to the gold stops at ${limit} minutes or lower.`,
      `One worker has the whole harvest. Get the press down to ${limit} minutes or less.`,
      `Stack the bales first. You get one drop to reach ${limit} minutes or less.`][i],
    won: (i !== 2 || run) && end <= limit,
    lost: i === 2 && run && end > limit && `The tallest stack stopped the press at ${end}. Move at least ${end - limit} minutes off each stack that tall.`,
    why: `The four loads are ${loads.join(", ")} minutes. The tallest holds the press at ${end}, leaving ${end * 4 - 40} minutes of waiting in total.`,
  })));
  const blind = game.at === 2 && !run, locked = game.at === 2 && run;
  const limit = game.at === null ? 0 : rounds(game.replay)[game.at].limit;
  const give = (i: number, w: number) => {
    if (locked) return;
    if (game.won) game.leave();
    pick(i);
    if (lanes[i] !== w && w >= 0 && w < 4) set({ share: Number(lanes.map((l, j) => (i === j ? w : l) + 1).join("")) });
  };
  return <Lesson game={game} tips={tips} reset={reset} ask="Each bale is a file. Drag the 9 across to another worker. How low can the press fall?"
    working={<>
      <table><thead><tr><th>Worker</th><th>Files in minutes</th><th>Busy</th><th>Waiting</th></tr></thead>
        <tbody>{loads.map((l, w) => <tr key={w}><th>{w + 1}</th><td>{minutes.filter((_, i) => lanes[i] === w).join(" + ") || "none"}</td><td>{l} min</td><td>{end - l} min</td></tr>)}</tbody></table>
      <p>All four start together. The job ends after max({loads.join(", ")}) = {end} minutes. Even with perfect sharing, 40 ÷ 4 = 10 minutes is the least possible. Whole files do not always fit that neatly.</p>
    </>}>
    <Scene lesson="workers" size={narrow ? [360, 490] : [1000, 490]} input={[+narrow, ...lanes, limit, +game.won, blind ? -1 : locked ? 1 : 0]} onRest={game.rest}
      label={`Four workers with ${loads.join(", ")} minutes of work. ${blind ? "Press raised." : "Finished after " + end + " minutes."}`}>
      {(m, moving) => <g textAnchor="middle" className="is-strong">
        <text x={m[12].x} y={m[12].y + 6} className="is-light">{blind ? "Ready to drop" : `Finish · ${Math.round(m[12].v)} min`}</text>
        {loads.map((load, w) => <g key={w}>
          <text x={m[8+w].x} y={m[8+w].y + 5}>{narrow ? `W${w+1}` : `Worker ${w+1}`}{!blind && ` · ${load}`}</text>
          {!moving && !blind && end - load >= 3 && <text x={m[13+w].x} y={m[13+w].y+5} className="ls-halo">{end-load} wait</text>}
        </g>)}
        {minutes.map((t, i) => {
          const thin = [2, 3, 6, 7].filter(j => lanes[j] === lanes[i]);
          const rank = thin.indexOf(i);
          const dx = t > 2 || thin.length === 1 ? 0 : narrow ? (rank % 2 ? 17 : -17) : (rank - (thin.length - 1) / 2) * 44;
          const width = narrow ? 67 : 172;
          return <Handle key={i} label={`File ${i+1}, ${t} minutes`} x={m[i].x + dx} y={m[i].y} axis="x"
            text={`Worker ${lanes[i]+1}`} now={lanes[i]+1} min={1} max={4} hit={t <= 2 ? 22 : 29}
            onStep={d => give(i, lanes[i]+Math.sign(d))} onPress={() => give(i, (lanes[i]+1)%4)}
            onDrag={p => give(i, Math.round((p.x-dx-m[8].x)/(m[9].x-m[8].x)))}>
            {t > 2 && <rect x={-width / 2} y={-t * 4.75} width={width} height={t * 9.5} fill="transparent" />}
            <text y={narrow ? 4 : 6} className="ls-halo" style={{ fontSize: t <= 2 ? narrow ? 12 : 14 : narrow ? 18 : 27 }}>{t}</text>
          </Handle>;
        })}
      </g>}
    </Scene>
    <div className="ls-below">
      {blind && <button type="button" className="is-main" onClick={() => drop(true)}>Drop the press</button>}
      <Says><p>{blind ? "Each number is a file in minutes. Add each stack before you drop." :
        <>Finish in <strong>{end} min</strong>. {end === 10 ? "All four finish together." : `The springs show ${4*end-40} minutes of waiting. Shorten the tallest stacks first.`}</>}</p></Says>
    </div>
    <More label="Move a file">
      <div className="ls-row">{minutes.map((t,i) => <button key={i} type="button" aria-pressed={file===i} aria-label={`Select file ${i+1}, ${t} min, worker ${lanes[i]+1}`} onClick={() => pick(i)}>{t} min · W{lanes[i]+1}</button>)}</div>
      <div className="ls-row">{loads.map((_,w) => <button key={w} type="button" disabled={locked || w===lanes[file]} onClick={() => give(file,w)}>To worker {w+1}</button>)}</div>
    </More>
  </Lesson>;
}
