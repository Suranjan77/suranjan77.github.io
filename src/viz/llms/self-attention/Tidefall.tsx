"use client";

import { useState } from "react";
import { Choices, Handle, Lesson, More, Press, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { Raft } from "./Raft";
import { useGame } from "@/viz/kit/scene/Game";
import { attention, keys, queries, values, words, type Pair } from "./experiment";
import { names, read, share, snap, trial } from "./tide";

const tips = [
  { title: "Whose balance?", prompt: "Press Rain in the sentence, then taps. Watch the gold pole.",
    observe: "Rain can only use itself. For taps, the two equal weights put the gold pole halfway between Rain and taps." },
  { title: "Can taps look ahead?", prompt: "Press “Mask later words”. What happens to the weights for “the” and “glass”?",
    observe: "The mask gives later words no weight. When a model writes, it can only use words it has seen so far." },
];
const fmt = (n: number) => (n && Math.abs(n) < .001 ? n.toExponential(1) : String(+n.toFixed(3))).replaceAll("-", "−");
const weightText = (w: number) => w < 1 && w >= .9995 ? ">0.999" : fmt(w);
const pair = (v: Pair) => "(" + v.map(fmt).join(", ") + ")";
const start = attention(1, true, keys, values);
const directions = [
  { name: "left", dx: -10, dy: 0 }, { name: "right", dx: 10, dy: 0 },
  { name: "up", dx: 0, dy: 10 }, { name: "down", dx: 0, dy: -10 },
];

type Props = {
  query: number; token: number; causal: boolean; k: Pair[]; v: Pair[];
  result: ReturnType<typeof attention>; saved: number[] | null;
  set: (patch: Partial<{ query: number; token: number; causal: boolean; k: string; v: string; pin: string }>) => void;
  update: (which: "k" | "v", axis: 0 | 1, n: number) => void;
  reset: () => void; threeToOne: () => void;
};

export default function Tidefall({ query, token, causal, k, v, result, saved, set, update, reset, threeToOne }: Props) {
  const narrow = useNarrow();
  const { weights, logits, output } = result;
  const [direct, setDirect] = useState(false);
  const [released, release] = useState(false);
  const answer = pair(output), reading = words[query], word = words[token], active = weights[token];
  const maskEffect = !causal ? "All four words have weight." : [
    "Only Rain has weight.", "Rain and taps share the weight.", "Only glass is masked.", "Nothing comes after glass. Choose an earlier word.",
  ][query];
  const game = useGame("self-attention", replay => [0,1,2].map(round => {
    const shot = trial(round, replay), gap = shot.target[0]-shot.initial.output[0], drift = `${fmt(Math.abs(gap))} ${Math.abs(gap) === 1 ? "unit" : "units"} ${gap < 0 ? "left" : "right"}`;
    const begin = () => { setDirect(false); release(false); set(shot.start); };
    const hit = shot.hits(output);
    if (round === 0) return { name: "Balance", start: begin, won: hit,
      goal: <>Slide Rain sideways to bring the gold pole to the pink lotus. Both lanterns weigh the same.</>,
      why: <>Rain moved from 2 to {fmt(v[0][0])}. With half the weight it took the pole half as far, to {answer}.</> };
    if (round === 1) return { name: "Silence", start: begin, won: query === 1 && causal && hit,
      goal: <>Open the lotus with only Rain and taps. Touch a word to listen through it, then mask later words.</>,
      why: <>The mask gave “the” and “glass” zero weight. Rain and taps now split the load at {answer}.</> };
    return { name: "Release", start: begin, won: released && hit,
      goal: <>The lotus is {drift} of the pole. Rain has ¾ of the weight. Slide it, then release the raft once.</>,
      lost: released && !hit && <>You landed at {answer}. Rain at {fmt(v[0][0])} pulled the pole to ¾ × {fmt(v[0][0])} = {fmt(output[0])}. The lotus was {drift} of the starting pole.</>,
      why: <>Rain at {fmt(v[0][0])} carried ¾ of the weight. The other ¼ stayed at (0, 2), putting the pole at {answer}.</> };
  }));
  const round = game.at, free = round === null, shot = trial(round ?? 0, game.replay);
  const braked = round === 2 && !released;
  const canMove = free || (round === 0 && !game.won) || braked;
  const changed = v[token].some((n,i) => n !== values[token][i]);
  const before = free ? changed ? attention(query, causal, k, v.map((p,j) => j === token ? values[j] : p)) : start : shot.initial;
  const baseline = free && saved ? saved : [...before.output, ...before.weights];
  function move(j: number, to: Pair) {
    set({ token: j, v: v.map((p,i) => i === j ? (free ? to : [to[0],0]) : p).flat().join(",") });
  }
  const nudge = (j: number, dx: number, dy: number): Pair => [
    dx ? snap(v[j][0]+dx/10) : v[j][0], dy ? snap(v[j][1]+dy/10) : v[j][1],
  ];
  return <Lesson reset={() => { setDirect(false); reset(); }} tips={tips} game={game} className="att-balance tf-paper"
    ask={<>Drag Rain. How far does the gold pole follow?</>}
    working={<>
      <p>Each word has a query, a key and a value. Here each is a pair of numbers chosen by hand. A model learns how to make all three from the same input. Here you can change keys and values separately.</p>
      <p>For “{reading}”, multiply its query {pair(queries[query])} by each key one number at a time. Add the two products and divide by √2 to get the score. The mask leaves out later words before we work out shares.</p>
      <p>Raise e to each remaining score and divide by the sum of those powers. This is called softmax. We subtract the highest score from each first to keep the numbers small. The shares stay the same.</p>
      {braked ? <p>Release the raft to see where it balances.</p> : <><div className="att-scroll"><table><thead><tr>{["Word", "Query", "Key", "Score", "Share", "Value", "Share × value"].map(s => <th key={s}>{s}</th>)}</tr></thead>
        <tbody>{words.map((w, j) => <tr key={w}><th>{w}</th><td>{pair(queries[j])}</td><td>{pair(k[j])}</td>
          <td>{weights[j] ? fmt(logits[j]) : "masked"}</td><td>{weightText(weights[j])}</td><td>{pair(v[j])}</td>
          <td>{pair([weights[j]*v[j][0], weights[j]*v[j][1]])}</td></tr>)}</tbody></table></div>
      <p>Right and up are positive. A step between gold studs is one unit. Lanterns stand at their values. The area of a horizontal slice through the middle of a lantern shows its share. Lanterns at the same spot stack up. An empty frame weighs nothing. The raft tips towards the load until the pole reaches the balance point. Add the last column to get the balance point {answer}. The coloured strip divides one unit among the words. Shares add to 1 before rounding.</p>
      </>}
      <p>The faint pole marks {pair([baseline[0],baseline[1]])}. {free && saved
        ? <>At that balance the shares were {words.map((w,i) => w+" "+share(saved[i+2])).join(", ")}.</>
        : free ? "It shows the balance before moving the selected word, or the opening example if only the shares changed. Save a copy to choose your own comparison." : "That was the balance at the start of this round."}</p>
      <p>“Rain 3 to 1” restores the example and adds √2 × ln(3) to the first number of Rain’s key. Its score rises by ln(3), so it gets three times the weight of “taps”.</p>
      <div className="att-scroll"><table><caption>Attention shares for every word</caption><thead><tr><th>Query</th>{words.map(w => <th key={w}>{w}</th>)}</tr></thead>
        <tbody>{words.map((w, i) => <tr key={w}><th>{w}</th>{attention(i, causal, k, v).weights.map((a, j) => <td key={j}>{weightText(a)}</td>)}</tr>)}</tbody></table></div>
    </>}>
    <Raft size={narrow ? [360, 530] : [1000, 520]} onRest={game.rest}
      input={[+narrow, query, +direct, ...weights, ...v.flat(), ...baseline, +!free, ...shot.target, +game.won, +braked]}
      label={`Attention for ${reading}. ${words.map((w,j) => w + " " + share(weights[j]) + " at " + pair(v[j])).join(", ")}. ${braked ? "Raft held. Release to find the balance." : "Balance at " + answer}.`}>
      {(m, moving) => {
        const spots = words.map((_,j) => m[21+j*2]), faces = words.map((_,j) => m[22+j*2]);
        const labels = names(faces, [m[0], m[2], m[37], ...(free ? [] : [m[33]])], narrow);
        const span=narrow?336:802, left=narrow?12:99;
        const colors=["#ff4a32","#66cf93","#ce8eff","#6dc6ff"];
        return <>
          <g pointerEvents="none">
            {spots.map((p,j)=><g key={j}>
              {!!p.v && <line x1={p.x} y1={p.y} x2={m[0].x} y2={m[0].y} stroke="#fff3ab" strokeDasharray="2 4" strokeWidth="1.5" />}
              <rect x={left+span*spots.slice(0,j).reduce((n,p)=>n+p.v,0)} width={span*p.v}
                y={narrow?507:501} height="6" fill={colors[j]}/>
            </g>)}
          </g>
          {faces.map((p,j) => {
            const { x, y, on } = labels[j];
            return <g key={j} pointerEvents="none">
              {!on && <line x1={x} y1={y} x2={p.x} y2={p.y} stroke="#fff5cd" strokeWidth="1.4" />}
              <text x={x} y={y+(narrow ? 5 : 6)} textAnchor="middle" className="raft-name"
                style={{ fontSize: narrow ? 14 : 17 }}>{words[j]}</text>
              {canMove && j===token && <path d={`M${p.x-p.v-3} ${p.y-10}h-6v20h6 M${p.x+p.v+3} ${p.y-10}h6v20h-6`} fill="none" stroke="#fff6df" strokeWidth="2"/>}
            </g>;
          })}
          {faces.map((p,j) => canMove && (free || !j) && <Handle key={j} x={p.x} y={p.y} hit={Math.max(26,faces[j].v)}
            axis={free ? "both" : "x"} label={`Move ${words[j]}`} text={`${pair(v[j])}, ${share(weights[j])} weight. Use arrow keys.`} now={v[j][0]} min={-4} max={4}
            onPress={() => set(free ? { token: j, query: j } : { token: j })} onDrag={p => { setDirect(true); move(j,read(m.slice(34),{ x: p.x+spots[j].x-faces[j].x, y: p.y+spots[j].y-faces[j].y })); }}
            onStep={(dx,dy) => { setDirect(false); move(j,nudge(j,dx,dy)); }}>
            <rect x={labels[j].x-p.x-23} y={labels[j].y-p.y-22} width="46" height="44" fill="transparent" />
          </Handle>)}
          {round === 1 && !game.won && faces.map((p,j) => <Press key={j} x={p.x} y={p.y} label={`Listen through ${words[j]}`} pressed={query === j} onPress={() => set({ query: j, token: j })}>
            <circle r={Math.max(23,p.v)} fill="transparent" />
            <rect x={labels[j].x-p.x-23} y={labels[j].y-p.y-22} width="46" height="44" fill="transparent" />
          </Press>)}
          {words.map((w,j) => {
            const p = m[29+j], half = narrow ? 39 : 92;
            const label = <>
              <path fill="#101012f5" d={`M${-half} -24l15 -2 13 2 10 -1H${half}l-1 12 1 13 -2 20 -12 3H${-half}l2 -27Z`}/>
              <path d={`M${-half+5} 21H${half-5}`} stroke={colors[j]} strokeWidth="2" strokeDasharray={p.v>.5?undefined:"4 4"}/>
              <text textAnchor="middle" y={narrow?-5:5} className="raft-word" style={{fontSize:narrow?15:19}}>
                {query===j?"["+w+"]":w}<tspan x={narrow?0:undefined} dy={narrow?19:0} style={{fontSize:narrow?13:17,fill:colors[j]}}> {share(moving?spots[j].v:weights[j])}</tspan>
              </text>
            </>;
            return free || (round === 1 && !game.won) ? <Press key={w} x={p.x} y={p.y} pressed={query === j} label={`Attention for ${w}. Current share ${share(weights[j])}`} onPress={() => set({ query: j, token: j })}>
              <rect x={-half} y="-26" width={half*2} height="52" fill="transparent" />{label}
            </Press> : <g key={w} transform={`translate(${p.x} ${p.y})`}>{label}</g>;
          })}
        </>;
      }}
    </Raft>
    <div className="ls-below">
      <div className="ls-row">
        {(game.won || game.lost) && <button type="button" onClick={game.leave}>Look around</button>}
        {canMove && directions.slice(0,free ? 4 : 2).map(({ name, dx, dy }, i) => {
          const next = nudge(token,dx,dy);
          return <button key={name} type="button" disabled={next.every((n,k) => n === v[token][k])} aria-label={`Move ${word} ${name} one unit`}
            onClick={() => { setDirect(false); move(token,next); }}>{["←","→","↑","↓"][i]}</button>;
        })}
        {(free || (round === 1 && !game.won)) && <button type="button" aria-pressed={causal} onClick={() => set({ causal: !causal })}>Mask later words</button>}
        {braked && <button type="button" className="is-main" onClick={() => release(true)}>Release raft</button>}
      </div>
      <Says><p>{braked ? <>Rain at {pair(v[0])}. Each arrow button moves one unit. Release to let the raft tip.</> : <>
        “{reading}” balances at <strong>{answer}</strong>. {round === 1 ? maskEffect :
          !active ? <>“{word}” is masked. Its empty frame moves without tipping the raft.</> :
          <>{word} is at {pair(v[token])}. The pole follows {active === .5 ? "half the distance" : active === 1 ? "the whole distance" : share(active) + " of the distance"}.</>}</>}</p></Says>
    </div>
    {free && <More label="Keys and values">
      <div className="nb-stack" style={{ gridColumn: "1 / -1" }}>
        <Choices label="Word to change" options={words} value={token} onChange={next => set({ token: next })} />
        <p>The key sets the share together with the query. The value sets the position on the raft.</p>
        <div className="att-ranges" onPointerDown={() => setDirect(true)} onPointerUp={() => setDirect(false)} onPointerCancel={() => setDirect(false)}>
          {(["v", "k"] as const).map(which => ([0, 1] as const).map(axis =>
            <Range key={which+axis} label={(which === "v" ? "Value" : "Key") + (axis ? ", second number" : ", first number")}
              min={-4} max={4} step={.1} value={(which === "v" ? v : k)[token][axis]} format={fmt} onChange={n => update(which, axis, n)} />))}
        </div>
        <div className="nb-row">
          <button type="button" onClick={threeToOne}>Rain 3 to 1</button>
          <button type="button" onClick={() => set({ pin: saved ? "" : [...output, ...weights].join(",") })}>{saved ? "Remove the copy" : "Keep a copy of this balance"}</button>
        </div>
      </div>
    </More>}
  </Lesson>;
}
