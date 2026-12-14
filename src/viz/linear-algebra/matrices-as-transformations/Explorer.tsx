"use client";

import { useRef, type PointerEvent } from "react";
import { Choices, Notebook, Range, useExperiment } from "@/viz/kit/Notebook";
import { apply, columnI, columnJ, det, fromColumns, inverse } from "@/viz/kit/math/mat2";
import { scale, type Vec2 } from "@/viz/kit/math/vec";
import { floorPlan, orderExample } from "./experiment";

const spec = {
  ax: [1, -1.5, 1.5, 0.05], ay: [0, -1.5, 1.5, 0.05],
  bx: [0, -1.5, 1.5, 0.05], by: [1, -1.5, 1.5, 0.05],
  corner: [0, 0, 2, 1], order: [0, 0, 2, 1], basis: [0, 0, 1, 1],
} as const;
const corners = [[2, 1], [1, 0], [0, 2]] as const;
const unitCell = [[0, 0], [1, 0], [1, 1], [0, 1]] as const;
const toX = (x: number) => 194 + 30 * x;
const toY = (y: number) => 168 - 30 * y;
const coordinates = (p: Vec2) => `${toX(p[0])},${toY(p[1])}`;
const fmt = (value: number) => Number(value.toFixed(3));
const pair = (p: Vec2) => `(${fmt(p[0])}, ${fmt(p[1])})`;

