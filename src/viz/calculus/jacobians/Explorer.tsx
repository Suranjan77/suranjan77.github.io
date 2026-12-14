"use client";

import { Choices, Notebook, Range, useExperiment } from "@/viz/kit/Notebook";
import { det } from "@/viz/kit/math/mat2";
import { add, type Vec2 } from "@/viz/kit/math/vec";
import { squareBoundary } from "./model";
import { stampPoint } from "./experiment";

const spec = { x: [1, -1, 1, 0.05], y: [1, -1, 1, 0.05], power: [0, 0, 5, 1], fold: [0, 0, 1, 1], view: [0, 0, 1, 1], notch: [0, 0, 3, 1], column: [0, 0, 2, 1] } as const;
const notches = [[1, 0], [1, 1], [0, 1], [-1, -1]] as const;
const format = (n: number) => Number(n.toFixed(6)).toString();
const pair = (v: Vec2) => `(${format(v[0])}, ${format(v[1])})`;

export default function Explorer() {
  const { state, set, reset } = useExperiment(spec, [{}, { power: 1 }, { notch: 1 }, { fold: 1, y: 0, notch: 1 }, { view: 1 }]);
  const radius = 0.5 / (2 ** state.power);
  const point: Vec2 = [state.x, state.y];
  const fold = !!state.fold;
  const [nx, ny] = notches[state.notch];
  const offset: Vec2 = [nx * radius, ny * radius];
  const focal = stampPoint(point, offset, fold);
  const boundary = squareBoundary([0, 0], 2 * radius, 20);
  const points = boundary.map((d) => stampPoint(point, d, fold));
  const toX = (x: number) => 197 + x * 32 / radius;
  const toY = (y: number) => 139 - y * 32 / radius;
  const coordinates = ([x, y]: Vec2) => `${toX(x)},${toY(y)}`;
  const exact = state.view ? offset : focal.actual;
  const predicted = state.view ? offset : focal.predicted;
  const basisOffset: Vec2 = state.column === 1 ? [radius, 0] : [0, radius];
  const columnPoint = stampPoint(point, basisOffset, fold);
  const arrow = state.view ? basisOffset : columnPoint.predicted;
  const column: Vec2 = [columnPoint.predicted[0] / radius, columnPoint.predicted[1] / radius];
  const selectMap = (value: number) => set({ fold: value, ...(value ? { y: 0, notch: 1 } : { y: 1, notch: 0 }) });
  return (
    <Notebook question="When you halve the stamp, how much does the true error shrink?" reset={reset}
      controls={<>
        <div className="nb-row">
          <button disabled={state.power >= 5} onClick={() => set({ power: state.power + 1 })}>Halve the stamp</button>
          <button disabled={state.power === 0} onClick={() => set({ power: state.power - 1 })}>Double the stamp</button>
        </div>
        <Choices label="Map" options={["Shear by x²", "Fold by y²"]} value={state.fold} onChange={selectMap} />
        <Choices label="Inspect" options={["Output stamp", "Source stamp"]} value={state.view} onChange={(view) => set({ view })} />
        <Choices label="Mark a source location" options={["Right edge", "Top right", "Top edge", "Bottom left"]} value={state.notch} onChange={(notch) => set({ notch })} />
        <Choices label="Trace a Jacobian column" options={["Stamp only", "Horizontal input", "Vertical input"]} value={state.column} onChange={(next) => set({ column: next })} />
        <details><summary>Move the stamp centre</summary>
          <Range label="Centre x" value={state.x} min={-1} max={1} step={0.05} onChange={(x) => set({ x })} />
          <Range label="Centre y" value={state.y} min={-1} max={1} step={0.05} onChange={(y) => set({ y })} />
        </details>
      </>}
      reading={<p>Half-width {format(radius)}. The selected source offset is {pair(offset)}. Its exact image is {pair(add(focal.anchor, focal.actual))}, and its predicted image is {pair(add(focal.anchor, focal.predicted))}. The vertical miss is +{format(focal.error)}. The local area factor is {format(Math.abs(det(focal.jacobian)))}. {!!state.column && <>Column {state.column} is {pair(column)}. Along that input axis the half-width predicts an output displacement {pair(columnPoint.predicted)}.</>}</p>}
      working={<p>For the shear F(x, y) = (x, y + x²), J has columns (1, 2x) and (0, 1). The exact displacement at offset (h, k) adds (0, h²) to J(h, k). For the fold F(x, y) = (x, y²) the columns are (1, 0), (0, 2y), and the residual is (0, k²). The plot expands by 1/radius as you shrink the stamp. The error ruler always uses output-coordinate units.</p>}>
      <svg viewBox="0 0 400 314" role="img" aria-label="Exact and linearised stamp with matched notches, shown magnified. Separate fixed ruler shows the matching notch error in output units.">
        <defs><marker id="jacobian-column-arrow" orient="auto" markerWidth="5" markerHeight="5" refX="4" refY="2.5"><path d="M0 0L5 2.5L0 5Z" fill="#382e27" /></marker></defs>
        <path d="M17 139H383 M197 26V254" stroke="#cbbcaa" />
        <text x="15" y="18" fontSize="16">{state.view ? "Source · centred at p" : "Output · centred at F(p)"}</text>
        <text x="385" y="18" fontSize="16" textAnchor="end">{(1 / radius)}×</text>
        <polygon points={(state.view ? boundary : points.map((p) => p.actual)).map(coordinates).join(" ")} fill="#d4836440" stroke="#9f3e2b" strokeWidth="3" />
        {!state.view && <polygon points={points.map((p) => coordinates(p.predicted)).join(" ")} fill="none" stroke="#355e5a" strokeWidth="3" strokeDasharray="6 4" />}
        <line x1={toX(exact[0])} y1={toY(exact[1])} x2={toX(predicted[0])} y2={toY(predicted[1])} stroke="#382e27" strokeWidth="2" />
        <circle cx={toX(exact[0])} cy={toY(exact[1])} r="5" fill="#f3eadb" stroke="#9f3e2b" strokeWidth="2" />
        {!state.view && <rect x={toX(predicted[0]) - 3} y={toY(predicted[1]) - 3} width="6" height="6" fill="#355e5a" />}
        {!!state.column && (arrow[0] === 0 && arrow[1] === 0
          ? <circle cx={toX(0)} cy={toY(0)} r="6" fill="#f3eadb" stroke="#382e27" strokeWidth="2" />
          : <line x1={toX(0)} y1={toY(0)} x2={toX(arrow[0])} y2={toY(arrow[1])} stroke="#382e27" strokeWidth="3" markerEnd="url(#jacobian-column-arrow)" />)}
        <g fontSize="15">
          <text x="15" y="249" fill="#9f3e2b">○ Exact</text>
          <text x="99" y="249" fill="#355e5a">■ Linear prediction</text>
          <text x="15" y="276">Fixed error ruler</text>
        </g>
        <rect x="146" y="263" width="236" height="14" fill="none" stroke="#a5998b" />
        <rect x="146" y="263" width={944 * focal.error} height="14" fill="#9f3e2b" />
        {Array.from({ length: 5 }, (_, i) => <line key={i} x1={146+i*59} x2={146+i*59} y1="277" y2="284" stroke="#a5998b" />)}
        <text x="146" y="303" fontSize="15">0</text><text x="382" y="303" fontSize="15" textAnchor="end">0.25 output units</text>
      </svg>
    </Notebook>
  );
}
