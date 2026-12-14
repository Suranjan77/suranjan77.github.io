"use client";

import { memo, useId, type PointerEvent } from "react";
import { Notebook, Range, useExperiment } from "@/viz/kit/Notebook";
import { neighbourFixture, scaledNeighbours } from "./model";

type Coordinate = `p${number}${"x" | "y"}`;
const keyFor = (i: number, axis: "x" | "y"): Coordinate => `p${i}${axis}`;
const edits = Object.fromEntries(neighbourFixture.flatMap((point, i) => (["x", "y"] as const).map(axis => [keyFor(i, axis), [point[axis], -2.6, 2.6, .01] as const]))) as Record<Coordinate, readonly [number, number, number, number]>;
const spec = { ...edits, x: [0, -2.6, 2.6, .01], y: [0, -2.6, 2.6, .01], k: [3, 1, 13, 1], scale: [1, .35, 2, .05], point: [2, 0, 12, 1], distant: [0, 0, 1, 1], regions: [0, 0, 1, 1] } as const;
const presets = [{}, { x: .02 }, { k: 4 }, { distant: 1 }, { scale: .4 }];
const idOf = (index: number) => String.fromCharCode(65 + index);
const classOf = (value: number) => value ? "B" : "A";
const px = (x: number) => 168 + x * 47;
const py = (y: number) => 155 - y * 47;

const Region = memo(function Region({ coordinates, k, scale }: { coordinates: string; k: number; scale: number }) {
  const points = coordinates.split(" ").map((pair, i) => {
    const [x, y] = pair.split(",").map(Number);
    return { x, y, c: neighbourFixture[i]?.c ?? 1 };
  });
  const grid = 28;
  const width = 278 / grid;
  const region = Array.from({ length: grid ** 2 }, (_, i) => {
    const x = 29 + i % grid * width, y = 16 + Math.floor(i / grid) * width;
    const vote = scaledNeighbours(points, (x + width / 2 - px(0)) / 47, (py(0) - y - width / 2) / 47, k, scale);
    return vote.label === 1 ? `M${x} ${y}h${width}v${width}h-${width}Z` : "";
  }).join("");
  return <path d={region} fill="#eacbb9" />;
});