export default function Explorer() {
  const { state, set, reset } = useExperiment(spec, [{}, { bx: 1 }, { by: -1 }, { by: 0, bx: 1 }, { order: 1, corner: 1 }, { order: 2, corner: 1 }]);
  const matrix = state.order ? orderExample(state.order) : fromColumns([state.ax, state.ay], [state.bx, state.by]);
  const a = columnI(matrix);
  const b = columnJ(matrix);
  const [x, y] = corners[state.corner];
  const first = scale(a, x);
  const end = apply(matrix, [x, y]);
  const signedArea = det(matrix);
  const activeDrag = useRef<number | null>(null);
  const setTip = (index: number, point: Vec2) => {
    const rounded = point.map((n) => Math.min(1.5, Math.max(-1.5, Math.round(n * 20) / 20)));
    set(index === 0 ? { ax: rounded[0], ay: rounded[1], basis: 0 } : { bx: rounded[0], by: rounded[1], basis: 1 });
  };
  const move = (event: PointerEvent<SVGSVGElement>) => {
    if (activeDrag.current === null) return;
    const svg = event.currentTarget;
    const screen = svg.getScreenCTM();
    if (!screen) return;
    const location = new DOMPoint(event.clientX, event.clientY).matrixTransform(screen.inverse());
    setTip(activeDrag.current, [(location.x - toX(0)) / 30, (toY(0) - location.y) / 30]);
  };

  return (
    <Notebook question="What moves when you drag one image basis tip?" reset={reset}
      controls={<>
        <Choices label="Transformation" options={["Edit columns", "Rotate then shear", "Shear then rotate"]} value={state.order} onChange={(order) => set({ order })} />
        {!state.order && <>
          <Choices label="Edit column" options={["First · circle", "Second · square"]} value={state.basis} onChange={(basis) => set({ basis })} />
          <Range label="Tip x" value={state.basis === 0 ? state.ax : state.bx} min={-1.5} max={1.5} step={0.05} onChange={(n) => set(state.basis === 0 ? { ax: n } : { bx: n })} />
          <Range label="Tip y" value={state.basis === 0 ? state.ay : state.by} min={-1.5} max={1.5} step={0.05} onChange={(n) => set(state.basis === 0 ? { ay: n } : { by: n })} />
        </>}
        <Choices label="Trace a point" options={["Door (2, 1)", "Wall (1, 0)", "Corner (0, 2)"]} value={state.corner} onChange={(corner) => set({ corner })} />
      </>}
      reading={<p>{x} × {pair(a)} + {y} × {pair(b)} gives {pair(end)}. The unit cell’s signed area is {fmt(signedArea)}. {inverse(matrix) ? (signedArea < 0 ? "Orientation reverses." : "Orientation is preserved.") : "The image has collapsed. An inverse is unavailable."}</p>}
      working={<p>With column vectors, A(x, y) = xAe₁ + yAe₂. The two arrows terminate at their vector sum. The signed area of the image of the source unit cell is a₁b₂ − a₂b₁. Applying A and then B gives BA, since the output of A becomes the input to B.</p>}>
      <svg viewBox="0 0 390 332" role="img" aria-label="Source and image floor plans, transformed unit cell, basis tips, and the two column contributions for the selected point."
        onPointerMove={move} onPointerUp={() => { activeDrag.current = null; }} onPointerCancel={() => { activeDrag.current = null; }}>
        <defs>
          <marker id="column-a-arrow" orient="auto" markerWidth="5" markerHeight="5" refX="4" refY="2.5"><path d="M0 0L5 2.5L0 5Z" fill="#9f3e2b" /></marker>
          <marker id="column-b-arrow" orient="auto" markerWidth="5" markerHeight="5" refX="4" refY="2.5"><path d="M0 0L5 2.5L0 5Z" fill="#355e5a" /></marker>
        </defs>
        {Array.from({ length: 11 }, (_, i) => i - 5).map((i) => <g key={i} stroke={i === 0 ? "#9f8c7d" : "#ddcdbc"}><path d={`M${toX(i)} 17V318 M36 ${toY(i)}H353`} /></g>)}
        <polygon points={floorPlan.map(coordinates).join(" ")} fill="none" stroke="#62584c" strokeWidth="2" strokeDasharray="4 4" />
        <polygon points={floorPlan.map((p) => coordinates(apply(matrix, p))).join(" ")} fill="#d8b47744" stroke="#382e27" strokeWidth="2.5" />
        <polygon points={unitCell.map((p) => coordinates(apply(matrix, p))).join(" ")} fill="#d8b47770" stroke="#876343" />
        <circle cx={toX(x)} cy={toY(y)} r="10" fill="none" stroke="#62584c" strokeDasharray="2 2" />
        <line x1={toX(0)} y1={toY(0)} x2={toX(first[0])} y2={toY(first[1])} stroke="#9f3e2b" strokeWidth="3" markerEnd="url(#column-a-arrow)" />
        <line x1={toX(first[0])} y1={toY(first[1])} x2={toX(end[0])} y2={toY(end[1])} stroke="#355e5a" strokeWidth="3" markerEnd="url(#column-b-arrow)" />
        {x === 2 && <circle cx={toX(a[0])} cy={toY(a[1])} r="4" fill="#9f3e2b" />}
        {y === 2 && <circle cx={toX(b[0])} cy={toY(b[1])} r="4" fill="#355e5a" />}
        <circle cx={toX(end[0])} cy={toY(end[1])} r="4" fill="#382e27" />
        {[a, b].map(([u, v], i) => <g key={i} style={{ touchAction: "none", cursor: state.order ? "default" : "grab" }} onPointerDown={(event) => {
          if (state.order) return;
          activeDrag.current = i;
          event.currentTarget.setPointerCapture(event.pointerId);
          set({ basis: i });
        }}>
          <circle cx={toX(u)} cy={toY(v)} r="25" fill="transparent" />
          {i === 0 ? <circle cx={toX(u)} cy={toY(v)} r="7" fill="#f3eadb" stroke="#9f3e2b" strokeWidth="3" /> :
            <rect x={toX(u) - 6} y={toY(v) - 6} width="12" height="12" fill="#f3eadb" stroke="#355e5a" strokeWidth="3" />}
        </g>)}
        <text x="12" y="18" fontSize="15">Dashed · source</text>
        <text x="242" y="18" fontSize="15">Solid · image</text>
        <text x="12" y="319" fontSize="15" fill="#9f3e2b">{x} × first column</text>
        <text x="215" y="319" fontSize="15" fill="#355e5a">{y} × second column</text>
      </svg>
    </Notebook>
  );
}
