"use client";

import { useState } from "react";
import { Choices, Lesson, More, Press, Says, useNarrow } from "@/viz/kit/Lesson";
import { Scene } from "@/viz/kit/scene/Scene";
import { useGame } from "@/viz/kit/scene/Game";
import { dayNames, warmthOf, windOf } from "../shared/days";
import { treePoints } from "../decision-trees/model";
import type { VoteNode } from "./model";
import { excluded, forest, most, newDays, opening, picture, success, type State } from "./tide";
import styles from "./forest.module.css";

const tips = [
  { title: "Copied mistakes", prompt: "Each lantern is a new day. Each cross is a wrong vote. Swap a gold-rimmed copy.", observe: "Copies repeat the first tree’s mistakes. A new tree can change which pan hangs lower." },
  { title: "A fair vote", prompt: "Count every vote on day 2, then leave out trees that drew it.", observe: "Two weights stay up. Only tree 1 missed day 2 in training, so its kite vote decides." },
];
const describe = (p: { x: number; y: number }) => `${warmthOf(p.x).toFixed(0)}°, wind ${windOf(p.y).toFixed(0)}`;

function Rule({ node }: { node: VoteNode }) {
  if (node.threshold === undefined || !node.left || !node.right) return <>says {dayNames[node.label]}</>;
  return <>asks {node.feature ? `wind over ${windOf(node.threshold).toFixed(1)} km/h` : `warmer than ${warmthOf(node.threshold).toFixed(1)}°`}?<ul className={styles.rule}><li>No · <Rule node={node.left} /></li><li>Yes · <Rule node={node.right} /></li></ul></>;
}

