"use client";

import { useMemo } from "react";
import { Choices, Notebook, useExperiment } from "@/viz/kit/Notebook";
import { treePoints } from "../decision-trees/model";
import { growVoteSlip, slipPrediction, tallyVotes, type VoteNode } from "./model";

const spec = { count: [1, 1, 24, 1], clones: [0, 0, 24, 1], seed: [3, 0, 99, 1], chosen: [0, 0, 23, 1], train: [0, 0, 1, 1], row: [1, 0, 11, 1], oob: [0, 0, 1, 1], fixture: [0, 0, 1, 1] } as const;
const presets = [{}, { fixture: 1, train: 1, row: 1, oob: 1 }];
const holdout = [{ x: -2.2, y: 1.7, c: 0 }, { x: -1.7, y: .6, c: 1 }, { x: -.2, y: -1.7, c: 1 }, { x: .9, y: -.3, c: 0 }, { x: 1.8, y: 1.5, c: 1 }];
const freshBags = [[0, 0, 2, 3], [0, 1, 1, 3], [0, 1, 2, 2]];
const label = (value: number) => value ? "B" : "A";

function NodeRule({ node }: { node: VoteNode }) {
  const feature = node.feature === 0 ? "x" : "y";
  if (node.threshold === undefined || !node.left || !node.right) return <>{node.feature === undefined ? "Leaf" : `${feature} offered, no improving cut`} · class {label(node.label)}</>;
  return <>{feature} offered · cut at {node.threshold.toFixed(2)}
    <ul><li>≤ · <NodeRule node={node.left} /></li><li>&gt; · <NodeRule node={node.right} /></li></ul>
  </>;
}

