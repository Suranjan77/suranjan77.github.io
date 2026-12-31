"use client";

import { Arrow } from "@/viz/kit/Arrow";
import { Choices, Figure, Handle, Lesson, More, Range, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { Thopa } from "@/viz/kit/Thopa";
import { bins, guidedFlow, scoreTips, spread, starts } from "./scores";
import styles from "./caricature.module.css";

const spec = { y: [0, -3, 3, .05], sep: [2, 0, 2, .05], cls: [1, 0, 1, 1], g: [2, 0, 4, .05], sample: [0, 0, 47, 1] } as const;
const presets = [{ g: 0 }, { g: 1 }, { g: 2 }, { sep: 0, g: 2 }, { g: 4 }];
const fmt = (n: number) => (Math.abs(n) < .0005 ? "0" : Number(n.toFixed(3)).toString()).replace("-", "−");
const two = (n: number) => fmt(Number(n.toFixed(2)));

/** Dots that would overlap are stacked. */
function pile(points: readonly number[], X: (v: number) => number, size: number) {
  const seen = new Map<number, number>();
  const dots = points.map(v => { const column = Math.round(X(v) / size), level = seen.get(column) ?? 0; seen.set(column, level + 1); return { x: column * size, level }; });
  return { dots, most: Math.max(...seen.values()) };
}

export default function Explorer() {
  const narrow = useNarrow();
  const { state, set, reset } = useExperiment(spec, presets);
  const { y, sep, cls, g, sample } = state;
  const v = scoreTips(y, sep, 1, cls, g);
  const change = v.conditional - v.unconditional, same = Math.abs(change) < .02;
  const kind = cls ? "tall" : "wide", more = cls ? "taller" : "wider";
  const base = guidedFlow(sep, cls, 0), guided = guidedFlow(sep, cls, g);
  const batches = [{ name: "no prompt", points: base, colour: "#5f776c" }, { name: `strength ${two(g)}`, points: guided, colour: "#a44a34" }];

  // Strength runs along the ground. What the prompt adds to the shape grows in a straight line with it.
  const p = narrow ? { x0: 38, unit: 63, floor: 196, size: 58 } : { x0: 74, unit: 124, floor: 306, size: 96 };
  const X = (at: number) => p.x0 + at * p.unit;
  const grown = (at: number) => 1 + .15 * Math.abs(change) * at;
  const stretch = (at: number): readonly [number, number] => cls ? [1, grown(at)] : [grown(at), 1];
  const head = (at: number) => p.floor - p.size * .955 * (cls ? grown(at) : 1);
  const fixed = [0, 1].filter(n => Math.abs(g - n) >= (narrow ? .75 : .7));
  const name = (n: number) => n ? `“${kind}”` : "no prompt";

  const crowd = narrow ? { x: 180, w: 162, y: [312, 382], dot: 7, room: 40 } : { x: 838, w: 152, y: [172, 334], dot: 9, room: 118 };
  const widest = Math.max(3, ...base.map(Math.abs), ...guided.map(Math.abs));
  const B = (at: number) => crowd.x + at / widest * crowd.w * .94;
  const piles = batches.map(batch => pile(batch.points, B, crowd.dot));
  // Both rows use one scale, so a tall column means more drawings in either of them.
  const lift = Math.min(crowd.dot, crowd.room / Math.max(...piles.map(p => p.most)));

  return <Lesson reset={reset} ask={`A model was asked to draw “a ${kind} drop”. Drag the dark drawing to the right to push it further than it was asked.`}
    working={<>
      <p>At each step the model works out two directions: one with no prompt, {fmt(v.unconditional)}, and one with the prompt, {fmt(v.conditional)}. The difference is what the prompt changed.</p>
      <p>Guidance takes the direction without a prompt and adds {two(g)} times the difference: {fmt(v.unconditional)} + {two(g)} × {fmt(change)} = <strong>{fmt(v.combined)}</strong>. Strength 0 ignores the prompt and 1 follows it. Above 1 goes past it. Some programs count from there and call it w = strength − 1.</p>
      <table><thead><tr><th>48 drawings</th><th>Below −0.5</th><th>Middle</th><th>Above 0.5</th><th>Spread</th></tr></thead><tbody>
        {batches.map(b => <tr key={b.name}><th>{b.name}</th>{bins(b.points).map((n, i) => <td key={i}>{n}</td>)}<td>{fmt(spread(b.points))}</td></tr>)}</tbody></table>
      <p>Drawing {sample + 1} starts at {fmt(starts[sample])}. It ends at {fmt(base[sample])} with no prompt and at {fmt(guided[sample])} with this strength. Both groups use the same 48 random starts and 12 steps of 0.15. The height or width of the drop here is only a picture of the number above.</p>
    </>}>
    <Figure size={narrow ? [360, 400] : [1000, 366]} label={`Prompt: a ${kind} drop. Strength ${two(g)}. Direction ${fmt(v.unconditional)} without the prompt, ${fmt(v.conditional)} with it, ${fmt(v.combined)} guided. Spread of 48 drawings: ${two(spread(base))} without, ${two(spread(guided))} with.`}>
      <path d={`M${X(-.42)} ${p.floor + 2}H${X(4.25)}`} stroke="#5c4b3c" strokeWidth={narrow ? 4 : 6} />
      {[0, 1, 2, 3, 4].map(n => <g key={n}><path d={`M${X(n)} ${p.floor}v10`} stroke="#5c4b3c" strokeWidth="3" /><text x={X(n)} y={p.floor + (narrow ? 25 : 31)} textAnchor="middle">{n}</text></g>)}
      {!!cls && !same && <path d={`M${X(-.2)} ${head(-.2)}L${X(4.2)} ${head(4.2)}`} stroke="#8a5a14" strokeWidth={narrow ? 2 : 3} strokeDasharray="4 8" strokeLinecap="round" />}
      {fixed.map(n => <g key={n}>
        <g data-tf={520} data-values={[X(n), p.floor, p.size, ...stretch(n), 0, narrow ? 1 : 0].join(" ")} />
        <g data-paper=""><Thopa x={X(n)} y={p.floor} size={p.size} gait="none" stretch={stretch(n)} opacity={.55} /></g>
        <text x={Math.max(narrow ? 36 : 50, X(n))} y={head(n) - (narrow ? n ? 9 : 16 : n ? 14 : 26)} textAnchor="middle" style={{ stroke: "#ebe1c9", strokeWidth: 5, paintOrder: "stroke" }}>{name(n)}</text></g>)}
      <g data-tf={520} data-values={[X(g), p.floor, p.size, ...stretch(g), 1, narrow ? 1 : 0].join(" ")} />
      <g data-paper=""><Thopa x={X(g)} y={p.floor} size={p.size} gait="none" stretch={stretch(g)} mood={g > 2.5 && !same ? "oops" : "idle"} /></g>
      <Handle x={X(g)} y={p.floor - p.size * .5} hit={narrow ? 30 : 52} axis="x" label="Strength of the guidance" now={g} min={0} max={4} text={two(g)}
        onDrag={to => set({ g: (to.x - p.x0) / p.unit })} onStep={by => set({ g: g + by * .1 })} />
      <Arrow from={[X(0), p.floor + (narrow ? 37 : 46)]} to={[X(1), p.floor + (narrow ? 37 : 46)]} color="#28584e" width={narrow ? 5 : 7} />
      <text x={X(1) + 10} y={p.floor + (narrow ? 42 : 53)} style={{ fill: "#28584e" }}>what the prompt changed</text>

      <text x={narrow ? 4 : crowd.x - crowd.w} y={narrow ? 262 : 24} className="is-strong">48 drawings, wide to tall</text>
      {batches.map((batch, row) => <g key={row}>
        <path d={`M${crowd.x - crowd.w} ${crowd.y[row]}h${2 * crowd.w}`} stroke="#8a7258" strokeWidth="2" />
        <g data-tf={521} data-values={[crowd.dot * .46, parseInt(batch.colour.slice(1), 16), sample, ...piles[row].dots.flatMap(dot => [dot.x, crowd.y[row] - crowd.dot * .6 - dot.level * lift])].join(" ")} />
        <g data-paper="">{piles[row].dots.map((dot, i) => <circle key={i} cx={dot.x} cy={crowd.y[row] - crowd.dot * .6 - dot.level * lift} r={crowd.dot * .46} fill={i === sample ? "#f0b64b" : batch.colour} stroke={i === sample ? "#231b16" : "none"} strokeWidth="2" />)}</g>
        <text x={crowd.x - crowd.w} y={crowd.y[row] + (narrow ? 15 : 24)}>{batch.name}</text>
        <text x={crowd.x + crowd.w} y={crowd.y[row] + (narrow ? 15 : 24)} textAnchor="end" className="is-quiet">spread {two(spread(batch.points))}</text>
      </g>)}
    </Figure>
    <div className="ls-below"><div className={styles.do}>
      {[0, 1, 2, 4].map(n => <button type="button" key={n} aria-pressed={g === n} onClick={() => set({ g: n })}>{["Ignore", "As asked", "Twice", "", "Four times"][n]}</button>)}
    </div>
    <Says><p>{same ? "The prompt changes nothing here, so pushing harder changes nothing either."
      : g < .025 ? "Strength 0 ignores the prompt." : Math.abs(g - 1) < .025 ? `Strength 1 is just what was asked: ${kind}.`
      : g < 1 ? "Between 0 and 1 the prompt is only partly followed." : <>The prompt made the drop {more}. Now it is <strong>{two(g)} times that much {more}</strong>. Guidance exaggerates the difference.</>}{" "}
      {!same && (spread(guided) < spread(base) * .85 ? "The price: the 48 drawings are more alike." : "")}</p></Says></div>
    <More>
      <Choices label="Prompt" options={["a wide drop", "a tall drop"]} value={cls} onChange={cls => set({ cls })} />
      <Range label="How different tall and wide are" value={sep} min={0} max={2} step={.05} onChange={sep => set({ sep })} format={two} />
      <Range label="How the drawing looks so far (− wide, + tall)" value={y} min={-3} max={3} step={.05} onChange={y => set({ y })} format={two} />
      <Range label="Follow one of the 48 drawings" value={sample + 1} min={1} max={48} step={1} onChange={i => set({ sample: i - 1 })} />
    </More>
  </Lesson>;
}
