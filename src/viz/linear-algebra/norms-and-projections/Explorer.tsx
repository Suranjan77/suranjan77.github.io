"use client";

import { Choices, Notebook, Range, useExperiment } from "@/viz/kit/Notebook";
import { useRef, type PointerEvent } from "react";
import type { Vec2 } from "@/viz/kit/math/vec";
import { ballOutline, lineContacts, lpNorm } from "./model";

const norms = [2, Infinity, 1] as const;
const spec = {
  norm: [0, 0, 2, 1], radius: [0.95, 0, 6, 0.01], slope: [0, -1, 1, 0.01],
  x: [2, 1, 3, 0.05], y: [1, 0.5, 2, 0.05], offset: [0, -1, 1, 0.05],
  probe: [0.5, 0, 1, 0.05], contact: [0, 0, 1, 1], pin: [0, 0, 3, 1],
  pinX: [2, 1, 3, 0.05], pinY: [1, 0.5, 2, 0.05], pinRadius: [0, 0, 6, 0.000001],
} as const;
const scale = 26;
const origin: Vec2 = [182, 139];
const px = (x: number) => origin[0] + scale * x;
const py = (y: number) => origin[1] - scale * y;
const f = (n: number) => n.toFixed(3).replace(/\.?0+$/, "");
const pair = (p: Vec2) => `(${f(p[0])}, ${f(p[1])})`;

