"use client";

import { useState } from "react";
import { Lesson, Press, Says, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import type { spec } from "./Explorer";
import { orders, slots, sun, swap, waste } from "./tide";

const tips = [
  { title: "Two mixed heads", prompt: "Change from darkening to lightening. Which punches come down?", observe: "Each head moves twice. Each tile needs one impression, so eight punches miss across the two passes." },
  { title: "One pass each", prompt: "Switch passes and watch the whole idle head.", observe: "One head prints the suns and the other prints the rings. Neither needs a second pass." },
];

type State = Record<keyof typeof spec, number>;

export default function Tidefall({ state, set, reset }: { state: State; set: (patch: Partial<State>) => void; reset: () => void }) {
  const narrow = useNarrow(), { bright, held, call } = state;
  const [sent, send] = useState(false), lost = waste(bright);
  const game = useGame("pixel-threads", replay => orders(replay).map(({mask,limit}, i) => ({
    name: ["One swap", "Full press", "One run"][i],
    start: () => { send(false); set({ bright:mask, held:0, call:0 }); },
    goal: ["Swap a sun and a ring, then darken all four suns with one head.",
      "Sort the tiles so each head only needs one pass.",
      `Arrange the tiles, then run both passes once. Leave ${limit ? "at most four" : "no"} empty punches.`][i],
    won: !held && lost<=limit && (i!==0 || !call) && (i!==2 || sent),
    lost: i===2 && sent && lost>limit && `Both heads needed two passes. That left ${lost} gaps. Fill one head with four matching tiles first.`,
    why: `${lost ? "One mixed head needed two passes" : "Each head needed one pass"}. Eight tiles used eight of ${8+lost} punch positions.`,
  })));
  const final = game.at === 2, locked = final && sent, blind = final && !sent;
  const press = (i: number) => {
    if (game.won && !locked) game.leave();
    if (!locked) set(held ? { bright: swap(bright,held-1,i), held:0 } : { held:i+1 });
  };
  return <Lesson reset={reset} game={game} tips={tips} ask="One head gives four punches the same job. Swap a sun with a ring to cut out empty strokes."
    working={<>
      <p>Suns are bright pixels to darken. Rings are dark pixels to lighten. A group of four workers follows one instruction at a time. A worker that sits out a pass is masked.</p>
      <table><thead><tr><th>Head</th><th>Suns</th><th>Rings</th><th>Passes</th><th>Empty punches</th></tr></thead>
        <tbody>{[0,1].map(g => {
          const n = slots.filter(i=>Math.floor(i/4)===g && sun(bright,i)).length, mixed = n>0 && n<4;
          return <tr key={g}><th>{g+1}</th><td>{n}</td><td>{4-n}</td><td>{mixed ? 2 : 1}</td><td>{mixed ? 4 : 0}</td></tr>;
        })}</tbody>
      </table>
      <p>Each mixed head has 2 × 4 positions but only 4 tiles to print. That wastes 4 turns per mixed group, or {lost} here. This counts unused opportunities for GPU threads, not seconds of running time.</p>
    </>}>
    <Scene lesson="pixel-threads" size={narrow ? [360,585] : [1000,468]} onRest={game.rest}
      input={[+narrow,bright,held,call,+game.won,blind ? -1 : locked ? 1 : 0]}
      label={`Suns in places ${slots.filter(i=>sun(bright,i)).map(i=>i+1).join(", ") || "none"}. ${blind ? "Ready." : lost+" empty punches over both passes."}`}>
      {(m,moving) => <g textAnchor="middle" className="is-strong">
        {[0,1].map(g => {
          const base = 7*g, head = m[base+4], total = m[base+5];
          return <g key={g}>
            <text x={head.x} y={head.y+5} className="ls-halo">{blind || held ? "Raised" : !head.v ? "Skip" : m[base+6].v ? "Lighten" : "Darken"}</text>
            <text x={total.x} y={total.y+5} className="ls-halo">Head {g+1}{!blind && !moving && ` · ${total.v ? "2 passes" : "1 pass"} · ${total.v} empty`}</text>
            {slots.slice(4*g,4*g+4).map(i => {
              const p = m[base+i%4], r = narrow ? 25 : 44;
              return <Press key={i} x={p.x} y={p.y} pressed={held===i+1} label={`${sun(bright,i) ? "Bright" : "Dark"} pixel, place ${i+1}`} onPress={() => press(i)}>
                <rect x={-r} y={-r} width={2*r} height={2*r} className="ls-hit" />
              </Press>;
            })}
          </g>;
        })}
      </g>}
    </Scene>
    <div className="ls-below">
      {final ? <button className="is-main" type="button" disabled={locked || !!held} onClick={() => { send(true); set({call:1}); }}>Run both passes</button>
        : <button className="is-main" type="button" disabled={!!held} onClick={() => { if (game.won) game.leave(); set({call:1-call}); }}>{call ? "Darken suns" : "Lighten rings"}</button>}
      <Says><p>{held ? `Holding a ${sun(bright,held-1) ? "sun" : "ring"}. Tap another tile to swap or the same one to release.` :
        blind ? "A head with both shapes needs both passes. Each tile needs just one impression." :
        `${call ? "Rings take light ink" : "Suns take dark ink"}. A gap means a worker waits. Across both passes, ${lost} turns go unused.`}</p></Says>
    </div>
  </Lesson>;
}
