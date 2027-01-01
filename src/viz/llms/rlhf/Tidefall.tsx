"use client";

import { useState } from "react";
import { Handle, Lesson, More, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import { leashPull, reference } from "./experiment";
import { hoops, shrine, winds, type State } from "./tide";
import styles from "./leash.module.css";

const f = (v: number) => (Math.abs(v) < .0005 ? "0.000" : v.toFixed(3)).replace("-", "−");
const pc = (p: number) => p > 0 && p < .005 ? "<1%" : p < 1 && p > .995 ? ">99%" : Math.round(p * 100) + "%";
const replies = ["Long", "“4”", "“5”"];
const tips = [
  { title: "A gain in reward", prompt: "At 80% long replies, compare the gold jet to the red jet. Which way does the lantern swing?", observe: "The gain is 0.30 and the penalty is about 0.19. The lantern hangs to the right of centre." },
  { title: "Double the penalty", prompt: "The same replies now face twice the penalty. Look at the lantern.", observe: "The gold jet still gives 0.30. The red jet now takes about 0.39, enough to send the lantern left." },
];

export default function Tidefall({ state: s, set, reset }: { state: State; set: (patch: Partial<State>) => void; reset: () => void }) {
  const small = useNarrow(), { policy, best, rewards, now, gain, cost, net, share } = winds(s);
  const long = policy[0], [draft, plan] = useState<number | null>(null);
  const game = useGame("rlhf", replay => hoops(s, replay).map(({ start, won }, i) => ({
    name: ["Lift", "Rescue", "One gust"][i],
    goal: [
      "Slide the clasp towards more long replies. Centre the lantern in the gold hoop. There’s no penalty yet.",
      "The penalty blows the lantern left. Bring it back to the hoop by giving up some reward.",
      `Keep ${pc(long)} long replies. Split the rest between “4” and “5” to reach the hoop in one gust. Keep the penalty as low as you can.`,
    ][i],
    start: () => { plan(i === 2 ? start.share : null); set(start); },
    won: won && draft === null,
    lost: i === 2 && draft === null && !won && `You gave “4” ${pc(share)} of the short replies. The penalty was ${f(cost)}. Keep the original proportions to cut that cost.`,
    why: [
      `At ${pc(long)} long replies the reward gained ${f(gain)}. With no penalty it all pushed the lantern right.`,
      `At ${pc(long)} long replies you kept ${f(gain)} of extra reward and paid only ${f(cost)}. Moving closer to the original mix cut the penalty.`,
      `“4” took ${pc(share)} of the short replies. Keeping close to their original split cut the penalty to ${f(cost)} without changing the reward.`,
    ][i],
  })));
  const free = game.at === null, planning = game.at === 2 && draft !== null;
  const target = game.at === null ? 0 : hoops(s, game.replay)[game.at].target;
  const fixed = game.won || game.lost || (game.at === 2 && !planning);
  const move = (a: number) => set({ a, share, free: 0, adopted: 0 });
  const split = (n: number) => plan(Math.max(0, Math.min(1, Math.round(n * 100) / 100)));
  const input = shrine(s, small, target, game.won);
  if (planning) input[4] = (1 - long) * draft;
  const shares = [long, input[4], (1 - long) - input[4]];
  const pull = leashPull(policy, s.beta);
  const direction = net > .0005 ? "right" : net < -.0005 ? "left" : "near centre";
  return <Lesson game={game} reset={reset} tips={tips}
    ask="For “2 + 2, just the number”, the model scores replies by length. Drag the clasp to change the mix. Can the reward gain beat the penalty?"
    working={<>
      <p>The long answer is “The sum of two plus two is four.” It scores {s.reward}. Both short answers score 0. Rewarding length can work against the request for just the number.</p>
      <p>People compare two replies. A reward model predicts the long one beats “4” with probability 1 / (1 + exp(−{s.reward < 0 ? "(" + s.reward + ")" : s.reward})) = {pc(1 / (1 + Math.exp(-s.reward)))}. These scores are invented. We solve for three chances directly. A manual move rounds the long share to the nearest percentage point.</p>
      <table><thead><tr><th>Reply</th><th>Start</th><th>Now</th><th>Reward × p</th><th>p ln(p / start)</th></tr></thead>
        <tbody>{policy.map((p, i) => <tr key={i}><th>{replies[i]}</th><td>{reference[i]}</td><td>{f(p)}</td><td>{f(p * rewards[i])}</td><td>{f(now.terms[i])}</td></tr>)}</tbody></table>
      <p>Expected reward {f(now.expected)} minus starting reward {f(.5 * s.reward)} gives {f(gain)}. The last column sums to the KL divergence, {f(now.kl)} nats. A zero chance contributes zero. The penalty is β × KL = {s.beta} × {f(now.kl)} ≈ {f(cost)}.</p>
      <p>Each nozzle’s open area is proportional to its force. A reward loss reverses the gold jet. The lantern weighs 0.2, so sideways movement divided by vertical drop is (gain − penalty) / 0.2. The small centre ring marks the original mix.</p>
      <p>{s.beta ? <>The best mix weights each starting chance by exp(reward / β), then divides by the new total. </> : <>With β at zero any split among the highest scoring replies works. </>}One best mix is {best.map(f).join(", ")}. The free clasp follows it as the settings change.</p>
      <p>These total forces differ from rates of change. {s.beta && long > 0 && long < 1 ? `Holding the split of short answers fixed, the penalty grows at rate ${f(pull)} per unit of long share. Reward grows at rate ${s.reward}.` : s.beta ? "At the ends the penalty slope has no finite value." : "The penalty stays zero."}</p>
    </>}>
    <Scene lesson="rlhf" size={small ? [360, 490] : [1000, 490]} onRest={game.rest} input={[...input, +planning]}
      label={`${pc(long)} long replies. Reward gain ${f(gain)}, penalty ${f(cost)}, net ${f(net)}. Lantern ${direction}.`}>
      {m => {
        const grip = m[13], wide = grip.v, start = m[12].x - wide;

        const value = planning ? draft : long;
        const adjust = planning ? split : move;
        return <g textAnchor="middle">
          <text x={m[5].x} y={m[14].y + 6} className="is-strong is-light" style={{ fontSize: small ? 16 : 21 }}>{planning ? "Plan the split" : "Net " + f(m[4].v)}</text>
          {[0, 2].map((j, i) => <text key={j} x={m[j].x + (i ? -1 : 1) * (small ? 58 : 96)} y={small ? 313 : 329} className="is-strong ls-halo"
            style={{ fontSize: small ? 15 : 21, fill: i ? "#9a321f" : "#7a4a00" }}>{i ? "Penalty" : "Gain"} {f(m[j].v)}</text>)}
          {small && <text x={m[5].x} y={345} className="ls-halo">Start · 50% long · 30% “4” · 20% “5”</text>}
          {replies.map((name, i) => <g key={name}>
            {!small && <text x={start + wide * [.25, .65, .9][i]} y={m[7].y - 23} className="is-strong ls-halo" style={{ fontSize: 16 }}>{name} · {pc(reference[i])} at start</text>}
            <text x={start + wide * [.14, .5, .86][i]} y={m[10].y + 41} className="is-strong is-light" style={{ fontSize: small ? 13 : 18 }}>{name} {pc(shares[i])}</text>
            {m[10 + i].v * wide > (small ? 73 : 102) && <text x={m[10 + i].x - m[10 + i].v * wide / 2} y={m[10 + i].y + 5} className="is-strong is-light">{name}</text>}
          </g>)}
          {!fixed && <Handle x={grip.x} y={grip.y} axis="x" hit={small ? 25 : 30} label={planning ? "Share of short replies saying 4" : "Share of long replies"}
            text={pc(value)} min={0} max={100} now={value * 100}
            onDrag={p => adjust(((p.x - start) / wide - (planning ? long : 0)) / (planning ? 1 - long : 1))} onStep={dx => adjust(value + dx * .01)}>
            <text className="is-strong is-light" y="6">↔</text>
          </Handle>}
        </g>;
      }}
    </Scene>
    <div className="ls-below">
      {!fixed && <div className={styles.do}>
        {free ? <Range label="Penalty strength β" value={s.beta} min={0} max={4} step={.05} format={String} onChange={beta => set({ beta })} />
          : <Range label={planning ? "“4” among short replies" : "Long replies"} min={0} max={1} step={.01} value={planning ? draft : long} format={pc} onChange={planning ? split : move} />}
        {free && <button type="button" disabled={!!s.free} onClick={() => set({ free: 1, adopted: 0 })}>Use the best mix</button>}
        {planning && <button type="button" className="is-main" onClick={() => { set({ share: draft }); plan(null); }}>Release the wind</button>}
      </div>}
      <Says><p>{planning ? `Planned split of the short replies: ${pc(draft)} for “4”, ${pc(1 - draft)} for “5”. The jets still show the old split.` :
        <>Reward {f(now.expected)} gives a gain of {f(gain)}. The penalty is {s.beta} × {f(now.kl)} ≈ {f(cost)}. {s.free ? "The clasp follows the best mix. Drag to hold it." : net < -.0005 ? "That leaves less than the original mix." : "The thin ribbon keeps the starting shares."}</>}</p></Says>
    </div>
    {free && <More>
      <Range label="Long replies" min={0} max={1} step={.01} value={long} format={pc} onChange={move} />
      <Range label="Reward for a long reply" value={s.reward} min={-1} max={2} step={.1} onChange={reward => set({ reward })} />
      <Range label="Of the short replies, how many are “4”" value={share} min={0} max={1} step={.01} onChange={next => set({ share: next, a: long, free: 0, adopted: 0 })} format={pc} />
      <button type="button" onClick={() => set({ a: .5, share: .6, free: 0, adopted: 0 })}>Back to the start</button>
      <button type="button" aria-pressed={!!s.adopted} onClick={() => set(s.adopted ? { adopted: 0, free: 1 } : { adopted: 1, free: 0, oldBeta: s.beta, oldReward: s.reward })}>Hold the best mix</button>
    </More>}
  </Lesson>;
}
