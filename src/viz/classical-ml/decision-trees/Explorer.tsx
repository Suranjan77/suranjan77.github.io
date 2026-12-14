"use client";

import { Choices, Notebook, Range, useExperiment } from "@/viz/kit/Notebook";
import { bestSplit, buildTrayTree, counts, gainAt, impurity, splitCandidates, trayPath, trayPoints, treePoints, xorPoints, type Feature, type TrayNode } from "./model";

const initial = { data: [0, 0, 2, 1], node: [1, 1, 15, 1], axis: [0, 0, 1, 1], candidate: [0, 0, 10, 1], qx: [.2, -2.8, 2.8, .1], qy: [.5, -2.8, 2.8, .1], s1: [0, 0, 27, 1], s2: [0, 0, 27, 1], s3: [0, 0, 27, 1], s4: [0, 0, 27, 1], s5: [0, 0, 27, 1], s6: [0, 0, 27, 1], s7: [0, 0, 27, 1] } as const;
const presets = [{}, { data: 1 }, { data: 2 }];
const keys = ["s1", "s2", "s3", "s4", "s5", "s6", "s7"] as const;
const fmt = (v: number) => v.toFixed(3);
const axisName = (axis: number) => axis === 0 ? "x" : "y";
const idOf = (i: number) => String.fromCharCode(65 + i);
const mapX = (v: number) => 182 + 48 * v;
const mapY = (v: number) => 135 - 36 * v;

function findPath(node: TrayNode, id: number): TrayNode[] {
  if (node.id === id) return [node];
  if (!node.split) return [];
  const branch = findPath(node.split.left, id).concat(findPath(node.split.right, id));
  return branch.length ? [node, ...branch] : [];
}

