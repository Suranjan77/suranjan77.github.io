"use client";

import { Choices, Figure, Handle, Lesson, More, Press, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { compareRows, lookup, names, project } from "./experiment";
import styles from "./room.module.css";

const f = (x: number | null) => x === null ? "undefined" : Number(x.toFixed(2)).toString().replace("-", "−");
const vector = (row: number[]) => "(" + row.map(f).join(", ") + ")";
const spec = { row: [0, 0, 5, 1], other: [1, 0, 5, 1], angle: [0, 0, 90, 1], scale: [1, 1, 2, 1], metric: [0, 0, 1, 1] } as const;
const presets = [{}, { angle: 90 }];
/** Which side of the word its name goes on the plan (0 is above), so that neighbours stay readable. */
const planSide = [0, -1, 1, 1, -1, 1];
/** Half the width of each painted thing, at size 1. */
const girth = [17, 22, 13, 24, 22, 13];

export default function Explorer() {
  const narrow = useNarrow(), small = narrow ? 1 : 0;
  const { state: s, set, reset } = useExperiment(spec, presets);
  const rows = lookup(s.scale);
  const other = s.row === s.other ? (s.row + 1) % rows.length : s.other;
  const pair = compareRows(rows[s.row], rows[other], s.angle);
  const ranking = rows.map((row, i) => {
    const result = compareRows(rows[s.row], row, s.angle);
    return { i, score: s.metric ? result.dot : result.cosine };
  }).filter(item => item.i !== s.row).sort((a, b) => (b.score ?? -Infinity) - (a.score ?? -Infinity));
  const widest = Math.max(1, ...ranking.map(item => Math.abs(item.score ?? 0)));
  const colour = (i: number) => i === s.row ? "#a44a34" : i === other ? "#25594e" : "#6e5d4e";

  // What you see. The first number is height, so it never changes as you walk round.
  const view = narrow ? { x: 180, floor: 196, u: 72, up: 82, top: 4, w: 352, h: 230, foot: 12, step: 8, big: 1.05, little: .74 }
    : { x: 290, floor: 360, u: 118, up: 155, top: 4, w: 572, h: 432, foot: 22, step: 16, big: 1.7, little: 1 };
  const spot = (i: number) => {
    const [up, across] = project(rows[i], s.angle);
    return { x: view.x + across * view.u, y: view.floor - up * view.up };
  };
  // The same field from above, with the place you look from.
  const plan = narrow ? { x: 180, y: 342, u: 48, left: 4, top: 240, w: 352, h: 252, big: .66, little: .52 }
    : { x: 740, y: 168, u: 76, left: 588, top: 4, w: 408, h: 432, big: 1.05, little: .8 };
  const turn = s.angle * Math.PI / 180, away = [Math.sin(turn), Math.cos(turn)], right = [Math.cos(turn), -Math.sin(turn)];
  const above = (i: number) => ({ x: plan.x + rows[i][1] * plan.u, y: plan.y - rows[i][2] * plan.u });
  const at = (out: number, along = 0) => ({ x: plan.x + (away[0] * out + right[0] * along) * plan.u, y: plan.y + (away[1] * out + right[1] * along) * plan.u });
  const viewer = at(2.75), glass = [at(2.2, -2.05), at(2.2, 2.05)];
  // The two compared words come last, and the one nearer to you stands in front.
  const near = (i: number) => rows[i][1] * away[0] - rows[i][2] * away[1];
  const compared = (i: number) => i === s.row || i === other;
  const order = [0, 1, 2, 3, 4, 5].sort((a, b) => Number(compared(a)) - Number(compared(b)) || near(a) - near(b));
  /** A sign hangs beside its word. Two words at one height hold their signs away from each other. */
  const sign = (i: number) => {
    const p = spot(i), twin = rows.findIndex((row, j) => j !== i && row[0] === rows[i][0]);
    const gap = twin < 0 ? 0 : p.x - spot(twin).x;
    const left = names[i] === "blank" || (twin >= 0 && (Math.abs(gap) < .01 ? rows[i][2] < rows[twin][2] : gap < 0));
    const half = names[i].length * (narrow ? 3.5 : 4.7) + (narrow ? 5 : 7);
    const x = p.x + (girth[i] * (compared(i) ? view.big : view.little) + (narrow ? 4 : 5) + half) * (left ? -1 : 1);
    const edge = view.w / 2 - half - 5;
    return { half, dx: Math.max(view.x - edge, Math.min(view.x + edge, x)) - p.x };
  };
  const stand = (i: number) => {
    const chosen = i === s.row, second = i === other, plate = sign(i);
    return [...rows[i], s.angle, view.x, view.floor, view.u, view.up, chosen ? 1 : second ? 2 : 0, i, view.foot, view.step, chosen || second ? view.big : view.little, plate.dx, plate.half, narrow ? 10.5 : 14].join(" ");
  };
  const together = pair.screen < .3, apart = pair.distance > .3;
  const look = (x: number, y: number) => set({ angle: Math.atan2(x - plan.x, y - plan.y) * 180 / Math.PI });

  return <Lesson reset={reset} ask={`Each word has a place in this field. The big picture shows what you see from the marker called “you”. Drag it round the field and watch ${names[s.row]} and ${names[other]}.`}
    working={<>
      <p>Each word is a row of three numbers: how high, how far across the front, and how far back. {names[s.row]} is {vector(rows[s.row])} and {names[other]} is {vector(rows[other])}. A real model uses hundreds of numbers, so every flat picture of them hides something.</p>
      <table><thead><tr><th>Word</th><th>Height</th><th>Across</th><th>Back</th></tr></thead><tbody>{[s.row, other].map(i =>
        <tr key={i}><th>{names[i]}</th>{rows[i].map((v, j) => <td key={j}>{f(v)}</td>)}</tr>)}
        <tr><th>Multiplied</th>{pair.terms.map((v, j) => <td key={j}>{f(v)}</td>)}</tr></tbody></table>
      <p>Add the multiplied numbers: the dot product is {f(pair.dot)}. Divide by both lengths, {f(Math.hypot(...rows[s.row]))} and {f(Math.hypot(...rows[other]))}, to get the cosine: {f(pair.cosine)}{pair.cosine === null ? ", because a row of zeros has no direction" : ""}. The view does not enter either sum.</p>
      <p>From the front you see “across”. From the side you see “back”. In between, at {s.angle}°, a word appears at across × cos {s.angle}° + back × sin {s.angle}°. The words and numbers here were set by hand.</p>
    </>}>
    <Figure size={narrow ? [360, 496] : [1000, 440]} label={`Field of words seen from ${s.angle} degrees. ${names[s.row]} and ${names[other]} look ${f(pair.screen)} apart and are ${f(pair.distance)} apart.`}>
      <g data-paper=""><rect x={view.x - view.w / 2} y={view.top} width={view.w} height={view.h} fill="#fff9eb" stroke="#5c4b3c" strokeWidth={narrow ? 3 : 5} />
        <path d={`M${view.x - view.w / 2} ${view.floor}h${view.w}V${view.top + view.h}h${-view.w}Z`} fill="#e3d0a9" stroke="#5c4b3c" /></g>
      {/* The hills slide past as you turn. */}
      <svg x={view.x - view.w / 2} y={view.top} width={view.w} height={view.h}><g data-tf={856} data-values={[89, view.w, view.h, .95 - .8 * s.angle / 90, 1].join(" ")} /></svg>
      <g data-tf={813} data-values={[s.angle, view.x, view.floor + view.foot, view.u, view.step, narrow ? 32 : 58].join(" ")} />
      {order.map(i => { const p = spot(i), chosen = i === s.row, second = i === other; return <g key={i}>
        <g data-tf={810} data-values={stand(i)} />
        <g data-paper=""><path d={`M${p.x} ${view.floor + view.foot + near(i) * view.step}V${p.y}`} stroke={colour(i)} strokeWidth={chosen || second ? 3 : 1.5} strokeOpacity={chosen || second ? 1 : .5} />
          {second ? <path d={`M${p.x} ${p.y - 13}l13 13 -13 13 -13 -13Z`} fill={colour(i)} /> : <circle cx={p.x} cy={p.y} r={chosen ? together ? 19 : 11 : 6} fill={chosen && together ? "none" : colour(i)} stroke={colour(i)} strokeWidth="4" />}</g>
      </g>; })}
      {order.map(i => { const p = spot(i), chosen = i === s.row, second = i === other, plate = sign(i); return <g key={i}>
        <g data-tf={815} data-values={stand(i)} />
        <text data-ride="" x={p.x + plate.dx} y={p.y + (narrow ? 2.5 : 4)} textAnchor="middle" className={chosen || second ? "is-strong" : undefined} style={{ fill: chosen || second ? colour(i) : "#54463a", stroke: "#fff9eb", strokeWidth: 4, paintOrder: "stroke" }}>{names[i]}</text>
      </g>; })}

      <svg x={plan.left} y={plan.top} width={plan.w} height={plan.h}><g data-tf={856} data-values={[88, plan.w, plan.h, narrow ? .2 : .6, .5].join(" ")} /></svg>
      <g data-tf={811} data-values={[s.angle, plan.x, plan.y, plan.u, small, rows[s.row][1], rows[s.row][2], rows[other][1], rows[other][2]].join(" ")} />
      <g data-paper=""><path d={`M${plan.x - 2 * plan.u} ${plan.y - 2 * plan.u}h${4 * plan.u}v${4 * plan.u}h${-4 * plan.u}Z`} fill="#e3d0a9" stroke="#8a7258" />
      <path d={`M${plan.x} ${plan.y + 2.75 * plan.u}A${2.75 * plan.u} ${2.75 * plan.u} 0 0 0 ${plan.x + 2.75 * plan.u} ${plan.y}`} fill="none" stroke="#8a5a14" strokeWidth="2.5" strokeDasharray="3 7" strokeLinecap="round" />
      <path d={`M${glass[0].x} ${glass[0].y}L${glass[1].x} ${glass[1].y}`} stroke="#5c4b3c" strokeWidth={narrow ? 3 : 5} />
      {[other, s.row].map(i => { const p = above(i), end = at(2.2, project(rows[i], s.angle)[1]); return <g key={i}>
        <path d={`M${p.x} ${p.y}L${end.x} ${end.y}`} stroke={colour(i)} strokeWidth="2.5" strokeDasharray={i === other ? "7 6" : undefined} />
        <circle cx={end.x} cy={end.y} r={narrow ? 4.5 : 6} fill={colour(i)} />
      </g>; })}</g>
      {rows.map((_, i) => { const p = above(i), big = compared(i), size = big ? plan.big : plan.little, side = planSide[i]; return <Press key={i} x={p.x} y={p.y} pressed={big} label={`Compare ${names[i]} with ${names[s.row]}`} onPress={() => i !== s.row && set({ other: i })}>
        <circle cy={narrow ? -5 : -8} r={narrow ? 16 : 21} fill="transparent" />
        <g data-tf={814} data-values={[i === s.row ? 1 : i === other ? 2 : 0, i, size].join(" ")} />
        <g data-paper="">{i === other ? <path d="M0 -10l10 10 -10 10 -10 -10Z" fill={colour(i)} /> : <circle r={big ? 8.5 : 5} fill={colour(i)} />}</g>
        <text x={side * (girth[i] * size + 6)} y={side ? narrow ? -3 : -6 : -43 * size - 6} textAnchor={side < 0 ? "end" : side ? "start" : "middle"} className={big ? "is-strong ls-halo" : "ls-halo"}>{names[i]}</text>
      </Press>; })}
      <text x={plan.left + 10} y={plan.top + (narrow ? 18 : 25)} className="is-strong ls-halo">from above</text>
      <text x={viewer.x + (s.angle < 45 ? narrow ? -22 : -32 : 0)} y={viewer.y + (s.angle < 45 ? 6 : narrow ? 30 : 42)} textAnchor={s.angle < 45 ? "end" : "middle"} className="is-strong ls-halo" style={{ fill: "#1f4a40" }}>you</text>
      <Handle x={viewer.x} y={viewer.y} hit={narrow ? 26 : 34} axis="x" label="Where you stand" now={s.angle} min={0} max={90} text={`${s.angle} degrees round from the front`}
        onDrag={to => look(to.x, to.y)} onStep={by => set({ angle: s.angle + by * 5 })}>
        <g data-tf={812} data-values={[s.angle, 2.75 * plan.u, narrow ? .82 : 1.2].join(" ")} />
        <g data-paper="" transform={`rotate(${-s.angle}) scale(${narrow ? .72 : 1})`}><circle r="20" fill="#28584e" stroke="#fffaf0" strokeWidth="3" /><path d="M0-12L10 7H-10Z" fill="#fffaf0" /></g>
      </Handle>
    </Figure>
    <Says><p>{together && apart ? <>{s.angle === 0 ? "From the front" : "From here"}, <strong>{names[s.row]}</strong> and <strong>{names[other]}</strong> land on {pair.screen < .02 ? "the same spot" : "almost the same spot"}. In the field they are {f(pair.distance)} steps apart, one behind the other.</>
      : <>From here, <strong>{names[s.row]}</strong> and <strong>{names[other]}</strong> look {f(pair.screen)} steps apart. In the field they are {f(pair.distance)} steps apart, wherever you stand.</>} Each word’s place is its embedding.</p></Says>
    <More label="Find the closest word">
      <Choices label="Start from" options={names} value={s.row} onChange={row => set({ row, other: row === other ? s.row : other })} />
      <fieldset className={styles.rank}><legend>Closest to {names[s.row]}, by all three numbers</legend>
        {ranking.map(({ i, score }) => <button type="button" key={i} aria-pressed={i === other} onClick={() => set({ other: i })}><span>{names[i]}</span>
          <span className={styles.bar}><i style={{ left: `${50 + Math.min(0, score ?? 0) / widest * 50}%`, width: `${Math.abs(score ?? 0) / widest * 50}%` }} /></span><span>{score === null ? "none" : f(score)}</span></button>)}
      </fieldset>
      <Choices label="Score by" options={["Direction only (cosine)", "Direction and length (dot product)"]} value={s.metric} onChange={metric => set({ metric })} />
      <button type="button" aria-pressed={s.scale === 2} onClick={() => set({ scale: 3 - s.scale })}>Make car’s numbers twice as big</button>
    </More>
  </Lesson>;
}
