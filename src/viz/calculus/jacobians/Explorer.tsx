"use client";

import { useId } from "react";
import { Choices, Figure, Handle, Lesson, More, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { det } from "@/viz/kit/math/mat2";
import type { Vec2 } from "@/viz/kit/math/vec";
import { stampPoint } from "./experiment";
import { squareBoundary } from "./model";

const spec = { x: [0.5, -0.6, 0.6, 0.05], y: [0, -0.6, 0.6, 0.05], power: [0, 0, 5, 1], fold: [0, 0, 1, 1], column: [0, 0, 1, 1] } as const;
const presets = [{}, { power: 1 }, { power: 3 }, { fold: 1, x: 0, y: 0 }, { column: 1 }];
const say = (n: number) => String(Number(n.toFixed(4))).replace("-", "−");
const fraction = (power: number) => ["½", "¼", "⅛", "1/16", "1/32", "1/64"][power];

export default function Explorer() {
  const narrow = useNarrow();
  const stamp = useId();
  const cloth = useId();
  const { state, set, reset } = useExperiment(spec, presets);
  const { x, y, power } = state;
  const fold = !!state.fold, r = .5 / 2 ** power, at: Vec2 = [x, y];
  const bend = ([a, b]: Vec2): Vec2 => fold ? [a, b * b] : [a, b + a * a];
  const edge = squareBoundary([0, 0], 2 * r, 32).map(offset => stampPoint(at, offset, fold));
  const { jacobian, anchor } = edge[0];
  const gap = Math.max(...edge.map(point => point.error));

  // The bent sheet, drawn to scale.
  const s = narrow ? { x: 180, y: 186, u: 78 } : { x: 230, y: 270, u: 112 };
  const px = (a: number) => s.x + a * s.u, py = (b: number) => s.y - b * s.u;
  const plot = (points: Vec2[]) => points.map(([a, b]) => `${px(a).toFixed(1)},${py(b).toFixed(1)}`).join(" ");
  const lines = Array.from({ length: 11 }, (_, i) => -1.1 + i * .22);
  const sheet: Vec2[] = fold
    ? [[-1.1, 0], [1.1, 0], [1.1, (1.1 * 1.28) ** 2], [-1.1, (1.1 * 1.28) ** 2]]
    : [1.12, -1.12].flatMap((row, side) => Array.from({ length: 41 }, (_, i) =>
      bend([-1.1 + (side ? 40 - i : i) * .055, row])));
  const print = edge.map(({ actual }): Vec2 => [anchor[0] + actual[0], anchor[1] + actual[1]]);

  // The same print, always enlarged to the same width.
  const e = narrow ? { x: 180, y: 402, u: 52, w: 340, h: 196, l: 10, t: 298 } : { x: 735, y: 214, u: 88, w: 470, h: 392, l: 500, t: 6 };
  const big = (p: Vec2) => `${(e.x + p[0] / r * e.u).toFixed(1)},${(e.y - p[1] / r * e.u * (narrow ? .62 : .84)).toFixed(1)}`;
  // The image of the whole stamp can cross the fold even when its boundary doubles back.
  const foldedLow = Math.max(0, Math.abs(y) - r) ** 2 - anchor[1];
  const foldedHigh = (Math.abs(y) + r) ** 2 - anchor[1];
  const paintedPrint: Vec2[] = fold
    ? [[-r, foldedLow], [r, foldedLow], [r, foldedHigh], [-r, foldedHigh]]
    : edge.map(point => point.actual);

  return (
    <Lesson reset={reset} ask="The red shape is the print of a square stamp on a bent sheet. Halve the stamp and compare its real print with the dashed guess, which has straight sides."
      working={<>
        <p>The sheet sends (x, y) to {fold ? "(x, y²)" : "(x, y + x²)"}. At ({say(x)}, {say(y)}) its Jacobian is the grid of slopes [{jacobian.map(say).join(", ")}], read row by row. A small step right moves the print by the first column, ({say(jacobian[0])}, {say(jacobian[2])}). A small step up moves it by the second, ({say(jacobian[1])}, {say(jacobian[3])}).</p>
        <p>The straight-sided guess uses only those two columns. Its largest miss is {say(gap)}, the square of half the stamp&apos;s width ({say(r)}). Half the stamp has a quarter of the miss, so even after enlarging, the miss is halved.</p>
        <p>The guess has {say(Math.abs(det(jacobian)))} times the area of the stamp. That number is the size of the determinant.</p>
      </>}>
      <Figure size={narrow ? [360, 500] : [1000, 404]} label={`A stamp ${say(2 * r)} wide pressed on a bent sheet. Largest gap from the straight-sided guess: ${say(gap)}.`}>
        <g data-tf={133} data-values={[90, 0, 0, narrow ? 360 : 1000, narrow ? 500 : 404].join(" ")} />
        <defs><clipPath id={cloth}><polygon points={plot(sheet)} /></clipPath></defs>
        <g clipPath={`url(#${cloth})`}>
          <g data-tf={132} data-values={[s.x - s.u * 1.12, 0, s.u * 2.24, narrow ? 296 : 404].join(" ")} />
        </g>
        {lines.map(n => <g key={n} fill="none" stroke="#a9987f" strokeWidth={n === 0 ? 2 : 1}>
          <polyline points={plot(Array.from({ length: 41 }, (_, i) => bend([-1.1 + i * .055, n * (fold ? 1.28 : 1.02)])))} />
          <polyline points={plot(Array.from({ length: 41 }, (_, i) => bend([n, (-1.1 + i * .055) * (fold ? 1.28 : 1.02)])))} />
        </g>)}
        <g data-tf={108} data-values={[s.x, s.y, s.u, s.u, x, y, r, fold ? 1 : 0, 0].join(" ")} />
        <polygon data-paper="" points={plot(print)} fill="#c4573a" fillOpacity=".75" stroke="#7d2f1c" strokeWidth="2" strokeLinejoin="round" />
        <path d={narrow ? `M${px(anchor[0])} ${py(anchor[1])}L${e.l + 40} ${e.t}M${px(anchor[0])} ${py(anchor[1])}L${e.l + e.w - 40} ${e.t}` : `M${px(anchor[0])} ${py(anchor[1])}L${e.l} ${e.t + 40}M${px(anchor[0])} ${py(anchor[1])}L${e.l} ${e.t + e.h - 40}`} stroke="#8a7a68" strokeDasharray="4 6" strokeWidth="1.5" />
        <Handle x={px(anchor[0])} y={py(anchor[1])} label="Stamp" text={`at ${say(x)} across, ${say(y)} up on the flat sheet`}
          onDrag={to => { const a = Math.max(-.6, Math.min(.6, (to.x - s.x) / s.u)), b = (s.y - to.y) / s.u; set({ x: a, y: fold ? Math.sqrt(Math.max(0, b)) : b - a * a }); }}
          onStep={(dx, dy) => set({ x: x + dx * .05, y: y + dy * .05 })}>
          <circle r="5" fill="#fffaf0" stroke="#382e27" strokeWidth="2.5" />
        </Handle>

        <g data-tf={134} data-values={[e.l, e.t, e.w, e.h, narrow ? 3 : 5].join(" ")} />
        <rect data-paper="" x={e.l} y={e.t} width={e.w} height={e.h} fill="#fffaf0" stroke="#382e27" strokeWidth="2.5" />
        <text x={e.l + (narrow ? 14 : 21)} y={e.t + (narrow ? 20 : 28)} className="is-strong">the print, enlarged {power > 0 && `× ${2 ** power}`}</text>
        <defs><clipPath id={stamp}><polygon points={paintedPrint.map(big).join(" ")} /></clipPath></defs>
        <g data-tf={108} data-values={[e.x, e.y, e.u, e.u * (narrow ? .62 : .84), x, y, r, fold ? 1 : 0, 1].join(" ")} />
        <polygon data-paper="" points={edge.map(p => big(p.actual)).join(" ")} fill="#c4573a" fillOpacity=".3" stroke="#a3432f" strokeWidth={narrow ? 4 : 6} strokeLinejoin="round" />
        <g clipPath={`url(#${stamp})`}>
          <g data-tf={127} data-values={[e.l, e.t, e.w, e.h, 65, .28].join(" ")} />
        </g>
        <polygon points={edge.map(p => big(p.predicted)).join(" ")} fill="none" stroke="#25594e" strokeWidth={narrow ? 3 : 4} strokeDasharray="10 7" />
        {state.column === 1 && [[jacobian[0], jacobian[2], "right"], [jacobian[1], jacobian[3], "up"]].map(([a, b, name]) => {
          const [bx, by] = big([Number(a) * r, Number(b) * r]).split(",").map(Number);
          return <g key={name}><path d={`M${e.x} ${e.y}L${bx} ${by}`} stroke="#382e27" strokeWidth="5" strokeLinecap="round" /><circle cx={bx} cy={by} r="7" fill="#382e27" /><text x={bx + (name === "up" ? -14 : 14)} y={by - 10} textAnchor={name === "up" ? "end" : "start"} className="is-strong">{name}</text></g>;
        })}
        <g transform={`translate(${e.l + 14} ${e.t + e.h - (narrow ? 12 : 18)})`}>
          <path d="M0 -5H26" stroke="#a3432f" strokeWidth="6" /><text x="34">real print</text>
          <path d={`M${narrow ? 130 : 170} -5h30`} stroke="#25594e" strokeWidth="4" strokeDasharray="8 5" /><text x={narrow ? 168 : 210}>straight guess</text>
        </g>
      </Figure>
      <div className="ls-below">
        <div className="ls-row">
          <button type="button" className="is-main" disabled={power >= 5} onClick={() => set({ power: power + 1 })}>Halve the stamp</button>
          <button type="button" disabled={!power} onClick={() => set({ power: power - 1 })}>Double it</button>
        </div>
        <Says>
          {power === 0 ? <p>This stamp is so wide that the sheet bends under it. The real print has curved edges and the straight guess misses by {say(gap)}.</p>
            : <p>The stamp is {fraction(power - 1)} of its first width and the miss is only <strong>{say(gap)}</strong>. {power < 3 ? "Each time you halve the stamp, the miss drops to a quarter." : "Close up, the bent sheet looks straight: one small grid of slopes describes it here. That grid is the Jacobian."}</p>}
          {fold && Math.abs(y) < .03 && <p>On the fold itself, the straight guess is flattened to a line.</p>}
        </Says>
      </div>
      <More>
        <Choices label="How the sheet is bent" options={["Curved upwards", "Folded over"]} value={state.fold} onChange={next => set({ fold: next, y: next ? .5 : 0, x: next ? 0 : .5 })} />
        <button type="button" aria-pressed={state.column === 1} onClick={() => set({ column: 1 - state.column })}>Show where “right” and “up” go</button>
      </More>
    </Lesson>
  );
}
