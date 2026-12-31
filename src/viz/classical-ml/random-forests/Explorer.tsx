"use client";

import { useMemo } from "react";
import { Choices, Figure, Lesson, More, Press, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { treePoints } from "../decision-trees/model";
import { DayMark, dayNames, warmthOf, windOf } from "../shared/days";
import { growVoteSlip, slipPrediction, tallyVotes, type VoteNode } from "./model";
import styles from "./forest.module.css";

const most = 24;
const spec = { count: [1, 1, most, 1], clones: [6, 0, most, 1], seed: [5, 0, 99, 1], chosen: [0, 0, 23, 1], train: [0, 0, 1, 1], row: [2, 0, 11, 1], oob: [0, 0, 1, 1], fixture: [0, 0, 1, 1] } as const;
const presets = [{}, { fixture: 1, train: 1, row: 1, oob: 1 }];
const newDays = [{ x: -2.2, y: 1.7, c: 0 }, { x: -1.7, y: .6, c: 1 }, { x: -.2, y: -1.7, c: 1 }, { x: .9, y: -.3, c: 0 }, { x: 1.8, y: 1.5, c: 1 }];
const fixedBags = [[0, 0, 2, 3], [0, 1, 1, 3], [0, 1, 2, 2]];
const describe = (p: { x: number; y: number }) => `${warmthOf(p.x).toFixed(0)}°, wind ${windOf(p.y).toFixed(0)}`;

function Rule({ node }: { node: VoteNode }) {
  if (node.threshold === undefined || !node.left || !node.right) return <>says {dayNames[node.label]}</>;
  return <>asks: {node.feature ? `wind over ${windOf(node.threshold).toFixed(1)} km/h` : `warmer than ${warmthOf(node.threshold).toFixed(1)}°`}?<ul className={styles.rule}><li>No: <Rule node={node.left} /></li><li>Yes: <Rule node={node.right} /></li></ul></>;
}

export default function Explorer() {
  const narrow = useNarrow();
  const { state, set, reset } = useExperiment(spec, presets);
  const grown = useMemo(() => Array.from({ length: most }, (_, i) => growVoteSlip(treePoints, state.seed, i)), [state.seed]);
  const fixed = Boolean(state.fixture), learned = fixed || Boolean(state.train);
  const different = Math.min(state.count, most), copies = Math.min(state.clones, most - different);
  const trees = [...grown.slice(0, different), ...Array.from({ length: copies }, () => grown[0])];
  const total = fixed ? 3 : trees.length;
  const days = learned ? treePoints : newDays;
  const row = fixed ? 1 : Math.min(state.row, days.length - 1);
  const day = days[row];
  const bags = fixed ? fixedBags : trees.map(tree => tree.rows);
  const votes = fixed ? [0, 1, 1] : trees.map(tree => slipPrediction(tree.node, day));
  const tally = tallyVotes(votes, bags, learned && state.oob ? row : null);
  const asked = tally.a + tally.b;
  const right = tally.winner === day.c;
  const chosen = Math.min(state.chosen, total - 1);
  // The first tree that may vote, and the first one that disagrees with it.
  const voters = votes.flatMap((_, i) => tally.included[i] ? [i] : []);
  const odd = voters.find(i => votes[i] !== votes[voters[0]]);

  const wide = narrow ? 360 : 1000;
  const left = narrow ? 58 : 190, w = Math.min(narrow ? 44 : 112, (wide - left - (narrow ? 2 : 6)) / total);
  const crown = narrow ? 58 : 66, ground = narrow ? 144 : 202;
  const shownDays = learned ? [row] : newDays.map((_, i) => i);
  const tall = narrow ? 32 : 32, table = ground + (narrow ? 28 : 34);
  const high = table + shownDays.length * tall + (narrow ? 6 : 8);
  const mid = (i: number) => left + (i + .5) * w;
  const leaf = Math.min(w * .44, narrow ? 20 : 44);
  const grow = (n: number) => set({ count: Math.min(most - copies, different + n), chosen: different });

  return <Lesson reset={reset}
    ask={fixed ? "These three trees learned from different days. Only a tree that never saw this day gives an honest answer about it." : copies ? "Is this a day for the kite or the beach? All the trees vote. Press a copied tree to swap it for one that learned from other days." : "Is this a day for the kite or the beach? Every tree here learned from its own draw of days."}
    working={<>
      <p>Each new tree draws 12 days from the 12 past days, putting each one back, so some days come up twice and others not at all. At every question it is offered warmth or wind at random and takes the best cut on that one. It asks at most two questions deep. This is a <b>random forest</b>.</p>
      <p>Each tree has one vote and a draw goes to kite. {tally.winner === null ? "Nobody may vote here." : `Here kite has ${tally.a} and beach has ${tally.b}.`} A copy has the same rules as tree 1, so it is wrong on exactly the same days.</p>
      <p>A tree that never drew a day can be tested on it fairly. Those votes are called <b>out of bag</b>. A day drawn twice still rules a tree out just once.</p>
      <table><thead><tr><th>Tree</th><th>Days it drew</th><th>Vote</th></tr></thead><tbody>{votes.map((vote, i) => <tr key={i}><td>{i + 1}{!fixed && i >= different ? ", a copy" : ""}</td><td>{bags[i].map(d => d + 1).sort((a, b) => a - b).join(" ")}</td><td>{dayNames[vote]}{tally.included[i] ? "" : ", not counted"}</td></tr>)}</tbody></table>
    </>}>
    <Figure size={[wide, high]} label={`${total} trees vote on a day of ${describe(day)}. Kite ${tally.a}, beach ${tally.b}. The day was good for the ${dayNames[day.c]}.`}>
      <g data-tf={252} data-values={[wide, ground, left, total * w].join(" ")} />
      <path d={`M${narrow ? 2 : 8} ${ground}H${left + total * w + 4}`} stroke="#6d7d4a" strokeWidth={narrow ? 5 : 8} strokeLinecap="round" />
      {!narrow && <g transform={`translate(${left / 2 - 10} ${crown - 34})`}><text textAnchor="middle" className="is-quiet">this day</text><text textAnchor="middle" y="28" className="is-strong">{warmthOf(day.x).toFixed(0)}°</text><text textAnchor="middle" y="54" className="is-strong">{windOf(day.y).toFixed(0)} km/h</text></g>}
      {votes.map((vote, i) => {
        const copy = !fixed && i >= different, counts = tally.included[i], x = mid(i);
        const bagShape = bags[i].reduce((profile, row, index) => (profile + (row + 1) * (index + 1)) % 97, 0);
        const canopy = ground - crown - Math.min(ground - crown + leaf, leaf * 3.2) + leaf * .79;
        const art = <g opacity={counts ? 1 : .32}>
          <g data-tf={250} data-values={[x, crown, ground, leaf, vote, bagShape, Number(copy), Number(i === chosen), Number(counts)].join(" ")} />
          <g data-paper=""><path d={`M${x} ${ground - 2}V${crown}`} stroke="#6b4a30" strokeWidth={Math.max(3, leaf * .26)} />
          <path d={`M${x} ${crown + leaf * 1.5}l${-leaf * .6}-${leaf * .6}M${x} ${crown + leaf * 1.25}l${leaf * .6}-${leaf * .5}`} stroke="#6b4a30" strokeWidth={Math.max(2, leaf * .12)} />
          <path transform={`translate(${x} ${crown - leaf * .1}) scale(${leaf / 44})`} d="M-30 32Q-50 22-44 2-46-22-24-28-12-48 10-38 34-40 40-16 54 2 40 20 28 40 6 34-14 44-30 32Z" fill={vote ? "#efb79c" : "#a9cdb4"} stroke="#382e27" strokeWidth="3" strokeDasharray={copy ? "8 6" : undefined} /></g>
          <g transform={`translate(${x} ${crown - leaf * .12})`}><g data-tf={251} data-values={[vote, leaf, canopy, bagShape].join(" ")} /><g data-paper=""><DayMark kind={vote} size={leaf * .95} /></g></g>
          {!narrow && w > 52 && <text x={x} y={Math.max(23, crown - leaf - 11)} textAnchor="middle" style={{ paintOrder: "stroke", stroke: "#eee4cf", strokeWidth: 6 }} className={copy ? "is-quiet" : "is-strong"}>{copy ? "copy" : `tree ${i + 1}`}</text>}
          {narrow && w > 30 && <text x={x} y={crown - leaf - 12} textAnchor="middle" className={copy ? "is-quiet" : "is-strong"}>{copy ? "copy" : i + 1}</text>}
        </g>;
        return <Press key={i} label={copy ? `Tree ${i + 1}, a copy, votes ${dayNames[vote]}. Swap for a new tree` : `Tree ${i + 1} votes ${dayNames[vote]}. See its questions`} pressed={copy ? undefined : i === chosen}
          onPress={() => set(copy ? { count: i + 1, clones: total - i - 1, chosen: i } : { chosen: i })}>
          <rect x={x - w / 2} y={crown - leaf * 1.2} width={w} height={ground - crown + leaf * 1.2} fill="transparent" />{art}
        </Press>;
      })}
      <text x={narrow ? 27 : left / 2 - 10} y={narrow ? 44 : 128} textAnchor="middle" className="is-quiet">votes</text>
      {[tally.a, tally.b].map((votes, kind) => <g key={kind} transform={narrow ? `translate(15 ${68 + kind * 32})` : `translate(${kind ? 104 : 24} 158)`}>
        <DayMark kind={kind} size={narrow ? 20 : 30} /><text x={narrow ? 15 : 24} y={narrow ? 6 : 8} className="is-strong" style={{ fontSize: narrow ? 17 : 24 }}>{votes}</text></g>)}
      {shownDays.map((d, r) => {
        const y = table + r * tall, mine = d === row;
        return <Press key={d} label={`Day ${d + 1}: ${describe(days[d])}, good for the ${dayNames[days[d].c]}`} pressed={mine} onPress={() => set({ row: d })}>
          <rect x={narrow ? 1 : 4} y={y - 1} width={left + total * w - (narrow ? 0 : 0)} height={tall - 2} fill={mine ? "#ffe3a1" : "#fffaf0"} fillOpacity={mine ? 1 : .6} stroke={mine ? "#8a5a14" : "none"} strokeWidth="2" />
          <g transform={`translate(${narrow ? 14 : 24} ${y + tall / 2 - 2})`}><DayMark kind={days[d].c} size={narrow ? 19 : 24} /></g>
          <text x={narrow ? 28 : 46} y={y + tall / 2 + (narrow ? 4 : 5)} style={{ fontSize: narrow ? 13 : 17 }}>{narrow ? `${warmthOf(days[d].x).toFixed(0)}°` : describe(days[d])}</text>
          {votes.map((_, i) => {
            const vote = fixed ? votes[i] : slipPrediction(trees[i].node, days[d]), good = vote === days[d].c, seen = learned && Boolean(state.oob) && bags[i].includes(d);
            const r2 = Math.min(w * .3, 7.5);
            return <g key={i} transform={`translate(${mid(i)} ${y + tall / 2 - 1.5})`}>{seen ? <text textAnchor="middle" y="6" className="is-quiet" style={{ fontSize: narrow ? 12 : 16 }}>{total > 8 ? "–" : narrow ? "saw" : "saw it"}</text>
              : good ? <circle r={r2 * .5} fill="#28584e" /> : <path d={`M${-r2}-${r2}L${r2} ${r2}M${r2}-${r2}L${-r2} ${r2}`} stroke="#b03a20" strokeWidth={narrow ? 3 : 4} strokeLinecap="round" />}</g>;
          })}
        </Press>;
      })}
    </Figure>
    <p className={styles.key}><span><i>×</i> the tree gets that day wrong</span><span><b>•</b> right</span></p>
    <Says>{tally.winner === null ? <p>Every tree here has seen this day, so nobody may vote. Add more trees.</p>
      : fixed ? <p>{state.oob ? <>Trees 2 and 3 had this day in their lessons, so their votes do not count. Tree 1 is the only fair one, and it says <strong>{dayNames[tally.winner]}</strong>.</> : <>All three votes give {dayNames[tally.winner]}, {Math.max(tally.a, tally.b)} to {Math.min(tally.a, tally.b)}. Two of those trees already knew this day.</>}</p>
      : odd === undefined ? <p>{asked === 1 ? "The only vote is" : `All ${asked} votes are`} for {dayNames[tally.winner]}. {right ? "That is right about this day." : <>But this was a {dayNames[day.c]} day, so {asked === 1 ? "the vote is" : "they are"} <strong>{asked === 1 ? "wrong" : "all wrong together"}</strong>.</>} {copies ? "A copy adds a vote but no new opinion." : ""}</p>
      : <p>Tree {odd + 1} is the first to disagree. The vote is kite {tally.a}, beach {tally.b}, so the forest says <strong>{dayNames[tally.winner]}</strong>, which is {right ? "right" : "wrong"}. {right ? "Different trees make different mistakes, and the mistakes get outvoted." : copies ? "Swap in more different trees and count again." : "Add more different trees and count again."}</p>}</Says>
    <div className="ls-row">
      {!fixed && <><button type="button" className={styles.main} disabled={!copies} onClick={() => set({ count: different + 1, clones: copies - 1, chosen: different })}>{copies ? "Swap one copy for a new tree" : "No copies left"}</button>
        <button type="button" disabled={total === most} onClick={() => set({ clones: copies + 1 })}>Add a copy of tree 1</button></>}
      {learned && <Choices label="Who may vote" options={["Every tree", "Only trees that never saw this day"]} value={state.oob} onChange={oob => set({ oob })} />}
    </div>
    <More>
      {!fixed && <>
        <div className="ls-row"><button type="button" disabled={total === most} onClick={() => grow(1)}>Add a new tree</button><button type="button" disabled={total === most} onClick={() => grow(10)}>Add ten new trees</button></div>
        <Choices label="Ask about" options={["New days", "Days they learned from"]} value={state.train} onChange={train => set({ train, row: train ? 1 : 2, oob: 0 })} />
        {learned && <label>Which day <select value={row} onChange={event => set({ row: Number(event.target.value) })}>{treePoints.map((p, i) => <option key={i} value={i}>{i + 1}: {describe(p)}, {dayNames[p.c]}</option>)}</select></label>}
        <button type="button" onClick={() => set({ seed: (state.seed + 1) % 100, chosen: 0 })}>Grow all the trees again ({state.seed})</button>
        <div className={styles.questions}>Tree {chosen + 1} {trees[chosen] && <Rule node={trees[chosen].node} />}</div>
      </>}
      <Choices label="Forest" options={["A forest that grows", "Three fixed trees"]} value={state.fixture} onChange={fixture => set({ fixture, train: fixture, row: fixture ? 1 : 2, oob: fixture, chosen: 0 })} />
    </More>
  </Lesson>;
}
