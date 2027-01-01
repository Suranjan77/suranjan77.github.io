"use client";

import { useState } from "react";
import { Choices, Lesson, More, Press, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import { inputs } from "./experiment";
import { beds, garden, names, water, words, type State } from "./tide";
import styles from "./storeys.module.css";

const f = (x: number) => (Math.abs(x) < 1e-12 ? "0" : Math.abs(x) < .005 ? x.toExponential(1) : String(Number(x.toFixed(2)))).replace("-", "−");
const stages = [["x", "Goes in"], ["update", "Added by mixing"], ["u", "After mixing"], ["norm", "Rescaled"], ["correction", "Added alone"], ["y", "Comes out"]] as const;

const tips = [
  { title: "Shelter earlier words", prompt: "Press “sat” to water the garden with the edit “ran”.", observe: "Both earlier plants stay under parasols. Only the last pot flowers." },
  { title: "Which step spreads the change?", prompt: "All three plants are in flower. Switch mixing off under More to change.", observe: "Only the last plant stays in flower. Working alone can change a plant’s own tips but cannot carry news between pots." },
];

export default function Tidefall({ state: s, set, reset }: { state: State; set: (patch: Partial<State>) => void; reset: () => void }) {
  const small = useNarrow(), { base, live, mixed, blooms } = garden(s), row = live[s.row];
  const word = (i: number) => words[i][+(i === s.source && s.delta !== 0)];
  const updated = (mask: number) => words.flatMap((_, i) => mask & (1 << i) ? [word(i)] : []).join(", ") || "none";
  const [plan, pick] = useState({ source: 2, att: 1 });
  const game = useGame("transformer-block", replay => beds(s, replay).map(({ start, target, won }, i) => ({
    name: ["Bloom", "Shelter", "Harvest"][i],
    start: () => { set(start); pick({ source: 2, att: 1 }); },
    won,
    goal: [
      `Tap a word to make only the copper ${target === 4 ? "pot flower. Try the last word." : "pots flower. An edit can reach later words."}`,
      target === 7 ? "Make all three pots flower using only the last word’s water." : "Keep the last word changed, but shelter both earlier pots.",
      `One pour. Make only the copper pot (“${names(target)}”) flower. Choose a word and decide whether to mix.`,
    ][i],
    lost: i === 2 && !!s.delta && !won && `Changing word ${s.source + 1} made ${live.filter((_, j) => blooms & (1 << j)).length} of 3 pots flower (${updated(blooms)}). Mixing can carry a change to later pots. The edited pot always gets water.`,
    why: i === 2 ? `Word ${s.source + 1} reached just its own pot. Mixing was off, so the local step had only one changed row to work with.`
      : `Word ${s.source + 1} changed ${updated(mixed)} at mixing. The separate local updates left the same pots in bloom.`,
  })));
  const free = game.at === null, planning = game.at === 2 && !s.delta, fixed = game.won || game.lost || (game.at === 2 && !planning);
  const target = game.at === null ? 0 : beds(s, game.replay)[game.at].target;
  const select = (i: number) => {
    if (planning) pick({ ...plan, source: i });
    else set({ source: i, delta: i === s.source && s.delta ? 0 : 1 });
  };
  const note = !s.delta ? "A parasol blocks the selected word’s edit. Open pots can receive it."
    : !s.att ? "Mixing is off. Only the edited word gets its own change."
      : s.causal ? "Earlier words cannot read a later edit." : "Every word can read every other word.";
  return <Lesson game={game} reset={reset} tips={tips}
    ask={s.delta ? "Each pink plant has a changed output. Switch the shelter or tap another word to trace its effect." : "One plant per word. A flower means its output changed. Tap “sat” to change it to “ran”. Which pots can catch the water?"}
    working={<>
      <p>One layer updates each word twice. First it mixes in other words (attention). Then it works on each word alone (a small network called an MLP). Both times the result is added to what was there. Each plant has four stems. A gold joint shows the number after mixing, measured up from the joint’s zero. The tip shows the final number from a second zero 57 units higher. One feature unit is {small ? 10 : 12} picture units on both scales. The short dashes mark the unedited plant with the same switches. Pink flowers mean at least one output changed.</p>
      <p>The water traces possible influence from just the selected word. Every open plant can read it. Its own pot also gets the edit directly, even with mixing off. Water volume does not measure attention. The shares below do.</p>
      <Choices label="Follow one word" options={words.map((_, i) => word(i))} value={s.row} onChange={next => set({ row: next })} />
      <table className={styles.bars}><thead><tr><th>{word(s.row)}</th>{[1, 2, 3, 4].map(n => <th key={n}>{n}</th>)}</tr></thead>
        <tbody>{stages.map(([key, label]) => <tr key={key}><th>{label}</th>{row[key].map((v, j) => <td key={j}>
          <svg viewBox="0 0 80 16" aria-hidden="true"><path d="M40 0v16" stroke="#786554" /><path d={`M40 8h${v * 9}`} stroke={v < 0 ? "#9a452e" : "#335f55"} strokeWidth="8" /><path d={`M${40 + base[s.row][key][j] * 9} 1v14`} stroke="#382e27" strokeWidth="2" /></svg>{f(v)}</td>)}</tr>)}</tbody></table>
      {s.att ? <table><thead><tr><th>Share {word(s.row)} takes from</th>{words.map((_, i) => <th key={i}>{word(i)}</th>)}</tr></thead>
        <tbody>{row.weights.map((weights, i) => <tr key={i}><th>Head {i + 1}</th>{weights.map((v, j) => <td key={j}>{f(v)}</td>)}</tr>)}</tbody></table> : <p>Mixing is off, so it adds nothing.</p>}
      <p>Before each update a word’s numbers are shifted to average 0 and divided by the square root of its variance plus 0.00001. Each head compares two of the four numbers, divides by √2 and turns the scores into shares. Working alone uses h = (larger of 0 and a − b, larger of 0 and c − d) = ({row.h.map(f).join(", ")}) and adds (h₂, h₁, −h₁, −h₂) / 2. All numbers were set by hand.</p>
    </>}>
    <Scene lesson="transformer-block" size={small ? [360, 490] : [1000, 490]} input={[...water(s, small, target, game.won), +planning]} onRest={game.rest}
      label={`Edited word: ${s.delta ? word(s.source) : "none"}. Changed after mixing: ${updated(mixed)}. In bloom: ${updated(blooms)}. ${note}`}>
      {m => <g textAnchor="middle">
        {words.map(([original, next], i) => {
          const p = m[11 * i], pot = m[11 * i + 2], active = planning ? i === plan.source : i === s.source && !!s.delta;
          const label = <>
            <text y="-1" className="is-strong" style={{ fontSize: small ? 20 : 26 }}>{original}</text>
            <text y="19" style={{ fontSize: small ? 14 : 17 }}>{planning ? active ? "chosen" : "choose" : active ? "→ " + next : "change"}</text>
          </>;
          return <g key={original}>
            {fixed || game.at === 1 ? <g transform={`translate(${p.x} ${p.y})`}><text y="6" className="is-strong">{word(i)}</text></g>
              : <Press x={p.x} y={p.y} pressed={active} label={planning ? "Choose " + original : active ? "Put " + original + " back" : `Change ${original} to ${next}`} onPress={() => select(i)}>
                <rect className="ls-hit" x={small ? -50 : -91} y="-28" width={small ? 100 : 182} height="56" />{label}
              </Press>}
            <text x={pot.x} y={small ? 421 : 427} className="is-strong ls-halo" style={{ fontSize: small ? 15 : 20 }}>{target & (1 << i) ? "✦ " : ""}{word(i)}</text>
          </g>;
        })}
      </g>}
    </Scene>
    <div className="ls-below">
      {!fixed && (free || game.at === 1) && <button type="button" className="is-main" aria-pressed={!s.causal} onClick={() => set({ causal: 1 - s.causal })}>{s.causal ? "Let words hear later ones" : "Shelter earlier words"}</button>}
      {planning && <div className="ls-row">
        <button type="button" aria-pressed={!!plan.att} onClick={() => pick({ ...plan, att: 1 - plan.att })}>Mixing {plan.att ? "on" : "off"}</button>
        <button type="button" className="is-main" onClick={() => set({ ...plan, delta: 1 })}>Pour</button>
      </div>}
      <Says><p>{planning ? `Ready to change “${words[plan.source][0]}” with mixing ${plan.att ? "on" : "off"}. The parasols will move when you pour.`
        : <>{note} {s.delta ? `Gold joints changed on ${updated(mixed)}. Tips changed on ${updated(blooms)}.` : "Each plant then works alone."}</>}</p></Says>
    </div>
    {free && <More>
      <div className={styles.switches}><button type="button" aria-pressed={!!s.att} onClick={() => set({ att: 1 - s.att })}>Mixing {s.att ? "on" : "off"}</button>
        <button type="button" aria-pressed={!!s.mlp} onClick={() => set({ mlp: 1 - s.mlp })}>Working alone {s.mlp ? "on" : "off"}</button></div>
      <Range label={`How different the new “${words[s.source][0]}” is`} value={s.delta} min={-2} max={2} step={.1} onChange={delta => set({ delta })} format={f} />
      <p className={styles.wide}>The change adds this much to the first of the word’s four numbers ({inputs[s.source].map(f).join(", ")}).</p>
    </More>}
  </Lesson>;
}