export default function Explorer() {
  const { state, set, reset } = useExperiment(initial, presets);
  const points = [treePoints, trayPoints, xorPoints][state.data];
  const tree = buildTrayTree(points, keys.map(key => state[key]));
  const path = findPath(tree, state.node);
  const node = path.at(-1) ?? tree;
  const feature = node.split?.feature ?? state.axis as Feature;
  const candidates = splitCandidates(points, node.ids, feature);
  const index = Math.min(state.candidate, candidates.length - 1);
  const threshold = node.split?.threshold ?? candidates[index];
  const split = threshold === undefined || node.id >= 8 ? null : gainAt(points, node.ids, feature, threshold, "gini", true);
  const query = trayPath(tree, state.qx, state.qy);
  const prediction = query.at(-1)?.prediction ?? 0;
  const trainedErrors = points.filter(p => trayPath(tree, p.x, p.y).at(-1)?.prediction !== p.c).length;
  const heldOut = state.data === 2 ? [
    { x: -.65, y: -.45, c: 0 }, { x: -.5, y: .8, c: 1 }, { x: .8, y: -.3, c: 1 }, { x: .4, y: .8, c: 0 },
  ] : [{ x: -2.2, y: 1.1, c: 0 }, { x: 1.7, y: 1.4, c: 1 }, { x: -.6, y: -1.8, c: 1 }, { x: .6, y: .9, c: 0 }];
  const heldErrors = heldOut.filter(p => trayPath(tree, p.x, p.y).at(-1)?.prediction !== p.c).length;
  const parent = impurity(counts(points, node.ids), "gini");
  const [lx, ux, ly, uy] = node.bounds;
  const trayWidth = 288;
  const leftWidth = split ? split.left.length / node.ids.length * trayWidth : trayWidth;
  const leftHeight = split ? 107 * split.leftImpurity : 0;
  const rightHeight = split ? 107 * split.rightImpurity : 0;
  const leftIds = split ? split.left.map(idOf).join(", ") : "—";
  const rightIds = split ? split.right.map(idOf).join(", ") : "—";
  function remove() {
    const erase = (id: number): Partial<typeof state> => id >= 8 ? {} : { [keys[id - 1]]: 0, ...erase(id * 2), ...erase(id * 2 + 1) };
    set({ ...erase(node.id), candidate: 0 });
  }
  function choose(id: number) { set({ node: id, candidate: 0, axis: 0 }); }
  function greedy() {
    const best = bestSplit(points, node.ids, "gini");
    if (best) set({ axis: best.feature, candidate: splitCandidates(points, node.ids, best.feature).indexOf(best.threshold) });
  }

  return <Notebook question="How much purity do you gain when a cut leaves one small pure child?" reset={reset}
    controls={<>
      <Choices label="Training rows" options={["Twelve points", "Four-row check", "XOR"]} value={state.data} onChange={data => set({ data, node: 1, axis: 0, candidate: 0, s1: 0, s2: 0, s3: 0, s4: 0, s5: 0, s6: 0, s7: 0 })} />
      <nav className="nb-row" aria-label="Focused node">{(path.length ? path : [tree]).map(ancestor => <button key={ancestor.id} aria-current={ancestor.id === node.id ? "true" : undefined} onClick={() => choose(ancestor.id)}>{ancestor.id === 1 ? "Root" : `Node ${ancestor.id}`}</button>)}</nav>
      {!node.split && node.id < 8 && <>
        <Choices label="Cut along" options={["x", "y"]} value={feature} onChange={axis => set({ axis, candidate: 0 })} />
        {candidates.length > 1 && <Range label="Slide the cut" value={index} min={0} max={candidates.length - 1} step={1} format={i => fmt(candidates[i])} onChange={candidate => set({ candidate })} />}
        <div className="nb-row"><button disabled={!split} onClick={greedy}>Suggest best cut</button><button disabled={!split} onClick={() => set({ [keys[node.id - 1]]: feature * 16 + index + 1 })}>Commit cut</button></div>
      </>}
      {node.split && <div className="nb-row"><button onClick={() => choose(node.id * 2)}>Focus ≤ child</button><button onClick={() => choose(node.id * 2 + 1)}>Focus &gt; child</button><button onClick={remove}>Undo this cut and its branches</button></div>}
      {node.id >= 8 && <p>Depth three reached.</p>}
      <details><summary>Move the query</summary>
        <Range label="Query x" value={state.qx} min={-2.8} max={2.8} step={.1} onChange={qx => set({ qx })} />
        <Range label="Query y" value={state.qy} min={-2.8} max={2.8} step={.1} onChange={qy => set({ qy })} />
      </details>
    </>}
    reading={<><p>The focused node has <strong>{node.ids.length}</strong> of {points.length} training rows. Gini {fmt(parent)}. {split && <>Weighted child impurity <strong>{fmt(parent - split.gain)}</strong>, gain <strong>{fmt(split.gain)}</strong>.</>}</p>
      <p>Query: {query.slice(0, -1).map((n, i) => `${axisName(n.split!.feature)} ${query[i + 1].id % 2 ? ">" : "≤"} ${fmt(n.split!.threshold)} → `).join("")} class {prediction === 0 ? "A" : "B"}.</p>
      <p>Training errors {trainedErrors}/{points.length} · Held-out errors {heldErrors}/{heldOut.length}</p></>}
    working={<p>Gini = 1 − Σp² for class proportions within the node. A tray represents its child’s fraction of that node horizontally and Gini vertically. The sum of child areas subtracted from the parent rectangle gives the gain. Candidates are midpoints between distinct coordinates. Values equal to the cut go left. For equal gains the suggestion prefers x, then the smallest threshold. Leaf vote ties go to A.</p>}>
    <figure>
      <svg viewBox="0 0 364 367" role="img" aria-label={`Focused node ${node.id}; ${split ? `${leftIds} go left and ${rightIds} go right` : "leaf without a proposed split"}.`}>
        <rect x="38" y="27" width="288" height="216" fill="#fff9eb" stroke="#a8998a" strokeDasharray="3 3" />
        <rect x={mapX(lx)} y={mapY(uy)} width={mapX(ux) - mapX(lx)} height={mapY(ly) - mapY(uy)} fill="#e8dcc7" stroke="#74695a" />
        {split && <line x1={feature === 0 ? mapX(threshold) : mapX(lx)} x2={feature === 0 ? mapX(threshold) : mapX(ux)} y1={feature === 0 ? mapY(ly) : mapY(threshold)} y2={feature === 0 ? mapY(uy) : mapY(threshold)} stroke="#933e28" strokeWidth="2.4" strokeDasharray={node.split ? undefined : "5 4"} />}
        {points.map((p, i) => <g key={i} opacity={node.ids.includes(i) ? 1 : .4} transform={`translate(${mapX(p.x)},${mapY(p.y)})`}>
          {p.c ? <rect x="-4" y="-4" width="8" height="8" fill="#933e28" /> : <circle r="4.3" fill="#25594e" />}
          <text x="7" y="-6" fontSize="14">{idOf(i)}</text>
        </g>)}
        <path transform={`translate(${mapX(state.qx)},${mapY(state.qy)})`} d="M -6 0 h 12 M 0 -6 v 12" stroke="#382e27" strokeWidth="2.5" />
        <text x="38" y="268" fontSize="15">{split ? `Cut at ${axisName(feature)} = ${fmt(threshold)}` : "Focused leaf"}</text>
        <text x="326" y="268" textAnchor="end" fontSize="14">+ Query</text>
        <rect x="38" y={326 - parent * 107} width="288" height={parent * 107} fill="none" stroke="#382e27" strokeDasharray="4 3" />
        {split && <>
          <rect x="38" y={326 - leftHeight} width={leftWidth} height={leftHeight} fill="#25594e" fillOpacity=".48" />
          <rect x={38 + leftWidth} y={326 - rightHeight} width={trayWidth - leftWidth} height={rightHeight} fill="#933e28" fillOpacity=".4" />
          <line x1={38 + leftWidth} x2={38 + leftWidth} y1="281" y2="332" stroke="#382e27" />
          <text x={38 + leftWidth / 2} y="353" textAnchor="middle" fontSize="14">{split.left.length}/{node.ids.length}</text>
          <text x={38 + leftWidth + (trayWidth - leftWidth) / 2} y="353" textAnchor="middle" fontSize="14">{split.right.length}/{node.ids.length}</text>
        </>}
        <line x1="38" x2="326" y1="326" y2="326" stroke="#382e27" />
      </svg>
      <figcaption>Dashed tray outline: parent Gini. {split ? `Left ≤: ${leftIds} (Gini ${fmt(split.leftImpurity)}). Right >: ${rightIds} (Gini ${fmt(split.rightImpurity)}).` : "Choose a splittable node to compare child areas."}</figcaption>
    </figure>
  </Notebook>;
}
