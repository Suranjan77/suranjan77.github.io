"use client";

import { Figure, Lesson, Press, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { levels, makeTree, nodePath, type TreeNode } from "./model";

type Step = readonly [x: number, y: number];

const hours = [5, 6, 8, 9, 12, 15, 18];
const inTime = 1234567, middleFirst = 4261357;
// The order is a row of digits: 4 2 6 means the fourth alarm first, then the second, then the sixth.
const spec = { order: [inTime, 0, 7654321, 1], look: [7, 0, 7, 1] } as const;
const presets = [{}, { order: middleFirst, look: 7 }, { order: middleFirst, look: 4 }, { order: 7654321, look: 1 }, { order: 4261, look: 1 }];
const clock = (i: number) => String(hours[i - 1]).padStart(2, "0") + ":00";
const times = (n: number) => n === 1 ? "1 check" : `${n} checks`;

export default function Explorer() {
  const narrow = useNarrow();
  const { state, set, reset } = useExperiment(spec, presets);
  const order = [...new Set(String(state.order).split("").map(Number))].filter(d => d >= 1 && d <= 7);
  const look = order.includes(state.look) ? state.look : order.at(-1) ?? 0;
  const root = makeTree(order), path = nodePath(root, look), deep = levels(root);
  const s = narrow ? { w: 360, h: 402, x: 46, dx: 46, top: 30, y: 98, dy: 47, r: 18 } : { w: 1000, h: 482, x: 176, dx: 124, top: 34, y: 116, dy: 57, r: 27 };
  const x = (i: number) => s.x + (i - 1) * s.dx, y = (level: number) => s.y + level * s.dy;
  const placed: { key: number; level: number; from?: Step }[] = [];
  (function visit(node: TreeNode | null, level: number, from?: Step) {
    if (!node) return;
    placed.push({ key: node.key, level, from });
    visit(node.left, level + 1, [x(node.key), y(level)]);
    visit(node.right, level + 1, [x(node.key), y(level)]);
  })(root, 0);
  const face = (i: number) => narrow ? String(hours[i - 1]) : clock(i);
  const add = (i: number) => set({ order: Number([...order, i].join("")), look: i });

  return (
    <Lesson reset={reset} ask="To find an alarm, start at the top of the tree and ask “earlier or later?” on every level. Empty the tree, then add the alarms in another order and make the way down shorter."
      working={<>
        <p>Order in which the alarms were added: {order.length ? order.map(clock).join(", ") : "none yet"}. The tree has {deep} {deep === 1 ? "level" : "levels"}.</p>
        <table><thead><tr><th>Alarm</th>{order.toSorted((a, b) => a - b).map(i => <th key={i}>{clock(i)}</th>)}</tr></thead><tbody><tr><th scope="row">Checks</th>{order.toSorted((a, b) => a - b).map(i => <td key={i}>{nodePath(root, i).length}</td>)}</tr></tbody></table>
        <p>A tree with k full levels holds 2ᵏ − 1 alarms, so seven alarms fit into three levels. A chain holds one alarm on each level.</p>
      </>}>
      <Figure size={[s.w, s.h]} label={order.length ? `A search tree with ${order.length} alarms on ${deep} levels. ${clock(look)} takes ${times(path.length)}: ${path.map(clock).join(", then ")}.` : "An empty search tree and a shelf with seven alarms."}>
        <g data-tf={610} data-values={[s.x - s.r - 14, s.top + s.r + 1, 6 * s.dx + 2 * s.r + 28, narrow ? 6 : 9, order.length].join(" ")} />
        <rect data-paper="" x={s.x - s.r - 14} y={s.top + s.r + 1} width={6 * s.dx + 2 * s.r + 28} height={narrow ? 6 : 9} rx="3" fill="#8a6a4a" />
        {!narrow && Array.from({ length: Math.max(deep, 1) }, (_, i) => <text key={i} x="6" y={y(i) + 6} className="is-quiet">{i === 0 ? "1 check" : i + 1}</text>)}
        {placed.map(({ key, level, from }) => from && <g key={key}><g data-tf={613} data-values={[...from, x(key), y(level), +path.includes(key), s.r].join(" ")} /><path data-paper="" d={`M${from}L${x(key)} ${y(level)}`} stroke={path.includes(key) ? "#b0721c" : "#8d7f72"} strokeWidth={path.includes(key) ? (narrow ? 6 : 9) : 3} /></g>)}
        {hours.map((_, k) => {
          const i = k + 1, used = order.includes(i);
          return used ? <circle key={i} cx={x(i)} cy={s.top} r={s.r - 4} fill="none" stroke="#a4937f" strokeWidth="1.5" strokeDasharray="4 4" />
            : <Press key={i} x={x(i)} y={s.top} label={`Add ${clock(i)}`} onPress={() => add(i)}><Alarm r={s.r} text={face(i)} fill="#fffaf0" /></Press>;
        })}
        {placed.map(({ key, level }) => <Press key={key} x={x(key)} y={y(level)} label={`Find ${clock(key)}`} pressed={key === look} onPress={() => set({ look: key })}>
          <Alarm r={s.r} text={face(key)} fill={key === look ? "#f0b64b" : path.includes(key) ? "#f6dfae" : "#fffaf0"} /></Press>)}
        <g data-tf={612} data-values={[s.r, ...path.flatMap((key, level) => [x(key), y(level)])].join(" ")} />
      </Figure>
      <div className="ls-row">
        <button type="button" onClick={() => set({ order: 0, look: 0 })} disabled={!order.length}>Empty the tree</button>
        <button type="button" onClick={() => set({ order: inTime, look: 7 })}>Add in time order</button>
        <button type="button" onClick={() => set({ order: middleFirst, look: 7 })}>Middle one first</button>
      </div>
      <Says>
        {!order.length ? <p>The tree is empty. Press an alarm on the shelf. The first one goes to the top, and every search will start there.</p>
          : <p>Finding {clock(look)} takes <strong>{times(path.length)}</strong>{path.length > 1 ? `: ${path.map(clock).join(" → ")}` : ", because it is at the top"}. {order.length < 7 ? "Earlier alarms go to the left, later ones to the right." : deep === 3 ? "Three levels is as low as seven alarms can go." : deep === 7 ? "The tree is one long chain. The same seven alarms fit into three levels." : `The tree has ${deep} levels. Three would be enough.`}</p>}
      </Says>
    </Lesson>
  );
}

function Alarm({ r, text, fill }: { r: number; text: string; fill: string }) {
  return <g><g data-tf={611} data-values={[r, parseInt(fill.slice(1), 16)].join(" ")} /><g data-paper=""><path d={`M${-r * .75} ${-r * .8}l${r * .3} ${r * .3}M${r * .75} ${-r * .8}l${-r * .3} ${r * .3}`} stroke="#382e27" strokeWidth={r * .22} strokeLinecap="round" />
    <circle r={r} fill={fill} stroke="#382e27" strokeWidth="2.5" /></g><text data-ride="" textAnchor="middle" y={r > 20 ? 6 : 5} style={r > 20 ? { fontSize: 17 } : undefined} className="is-strong">{text}</text></g>;
}
