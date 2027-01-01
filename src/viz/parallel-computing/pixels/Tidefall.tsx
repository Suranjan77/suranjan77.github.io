"use client";

import { useState } from "react";
import { Lesson, More, Press, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import type { spec } from "./Explorer";
import { routes, walk } from "./tide";

const tips = [
  { title: "Across a row", prompt: "Read the next pixel. Watch the ring on the shelf.", observe: "The lens moves, but the drawer stays put. The last trip brought this pixel and its three neighbours." },
  { title: "Down a column", prompt: "Look at the red beads after reading down the columns.", observe: "All 16 beads have moved. Every pixel needs a different drawer from the one on the shelf." },
];
const count = (n: number) => n === 1 ? "1 trip" : `${n} trips`;

type State = Record<keyof typeof spec, number>;

export default function Tidefall({ state, set, reset }: { state: State; set: (patch: Partial<State>) => void; reset: () => void }) {
  const narrow = useNarrow(), { columns, read } = state;
  const { order, reads, trips } = walk(columns, read), now = reads.at(-1);
  const [paid, pay] = useState(1), [sent, send] = useState(false);
  const game = useGame("pixels", replay => routes(replay).map(({ target, budget, ...start }, i) => ({
    name: ["One trip", "A short walk", "Pack beads"][i],
    start: () => { pay(1); send(false); set(start); },
    goal: [`Read ${target} pixels on one trip. Tap a tile or advance the lens.`,
      `Read ${target} pixels with just ${budget} trips. Choose a way through the photo.`,
      `The lens reads ${target} pixels ${start.columns ? "down the columns" : "across the rows"}. Pack one bead per trip, with none left over.`][i],
    won: read === target && (i === 2 ? sent && paid === trips : trips === budget),
    lost: i === 2 && sent && paid !== trips && `You packed ${paid}. Reading ${read} pixels took ${count(trips)}. Each new drawer costs one bead.`,
    why: `${read} pixels cost ${count(trips)}. ${columns ? "Each step changed the row and emptied the shelf." : "Each drawer brought four pixels together."}`,
  })));
  const final = game.at === 2, target = routes(game.replay)[2].target;
  const advance = (index: number) => { if (game.won) game.leave(); if (!final) set({ read: index }); };
  return <Lesson tips={tips} reset={reset} game={game} ask="Read the next pixel. Does the lens move on its own, or does a whole drawer come down too?"
    working={<>
      <p>The large picture is memory. The shelf is a cache with room for one row of four pixels. A trip replaces the whole row. {now && `Pixel ${now.address} belongs to row ⌊${now.address} ÷ 4⌋ = ${now.first/4}, counting from zero.`}</p>
      <p>Across all 16 pixels, rows cost {count(walk(0,16).trips)} and columns cost {count(walk(1,16).trips)}. Swapping the loops in a program changes this order. Real caches usually hold many rows.</p>
    </>}>
    <Scene lesson="pixels" size={narrow ? [360, 484] : [1000, 480]} input={[+narrow, columns, read, +(final && sent), +game.won, final ? paid : 0]} onRest={game.rest}
      label={`${read} pixels read ${columns ? "down" : "across"}, ${count(trips)}. ${now ? "Pixels "+now.first+" to "+(now.first+3)+" on the shelf." : "Empty shelf."}`}>
      {(m, moving) => <g textAnchor="middle" className="is-strong ls-halo">
        <text x={m[20].x} y={m[20].y-(narrow ? 16 : 28)}>{final && !sent ? `${paid} packed` : `${count(m[20].v)} · ${m.slice(0,16).filter(p=>p.v).length} read`}</text>
        {!narrow && <text x={m[21].x} y={m[21].y+90}>{!read ? "Empty shelf" : moving ? "Reading" : now?.hit ? "On the shelf" : "New drawer"}</text>}
        {!final && m.slice(0,16).map(({x,y}, i) => <Press key={i} x={x} y={y} label={`Read through pixel ${i}, step ${order.indexOf(i)+1}`} onPress={() => advance(order.indexOf(i)+1)}>
          <rect className="ls-hit" x={narrow ? -26 : -38} y={narrow ? -26 : -38} width={narrow ? 52 : 76} height={narrow ? 52 : 76} />
        </Press>)}
      </g>}
    </Scene>
    <div className="ls-below">
      {final ? <div className="ls-row">
        <button type="button" disabled={sent || paid===1} aria-label="Remove bead" onClick={() => pay(paid-1)}>−</button>
        {paid} {paid===1 ? "bead" : "beads"}
        <button type="button" disabled={sent || paid===16} aria-label="Add bead" onClick={() => pay(paid+1)}>+</button>
        <button type="button" className="is-main" disabled={sent} onClick={() => { send(true); set({read: target}); }}>Run the lens</button>
      </div> : <div className="ls-row">
        {["Rows","Columns"].map((label,i) => <button key={i} type="button" aria-pressed={columns===i} onClick={() => { if (game.won) game.leave(); set({columns:i,read:1}); }}>{label}</button>)}
        <button type="button" className="is-main" onClick={() => advance(read===16 ? 0 : read+1)}>{read===16 ? "Empty shelf" : "Next pixel"}</button>
      </div>}
      <Says><p>{!now ? "The shelf holds one drawer. Each new drawer costs one trip." : read===16 ?
        `The same photo takes ${count(walk(1-columns,16).trips)} the other way.` : now.hit ?
        "The lens found this pixel on the shelf. No trip needed." : `A trip brought pixels ${now.first} to ${now.first+3}. Only one drawer fits.`}</p></Says>
    </div>
    {!final && <More label="Trace the scan"><Range label="Pixels read" min={0} max={16} step={1} value={read} onChange={advance} /></More>}
  </Lesson>;
}
