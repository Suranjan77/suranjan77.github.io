"use client";

import { useState } from "react";
import { Handle, Lesson, More, Press, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import { words } from "./experiment";
import type { spec } from "./Explorer";
import { locks, parts, rail, readers } from "./tide";
import styles from "./readers.module.css";

type State = Record<keyof typeof spec, number>;
const percent = (n: number) => n > 0 && n < .005 ? "<1%" : Math.round(100 * n) + "%";
const score = (n: number) => String(Math.round(n)).replace("-", "−");
const tips = [
  { title: "Move every word", prompt: "Put a word in front. Follow the sun and the coloured arm on each lock.", observe: "The rail and arm turn together. Neither catch slides, so both shares stay put." },
  { title: "Change one head", prompt: "Head 2’s keys are reversed. Switch them back under More to change.", observe: "Only the second lock changes. Each head divides by its own total." },
];

export default function Tidefall({ state: s, set, reset }: { state: State; set: (patch: Partial<State>) => void; reset: () => void }) {
  const small = useNarrow(), track = rail(small);
  const [word, choose] = useState(1), [plan, aim] = useState<number | null>(null);
  const heads = readers(s.shift, s.gap, s.rope, s.projection);
  const before = readers(s.oldShift, s.oldGap, s.oldRope, s.oldProjection);
  const [a, b] = heads.map(h => h.dots[1]);
  const game = useGame("multi-head-positional", replay => locks(s.shift, s.gap, replay).map(({ start, won, sign }, i) => ({
    name: ["Sun", "Turn", "Seal"][i],
    start: () => { choose(1); aim(i === 2 ? start.gap : null); set({ ...start, rope: 1, projection: 0, pinned: 0 }); },
    won: won && plan === null,
    goal: [
      `Slide “chase” to open the gate. Send the first catch all the way ${sign > 0 ? "towards" : "away from"} its sun.`,
      `Turn the first sun to face ${sign > 0 ? "up" : "down"} without changing either score. Shift all four words together.`,
      `Plan one move for “chase”, then turn the key. Send the first catch fully ${sign > 0 ? "away from" : "towards"} its sun and the second away.`,
    ][i],
    why: [
      `At gap ${s.gap} the long arm points ${a > 0 ? "towards" : "away from"} the sun, giving ${score(a)}. The short arm gives ${score(b)}.`,
      `All positions rose by ${s.shift}. Each arm turned with its own rail, keeping scores ${a} and ${score(b)}.`,
      `Gap ${s.gap} gives ${score(a)} and ${score(b)}. A quarter turn per place moves the long arm, a half turn moves the short one.`,
    ][i],
    lost: i === 2 && plan === null && !won && `Gap ${s.gap} gave ${score(a)} and ${score(b)}. Aim for ${score(-4 * sign)} and −2. Each extra place turns the first arm a quarter turn anticlockwise.`,
  })));
  const free = game.at === null, planning = !free && plan !== null, fixed = game.won || game.lost || (game.at === 2 && !planning);
  const gap = planning ? plan : s.gap;
  const edit = (patch: Partial<State>) => { if (!fixed) set(patch); };
  const move = (value: number) => {
    choose(1);
    const next = Math.min(6, Math.max(0, Math.round(value)));
    if (planning) aim(next);
    else edit({ gap: next });
  };
  const shifts = free || game.at === 1;
  const pair = heads.map(h => score(h.dots[word])).join(" and ");
  const favourites = heads.map(h => h.most < 0 ? "a tie" : "“" + words[h.most] + "”");
  const outcome = `Head 1 has ${favourites[0]} on top, head 2 has ${favourites[1]}.`;
  return <Lesson game={game} reset={() => { choose(1); reset(); }} tips={tips}
    ask="Two heads read “cats”. Drag the red knob to move “chase”. How far does each arm push its catch towards the sun?"
    working={<>
      <p>Each sun points along the query for “cats”. The coloured arm is the selected word’s key. The sliding guide takes only the part along the rail. Multiply that signed length by the query length 2 to get the score. The faint ring marks the opening score or your kept score.</p>
      <p>With rotary position encoding, one place turns head 1 by π/2 and head 2 by π radians anticlockwise. Turning both vectors together preserves their angle. Reversing head 2’s keys adds another half turn to those keys alone.</p>
      {heads.map((h, i) => <table key={i}><caption>Head {i + 1} · query ({h.q.join(", ")}) · total {h.sum.toFixed(3)}</caption>
        <thead><tr><th>Word</th><th>Place</th><th>Key</th><th>Score</th><th>Share</th></tr></thead>
        <tbody>{words.map((w, j) => <tr key={w}><th>{w}</th><td>{h.positions[j]}</td><td>({h.keys[j].join(", ")})</td><td>{h.dots[j]}</td><td>{h.weights[j].toFixed(3)}</td></tr>)}</tbody></table>)}
      <p>Each share is exp(score / √2) divided by that head’s total of these exponentials. With hand-set values 1, 2, −1 and 0, the two weighted sums join as ({heads.map(h => h.output.toFixed(3)).join(", ")}).</p>
    </>}>
    <Scene lesson="multi-head-positional" size={small ? [360, 437] : [1000, 500]} onRest={game.rest}
      input={[+small, +game.won, gap, word, ...parts(word, s.shift, s.gap, s.rope, s.projection, s.pinned ? before : readers(0, 1)), +planning]}
      label={`For ${words[word]} the scores are ${pair}. The two heads give it ${heads.map(h => percent(h.weights[word])).join(" and ")}.`}>
      {(m, moving) => <g textAnchor="middle">
        {heads.map((h, i) => {
          const centre = m[4 * i + 3], x = centre.x;
          return <g key={i}>
            <text className="is-strong ls-halo" style={{ fontSize: small ? 14 : 19 }} x={x} y={small ? 37 : 27}>Head {i + 1} · {!s.rope ? "off" : i ? "½ turn" : "¼ turn"}</text>
            <text className="is-strong" style={{ fontSize: small ? 16 : 21, fill: "#fff4d9" }} x={x} y={small ? 245 : 346}>Score {score(m[4 * i].v)} · {moving ? "…" : percent(h.weights[word])}</text>
          </g>;
        })}
        {words.map((w, i) => {
          const p = m[8 + i];
          const label = <text y="6" className="is-strong" style={{ fontSize: small ? 15 : 21 }}>{w} {heads[0].positions[i]}</text>;
          return free ? <Press key={w} x={p.x} y={p.y} label={`Inspect ${w}`} pressed={word === i} onPress={() => choose(i)}>
            <rect className="ls-hit" x={small ? -40 : -98} y="-23" width={small ? 80 : 196} height="46" />{label}
          </Press> : <g key={w} transform={`translate(${p.x} ${p.y})`}>{label}</g>;
        })}
        {m.slice(12, 19).map((p, i) => <text key={i} x={p.x} y={p.y + 38} className="is-strong ls-halo" style={{ fontSize: small ? 14 : 18 }}>{i}</text>)}
        {!small && <text x="104" y={m[19].y + 6} className="is-strong is-light">Gap after cats</text>}
        {!fixed && game.at !== 1 && <Handle hit={small ? 25 : 30} x={m[19].x} y={m[19].y} label="Place of the word chase" now={gap} min={0} max={6} text={`${gap} after cats`} axis="x"
          onDrag={p => move(track.read(p.x))} onStep={dx => move(gap + dx)} onPress={() => move((gap + 1) % 7)}>
          <text y="6" className="is-strong is-light">↔</text>
        </Handle>}
      </g>}
    </Scene>
    <div className="ls-below">
      {!fixed && <div className="ls-row">
        {shifts && <button type="button" className="is-main" disabled={s.shift === 8} onClick={() => edit({ shift: s.shift + 1 })}>Put a word in front</button>}
        {shifts && <button type="button" disabled={!s.shift} onClick={() => edit({ shift: s.shift - 1 })}>Take one away</button>}
        {!shifts && <button type="button" onClick={() => move((gap + 1) % 7)}>Move chase</button>}
        {planning && <button type="button" className="is-main" onClick={() => { set({ gap }); aim(null); }}>Turn the key</button>}
      </div>}
      <Says><p>{planning ? `Planned gap ${gap}. The arms stay at gap ${s.gap} until you turn the key.` :
        <>{free ? outcome : `“${words[word]}” scores ${pair}.`} {!s.rope ? "Positions are switched off." : [0, 2, 3].includes(s.gap) ? "Two words share a place number." : s.gap === 5 ? "Four steps bring both arms full circle." : s.gap !== 1 ? "Only the key for “chase” has moved relative to its sun." : s.shift ? "A shared turn preserves both angles." : "The sun end is positive. A crosswise arm scores zero."} {free && "Tap a word to inspect it."}</>}</p></Says>
    </div>
    {free && <More>
      <Range label="Gap after cats" value={s.gap} min={0} max={6} step={1} onChange={move} />
      <button type="button" aria-pressed={!s.rope} onClick={() => edit({ rope: 1 - s.rope })}>Hide the place numbers from the readers</button>
      <button type="button" aria-pressed={!!s.projection} onClick={() => edit({ projection: 1 - s.projection })}>Reverse head 2’s keys</button>
      <button type="button" aria-pressed={!!s.pinned} onClick={() => edit(s.pinned ? { pinned: 0 } : { pinned: 1, oldShift: s.shift, oldGap: s.gap, oldRope: s.rope, oldProjection: s.projection })}>Keep these shares to compare</button>
      <Range label="Words in front" value={s.shift} min={0} max={8} step={1} onChange={shift => edit({ shift })} />
      {s.pinned === 1 && <table className={styles.wide}><thead><tr><th>Kept → now</th><th className={styles.one}>Reader 1</th><th className={styles.two}>Reader 2</th></tr></thead>
        <tbody>{words.map((word, i) => <tr key={word}><th>{word}</th>{heads.map((h, r) => <td key={r}>{percent(before[r].weights[i])} → {percent(h.weights[i])}</td>)}</tr>)}</tbody></table>}
    </More>}
  </Lesson>;
}
