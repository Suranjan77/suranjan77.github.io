"use client";

import { useId, useState } from "react";
import { Figure, Handle, Lesson, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { choose, error, oneRound, photo, settle, settled, wide, type Colour } from "./model";

const most = 6;
type Key = "k" | `${"r" | "b"}${number}`;
const starts = [[70, 225], [150, 225], [235, 30], [120, 60], [235, 235], [20, 200]] as const;
const spec = { k: [3, 1, most, 1], ...Object.fromEntries(starts.flatMap(([r, b], j) => [[`r${j}`, [r, 0, 255, .1]], [`b${j}`, [b, 0, 255, .1]]])) } as Record<Key, readonly [number, number, number, number]>;
const place = (colours: readonly Colour[]) => Object.fromEntries(colours.flatMap((c, j) => [[`r${j}`, c.r], [`b${j}`, c.b]])) as Partial<Record<Key, number>>;
const presets: Partial<Record<Key, number>>[] = [
  {},
  { k: 3, ...place([{ r: 36.1, b: 61.2 }, { r: 115, b: 145.6 }, { r: 207.6, b: 113.5 }]) },
  { k: 3, ...place([{ r: 235, b: 200 }, { r: 240, b: 80 }, { r: 35, b: 70 }]) },
  { k: 1 },
  { k: 6 },
];
const paint = ({ r, b }: Colour) => `rgb(${Math.round(r)} ${Math.round((r + b) / 2)} ${Math.round(b)})`;
const pigment = ({ r, b }: Colour) => (Math.round(r) << 16) + (Math.round((r + b) / 2) << 8) + Math.round(b);
const count = (n: number) => n.toLocaleString("en-GB");
const pixels = (n: number) => n === 1 ? "1 pixel" : `${n} pixels`;

export default function Explorer() {
  const narrow = useNarrow(), plotMask = useId();
  const { state, set, reset } = useExperiment<Key>(spec, presets);
  // Where the colours were before the last button, so the map can show how far they moved.
  const [before, setBefore] = useState<{ colours: Colour[]; error: number; rounds: number } | null>(null);
  const colours = Array.from({ length: state.k }, (_, j): Colour => ({ r: state[`r${j}`], b: state[`b${j}`] }));
  const chosen = choose(photo, colours), counts = colours.map((_, j) => chosen.filter(c => c === j).length);
  const now = Math.round(error(photo, colours)), still = settled(photo, colours), unused = counts.indexOf(0);
  const s = narrow ? { w: 360, h: 436, cell: 10.8, px: 2, py: 20, ox: 184, oy: 20, ocell: 10.8, mx: 40, my: 146, side: 280, dot: 3.2, r: 14 }
    : { w: 1000, h: 462, cell: 29, px: 0, py: 26, ox: 0, oy: 344, ocell: 11, mx: 552, my: 8, side: 424, dot: 5, r: 19 };
  const x = (r: number) => s.mx + r / 255 * s.side, y = (b: number) => s.my + s.side - b / 255 * s.side;
  const amount = (v: number) => Math.round(v / 255 * 100);

  function edit(patch: Partial<Record<Key, number>>) { setBefore(null); set(patch); }
  function go(next: Colour[], rounds: number) { setBefore({ colours, error: now, rounds }); set(place(next)); }

  const picture = (left: number, top: number, cell: number, fill: (i: number) => string) => photo.map((_, i) =>
    <rect key={i} x={left + i % wide * cell} y={top + Math.floor(i / wide) * cell} width={cell + .4} height={cell + .4} fill={fill(i)} shapeRendering="crispEdges" />);

  return (
    <Lesson reset={() => { setBefore(null); reset(); }} ask={`Redraw a photo with only ${state.k === 1 ? "one colour" : `${state.k} colours`}. On the map, every dot is a pixel. Press One round. Each pixel picks its nearest colour, and each colour moves to the middle of its pixels.`}
      working={<>
        <table><thead><tr><th>Colour</th><th>Red</th><th>Blue</th><th>Pixels</th></tr></thead><tbody>{colours.map((c, j) =>
          <tr key={j}><td>{j + 1}</td><td>{c.r.toFixed(1)}</td><td>{c.b.toFixed(1)}</td><td>{counts[j]}</td></tr>)}</tbody></table>
        <p>The distance from a pixel to a colour is √((red difference)² + (blue difference)²). The error is the average of the squared distances, now {count(now)}. A round can’t make it bigger: every pixel takes the nearest colour, and the average is the place with the smallest squared distances.</p>
      </>}>
      <Figure size={[s.w, s.h]} label={`A photo of ${photo.length} pixels redrawn in ${state.k === 1 ? "1 colour" : `${state.k} colours`}, beside a map of its pixels. The error is ${count(now)}.`}>
        <g data-tf={264} data-values={[s.w, s.h].join(" ")} />
        <text x={s.px} y={s.py - 7} className="is-strong">{state.k === 1 ? "in 1 colour" : `in ${state.k} colours`}</text>
        <g data-tf={260} data-values={[s.px, s.py, s.cell, wide, ...chosen.map(j => pigment(colours[j]))].join(" ")} />
        <g data-paper="">{picture(s.px, s.py, s.cell, i => paint(colours[chosen[i]]))}</g>
        <text x={narrow ? s.ox : s.ox + wide * s.ocell + 16} y={narrow ? s.oy - 7 : s.oy + 18} className="is-quiet">the photo</text>
        {picture(s.ox, s.oy, s.ocell, i => paint(photo[i]))}
        {!narrow && <><text x={wide * s.ocell + 16} y={s.oy + 60}>error <tspan className="is-strong" style={{ fontSize: 28 }}>{count(now)}</tspan></text></>}

        <defs><clipPath id={plotMask}><rect x={s.mx} y={s.my} width={s.side} height={s.side} /></clipPath></defs>
        <g data-tf={263} data-values={[s.mx, s.my, s.side, narrow ? 1 : 0].join(" ")} />
        <rect data-paper="" x={s.mx} y={s.my} width={s.side} height={s.side} fill="#fff9eb" stroke="#776656" strokeWidth="1.5" />
        <text x={s.mx + s.side - (narrow ? 44 : 53)} y={s.my + s.side - 9} textAnchor="end" className="is-quiet">more red →</text>
        <text transform={`translate(${s.mx + (narrow ? 16 : 22)} ${s.my + 8}) rotate(-90)`} textAnchor="end" className="is-quiet">more blue →</text>
        <g clipPath={`url(#${plotMask})`}>
          {photo.map((p, i) => { const colour = colours[chosen[i]]; return <g key={i}>
            <g data-tf={261} data-values={[x(p.r), y(p.b), x(colour.r), y(colour.b), pigment(colour), Number(i % 9 === 0)].join(" ")} />
            <line data-paper="" x1={x(p.r)} y1={y(p.b)} x2={x(colour.r)} y2={y(colour.b)} stroke={paint(colour)} strokeWidth="1" opacity=".55" />
          </g>; })}
          {photo.map((p, i) => <circle key={i} cx={x(p.r)} cy={y(p.b)} r={s.dot} fill={paint(p)} stroke="#382e27" strokeWidth=".6" />)}
          {before?.colours.map((c, j) => <g key={j}>
            <circle cx={x(c.r)} cy={y(c.b)} r="5" fill="none" stroke="#c0532f" strokeWidth="2" />
            <path d={`M${x(c.r)} ${y(c.b)}L${x(colours[j].r)} ${y(colours[j].b)}`} stroke="#c0532f" strokeWidth="2.5" strokeDasharray="7 5" />
          </g>)}
        </g>
        {colours.map((c, j) => <Handle key={j} x={x(c.r)} y={y(c.b)} hit={narrow ? 22 : 28} label={`Colour ${j + 1}`} text={`${amount(c.r)}% red and ${amount(c.b)}% blue, chosen by ${pixels(counts[j])}`}
          onDrag={to => edit({ [`r${j}`]: (to.x - s.mx) / s.side * 255, [`b${j}`]: (s.my + s.side - to.y) / s.side * 255 })}
          onStep={(dx, dy) => edit({ [`r${j}`]: c.r + dx * 4, [`b${j}`]: c.b + dy * 4 })}>
          <g data-tf={262} data-values={[s.r, pigment(c), counts[j], x(c.r), y(c.b)].join(" ")} />
          <g data-paper=""><circle r={s.r} fill={paint(c)} stroke="#fffaf0" strokeWidth="6" /><circle r={s.r + 3} fill="none" stroke="#382e27" strokeWidth="2.5" /></g>
          <text y={narrow ? 5 : 7} textAnchor="middle" className="is-strong" style={{ fill: c.r + c.b > 215 ? "#232127" : "#fffaf0" }}>{j + 1}</text>
        </Handle>)}
      </Figure>
      <div className="ls-below">
        <div className="ls-row">
          <button type="button" className="is-main" disabled={still} onClick={() => go(oneRound(photo, colours), 1)}>One round</button>
          <button type="button" disabled={still} onClick={() => { const end = settle(photo, colours); go(end.colours, end.rounds); }}>Until nothing moves</button>
          <button type="button" disabled={state.k <= 1} onClick={() => edit({ k: state.k - 1 })}>One colour fewer</button>
          <button type="button" disabled={state.k >= most} onClick={() => edit({ k: state.k + 1 })}>One more colour</button>
        </div>
        <Says>
          <p>{before && `${before.rounds === 1 ? "One round" : `${before.rounds} rounds`} took the error from ${count(before.error)} to `}{before ? <strong>{count(now)}</strong> : <>The error is <strong>{count(now)}</strong>.</>}{before && "."}{" "}
            {unused >= 0 ? `No pixel chose colour ${unused + 1}, so it can’t move.` : still ? "Nothing moves any more. It may not be the best picture, so drag a colour somewhere else and try again."
              : before ? "Some pixels may be nearer to another colour now, so press again." : "The smaller it is, the closer the picture is to the photo."}</p>
        </Says>
      </div>
    </Lesson>
  );
}
