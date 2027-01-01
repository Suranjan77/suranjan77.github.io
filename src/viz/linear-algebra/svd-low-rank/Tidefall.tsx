"use client";

import { useState } from "react";
import { Choices, Handle, Lesson, More, Range, Says, pointIn, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import { motifs } from "./experiment";
import { cloth, inputFor, jobs } from "./tide";

type State = { rank: number; motif: number; mode: number; row: number; col: number };
const show = (n: number) => Math.abs(n) < 1e-10 ? "0" : String(+n.toPrecision(3)).replace("-", "−");
const tips = [
  { title: "The first weave", prompt: "Look for a doorway in the cloth. Add a layer.", observe: "One pair of threads makes stripes across the whole cloth. The second pair picks out the doorway." },
  { title: "Two cards", prompt: "Tap a window. Look for the gold patch in the round sight.", observe: "The two thread widths multiply where they overlap. The card also sets how strongly that patch marks the cloth." },
  { title: "Find a flaw", prompt: "The crossing starts on the biggest miss. Take a layer off, then add it back.", observe: "The biggest miss stays by the window this time. Across the whole cloth the squared error falls." },
  { title: "One pattern", prompt: "Only one layer is showing. Follow the stripes down the cloth.", observe: "Every row repeats one pattern. Later layers can reverse it where the row thread has a minus sign." },
  { title: "Curves", prompt: "Look at the roof and the round window. Take a layer off.", observe: "The sloping edges need several patterns. Six cards hold 390 numbers." },
  { title: "Over the line", prompt: "The red line marks the cost of the original. Take one card off the stack.", observe: "Sixteen cards hold 1,040 numbers. Fifteen hold 975, below the original 1,024." },
];

export default function Tidefall({ state, set, reset }: { state: State; set: (next: Partial<State>) => void; reset: () => void }) {
  const narrow = useNarrow(), { rank, motif, mode } = state;
  const [sent, send] = useState(false), [source, reveal] = useState(false);
  const { original, image, residual, factors, error, cost, delta, before } = cloth(motif, rank);
  const worst = residual.reduce((best, n, i) => Math.abs(n) > Math.abs(residual[best]) + 1e-9 ? i : best, 0);
  const picked = state.row && state.col ? 32 * (state.row - 1) + state.col - 1 : worst;
  const row = picked >> 5, col = picked % 32, strength = factors.sigma[rank - 1] ?? 0;
  const game = useGame("svd-low-rank", replay => jobs(replay).map(({ start, won, limit }, i) => ({
    name: ["Weave", "Pack", "Send"][i],
    start: () => { send(false); reveal(false); set({ ...start, row: 0, col: 0, mode: 0 }); },
    won: won(motif, rank, sent),
    goal: [
      <>Weave the doorway into the cloth. Add a layer to bring the squared error down to {limit} or less.</>,
      <>Pack the checks into {limit} numbers without losing a single stitch. Take cards off the stack.</>,
      <>Send the sharpest grain pattern that fits in {limit} numbers. Choose your stack, then send it. Each card holds 65.</>,
    ][i],
    lost: i === 2 && sent && <>{rank} {rank === 1 ? "card needs" : "cards need"} {cost.factored} numbers. {cost.factored > limit ? "That is too many." : "Another card would fit and cut the error."}</>,
    why: [
      <>{rank} pairs of threads brought the squared error down to {show(error)}. Each pair corrects many stitches at once.</>,
      <>Only two patterns repeat across the cloth. Two cards store them exactly in {cost.factored} numbers.</>,
      <>{rank} cards use {cost.factored} numbers. The next would need {cost.factored + 65}, over the limit of {limit}.</>,
    ][i],
  })));
  const packing = game.at === 2, locked = game.won || game.lost || (packing && sent);
  const display = packing && !sent ? 2 : source && game.at === null ? 3 : mode;
  const change = (rank: number) => { reveal(false); set({ rank }); };
  const pick = (r: number, c: number) => set({ row: Math.max(1, Math.min(32, r + 1)), col: Math.max(1, Math.min(32, c + 1)) });
  const d = narrow ? 8.75 : 12, position = `row ${row + 1}, column ${col + 1}`;
  const addition = `${show(before[picked])} ${delta[picked] < -1e-10 ? "−" : "+"} ${show(Math.abs(delta[picked]))} ≈ ${show(image[picked])}`;
  return <Lesson game={game} tips={tips} reset={() => { reveal(false); reset(); }}
    ask="Each card weaves a layer across the whole cloth. Add a layer, then tap a stitch to see the two threads that changed it."
    working={<>
      <p>At {position}, the row thread is {show(factors.u[rank - 1]?.[row] ?? 0)} and the column thread is {show(factors.v[rank - 1]?.[col] ?? 0)}. The gold overlap in the sight gives the size of their product. A negative thread sits below or left of centre. Opposite signs take ink away.</p>
      <p>Multiply that product by the strength {show(strength)} to get {show(delta[picked])}. The stitch changes from {show(before[picked])} to {show(image[picked])}. The original is {show(original.data[picked])}. Only the cloth clips ink to the range 0 to 1.</p>
      <p>One layer stores 32 row values, one strength and 32 column values. {rank} × 65 = {cost.factored} numbers at the same precision as the original 1,024. The first eight strengths are {Array.from(factors.sigma.slice(0, 8), show).join(", ")}.</p>
      <p>The sum of the squares of the omitted strengths is {show(error)}. No other {rank} layers give a lower squared error. This can also save space in a neural network, though a small error in its weights need not mean accurate predictions.</p>
    </>}>
    <Scene lesson="svd-low-rank" size={narrow ? [360, 540] : [1000, 490]} cells={2100} onRest={game.rest}
      input={inputFor(motif, rank, display, picked, narrow, game.won)}
      label={`Loom with ${rank} layers. At ${position}, ${addition}. Original ${show(original.data[picked])}. Squared error ${show(error)}.`}>
      {([stitch, corner, lens, rack, u, v, line, knob]) => <g textAnchor="middle" className="ls-halo is-strong" style={{ fontSize: narrow ? 14 : 19 }}>
        <text x={lens.x} y={lens.y - (narrow ? 58 : 121)}>{display === 3 ? "Original" : "Layer "+rank}</text>
        <text x={narrow ? 180 : lens.x} y={narrow ? 511 : 348}>{show(u.v)} × {show(v.v)} × {show(strength)}</text>
        <text x={narrow ? 180 : lens.x} y={narrow ? 528 : 381}>{addition}</text>
        <text x={rack.x} y={rack.y + (narrow ? -110 : -349)}>{rank} {rank === 1 ? "card" : "cards"} × 65</text>
        <text x={rack.x} y={line.y - 6} style={{ fill: "#9a321f" }}>Original 1,024</text>
        <text x={rack.x} y={rack.y + (narrow ? 14 : 32)}>{packing && !sent ? "Ready to send" : cost.factored + " numbers"}</text>
        {!locked && <Handle x={knob.x} y={knob.y} axis="y" label="Card stack" now={rank} min={0} max={32} text={rank+" cards"}
          onDrag={p => change(Math.max(0, Math.min(32, Math.round((rack.y-5+17*.21-p.y)/knob.v))))}
          onStep={(_,dy) => change(Math.max(0, Math.min(32, rank+dy)))}>
          <text y={5} className="is-light" style={{ stroke: "none" }}>↕</text>
        </Handle>}
        {display===2 && <text x={corner.x+16*d} y={corner.y+16*d}>Send to weave</text>}
        <rect x={corner.x} y={corner.y} width={32*d} height={32*d} fill="transparent" className="ls-pick" onClick={event => {
          const p = pointIn(event.currentTarget.ownerSVGElement!, event);
          if (p) pick(Math.floor((p.y - corner.y)/d), Math.floor((p.x - corner.x)/d));
        }} />
        <Handle x={stitch.x} y={stitch.y} label="Stitch" now={picked} min={0} max={1023} text={position}
          onDrag={p => pick(Math.floor((p.y - corner.y)/d), Math.floor((p.x - corner.x)/d))} onStep={(x,y) => pick(row-y,col+x)}>
          <rect x={-d/2} y={-d/2} width={d} height={d} fill="none" stroke="#ae321e" strokeWidth={3}/>
        </Handle>
      </g>}
    </Scene>
    <div className="ls-below"><div className="ls-row">
      <button type="button" className="is-main" disabled={locked || rank === 32} onClick={() => change(rank+1)}>Add a layer</button>
      <button type="button" disabled={locked || !rank} onClick={() => change(rank-1)}>Take one off</button>
      {locked && <button type="button" onClick={game.leave}>Look around</button>}
      {packing && !sent && <button type="button" onClick={() => send(true)}>Send stack</button>}
    </div><Says><p>{display===3 ? "The original is showing." : display===2 ? "" : mode ? "Last layer alone. Green adds ink, red takes it back." : `Squared error ${show(error)}. `}
      {packing && !sent ? " Choose the largest stack that fits." : <> At {position}, ink is {show(image[picked])}, originally {show(original.data[picked])}. {cost.factored > 1024 && "The stack now costs more than the original."}</>}</p></Says></div>
    <More>
      {game.at === null && <button type="button" aria-pressed={source} onClick={() => reveal(!source)}>Compare with original</button>}
      {!locked && <Range label="Layers" value={rank} min={0} max={32} step={1} onChange={change} />}
      {game.at === null && <Choices label="Picture" options={motifs} value={motif} onChange={motif => { reveal(false); set({ motif, row: 0, col: 0 }); }} />}
      {game.at === null && <Choices label="Show" options={["The rebuilt picture", "Only the last layer"]} value={mode} onChange={mode => { reveal(false); set({ mode }); }} />}
      <button type="button" onClick={() => set({ row: 0, col: 0 })}>Find the biggest miss</button>
    </More>
  </Lesson>;
}