export default function Explorer() {
  const clip = useId();
  const { state, set, reset } = useExperiment<keyof typeof spec | Coordinate>(spec, presets);
  const edited = neighbourFixture.map((point, i) => ({ ...point, x: state[keyFor(i, "x")], y: state[keyFor(i, "y")] }));
  if (state.distant) edited.push({ x: 2.62, y: 2.62, c: 1 });
  const selected = Math.min(state.point, edited.length - 1);
  const k = Math.min(state.k, edited.length);
  const vote = scaledNeighbours(edited, state.x, state.y, k, state.scale);
  const selectedPoint = edited[selected];
  const focus = vote.ordered.slice(Math.max(0, k - 2), Math.min(edited.length, k + 2));
  const coordinates = edited.map(point => `${point.x},${point.y}`).join(" ");
  function position(event: PointerEvent<SVGSVGElement>) {
    const svg = event.currentTarget;
    const transform = svg.getScreenCTM()?.inverse();
    if (!transform) return;
    const local = new DOMPoint(event.clientX, event.clientY).matrixTransform(transform);
    return { x: (local.x - px(0)) / 47, y: (py(0) - local.y) / 47 };
  }
  const centerX = px(state.x);
  const centerY = py(state.y);
  const equalBoundary = vote.ordered.filter(i => vote.distances[i] === vote.radius);

  return <Notebook question="Which points switch places when the query crosses the equal-distance line?" reset={reset}
    controls={<>
      <Range label="Move the query horizontally" value={state.x} min={-2.6} max={2.6} step={.01} onChange={x => set({ x })} />
      <Range label="Move the query vertically" value={state.y} min={-2.6} max={2.6} step={.01} onChange={y => set({ y })} />
      <Range label="Neighbours counted (k)" value={k} min={1} max={edited.length} step={1} onChange={k => set({ k })} />
      <Range label="Horizontal feature scale" value={state.scale} min={.35} max={2} step={.05} onChange={scale => set({ scale })} />
      <label>Inspect point <select value={selected} onChange={event => set({ point: Number(event.target.value) })}>
        {edited.map((point, i) => <option key={i} value={i}>{idOf(i)} · class {classOf(point.c)}</option>)}
      </select></label>
      {selected < neighbourFixture.length && <details><summary>Edit this point</summary>
        <Range label={`${idOf(selected)} horizontal`} value={selectedPoint.x} min={-2.6} max={2.6} step={.01} onChange={x => set({ [keyFor(selected, "x")]: x })} />
        <Range label={`${idOf(selected)} vertical`} value={selectedPoint.y} min={-2.6} max={2.6} step={.01} onChange={y => set({ [keyFor(selected, "y")]: y })} />
      </details>}
      <button aria-pressed={Boolean(state.regions)} onClick={() => set({ regions: 1 - state.regions })}>{state.regions ? "Hide sampled decision regions" : "Show sampled decision regions"}</button>
      <button aria-pressed={Boolean(state.distant)} onClick={() => set({ distant: 1 - state.distant })}>{state.distant ? "Remove distant point M" : "Add distant point M"}</button>
    </>}
    reading={<><p><strong>{classOf(vote.label)}</strong> wins · A {vote.votes[0]} and B {vote.votes[1]}.</p>
      <p>Point {idOf(selected)} is {vote.distances[selected].toFixed(3)} units away and {vote.neighbours.includes(selected) ? "inside the vote" : "outside the vote"}. {equalBoundary.length > 1 && `Equal cut distance: ${equalBoundary.map(idOf).join(", ")}. Earlier row IDs enter first.`}</p></>}
    working={<p>Rank d = √((s(xᵢ − x))² + (yᵢ − y)²). Take only the first k rows, with ties ordered alphabetically by stable point ID. Vote once per row. If vote counts tie, use the nearest member of the tied classes. The dashed ellipse is the cutoff in the original feature coordinates, so every point on it shares the same scaled distance.</p>}>
    <figure>
      <figcaption>Drag the crosshair. Circles are class A, squares are class B. The rows around the cut stay visible below. {Boolean(state.regions) && "Decision regions are sampled for context; the ranks and cutoff use exact distances."}</figcaption>
      <svg viewBox="0 0 336 308" role="img" aria-label={`Query at (${state.x}, ${state.y}); ordered neighbours ${vote.neighbours.map(idOf).join(", ")}.`}
        onPointerDown={event => { const point = position(event); if (point && Math.abs(point.x) <= 2.85 && Math.abs(point.y) <= 2.85) { event.currentTarget.setPointerCapture(event.pointerId); set(point); } }}
        onPointerMove={event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) { const point = position(event); if (point) set(point); } }} style={{ touchAction: "none", cursor: "crosshair" }}>
        <defs><clipPath id={clip}><rect x="29" y="16" width="278" height="278" /></clipPath></defs>
        <rect x="29" y="16" width="278" height="278" fill={state.regions ? "#e2e9d8" : "#fff9eb"} stroke="#a8998a" />
        {Boolean(state.regions) && <Region coordinates={coordinates} k={k} scale={state.scale} />}
        {[-2, -1, 0, 1, 2].map(n => <g key={n} stroke="#d9ccbb"><line x1={px(n)} x2={px(n)} y1="16" y2="294" /><line x1="29" x2="307" y1={py(n)} y2={py(n)} /></g>)}
        <g clipPath={`url(#${clip})`}>
          <ellipse cx={centerX} cy={centerY} rx={47 * vote.radius / state.scale} ry={47 * vote.radius} fill="#25594e" fillOpacity=".08" stroke="#25594e" strokeWidth="1.6" strokeDasharray="5 4" />
          {vote.neighbours.map(i => <line key={i} x1={centerX} y1={centerY} x2={px(edited[i].x)} y2={py(edited[i].y)} stroke="#74695a" />)}
        </g>
        {edited.map((point, i) => <g key={i} transform={`translate(${px(point.x)},${py(point.y)})`}>
          {i === selected && <circle r="9" fill="none" stroke="#a44a34" strokeWidth="1.6" />}
          {point.c ? <rect x="-4.4" y="-4.4" width="8.8" height="8.8" fill="#a44a34" /> : <circle r="4.5" fill="#25594e" />}
          <text x="8" y="-6" fontSize="14">{idOf(i)}</text>
        </g>)}
        <circle cx={centerX} cy={centerY} r="7" fill="#fff9eb" stroke="#382e27" strokeWidth="1.6" />
        <path d={`M ${centerX - 11} ${centerY} h 22 M ${centerX} ${centerY - 11} v 22`} stroke="#382e27" strokeWidth="1.6" />
      </svg>
      <table><thead><tr><th>Rank</th><th>Point</th><th>Distance</th><th>Vote</th></tr></thead><tbody>{focus.map(i => {
        const rank = vote.ordered.indexOf(i) + 1;
        return <tr key={i} style={rank === k + 1 ? { borderTop: "2px dashed #382e27" } : undefined}>
          <td>{rank}</td><td>{idOf(i)} · {classOf(edited[i].c)}</td><td>{vote.distances[i].toFixed(3)}</td><td>{rank <= k ? "Counted" : "Outside"}</td>
        </tr>;
      })}</tbody></table>
      <details><summary>Full distance order</summary><ol>{vote.ordered.map(i => <li key={i}>{idOf(i)} · {vote.distances[i].toFixed(3)} · {vote.neighbours.includes(i) ? "Counted" : "Outside"}</li>)}</ol></details>
    </figure>
  </Notebook>;
}