export default function Tidefall({ state, set, reset }: { state: State; set: (patch: Partial<State>) => void; reset: () => void }) {
  const narrow = useNarrow();
  const current = forest(state);
  const { fixed, learned, different, copies, trees, total, day, row, bags, votes, tally, asked, right, chosen, holes } = current;
  const result = tally.winner === null ? "No votes" : (tally.a === tally.b ? "Tie, so " : "") + dayNames[tally.winner];
  const count = tally.a + " kite and " + tally.b + " beach";
  const [lifted, hold] = useState(0);
  const game = useGame("random-forests", replay => [
    { name: "Outvote", start: () => set(opening(0, replay)), won: success(0, state, 0, current),
      goal: "Day 3 was a beach day. Replace copies until enough new trees pull the beach pan down.",
      why: "Copies voted kite together. With " + different + " separately grown trees the vote is " + count + "." },
    { name: "Fair vote", start: () => { hold(0); set(opening(1, replay)); }, won: success(1, state, lifted, current),
      goal: "Each lantern counts draws of day 2. Tap the trees that drew it to lift their weights out.",
      why: (total - asked) + " trees already knew day 2. The remaining vote is " + count + "." },
    { name: "One copy", start: () => set(opening(2, replay)), won: success(2, state, 0, current),
      goal: "Pick a lantern where copying tree 1 once will turn a wrong vote into a tie that kite wins. Then cast the copy.",
      lost: !!copies && <>Day {row + 1} ended with {count}. Look for a kite day where beach leads by one and tree 1 votes kite.</>,
      why: "One extra kite vote brought day " + (row + 1) + " level at " + tally.a + " each. Kite wins ties." },
  ]);
  const free = game.at === null, locked = game.won || game.lost || (game.at === 2 && !!copies);
  const swap = () => set({ count: different + 1, clones: copies - 1, chosen: different });
  const grow = (n: number) => set({ count: Math.min(most - copies, different + n), chosen: different });
  const mid = narrow ? 180 : 500, drop = narrow ? 139 : 109;
  const trial = game.at === 1, held = trial ? lifted : undefined;
  const pick = (i: number) => {
    const next = lifted ^ (1 << i);
    hold(next);
    set({ oob: +(next === excluded(current)) });
  };
  return <Lesson reset={reset} game={game} tips={tips}
    ask={learned ? "The pans weigh votes for a past day. Lift out trees that already saw it to test the others fairly."
      : "Choose a day lantern. Crosses mark mistakes. Swap a gold-rimmed copy for a new tree and watch the pans."}
    working={<>
      <p>{fixed ? "These three fixed examples each draw four days. Their votes are supplied." : "Each tree draws 12 training days with replacement. At each fork it gets either warmth or wind at random and chooses the best cut on that feature. It can ask two questions along a path."}</p>
      <p>The lanterns show five unseen days. Read the pins left to right in rows of six, one pin per tree. A dot means right and a cross means wrong. Copies make exactly the same mistakes. New samples can still agree.</p>
      <p>One weight per eligible tree. The heavier pan wins. A tie goes to kite. The counterweight keeps the tilt proportional in tangent to the margin, (beach − kite) ÷ (3 × votes). A level beam with no votes makes no prediction.</p>
      <p>For a training day, count only trees whose samples omit it for an out-of-bag vote. Drawing a day twice rules that tree out once. New days are separate and every tree can vote.</p>
      <table><thead><tr><th>Tree</th><th>Days it drew</th><th>Vote</th></tr></thead><tbody>{votes.map((vote, i) => <tr key={i}><td>{i + 1}{!fixed && i >= different ? ", a copy" : ""}</td><td>{bags[i].map(d => d + 1).sort((a, b) => a - b).join(" ")}</td><td>{dayNames[vote]}{tally.included[i] ? "" : ", not counted"}</td></tr>)}</tbody></table>
    </>}>
    <Scene lesson="random-forests" size={narrow ? [360, 474] : [1000, 495]} onRest={game.rest} input={picture(state, narrow, game.won, held, current)}
      label={trial ? "Day 2. " + votes.filter((_,i) => !(lifted & (1 << i))).length + " of " + total + " votes on the pans." : `Day ${row + 1}, ${describe(day)}. ${asked} eligible votes, ${count}. ${result}. Actual day was ${dayNames[day.c]}.`}>
      {([l, r, pivot, ...marks], moving) => <g textAnchor="middle">
        {trial ? marks.slice(0, total).map((m, i) => {
          const times = bags[i].filter(d => d === row).length;
          return <Press key={i} x={m.x} y={m.y} label={`Tree ${i+1}, drew day 2 ${times} times`} pressed={!!(lifted & (1 << i))} onPress={() => { if (!locked) pick(i); }}>
            <rect width="64" height="90" x="-32" y="-45" fill="transparent" />
            <text y="-17" className="is-strong">Tree {i+1}</text>
            <text y="3">{times} {times === 1 ? "draw" : "draws"}</text>
          </Press>;
        }) : learned ? <g className="ls-halo">
          <text x={mid} y="37" className="is-strong">Training day {row + 1} · {dayNames[day.c]}</text>
          <text x={mid} y="62">{total - asked} held out · {asked} voting</text>
        </g> : marks.slice(0, 5).map((m, i) => {
          const label = <text y="-22" className="is-strong" style={{ fontSize: narrow ? 13 : 17 }}>{i + 1} {dayNames[newDays[i].c]}</text>;
          return (free || game.at === 2) && !locked ? <Press key={i} x={m.x} y={m.y} label={`Day ${i + 1}, ${dayNames[newDays[i].c]}, ${holes[i].toString(2).replaceAll("0", "").length} mistakes`} pressed={row === i} onPress={() => set({ row: i })}>
            <rect width="64" height="90" x="-32" y="-45" fill="transparent" />{label}
          </Press> : <g key={i} transform={`translate(${m.x} ${m.y})`}>{label}</g>;
        })}
        {[l, r].map((m, i) => <text key={i} x={m.x} y={m.y + drop + 29} className="is-strong ls-halo" style={{ fontSize: narrow ? 17 : 23 }}>{dayNames[i]} · {m.v}</text>)}
        <text x={pivot.x} y={pivot.y - 39} className="ls-halo is-strong">Day {row + 1} · {dayNames[day.c]}</text>
        {marks.slice(5, 5 + votes.length).map((p, i) => (!moving && (!narrow || total <= 8)) && <text key={i} x={p.x} y={p.y + 5} className="is-strong" style={{ fontSize: narrow ? 12 : 14, fill: "white", pointerEvents: "none" }}>{i + 1}</text>)}
      </g>}
    </Scene>
    <div className="ls-below" style={trial ? { gridTemplateColumns: "1fr", gap: 0 } : undefined}>
      <div className="ls-row">
        {(game.won || game.lost) && <button type="button" onClick={game.leave}>Look around</button>}
        {!fixed && game.at !== 2 && game.at !== 1 && <button type="button" className="is-main" disabled={locked || !copies} onClick={swap}>{copies ? "Swap one copy" : "No copies left"}</button>}
        {!fixed && (free || game.at === 2) && <button type="button" disabled={locked || total === most} onClick={() => set({ clones: copies + 1 })}>{free ? "Copy tree 1" : "Cast the copy"}</button>}
        {learned && free && <button type="button" disabled={locked} onClick={() => set({ oob: 1 - state.oob })}>{state.oob ? "Count every tree" : "Lift out trees that saw it"}</button>}
      </div>
      <Says><p>{trial ? <>A tree that drew day 2 even once already knows it. {votes.filter((_,i) => !(lifted & (1 << i))).length} votes remain.</> : asked ? <><strong>{result}</strong> is {right ? "right" : "wrong"} for day {row + 1}. {learned ? asked + " of " + total + " trees vote." : "Tree 1 votes " + dayNames[votes[0]] + ". " + copies + (copies === 1 ? " copy." : " copies.")}</> : "Every tree saw this day. Add a new tree or choose another day."}</p></Says>
    </div>
    {free && <More>
      {!fixed && <>
        <div className="ls-row"><button type="button" disabled={total === most} onClick={() => grow(1)}>Add a new tree</button><button type="button" disabled={total === most} onClick={() => grow(10)}>Add ten new trees</button></div>
        <Choices label="Ask about" options={["New days", "Training days"]} value={state.train} onChange={train => set({ train, row: train ? 1 : 2, oob: 0 })} />
        {learned && <label>Which day <select value={row} onChange={event => set({ row: Number(event.target.value) })}>{treePoints.map((p, i) => <option key={i} value={i}>{i + 1} · {describe(p)}, {dayNames[p.c]}</option>)}</select></label>}
        <button type="button" onClick={() => set({ seed: (state.seed + 1) % 100, chosen: 0 })}>Grow all the trees again ({state.seed})</button>
        <label>Inspect tree <select value={chosen} onChange={e => set({ chosen: +e.target.value })}>{trees.map((_, i) => <option key={i} value={i}>{i + 1}{i >= different && " (copy)"}</option>)}</select></label>
        <div className={styles.questions}>Days drawn · {bags[chosen].map(i => i + 1).join(" ")}. Tree {chosen + 1} <Rule node={trees[chosen].node} /></div>
      </>}
      <Choices label="Forest" options={["Growing", "Three fixed trees"]} value={state.fixture} onChange={fixture => set({ fixture, train: fixture, row: fixture ? 1 : 2, oob: fixture, chosen: 0 })} />
    </More>}
  </Lesson>;
}
