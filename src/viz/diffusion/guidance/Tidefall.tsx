"use client";

import { useState } from "react";
import { Choices, Handle, Lesson, More, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import type { spec } from "./Explorer";
import { bins, guidedFlow, scoreTips, spread, starts } from "./scores";
import { flight } from "./tide";

type State = Record<keyof typeof spec, number>;
type Props = { state: State; set: (patch: Partial<State>) => void; reset: () => void };
const fmt = (n: number) => String(n && Math.abs(n) < .001 ? +n.toPrecision(2) : +n.toFixed(3)).replace("-", "−");
const tips = [
  { title: "Still air", prompt: "Find the eye of the carp at strength 0.", observe: "It sits at the pin for no prompt. The petals sit in the rings for no prompt." },
  { title: "One length", prompt: "Follow the gold arrow from the first pin to the second.", observe: "One length takes the eye to the score with the prompt." },
  { title: "Beyond the pin", prompt: "Count the bands of cloth up to the eye.", observe: "Two equal lengths carry the eye as far beyond the second pin as the first length took it towards it." },
  { title: "No wind", prompt: "Try different strengths with no difference between wide and tall.", observe: "The pins coincide. Even four copies of zero leave the eye still." },
  { title: "One batch, two winds", prompt: "Run the petals again. Follow the gold one and its white ring.", observe: "Here the 48 petals end closer together. Each starts in the same place as its ring." },
];

export default function Tidefall({ state, set, reset }: Props) {
  const narrow = useNarrow(), { y, sep, cls, g, sample } = state;
  const [released, release] = useState(false), [run, replay] = useState(0);
  const game = useGame("guidance", again => [0, 1, 2].map(i => {
    const { start, target, lands } = flight(i, again);
    const sent = i !== 2 || released;
    const score = scoreTips(y, sep, 1, cls, g).combined;
    return {
      name: ["Catch", "Reverse", "One gust"][i],
      goal: i === 2 ? `One gust to catch the hoop at ${fmt(target)}. Choose how many lengths, then release.`
        : `${i ? "The wind has turned. " : ""}Pull the carp’s eye to the hoop at ${fmt(target)}. The gold arrow is one length.`,
      start: () => { release(false); set(start); },
      won: sent && lands(g) && Math.abs(score - target) < 1e-8,
      lost: i === 2 && sent && `The eye reached ${fmt(score)}. Each length adds ${fmt((cls ? 1 : -1) * sep)} from zero. The hoop was at ${fmt(target)}.`,
      why: `The prompt adds ${fmt((cls ? 1 : -1) * sep)}. At ${fmt(g)}× the eye reached ${fmt(score)}.`,
    };
  }));
  const aim = game.at === 2 && !released, free = game.at === null, locked = game.won || game.lost || (game.at === 2 && released);
  const target = game.at === null ? 99 : flight(game.at, game.replay).target;
  const strength = aim ? 0 : g;
  const { unconditional: u, conditional: c, combined } = scoreTips(y, sep, 1, cls, strength);
  const base = guidedFlow(sep, cls, 0), batch = guidedFlow(sep, cls, strength);
  const scoreText = (v: number) => sep && Math.abs(c - u) < .002 ? String(+v.toFixed(6)).replace("-", "−") : fmt(v);
  const select = (g: number) => { if (!locked) set({ g }); };
  const width = narrow ? 360 : 1000, margin = narrow ? 84 : 117;
  const safe = (x: number) => Math.max(margin, Math.min(width - margin, x));
  const tiny = sep > 0 && Math.abs(c - u) * (narrow ? 33 : 104) < 2;
  const result = `No prompt ${scoreText(u)}, prompted ${scoreText(c)}, guided ${scoreText(combined)}. Spread of 48 samples from ${fmt(spread(base))} to ${fmt(spread(batch))}.`;
  return <Lesson reset={reset} game={game} tips={tips} ask={!sep ? "Both winds agree. Change strength, then separate tall and wide under More to change." : tiny ? "The prompt moves the eye by less than two pixels at 1×. Try the strength buttons and watch the petals." : `A “${cls ? "tall" : "wide"} drop” prompt changes the wind by one gold arrow. Pull the carp’s eye to repeat that change.`}
    working={<>
      <p>At {fmt(y)} the two possible centres are {fmt(-sep)} and {fmt(sep)}. Each score points towards its centre at variance 1. Without a prompt we average them, giving the more likely centre more weight.</p>
      <p>Score ≈ {scoreText(u)} + {fmt(strength)} × ({scoreText(c)} − {scoreText(u)}) ≈ {scoreText(combined)}. The extra strength convention calls this w = g − 1 = {fmt(strength - 1)}. The scale stays fixed as you pull. It widens for larger gaps.</p>
      <p>Spread need not fall with each increase in strength. The petals use their own scores. At each of 12 steps we add 0.15 × score at the current position, using variances 1.8, 1.7, …, 0.7. Gold petal {sample + 1} starts at {fmt(starts[sample])} and ends at {fmt(batch[sample])}. Its ring ends at {fmt(base[sample])}.</p>
      <table><thead><tr><th>48 starts</th><th>Below −0.5</th><th>Middle</th><th>Above 0.5</th><th>Spread</th></tr></thead>
        <tbody>{[base, batch].map((b, i) => <tr key={i}><th>{i ? "Petals" : "Rings"}</th>{bins(b).map((n, j) => <td key={j}>{n}</td>)}<td>{fmt(spread(b))}</td></tr>)}</tbody></table>
    </>}>
    <Scene lesson="guidance" size={[width, 490]} onRest={game.rest} label={result}
      input={[+narrow, y, sep, cls, strength, sample, target, +game.won, run, ...starts]}>
      {([pin, next, hoop, eye, tip, , ...positions], moving) => <g textAnchor="middle" className="ls-halo is-strong">
        <text x={safe(pin.x)} y={pin.y - 46} style={{ fontSize: narrow ? 13 : 18 }}>{sep ? `No prompt ${scoreText(u)}` : `Both ${fmt(u)}`}</text>
        {!!sep && <text x={safe(next.x)} y={next.y - 23} style={{ fill: "#1f5d49" }}>Prompt {scoreText(c)}</text>}
        {!free && <text x={safe(hoop.x)} y={hoop.y + 116}>Hoop {fmt(target)}</text>}
        <text x={safe(eye.x)} y={eye.y + 83} style={{ fill: "#9a321f" }}>{aim ? "Ready" : `Score ${scoreText(tip.v)}`}</text>
        {!aim && !locked && Math.abs(next.x - pin.x) > 1 && <Handle x={eye.x} y={eye.y} hit={narrow ? 27 : 38} axis="x" min={0} max={4} now={g} text={fmt(g)} label="Strength of the guidance"
          onDrag={to => select((to.x - pin.x) / (next.x - pin.x))} onStep={d => select(g + d * .05)}>
          <text x={safe(eye.x) - eye.x} y={narrow ? 57 : 60} style={{ fill: "#7a4a00" }}>↔ {fmt(eye.v)}×</text>
        </Handle>}
        <text x={width / 2} y="315">48 rings · 48 petals at {fmt(eye.v)}×</text>
        <text x={width / 2} y="479">Spread {fmt(spread(moving ? positions.filter((_, i) => i % 2 === 0).map(p => p.v) : base))} → {fmt(spread(moving ? positions.filter((_, i) => i % 2 === 1).map(p => p.v) : batch))}</text>
      </g>}
    </Scene>
    <div className="ls-below"><div className="ls-row">
      {(game.won || game.lost) && <button type="button" onClick={game.leave}>Look around</button>}
      {[0, 1, 2, 3, 4].map(n => <button type="button" key={n} disabled={locked} aria-pressed={g === n} onClick={() => select(n)}>{n}×</button>)}
      {aim ? <button type="button" className="is-main" onClick={() => { release(true); replay(run + 1); }}>Release</button>
        : free && <button type="button" onClick={() => replay(run + 1)}>Run petals</button>}
    </div><Says><p>{aim ? `Ready for ${fmt(g)} lengths. One length adds ${fmt(c - u)}.` : !sep ? "Both pins agree. Multiplying a zero change leaves every petal in its ring."
      : <>From {scoreText(u)}, the prompt adds {fmt(c - u)}. At {fmt(g)}× the score is <strong>{scoreText(combined)}</strong>. White rings show the same starts without a prompt.</>}</p></Says></div>
    {free && <More>
      <Range label="Strength" value={g} min={0} max={4} step={.05} onChange={select} />
      <Choices label="Prompt" options={["a wide drop", "a tall drop"]} value={cls} onChange={cls => set({ cls })} />
      <Range label="How different tall and wide are" value={sep} min={0} max={2} step={.05} onChange={sep => set({ sep })} />
      <Range label="Drawing so far (− wide, + tall)" value={y} min={-3} max={3} step={.05} onChange={y => set({ y })} />
      <Range label="Follow one of the 48 drawings" value={sample + 1} min={1} max={48} step={1} onChange={i => set({ sample: i - 1 })} />
    </More>}
  </Lesson>;
}
