"use client";

import { memo, useId } from "react";
import { Figure, Handle, Lesson, More, Range, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { neighbourFixture, scaledNeighbours } from "./model";
import styles from "./neighbours.module.css";

type Coordinate = `p${number}${"x" | "y"}`;
const keyFor = (i: number, axis: "x" | "y"): Coordinate => `p${i}${axis}`;
const edits = Object.fromEntries(neighbourFixture.flatMap((point, i) => (["x", "y"] as const).map(axis => [keyFor(i, axis), [point[axis], -2.6, 2.6, .01] as const]))) as Record<Coordinate, readonly [number, number, number, number]>;
const spec = { ...edits, x: [0, -2.6, 2.6, .01], y: [0, -2.6, 2.6, .01], k: [3, 1, 13, 1], scale: [1, .35, 2, .05], edit: [0, 0, 1, 1], distant: [0, 0, 1, 1], regions: [0, 0, 1, 1] } as const;
const presets = [{}, { x: .06 }, { k: 4 }, { distant: 1 }, { scale: .4 }];
const nameOf = (index: number) => String.fromCharCode(65 + index);
const kinds = ["plum", "date"] as const;
const count = (n: number, kind: number) => `${n} ${kinds[kind]}${n === 1 ? "" : "s"}`;
const reach = 2.75;

/** What the vote would say at every place on the map. */
const Areas = memo(function Areas({ coordinates, k, scale }: { coordinates: string; k: number; scale: number }) {
  const points = coordinates.split(" ").map((pair, i) => {
    const [x, y] = pair.split(",").map(Number);
    return { x, y, c: neighbourFixture[i]?.c ?? 1 };
  });
  const grid = 32, width = 2 * reach / grid;
  const d = Array.from({ length: grid ** 2 }, (_, i) => {
    const x = i % grid * width - reach, y = Math.floor(i / grid) * width - reach;
    return scaledNeighbours(points, x + width / 2, -(y + width / 2), k, scale).label === 1 ? `M${x} ${y}h${width}v${width}h-${width}Z` : "";
  }).join("");
  return <path d={d} fill="#eacbb9" />;
});

function Fruit({ kind, size }: { kind: number; size: number }) {
  return kind ? <rect x={-size} y={-size} width={2 * size} height={2 * size} fill="#a44a34" /> : <circle r={size * 1.08} fill="#25594e" />;
}

export default function Explorer() {
  const clip = useId();
  const narrow = useNarrow();
  const { state, set, reset } = useExperiment<keyof typeof spec | Coordinate>(spec, presets);
  const points = neighbourFixture.map((point, i) => ({ ...point, x: state[keyFor(i, "x")], y: state[keyFor(i, "y")] }));
  if (state.distant) points.push({ x: 2.62, y: 2.62, c: 1 });
  const k = Math.min(state.k, points.length);
  const vote = scaledNeighbours(points, state.x, state.y, k, state.scale);
  const more = k < points.length ? scaledNeighbours(points, state.x, state.y, k + 1, state.scale) : null;
  const next = more && vote.ordered[k];
  const tied = next !== null && vote.distances[next] === vote.radius;

  // The map is a square. The queue stands beside it on a desktop and under it on a phone.
  const side = narrow ? 352 : 440, left = narrow ? 4 : 0, top = 4;
  const unit = side / (2 * reach);
  const px = (x: number) => left + side / 2 + x * unit;
  const py = (y: number) => top + side / 2 - y * unit;
  const limit = (value: number) => Math.max(-2.6, Math.min(2.6, value));
  const here = { x: px(state.x), y: py(state.y) };
  const row = narrow ? 0 : 420 / points.length;

  return <Lesson className={styles.lesson} reset={reset}
    ask="The green circles are plums and the red squares are dates. The gold ? is a fruit with no label. Drag it around the map and see what its nearest neighbours call it."
    working={<>
      <p>The distance to each fruit is d = √((s(xᵢ − x))² + (yᵢ − y)²), where s is the sideways stretch. Sort by distance and count the first k.</p>
      <p>When two fruits are equally far, the earlier letter goes first. When the vote is equal, the nearest of the tied kinds wins. The dashed ring passes through the last fruit that got a vote.</p>
      <table><thead><tr><th>Order</th><th>Fruit</th><th>Distance</th><th>Vote</th></tr></thead><tbody>{vote.ordered.map((i, rank) =>
        <tr key={i}><td>{rank + 1}</td><td>{nameOf(i)}, a {kinds[points[i].c]}</td><td>{vote.distances[i].toFixed(3)}</td><td>{rank < k ? "Counted" : "Not counted"}</td></tr>)}</tbody></table>
    </>}>
    <Figure size={narrow ? [360, 416] : [1000, 450]} label={`Map of plums and dates. The nearest ${k}: ${vote.neighbours.map(i => `${nameOf(i)}, a ${kinds[points[i].c]}`).join("; ")}.`}>
      <defs><clipPath id={clip}><rect x={left} y={top} width={side} height={side} /></clipPath></defs>
      <g data-tf={223} data-values={[left, top, side, Number(Boolean(state.regions))].join(" ")} />
      <rect data-paper="" x={left} y={top} width={side} height={side} fill={state.regions ? "#e2e9d8" : "#fff9eb"} stroke="#776656" strokeWidth="1.5" />
      <g clipPath={`url(#${clip})`}>
        {Boolean(state.regions) && <g transform={`translate(${px(0)} ${py(0)}) scale(${unit})`}><Areas coordinates={points.map(p => `${p.x},${p.y}`).join(" ")} k={k} scale={state.scale} /></g>}
        <g data-tf={220} data-values={[here.x, here.y, unit * vote.radius / state.scale, unit * vote.radius,
          ...points.flatMap((point, i) => [px(point.x), py(point.y), point.c, Number(vote.neighbours.includes(i))])].join(" ")} />
        <g data-paper="">
          <ellipse cx={here.x} cy={here.y} rx={unit * vote.radius / state.scale} ry={unit * vote.radius} fill="#f0b64b" fillOpacity=".16" stroke="#8a5a14" strokeWidth="2.5" strokeDasharray="8 6" />
          {vote.neighbours.map(i => <line key={i} x1={here.x} y1={here.y} x2={px(points[i].x)} y2={py(points[i].y)} stroke={points[i].c ? "#a44a34" : "#25594e"} strokeWidth="3" />)}
        </g>
      </g>
      <text x={left + side - 12} y={top + side - 10} textAnchor="end" className="is-quiet ls-halo">heavier →</text>
      <text transform={`translate(${left + (narrow ? 16 : 22)} ${top + 12}) rotate(-90)`} textAnchor="end" className="is-quiet ls-halo">sweeter →</text>

      {points.map((point, i) => {
        const counted = vote.neighbours.includes(i);
        const mark = <>
          <g data-tf={221} data-values={[point.c, counted ? 13 : 11].join(" ")} />
          <g data-paper=""><Fruit kind={point.c} size={counted ? 9 : 7} /></g>
          <text x={px(point.x) > left + side - 30 ? -17 : 17} y="-9" textAnchor={px(point.x) > left + side - 30 ? "end" : undefined} className={counted ? "is-strong ls-halo" : "ls-halo"}>{nameOf(i)}</text>
        </>;
        return state.edit && i < neighbourFixture.length
          ? <Handle key={i} x={px(point.x)} y={py(point.y)} label={`${nameOf(i)}, a ${kinds[point.c]}`} text={`${point.x.toFixed(2)} across, ${point.y.toFixed(2)} up`}
              onDrag={to => set({ [keyFor(i, "x")]: limit((to.x - px(0)) / unit), [keyFor(i, "y")]: limit((py(0) - to.y) / unit) })}
              onStep={(dx, dy) => set({ [keyFor(i, "x")]: point.x + dx * .1, [keyFor(i, "y")]: point.y + dy * .1 })}>{mark}</Handle>
          : <g key={i} transform={`translate(${px(point.x)} ${py(point.y)})`}>{mark}</g>;
      })}

      <Handle x={here.x} y={here.y} label="The unknown fruit" text={`${state.x.toFixed(2)} across, ${state.y.toFixed(2)} up. The vote says ${kinds[vote.label]}.`} hit={narrow ? 24 : 28}
        onDrag={to => set({ x: limit((to.x - px(0)) / unit), y: limit((py(0) - to.y) / unit) })}
        onStep={(dx, dy) => set({ x: state.x + dx * .1, y: state.y + dy * .1 })}>
        <g data-tf={222} data-values={[vote.label, narrow ? 12 : 15].join(" ")} />
        <circle data-paper="" r={narrow ? 12 : 15} fill="#ffd774" stroke="#382e27" strokeWidth="2.6" /><text y={narrow ? 5 : 7} textAnchor="middle" className="is-strong">?</text>
        <text y={state.y > 2 ? narrow ? 28 : 36 : narrow ? -18 : -23} textAnchor="middle" className="is-strong" style={{ paintOrder: "stroke", stroke: "#fff9eb", strokeWidth: 5, fill: vote.label ? "#8a3522" : "#1e4a41" }}>{kinds[vote.label]}</text>
      </Handle>

      {narrow ? <g transform="translate(0 388)">
        <rect x="4" y="-16" width={k * 26 + 4} height="34" fill="#f0b64b" fillOpacity=".35" stroke="#8a5a14" strokeDasharray="5 4" />
        {vote.ordered.map((i, rank) => <g key={i} transform={`translate(${19 + rank * 26} 0)`} opacity={rank < k ? 1 : .5}>
          <Fruit kind={points[i].c} size={5} />
        </g>)}
      </g> : <g transform="translate(530 14)">
        <text y="4" className="is-strong">Nearest first</text>
        <rect x="-12" y="14" width="440" height={k * row} fill="#f0b64b" fillOpacity=".26" />
        {vote.ordered.map((i, rank) => <g key={i} transform={`translate(0 ${14 + (rank + .5) * row})`} opacity={rank < k ? 1 : .62}>
          <g transform="translate(8 0)"><Fruit kind={points[i].c} size={7} /></g>
          <text x="30" y="6">{nameOf(i)}</text>
          <line x1="58" x2={58 + vote.distances[i] * 62} stroke={points[i].c ? "#a44a34" : "#25594e"} strokeWidth={rank < k ? 7 : 3} />
        </g>)}
        <path d={`M-12 ${14 + k * row}h440`} stroke="#8a5a14" strokeWidth="2.5" strokeDasharray="8 6" />
        <text x="428" y={k * row + 8} textAnchor="end" className="is-strong">{k} {k === 1 ? "vote" : "votes"}</text>
      </g>}
    </Figure>
    <div className="ls-below"><div className={styles.votes}>
      <button type="button" disabled={k <= 1} onClick={() => set({ k: k - 1 })}>One vote fewer</button>
      <span>{k} {k === 1 ? "vote" : "votes"}</span>
      <button type="button" disabled={k >= points.length} onClick={() => set({ k: k + 1 })}>One more vote</button>
    </div>
    <Says>
      <p>{count(vote.votes[0], 0)} and {count(vote.votes[1], 1)} in the ring, so it is called a <strong>{kinds[vote.label]}</strong>.{" "}
        {tied ? `${nameOf(vote.neighbours[k - 1])} and ${nameOf(next!)} are equally near. Move the ? a little to either side to swap who votes.`
          : more && (more.label !== vote.label ? `One more vote, from ${nameOf(next!)}, would change it to a ${kinds[more.label]}.` : `One more vote, from ${nameOf(next!)}, would not change that.`)}</p>
    </Says></div>
    <More>
      <Range label="Stretch the map sideways" value={state.scale} min={.35} max={2} step={.05} onChange={scale => set({ scale })} format={n => `× ${n.toFixed(2)}`} />
      <button type="button" aria-pressed={Boolean(state.regions)} onClick={() => set({ regions: 1 - state.regions })}>Colour the map by its answer</button>
      <button type="button" aria-pressed={Boolean(state.edit)} onClick={() => set({ edit: 1 - state.edit })}>Let me move the fruits</button>
      <button type="button" aria-pressed={Boolean(state.distant)} onClick={() => set({ distant: 1 - state.distant })}>Add a date far away (M)</button>
    </More>
  </Lesson>;
}
