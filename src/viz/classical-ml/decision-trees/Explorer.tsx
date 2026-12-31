"use client";

import { Choices, Figure, Handle, Lesson, More, Press, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { DayMark, dayNames, warmthOf, windOf } from "../shared/days";
import { bestSplit, buildTrayTree, counts, gainAt, impurity, splitCandidates, trayPath, trayPoints, treePoints, xorPoints, type Feature, type TrayNode } from "./model";
import styles from "./tree.module.css";

const initial = { data: [0, 0, 2, 1], node: [1, 1, 15, 1], axis: [0, 0, 1, 1], candidate: [5, 0, 10, 1], qx: [.5, -2.8, 2.8, .1], qy: [.5, -2.8, 2.8, .1], s1: [0, 0, 27, 1], s2: [0, 0, 27, 1], s3: [0, 0, 27, 1], s4: [0, 0, 27, 1], s5: [0, 0, 27, 1], s6: [0, 0, 27, 1], s7: [0, 0, 27, 1] } as const;
const presets = [{ candidate: 0 }, { data: 1, candidate: 0 }, { data: 2, candidate: 0 }];
const keys = ["s1", "s2", "s3", "s4", "s5", "s6", "s7"] as const;
const noCuts = Object.fromEntries(keys.map(key => [key, 0]));
const measure = (feature: number, value: number) => feature ? `${windOf(value).toFixed(1)} km/h` : `${warmthOf(value).toFixed(1)}°`;
const percent = (v: number) => `${Math.round(v * 100)}%`;
const tally = (all: readonly number[]) => `${all[0]} kite and ${all[1]} beach`;

function find(node: TrayNode, id: number): TrayNode | null {
  return node.id === id ? node : node.split ? find(node.split.left, id) ?? find(node.split.right, id) : null;
}
const every = (node: TrayNode): TrayNode[] => node.split ? [node, ...every(node.split.left), ...every(node.split.right)] : [node];
const levelOf = (id: number) => Math.floor(Math.log2(id));

export default function Explorer() {
  const narrow = useNarrow();
  const { state, set, reset } = useExperiment(initial, presets);
  const days = [treePoints, trayPoints, xorPoints][state.data];
  const rules = keys.map(key => state[key]);
  const kept = buildTrayTree(days, rules);
  const focus = find(kept, state.node) ?? kept;
  const feature = (focus.split?.feature ?? state.axis) as Feature;
  const choices = splitCandidates(days, focus.ids, feature);
  const index = Math.min(state.candidate, choices.length - 1);
  const settled = Boolean(focus.split);
  const mix = (ids: readonly number[]) => impurity(counts(days, ids), "gini");
  const canCut = !settled && focus.id < 8 && choices.length > 0;
  const trying = canCut && mix(focus.ids) > 0;
  const threshold = focus.split?.threshold ?? (trying ? choices[index] : undefined);
  const split = threshold === undefined ? null : gainAt(days, focus.ids, feature, threshold, "gini", true);
  // The tree on show includes the cut that is being tried.
  const tree = trying ? buildTrayTree(days, rules.map((rule, i) => i === focus.id - 1 ? feature * 16 + index + 1 : rule)) : kept;
  const nodes = every(tree);
  const route = trayPath(tree, state.qx, state.qy), leaf = route.at(-1)!;
  const wrong = days.filter(p => trayPath(tree, p.x, p.y).at(-1)!.prediction !== p.c).length;
  const best = trying ? bestSplit(days, focus.ids, "gini") : null;

  const wide = narrow ? 360 : 1000, side = narrow ? 262 : 404;
  const left = narrow ? 49 : 34, top = narrow ? 8 : 12;
  const px = (x: number) => left + (x + 3) / 6 * side, py = (y: number) => top + (3 - y) / 6 * side;
  const deepest = Math.max(...nodes.map(node => levelOf(node.id)));
  const from = narrow ? 2 : 486, span = narrow ? 356 : 508;
  const roof = narrow ? side + 58 : 26, storey = narrow ? 82 : deepest > 2 ? 100 : 132;
  const high = narrow ? roof + storey * Math.max(1, deepest) + 70 : 436;
  const place = (id: number): readonly [number, number] => { const level = levelOf(id), slots = 2 ** level; return [from + (id - slots + .5) * span / slots, roof + level * storey]; };
  const sign = narrow ? 62 : 112;
  const [lx, ly] = place(leaf.id);
  const box = Math.min(narrow ? 84 : 132, span / 2 ** deepest - 6);
  const each = Math.min(narrow ? 13 : 21, box / Math.max(2, Math.floor(box / (narrow ? 12 : 21))));
  const boxHigh = (days: number) => Math.ceil(days / Math.max(2, Math.floor(box / (narrow ? 12 : 21)))) * each + 8;
  const [x0, x1, y0, y1] = focus.bounds;
  const label = (value: Feature, at: number) => value ? `wind over ${windOf(at).toFixed(narrow ? 0 : 1)}?` : `over ${warmthOf(at).toFixed(narrow ? 0 : 1)}°?`;
  const undo = () => {
    const erase = (id: number): Partial<typeof state> => id >= 8 ? {} : { [keys[id - 1]]: 0, ...erase(id * 2), ...erase(id * 2 + 1) };
    set({ ...erase(focus.id), candidate: 0 });
  };
  const nearest = (value: number) => choices.reduce((b, c, i) => Math.abs(c - value) < Math.abs(choices[b] - value) ? i : b, 0);
  const cutAt = threshold === undefined ? null : feature ? { x: px(x1) , y: py(threshold) } : { x: px(threshold), y: py(y0) };
  const others = nodes.filter(node => !node.split && node.id !== focus.id && node.id < 8 && !(trying && (node.id >> 1) === focus.id) && mix(node.ids) > 0);

  return <Lesson reset={reset}
    ask={`${days.length === 12 ? "Twelve" : "Four"} past days were good for a kite or for the beach. Drag the cut so that each side holds mostly one kind. The gold ? is a new day.`}
    working={<>
      <p>The mix of a group is the chance that two days picked from it, with replacement, are of different kinds: 1 − Σp². It is called <b>Gini impurity</b>. It is 0% for a pure group and 50% for an even one.</p>
      {split && <table><thead><tr><th>Group</th><th>Kite, beach</th><th>Mix</th><th>Share of days</th></tr></thead><tbody>
        <tr><td>Before the cut</td><td>{counts(days, focus.ids).slice(0, 2).join(", ")}</td><td>{split.parent.toFixed(3)}</td><td>1</td></tr>
        <tr><td>{measure(feature, threshold!)} or less</td><td>{counts(days, split.left).slice(0, 2).join(", ")}</td><td>{split.leftImpurity.toFixed(3)}</td><td>{split.left.length}/{focus.ids.length}</td></tr>
        <tr><td>Over {measure(feature, threshold!)}</td><td>{counts(days, split.right).slice(0, 2).join(", ")}</td><td>{split.rightImpurity.toFixed(3)}</td><td>{split.right.length}/{focus.ids.length}</td></tr></tbody></table>}
      {split && <p>Weighted by their shares, the two groups have a mix of {(split.parent - split.gain).toFixed(3)}. The cut gains {split.gain.toFixed(3)}. A tiny pure group counts for little, because its share is tiny.</p>}
      <p>Cuts are tried halfway between neighbouring days. A day exactly on the cut goes left. If two cuts gain the same, warmth comes first, then the smaller value. A leaf names its commoner kind, and a draw goes to kite. The tree gets {wrong} of its own {days.length} days wrong. That says little about new days.</p>
    </>}>
    <Figure size={[wide, high]} label={`${days.length} past days by warmth and wind, and the tree of questions beside them. The new day is called a ${dayNames[leaf.prediction]} day.`}>
      <g data-tf={246} data-values={[left, top, side].join(" ")} />
      <rect data-paper="" x={left} y={top} width={side} height={side} fill="#fffaf0" stroke="#776656" strokeWidth="1.5" />
      {/* Every leaf colours its own part of the map. */}
      {nodes.filter(node => !node.split).map(node => { const [a, b, c, d] = node.bounds; return <g key={node.id}>
        <g data-tf={240} data-values={[px(a), py(d), px(b) - px(a), py(c) - py(d), node.prediction, mix(node.ids)].join(" ")} />
        <rect data-paper="" x={px(a)} y={py(d)} width={px(b) - px(a)} height={py(c) - py(d)} fill={node.prediction ? "#f3cdb9" : "#cfe2d5"} fillOpacity={.35 + .65 * (1 - 2 * mix(node.ids))} />
      </g>; })}
      {nodes.filter(node => node.split && node.id !== focus.id).map(node => { const [a, b, c, d] = node.bounds, t = node.split!.threshold; return <path key={node.id} d={node.split!.feature ? `M${px(a)} ${py(t)}H${px(b)}` : `M${px(t)} ${py(c)}V${py(d)}`} stroke="#382e27" strokeWidth="2.5" />; })}
      {focus.id !== 1 && <rect x={px(x0)} y={py(y1)} width={px(x1) - px(x0)} height={py(y0) - py(y1)} fill="none" stroke="#8a5a14" strokeWidth="3" strokeDasharray="7 5" />}
      <text x={left + side - 6} y={top + side + (narrow ? 18 : 16)} textAnchor="end" className="is-quiet">warmer →</text>
      <text transform={`translate(${left - (narrow ? 8 : 12)} ${top + 4}) rotate(-90)`} textAnchor="end" className="is-quiet">windier →</text>
      {days.map((p, i) => <g key={i} transform={`translate(${px(p.x)} ${py(p.y)})`} opacity={focus.ids.includes(i) ? 1 : .45}><g data-tf={243} data-values={[p.c, narrow ? 21 : 32].join(" ")} /><g data-paper=""><DayMark kind={p.c} size={narrow ? 21 : 32} /></g></g>)}
      {cutAt && <>
        <g data-tf={241} data-values={[feature ? px(x0) : cutAt.x, feature ? cutAt.y : py(y1),
          feature ? px(x1) : cutAt.x, feature ? cutAt.y : py(y0), narrow ? 4 : 5].join(" ")} />
        <path data-paper="" d={feature ? `M${px(x0)} ${cutAt.y}H${px(x1)}` : `M${cutAt.x} ${py(y0)}V${py(y1)}`} stroke="#382e27" strokeWidth={narrow ? 4 : 5} />
      </>}
      <Handle x={px(state.qx)} y={py(state.qy)} label="The new day" text={`${measure(0, state.qx)}, wind ${measure(1, state.qy)}. The tree says ${dayNames[leaf.prediction]}.`} hit={narrow ? 22 : 24}
        onDrag={to => set({ qx: (to.x - left) / side * 6 - 3, qy: 3 - (to.y - top) / side * 6 })} onStep={(dx, dy) => set({ qx: state.qx + dx * .1, qy: state.qy + dy * .1 })}>
        <g data-tf={244} data-values={[px(state.qx), py(state.qy), narrow ? 17 : 22, leaf.prediction].join(" ")} />
        <circle data-paper="" r={narrow ? 10 : 14} fill="#ffd774" stroke="#382e27" strokeWidth="2.6" /><text y={narrow ? 5 : 7} textAnchor="middle" className="is-strong ls-halo">?</text>
      </Handle>
      {cutAt && trying && <Handle x={cutAt.x} y={cutAt.y} axis={feature ? "y" : "x"} label="Cut" text={`at ${measure(feature, threshold!)}`} now={index} min={0} max={choices.length - 1}
        onDrag={to => set({ candidate: nearest(feature ? 3 - (to.y - top) / side * 6 : (to.x - left) / side * 6 - 3) })} onStep={(dx, dy) => set({ candidate: index + Math.sign(dx + dy) })}>
        <circle r={narrow ? 12 : 16} fill="#fffaf0" stroke="#382e27" strokeWidth="3" /><path transform={feature ? "rotate(90)" : undefined} d="M-3-6l-6 6 6 6M3-6l6 6-6 6" fill="none" stroke="#382e27" strokeWidth="2.4" />
      </Handle>}

      {nodes.filter(node => node.split).flatMap(node => [node.split!.left, node.split!.right].map((child, i) => {
        const [ax, ay] = place(node.id), [bx, by] = place(child.id), on = route.includes(child);
        return <g key={child.id}>
          <path d={`M${ax} ${ay + 16}L${bx} ${by - 18}`} stroke={on ? "#8a5a14" : "#776656"} strokeWidth={on ? 6 : 2.5} strokeOpacity={on ? .8 : 1} strokeDasharray={trying && node.id === focus.id ? "9 6" : undefined} />
          {(!narrow || levelOf(node.id) < 2) && <text x={(ax + bx) / 2 + (i ? 8 : -8)} y={(ay + by) / 2 - 2} textAnchor={i ? "start" : "end"} className="is-quiet">{i ? "yes" : "no"}</text>}
        </g>;
      }))}
      {nodes.map(node => {
        const [x, y] = place(node.id), open = !node.split;
        if (!open) return <Press key={node.id} x={x} y={y} label={`Question ${node.split!.feature ? "wind" : "warmth"} over ${measure(node.split!.feature, node.split!.threshold)}`} pressed={node.id === focus.id} onPress={() => set({ node: node.id, candidate: 0 })}>
          <rect x={narrow ? -46 : -72} y="-18" width={narrow ? 92 : 144} height="35" rx="17" fill={node.id === focus.id ? "#ffe3a1" : "#fffaf0"} stroke="#382e27" strokeWidth="2" /><text y={narrow ? 5 : 6} textAnchor="middle">{label(node.split!.feature, node.split!.threshold)}</text>
        </Press>;
        const can = node.id < 8 && mix(node.ids) > 0 && find(kept, node.id);
        const per = Math.max(2, Math.floor(box / (narrow ? 12 : 21))), gap = each, tall = boxHigh(node.ids.length);
        const ordered = [...node.ids].sort((a, b) => days[a].c - days[b].c);
        const group = <><g data-tf={242} data-values={[box, tall, node.prediction, Number(node.id === focus.id)].join(" ")} />
          <rect data-paper="" x={-box / 2} y="-17" width={box} height={tall} rx="4" fill={node.prediction ? "#f6d9c9" : "#dcebe0"} stroke={node.id === focus.id ? "#8a5a14" : "#776656"} strokeWidth={node.id === focus.id ? 3 : 1.6} />
          {ordered.map((day, i) => <g key={day} transform={`translate(${(i % per - (Math.min(per, ordered.length) - 1) / 2) * gap} ${-13 + (Math.floor(i / per) + .5) * gap})`}><g data-tf={243} data-values={[days[day].c, narrow ? 11 : 18].join(" ")} /><g data-paper=""><DayMark kind={days[day].c} size={narrow ? 11 : 18} /></g></g>)}</>;
        return can ? <Press key={node.id} x={x} y={y} label={`Group of ${tally(counts(days, node.ids))}. Cut this group next`} pressed={node.id === focus.id} onPress={() => set({ node: node.id, candidate: 0 })}>{group}</Press>
          : <g key={node.id} transform={`translate(${x} ${y})`}>{group}</g>;
      })}
      {/* What the tree calls the new day, under the group it ends in. */}
      <g data-tf={245} data-values={[narrow ? 23 : 35, route.length, ...Array.from({ length: 4 }, (_, depth) => place(route[depth]?.id ?? leaf.id)).flat()].join(" ")} />
      <g className="ls-glide" style={{ transform: `translate(${Math.max(sign / 2 + 2, Math.min(wide - sign / 2 - 2, lx))}px, ${ly - 13 + boxHigh(leaf.ids.length)}px)` }}>
        <rect x={-sign / 2} width={sign} height={narrow ? 24 : 32} rx={narrow ? 12 : 16} fill="#ffd774" stroke="#382e27" strokeWidth="2.4" />
        <text y={narrow ? 17 : 22} textAnchor="middle" className="is-strong">{narrow ? "?" : "? is"} {dayNames[leaf.prediction]}</text>
      </g>
    </Figure>
    <div className={styles.act}>
      {trying ? <>
        <button type="button" onClick={() => set({ axis: feature ? 0 : 1, candidate: 0 })}>{feature ? "Cut by warmth instead" : "Cut by wind instead"}</button>
        <button type="button" className={styles.main} onClick={() => set({ [keys[focus.id - 1]]: feature * 16 + index + 1, node: focus.id * 2 + (split!.leftImpurity >= split!.rightImpurity ? 0 : 1), candidate: 0, axis: feature ? 0 : 1 })}>Keep this cut</button>
      </> : settled ? <button type="button" onClick={undo}>Take this question out</button>
        : <button type="button" disabled={!others.length} onClick={() => set({ node: others[0].id, candidate: 0 })}>{others.length ? "Go to a group that is still mixed" : "Every group is as clean as it can get"}</button>}
    </div>
    <Says>{split ? <p>Left: {tally(counts(days, split.left))}. Right: {tally(counts(days, split.right))}. {split.gain < 1e-9
      ? <>Both sides are as mixed as before, <strong>{percent(split.parent)}</strong>. Keep it anyway: the next cut can finish the job.</>
      : <>The mix falls from {percent(split.parent)} to <strong>{percent(split.parent - split.gain)}</strong>.</>} The gold path takes the new day, marked ?, to {dayNames[leaf.prediction]}.</p>
      : <p>{mix(focus.ids) === 0 ? "This group is all one kind, so it needs no more questions." : focus.id >= 8 ? "Three questions deep is the limit here." : "This group cannot be cut any further."} The tree calls the new day a <strong>{dayNames[leaf.prediction]}</strong> day.</p>}</Says>
    <More>
      <Choices label="Past days" options={["Twelve", "Four", "Four, crosswise"]} value={state.data} onChange={data => set({ ...noCuts, data, node: 1, axis: 0, candidate: data ? 0 : 5 })} />
      <button type="button" disabled={!best} onClick={() => best && set({ axis: best.feature, candidate: splitCandidates(days, focus.ids, best.feature).indexOf(best.threshold) })}>Show the best cut for this group</button>
      <button type="button" disabled={!rules.some(Boolean)} onClick={() => set({ ...noCuts, node: 1, candidate: 0 })}>Start the tree again</button>
    </More>
  </Lesson>;
}
