"use client";

import { Arrow } from "@/viz/kit/Arrow";
import { Choices, Figure, Handle, Lesson, More, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { Thopa } from "@/viz/kit/Thopa";
import { apply, columnI, columnJ, det, fromColumns } from "@/viz/kit/math/mat2";
import type { Vec2 } from "@/viz/kit/math/vec";
import { orderExample } from "./experiment";

const spec = {
  ax: [1, -1.5, 1.5, 0.05], ay: [0, -1.5, 1.5, 0.05], bx: [0, -1.5, 1.5, 0.05], by: [1, -1.5, 1.5, 0.05], order: [0, 0, 2, 1],
} as const;
const presets = [{}, { bx: 1 }, { by: -1 }, { by: 0, bx: 1 }, { order: 1 }, { order: 2 }];
const ready = [
  { name: "Lean", ax: 1, ay: 0, bx: .7, by: 1 }, { name: "Turn", ax: 0, ay: 1, bx: -1, by: 0 }, { name: "Mirror", ax: -1, ay: 0, bx: 0, by: 1 },
  { name: "Grow", ax: 1.5, ay: 0, bx: 0, by: 1.5 }, { name: "Flatten", ax: 1, ay: .5, bx: 1, by: .5 },
];
const say = (n: number) => String(Number(n.toFixed(2))).replace("-", "−");
const pair = (p: Vec2) => `(${say(p[0])}, ${say(p[1])})`;

export default function Explorer() {
  const narrow = useNarrow();
  const { state, set, reset } = useExperiment(spec, presets);
  const matrix = state.order ? orderExample(state.order) : fromColumns([state.ax, state.ay], [state.bx, state.by]);
  const a = columnI(matrix), b = columnJ(matrix), area = det(matrix);
  const flat = Math.abs(area) < .03, same = a[0] === 1 && a[1] === 0 && b[0] === 0 && b[1] === 1;

  const s = narrow ? { w: 360, h: 320, x: 150, y: 170, u: 90 } : { w: 1000, h: 440, x: 440, y: 232, u: 144 };
  const at = (p: Vec2): [number, number] => [s.x + p[0] * s.u, s.y - p[1] * s.u];
  const to = (p: Vec2) => at(apply(matrix, p));
  const line = (p: Vec2, q: Vec2, map: typeof at) => `M${map(p)}L${map(q)}`;
  const reach = 7;
  const grid = (map: typeof at) => Array.from({ length: reach * 2 + 1 }, (_, i) => i - reach).map(n => line([n, -reach], [n, reach], map) + line([-reach, n], [reach, n], map)).join("");
  const pull = (key: "a" | "b") => (p: { x: number; y: number }) => {
    const x = (p.x - s.x) / s.u, y = (s.y - p.y) / s.u;
    set(key === "a" ? { ax: x, ay: y, order: 0 } : { bx: x, by: y, order: 0 });
  };
  const feet = to([.5, 0]);
  const cell = [[0, 0], [1, 0], [1, 1], [0, 1]] as const;

  return (
    <Lesson reset={reset} ask="A picture of Thopa, a little green drop, is painted on this grid. Pull the tip of either arrow. Everything on the grid goes with it."
      working={<>
        <table><thead><tr><th>Before</th><th>After</th></tr></thead><tbody>
          <tr><th scope="row">one step right (1, 0)</th><td>{pair(a)}</td></tr><tr><th scope="row">one step up (0, 1)</th><td>{pair(b)}</td></tr>
          <tr><th scope="row">two right, one up (2, 1)</th><td>2 × {pair(a)} + {pair(b)} = {pair(apply(matrix, [2, 1]))}</td></tr></tbody></table>
        <p>The two answers are the columns of the matrix. Every other point is so many steps right and so many up, so its new place follows from them.</p>
        <p>The square around the picture now has a signed area of {say(a[0])} × {say(b[1])} − {say(b[0])} × {say(a[1])} = {say(area)}. This is the determinant. A minus sign means the grid was turned over. Zero means it was flattened, and nothing can undo that.</p>
      </>}>
      <Figure size={[s.w, s.h]} label={`A grid with a picture of Thopa painted on it. The right arrow ends at ${pair(a)} and the up arrow at ${pair(b)}. Area ${say(area)} times the original.`}>
        <g data-tf={133} data-values={[90, 0, 0, s.w, s.h].join(" ")} />
        <defs><clipPath id="matrix-frame"><rect width={s.w} height={s.h} /></clipPath></defs>
        <g clipPath="url(#matrix-frame)">
        <g data-tf={136} data-values={[s.x, s.y, s.u, s.w, s.h].join(" ")} />
        <path data-paper="" d={grid(at)} stroke="#cdbda5" strokeWidth="1" />
        <g data-tf={126} data-values={[s.x, s.y, s.u, ...a, ...b, narrow ? 1.4 : 2].join(" ")} />
        <path data-paper="" d={grid(to)} stroke="#4f7f86" strokeWidth={narrow ? 1.4 : 2} opacity=".62" />
        </g>
        <polygon points={cell.map(p => at(p as Vec2).join()).join(" ")} fill="none" stroke="#8a7a68" strokeWidth="2" strokeDasharray="6 6" />
        <g data-tf={120} data-values={[s.x, s.y, s.u, ...a, ...b, narrow ? 3 : 5].join(" ")} />
        <polygon data-paper="" points={cell.map(p => to(p as Vec2).join()).join(" ")} fill="#f3d37e" fillOpacity=".7" stroke="#8a5a14" strokeWidth={flat ? 6 : 2} />
        {!flat && <>
          <g data-tf={138} data-values={[s.u].join(" ")}
            transform={`matrix(${a[0]} ${-a[1]} ${-b[0]} ${b[1]} ${s.x} ${s.y})`} />
          <g data-tf={128} data-values={[s.u].join(" ")} style={{ filter: "hue-rotate(-28deg)" }}
            transform={`matrix(${a[0]} ${-a[1]} ${-b[0]} ${b[1]} ${feet[0]} ${feet[1]})`} />
          <g data-paper="">
            <Thopa x={feet[0]} y={feet[1]} size={s.u * .8} gait="none" matrix={[a[0], -a[1], -b[0], b[1]]} load="R" mood={area < 0 ? "puzzled" : "idle"} />
          </g>
          <g data-tf-only="" transform={`matrix(${a[0]} ${-a[1]} ${-b[0]} ${b[1]} ${feet[0]} ${feet[1]})`}>
            <g data-tf={129} data-values={[s.u].join(" ")} />
            <text x={s.u * .30} y={-s.u * .32} textAnchor="middle" className="is-strong" style={{ fontSize: s.u * .24 }}>R</text>
          </g>
        </>}
        <Arrow from={at([0, 0])} to={at(a)} color="#a3432f" width={narrow ? 5 : 8} />
        <Arrow from={at([0, 0])} to={at(b)} color="#25594e" width={narrow ? 5 : 8} />
        <circle cx={s.x} cy={s.y} r={narrow ? 4 : 6} fill="#382e27" />
        {([["a", a, "Right arrow", "right", "#a3432f"], ["b", b, "Up arrow", "up", "#25594e"]] as const).map(([key, tip, label, word, color]) => <Handle key={key} x={at(tip)[0]} y={at(tip)[1]} label={label} text={`ends at ${pair(tip)}`}
          onDrag={pull(key)} onStep={(dx, dy) => set(key === "a" ? { ax: a[0] + dx * .05, ay: a[1] + dy * .05, bx: b[0], by: b[1], order: 0 } : { ax: a[0], ay: a[1], bx: b[0] + dx * .05, by: b[1] + dy * .05, order: 0 })}>
          <circle r={narrow ? 8 : 12} fill="#fffaf0" stroke={color} strokeWidth="4" />
          <text x={tip[0] < 0 ? -20 : 20} y={tip[1] < -.2 ? 26 : key === "a" ? 28 : -12} textAnchor={tip[0] < 0 ? "end" : "start"} className="is-strong" style={{ fill: color }}>{word}</text>
        </Handle>)}
      </Figure>
      <Says>
        {flat ? <p>Both arrows point along one line, so the whole grid is <strong>flattened</strong> onto it and the picture of Thopa is gone. No other matrix can bring it back.</p>
          : <p>{same ? "Nothing has moved yet: right is still right and up is still up." : state.order ? "The same two moves in the other order give a different picture." : <>To place any point, count its steps right and up, then take those steps along the <strong>new</strong> arrows.</>}{" "}
            {area < 0 && <>The letter R in the picture is <strong>back to front</strong>: the grid was turned over. </>}
            {!same && `The square around the picture now covers ${say(Math.abs(area))} times as much space.`.replace("covers 1 times as much space", "covers as much space as before")}</p>}
      </Says>
      <More>
        <fieldset className="nb-options"><legend>Try a ready-made move</legend><div className="nb-row">{ready.map(({ name, ...move }) => <button key={name} type="button" onClick={() => set({ ...move, order: 0 })}>{name}</button>)}</div></fieldset>
        <Choices label="Two moves, one after the other" options={["One move", "Turn, then lean", "Lean, then turn"]} value={state.order} onChange={order => set({ order })} />
      </More>
    </Lesson>
  );
}