export default function Explorer() {
  const { state, set, reset } = useExperiment(spec, [{}, { norm: 2, contact: 1 }, { norm: 1, contact: 1 }, { slope: 0.2, contact: 1 }, { y: 2, norm: 1, contact: 1 }, { offset: 0.5, contact: 1 }]);
  const target: Vec2 = [state.x, state.y];
  const norm = norms[state.norm];
  const { points: [a, b], radius: first } = lineContacts(target, state.slope, state.offset, norm);
  const { points: [foot], radius: firstEuclidean } = lineContacts(target, state.slope, state.offset, 2);
  const radius = state.contact ? first : state.radius;
  const reached = radius >= first;
  const tied = a[0] !== b[0] || a[1] !== b[1];
  const probe: Vec2 = [a[0] + (b[0] - a[0]) * state.probe, a[1] + (b[1] - a[1]) * state.probe];
  const outline = (p: number, r: number, centre: Vec2) => ballOutline(p, r).map(([x, y]) => `${px(x + centre[0])},${py(y + centre[1])}`).join(" ");
  const drag = useRef<number | null>(null);
  const move = (event: PointerEvent<SVGSVGElement>) => {
    if (drag.current !== event.pointerId) return;
    const matrix = event.currentTarget.getScreenCTM();
    if (!matrix) return;
    const local = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    set({ x: (local.x - origin[0]) / scale, y: (origin[1] - local.y) / scale });
  };

  return (
    <Notebook question="Where does the growing distance ball first meet the line?" reset={reset}
      controls={<>
        <Range label="Grow the distance ball" value={radius} min={0} max={6} step={0.01} onChange={(r) => set({ radius: r, contact: 0 })} format={f} />
        <div className="nb-row">
          <button onClick={() => set({ contact: 1 })}>First contact</button>
          <button onClick={() => set(state.pin ? { pin: 0 } : { pin: state.norm + 1, pinX: state.x, pinY: state.y, pinRadius: radius })}>{state.pin ? "Clear pinned outline" : "Pin outline"}</button>
        </div>
        <Choices label="Distance rule" options={["Euclidean ℓ₂", "Max ℓ∞", "Manhattan ℓ₁"]} value={state.norm} onChange={(index) => set({ norm: index })} />
        <Range label="Line slope" value={state.slope} min={-1} max={1} step={0.01} onChange={(slope) => set({ slope })} />
        {tied && reached && <Range label="Move along the closest segment" value={state.probe} min={0} max={1} step={0.05} onChange={(probe) => set({ probe })} />}
        <details><summary>Move the point or line</summary>
          <Range label="Target x" value={state.x} min={1} max={3} step={0.05} onChange={(x) => set({ x })} />
          <Range label="Target y" value={state.y} min={0.5} max={2} step={0.05} onChange={(y) => set({ y })} />
          <Range label="Line intercept" value={state.offset} min={-1} max={1} step={0.05} onChange={(offset) => set({ offset })} />
        </details>
      </>}
      reading={<p>{reached ? (tied ? <>The first contact runs from {pair(a)} to {pair(b)}. At {pair(probe)} the chosen distance is {f(first)} and the Euclidean distance is {f(lpNorm([probe[0] - target[0], probe[1] - target[1]], 2))}.</> : <>The closest point is {pair(a)}, at distance {f(first)}.</>) : <>Radius {f(radius)} leaves a gap. First contact needs radius {f(first)}.</>} The Euclidean foot is {pair(foot)}.</p>}
      working={<p>Write the line as n · z = c, with n = (−slope, 1). For target t the ball first reaches the line when its support in direction n equals |c − n · t|. The radius is |c − n · t| / ‖n‖<sub>dual</sub>. A circle touches at the orthogonal projection. A polygon can meet the line along a face.</p>}>
      <svg viewBox="0 0 420 290" role="img" aria-label="Distance ball around the draggable target with a feasible line, Euclidean foot and the highlighted first contact set."
        onPointerMove={move} onLostPointerCapture={() => { drag.current = null; }}>
        <defs><clipPath id="projection-window"><rect x="4" y="4" width="412" height="260" /></clipPath></defs>
        <g clipPath="url(#projection-window)">
          {Array.from({ length: 17 }, (_, i) => <line key={i} x1={px(i - 8)} x2={px(i - 8)} y1="0" y2="264" stroke={i === 8 ? "#b0a293" : "#d6c6b4"} />)}
          {Array.from({ length: 11 }, (_, i) => <line key={i} x1="4" x2="416" y1={py(i - 5)} y2={py(i - 5)} stroke={i === 5 ? "#b0a293" : "#d6c6b4"} />)}
          {!!state.pin && <polygon points={outline(norms[state.pin - 1], state.pinRadius, [state.pinX, state.pinY])} fill="none" stroke="#786e61" strokeWidth="2" strokeDasharray="2 5" />}
          {state.norm !== 0 && <circle cx={px(target[0])} cy={py(target[1])} r={scale * firstEuclidean} fill="none" stroke="#786e61" strokeDasharray="7 4" />}
          <polygon points={outline(norm, radius, target)} fill="#d58c7240" stroke="#9f3e2b" strokeWidth="2.5" />
          <line x1="0" x2="420" y1={py(state.slope * (-origin[0] / scale) + state.offset)} y2={py(state.slope * ((420 - origin[0]) / scale) + state.offset)} stroke="#382e27" strokeWidth="2" />
          <line x1={px(target[0])} y1={py(target[1])} x2={px(foot[0])} y2={py(foot[1])} stroke="#382e27" strokeDasharray="4 4" />
          <path d={`M ${px(foot[0]) - 5} ${py(foot[1])} l 5 -5 l 5 5 l -5 5 Z`} fill="#f3eadb" stroke="#382e27" strokeWidth="2" />
          {reached && <>
            <line x1={px(a[0])} y1={py(a[1])} x2={px(b[0])} y2={py(b[1])} stroke="#9f3e2b" strokeWidth="6" />
            {[a, b].map(([x, y], i) => <circle key={i} cx={px(x)} cy={py(y)} r="5" fill="#9f3e2b" />)}
            {tied && <circle cx={px(probe[0])} cy={py(probe[1])} r="4" fill="#f3eadb" stroke="#382e27" />}
          </>}
          <g onPointerDown={(event) => {
            drag.current = event.pointerId;
            event.currentTarget.setPointerCapture(event.pointerId);
          }} style={{ touchAction: "none", cursor: "grab" }}>
            <circle cx={px(target[0])} cy={py(target[1])} r="27" fill="transparent" />
            <circle cx={px(target[0])} cy={py(target[1])} r="8" fill="#f3eadb" stroke="#382e27" strokeWidth="2" />
            <circle cx={px(target[0])} cy={py(target[1])} r="3" fill="#9f3e2b" />
          </g>
          <text x={px(target[0]) + 13} y={py(target[1]) - 13} fontSize="15" pointerEvents="none">Drag target</text>
        </g>
        <text x="10" y="284" fontSize="16">◇ Euclidean foot</text>
        <text x="190" y="284" fontSize="16" fill="#9f3e2b">━ First contact</text>
      </svg>
    </Notebook>
  );
}