export default function Explorer() {
  const { state, set, reset } = useExperiment(spec, presets);
  const records = useMemo(() => Array.from({ length: 24 }, (_, i) => growVoteSlip(treePoints, state.seed, i)), [state.seed]);
  const fixture = Boolean(state.fixture);
  const independent = Math.min(state.count, 24);
  const clones = Math.min(state.clones, 24 - independent);
  const chosen = Math.min(state.chosen, fixture ? 2 : independent + clones - 1);
  const cards = [...records.slice(0, independent), ...Array.from({ length: clones }, () => records[0])];
  const row = fixture ? 1 : Math.min(state.row, state.train ? treePoints.length - 1 : holdout.length - 1);
  const point = state.train ? treePoints[row] : holdout[row];
  const bags = fixture ? freshBags : cards.map(card => card.rows);
  const votes = fixture ? [0, 1, 1] : cards.map(card => slipPrediction(card.node, point));
  const tally = tallyVotes(votes, bags, (fixture || state.train) && state.oob ? row : null);
  const voteTotal = tally.a + tally.b;
  const picked = cards[chosen];
  const start = Math.floor(chosen / 6) * 6;
  const shown = votes.slice(start, start + 6);
  const rowLabels = state.train ? treePoints : holdout;
  const heldErrors = holdout.filter(h => {
    const countB = cards.filter(card => slipPrediction(card.node, h) === 1).length;
    return Number(countB > cards.length / 2) !== h.c;
  }).length;

  return <Notebook question="Do more trees add a new opinion, or repeat the same mistake?" reset={reset}
    controls={<>
      <Choices label="Forest example" options={["Seeded forest", "Three-vote fixture"]} value={state.fixture} onChange={fixture => set({ fixture, train: fixture, row: fixture, oob: 0, chosen: 0 })} />
      {!fixture && <>
        <div className="nb-row">
          <button disabled={independent + clones === 24} onClick={() => set({ clones: clones + 1, chosen: independent + clones })}>Copy first tree</button>
          <button disabled={independent + clones === 24} onClick={() => set({ count: independent + 1, chosen: independent })}>Add one independent tree</button>
          <button disabled={independent + clones === 24} onClick={() => set({ count: Math.min(24 - clones, independent + 10), chosen: independent })}>Add ten</button>
          {clones > 0 && <button onClick={() => set({ clones: 0, chosen: 0 })}>Remove copies</button>}
        </div>
        <small>{independent} independent · {clones} copies</small>
        <button onClick={() => set({ seed: (state.seed + 1) % 100, chosen: 0 })}>Change seed ({state.seed})</button>
      </>}
      {!fixture && <Choices label="Inspect a row" options={["Held out", "Training"]} value={state.train} onChange={train => set({ train, row: 0, oob: 0 })} />}
      {fixture ? <p>Follow training row 2 in the fixed fixture.</p> : <label>{state.train ? "Training" : "Held-out"} row <select value={row} onChange={event => set({ row: Number(event.target.value) })}>
        {rowLabels.map((p, i) => <option key={i} value={i}>{i + 1} · class {label(p.c)}</option>)}
      </select></label>}
      {Boolean(fixture || state.train) && <Choices label="Voters" options={["All trees", "Only out of bag"]} value={state.oob} onChange={oob => set({ oob })} />}
      <label>Open vote slip <select value={chosen} onChange={event => set({ chosen: Number(event.target.value) })}>
        {votes.map((vote, i) => <option key={i} value={i}>{i + 1}{!fixture && i >= independent ? " (copy)" : ""} · {label(vote)}</option>)}
      </select></label>
      <p>Slip {chosen + 1} drew rows <strong>{bags[chosen].map(i => i + 1).join(", ")}</strong>.</p>
      {!fixture && picked && <details><summary>Slip {chosen + 1} split rules</summary><div><NodeRule node={picked.node} /></div></details>}
    </>}
    reading={<><p><strong>{voteTotal}</strong> eligible of {votes.length}. {tally.winner === null ? "No votes." : <>A {tally.a} · B {tally.b} · Class <strong>{label(tally.winner)}</strong> wins with {(100 * Math.max(tally.a, tally.b) / voteTotal).toFixed(0)}% of eligible votes.</>}</p>
    {!fixture && <p>Forest errors on the five held-out rows: {heldErrors}/{holdout.length}.</p>}</>}
    working={<p>Every independent tree samples n training IDs with replacement using its own seeded stream. At each impure node it samples one of x or y, tries the midpoints on that feature and keeps only a positive Gini gain. Depth stops at two. Each eligible tree casts one hard vote, with ties going to A. A training row is out of bag for a tree exactly when its ID is absent from that tree’s draw. The three-vote fixture supplies fixed bags and votes to isolate eligibility.</p>}>
    <figure>
      <table><thead><tr><th>Slip</th>{!fixture && <th colSpan={5}>Held-out error stamps</th>}<th>Vote</th></tr>
        {!fixture && <tr><th /><>{holdout.map((_, i) => <th key={i} scope="col">{i + 1}</th>)}</><th /></tr>}
      </thead><tbody>{shown.map((vote, i) => {
        const index = start + i;
        const copied = !fixture && index >= independent;
        return <tr key={index} style={{ background: chosen === index ? "#e5d4b8" : undefined, color: tally.included[index] ? undefined : "#706251" }}>
          <th scope="row">{index + 1}{copied ? " (copy)" : ""}</th>
          {!fixture && holdout.map((h, j) => {
            const wrong = slipPrediction(cards[index].node, h) !== h.c;
            return <td key={j} aria-label={wrong ? "Error" : "Correct"}>{wrong ? "×" : "·"}</td>;
          })}
          <td>{label(vote)}{!tally.included[index] && " · excluded"}</td>
        </tr>;
      })}</tbody></table>
      <div className="nb-row" style={{ marginTop: 12 }} aria-hidden="true">
        {votes.map((vote, i) => <span key={i} style={{ border: "1px solid #a8998a", minWidth: 22, textAlign: "center", textDecoration: tally.included[i] ? undefined : "line-through", background: tally.included[i] ? "#eee0ca" : "transparent" }}>{label(vote)}</span>)}
      </div>
      <figcaption>{fixture ? "Three fixed slips. Training row 2 appears in slips 2 and 3." : `Slips ${start + 1}–${start + shown.length} of ${votes.length}. Each × marks a wrong classification on the same held-out row.`}</figcaption>
    </figure>
  </Notebook>;
}
