"use client";

import { useRef, type PointerEvent } from "react";
import { Choices, Notebook, Range, useExperiment } from "@/viz/kit/Notebook";
import { scale, type Vec2 } from "@/viz/kit/math/vec";
import { experimentMatrices, powerIteration, probeDirection, probeImage } from "./model";

const spec = {
  degrees: [25, 0, 180, 0.1], matrix: [0, 0, 4, 1], pin: [-1, -1, 180, 0.1], iteration: [0, 0, 8, 1],
} as const;
const x = (value: number) => 200 + value * 49;
const y = (value: number) => 166 - value * 49;
const p = (point: Vec2) => `${x(point[0])},${y(point[1])}`;
const segment = (from: Vec2, to: Vec2) => `M${p(from)} L${p(to)}`;
const format = (n: number) => Math.abs(n) < 1e-12 ? "0" : Number(n.toPrecision(4)).toString();

export default function Explorer() {
  const { state, set, reset } = useExperiment(spec, [{}, { degrees: 90 }, { degrees: 90, matrix: 1 }, { matrix: 2 }, { matrix: 3 }, { matrix: 4 }]);
  const matrix = experimentMatrices[state.matrix];
  const initial = probeDirection(state.degrees);
  const iterations = powerIteration(matrix, initial, state.iteration);
  const v = iterations.at(-1)?.v ?? initial;
  const { image, along, across, parallel } = probeImage(matrix, v);
  const exact = state.matrix === 4 || Math.abs(across) < 1e-12;
  const collapsed = image[0] === 0 && image[1] === 0;
  const pin = probeDirection(state.pin);
  const normal: Vec2 = [-v[1], v[0]];
  const drag = useRef<number | null>(null);
  const turn = (event: PointerEvent<SVGSVGElement>) => {
    if (drag.current !== event.pointerId) return;
    const matrix = event.currentTarget.getScreenCTM();
    if (!matrix) return;
    const local = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    const dx = local.x - x(0);
    const dy = y(0) - local.y;
    if (Math.hypot(dx, dy) < 10) return;
    const angle = Math.atan2(dy, dx) * 180 / Math.PI;
    set({ degrees: angle < 0 ? angle + 180 : angle, iteration: 0 });
  };
  const tick = (m: number) => {
    const start: Vec2 = [parallel[0] + normal[0] * m, parallel[1] + normal[1] * m];
    return segment(start, [start[0] + v[0] * 0.08, start[1] + v[1] * 0.08]);
  };
  return (
    <Notebook question="Turn the diameter. When does the image stay on the same line?" reset={reset}
      controls={<>
        <Range label="Turn the diameter" value={state.degrees} min={0} max={180} step={0.1} onChange={(degrees) => set({ degrees, iteration: 0 })} format={(angle) => `${angle}°`} />
        <Choices label="Matrix" options={["diag(2, −1)", "diag(2, 0)", "Shear", "Quarter turn", "3I"]} value={state.matrix} onChange={(matrix) => set({ matrix, iteration: 0 })} />
        <div className="nb-row">
          <button onClick={() => set({ degrees: 0, iteration: 0 })}>Horizontal</button>
          <button onClick={() => set({ degrees: 90, iteration: 0 })}>Vertical</button>
          <button onClick={() => set({ pin: state.pin < 0 ? state.degrees : -1 })}>{state.pin < 0 ? "Pin starting line" : "Clear pin"}</button>
        </div>
        <div className="nb-row">
          <button disabled={state.iteration === 0} onClick={() => set({ iteration: state.iteration - 1 })}>Previous</button>
          <button disabled={collapsed || state.iteration >= 8} onClick={() => set({ iteration: state.iteration + 1 })}>Use image direction</button>
        </div>
      </>}
      reading={<p>After {state.iteration} normalised updates, the image has signed parallel component {format(along)} and perpendicular miss {format(across)}. {collapsed ? "Mapped to zero. The eigenvalue is zero and the image has no direction." : exact ? `The image stays on its line. Eigenvalue ${format(along)}${along < 0 ? " reverses direction." : "."}` : "The image leaves the line."}</p>}
      working={<p>For a unit vector v, write Av = (vᵀAv)v + r. The signed miss is v⊥ · Av, with v⊥ a counterclockwise quarter turn. If r vanishes, v is an eigenvector and vᵀAv is its eigenvalue. Normalised iteration for a symmetric matrix approaches the line of a unique largest-magnitude eigenvalue when the starting vector has a nonzero component on that line.</p>}>
      <svg viewBox="0 0 400 326" role="img" aria-label="Unit circle and draggable diameter, arrow for the matrix image, parallel component, and signed perpendicular miss."
        onPointerMove={turn} onLostPointerCapture={() => { drag.current = null; }}>
        <defs><marker id="eigen-tip" orient="auto" markerWidth="6" markerHeight="6" refX="5" refY="3"><path d="M0 0L6 3L0 6Z" fill="#9f3e2b" /></marker></defs>
        <path d="M35 166H365 M200 10V320" stroke="#c9b8a5" />
        <circle cx="200" cy="166" r="49" fill="none" stroke="#8c7963" />
        {state.pin >= 0 && <path d={segment(scale(pin, -3), scale(pin, 3))} stroke="#8c7963" strokeDasharray="4 6" />}
        <path d={segment(scale(v, -3), scale(v, 3))} stroke="#382e27" strokeWidth="1.5" />
        <path d={segment([0, 0], parallel)} stroke="#415f5b" strokeWidth="5" strokeDasharray="5 4" />
        <path d={segment(parallel, image)} stroke="#415f5b" strokeWidth="2.5" />
        {[-1, -0.5, 0, 0.5, 1].map((m) => Math.abs(m) <= Math.abs(across) + 0.1 && <path key={m} d={tick(m)} stroke="#415f5b" />)}
        {!collapsed && <path d={segment([0, 0], image)} stroke="#9f3e2b" strokeWidth="3" markerEnd="url(#eigen-tip)" />}
        <circle cx="200" cy="166" r={collapsed ? 7 : 3} fill={collapsed ? "#f3eadb" : "#382e27"} stroke="#382e27" strokeWidth="2" />
        <g onPointerDown={(event) => {
          drag.current = event.pointerId;
          event.currentTarget.setPointerCapture(event.pointerId);
        }} style={{ touchAction: "none", cursor: "grab" }}>
          <circle cx={x(v[0])} cy={y(v[1])} r="25" fill="transparent" />
          <circle cx={x(v[0])} cy={y(v[1])} r="7" fill="#f3eadb" stroke="#382e27" strokeWidth="2" />
        </g>
      </svg>
      <div className="nb-row">
        <span>○ Unit direction v</span>
        <span style={{ color: "#9f3e2b" }}>→ Image Av</span>
        <span style={{ color: "#415f5b" }}>┐ Perpendicular miss</span>
      </div>
    </Notebook>
  );
}
