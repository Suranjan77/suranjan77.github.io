"use client";

import { Choices, Figure, Lesson, More, Press, Range, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { Arrow } from "@/viz/kit/Arrow";
import { block, inputs } from "./experiment";
import styles from "./storeys.module.css";

const f = (x: number) => (Math.abs(x) < 1e-12 ? "0" : Math.abs(x) < .005 ? x.toExponential(1) : String(Number(x.toFixed(2)))).replace("-", "−");
const stages = [["x", "Goes in"], ["update", "Added by mixing"], ["u", "After mixing"], ["norm", "Rescaled"], ["correction", "Added alone"], ["y", "Comes out"]] as const;
const spec = {
  source: [2, 0, 2, 1], row: [0, 0, 2, 1], delta: [0, -2, 2, .1], causal: [1, 0, 1, 1], att: [1, 0, 1, 1], mlp: [1, 0, 1, 1],
} as const;
const presets = [{}, { causal: 0, delta: 1 }];
const words = [["the", "a"], ["cat", "dog"], ["sat", "ran"]] as const;
const list = (items: string[]) => items.length < 2 ? items.join("") : items.slice(0, -1).join(", ") + " and " + items.at(-1);

export default function Explorer() {
  const narrow = useNarrow();
  const { state: s, set, reset } = useExperiment(spec, presets);
  const trace = (d: number) => block(s.source, d, !!s.causal, !!s.att, !!s.mlp);
  const base = trace(0), live = trace(s.delta), row = live[s.row];
  const edited = s.delta !== 0;
  const word = (i: number) => words[i][i === s.source && edited ? 1 : 0];
  const changed = (i: number, key: "x" | "u" | "y") => live[i][key].some((n, j) => Math.abs(n - base[i][key][j]) > 1e-12);
  const reached = [0, 1, 2].filter(i => changed(i, "y"));

  // A house with one storey per word. The stairwell is where words mix.
  const g = narrow
    ? { left: 3, top: 42, h: 104, word: 8, ww: 78, stair: 91, sw: 72, mid: 167, out: 264, cw: 88, ch: 74, right: 357 }
    : { left: 24, top: 62, h: 126, word: 42, ww: 146, stair: 206, sw: 180, mid: 408, out: 748, cw: 206, ch: 96, right: 976 };
  const floor = (i: number) => g.top + (i + 1) * g.h;
  const bottom = floor(2);
  const stairX = g.stair + g.sw / 2;
  // The news travels as far as it is allowed, then stops.
  const middle = (i: number) => floor(i) - g.ch / 2 - 8;
  const highest = Math.min(s.source, ...reached), lowest = Math.max(s.source, ...reached);
  const walled = edited && Boolean(s.att) && s.source > 0 && highest === s.source;
  const pill = narrow ? { w: 52, h: 28 } : { w: 92, h: 42 };
  /** The parcel that carries the news. Its blank label is wide enough for the new word. */
  const parcel = narrow ? { w: 60, h: 44 } : { w: 102, h: 75 };
  /** What the stairwell does under floor i, and whether news went through it or was stopped by it. */
  const storey = (i: number) => {
    const kind = i === 2 ? 3 : !s.att ? 0 : s.causal ? 1 : 2;
    return [kind, floor(i), g.left, g.stair, g.sw, g.right, narrow ? 1 : 0, g.h,
      kind === 1 && edited && s.source <= i && lowest > i ? 1 : 0, walled && i === s.source - 1 ? 1 : 0,
      g.mid + g.cw + 34, g.out - 48, !narrow && s.mlp ? 1 : 0, changed(i, "y") ? 1 : 0].join(" ");
  };
  const swap = (i: number) => set(i === s.source ? { delta: edited ? 0 : 1 } : { source: i, delta: 1 });

  const card = (i: number, key: "u" | "y", x: number) => {
    const news = changed(i, key), y = floor(i) - g.ch - 8, mid = y + g.ch * .56, unit = narrow ? 6.5 : 9.5;
    return <g key={key + i}>
      <g data-tf={842} data-values={[x, y, g.cw, g.ch, news ? 1 : 0, mid, unit, narrow ? 10 : 22, narrow ? 1 : 0, key === "y" ? 1 : 0, ...live[i][key], ...base[i][key]].join(" ")} />
      <g data-paper=""><rect x={x} y={y} width={g.cw} height={g.ch} rx="3" fill={news ? "#f3c98b" : "#fff9eb"} stroke={news ? "#913e28" : "#776656"} strokeWidth={news ? 3.5 : 1.5} />
        <path d={`M${x + 10} ${mid}h${g.cw - 20}`} stroke="#8d7b69" />
        {live[i][key].map((v, j) => { const bx = x + g.cw * (.2 + j * .2) - (narrow ? 5 : 11), was = base[i][key][j]; return <g key={j}>
          <rect x={bx} y={mid - Math.max(0, v) * unit} width={narrow ? 10 : 22} height={Math.max(1.5, Math.abs(v) * unit)} fill={news ? "#913e28" : "#5f776c"} />
          {news && <path d={`M${bx - 3} ${mid - was * unit}h${narrow ? 16 : 28}`} stroke="#231b16" strokeWidth="2" />}
        </g>; })}</g>
      <text x={x + g.cw - 7} y={y + (narrow ? 14 : 19)} textAnchor="end" className={news ? "is-strong" : "is-quiet"} style={{ fontSize: narrow ? 12 : 16 }}>{news ? "changed" : "same"}</text>
    </g>;
  };

  return <Lesson reset={reset} ask={`Each word has its own floor, with the first word at the top. Press “${words[2][0]}” to change it and see which floors hear the news.`}
    working={<>
      <p>One layer updates each word twice. First it mixes in other words (attention). Then it works on each word alone (a small network called an MLP). Both times the result is added to what was there. The bars are the four numbers that stand for the word, and the short dark line marks the old value.</p>
      <Choices label="Follow one word" options={words.map((_, i) => word(i))} value={s.row} onChange={next => set({ row: next })} />
      <table className={styles.bars}><thead><tr><th>{word(s.row)}</th>{[1, 2, 3, 4].map(n => <th key={n}>{n}</th>)}</tr></thead>
        <tbody>{stages.map(([key, label]) => <tr key={key}><th>{label}</th>{row[key].map((v, j) => <td key={j}>
          <svg viewBox="0 0 80 16" aria-hidden="true"><path d="M40 0v16" stroke="#786554" /><path d={`M40 8h${v * 9}`} stroke={v < 0 ? "#9a452e" : "#335f55"} strokeWidth="8" /><path d={`M${40 + base[s.row][key][j] * 9} 1v14`} stroke="#382e27" strokeWidth="2" /></svg>{f(v)}</td>)}</tr>)}</tbody></table>
      {s.att ? <table><thead><tr><th>Share {word(s.row)} takes from</th>{words.map((_, i) => <th key={i}>{word(i)}</th>)}</tr></thead>
        <tbody>{row.weights.map((weights, i) => <tr key={i}><th>Head {i + 1}</th>{weights.map((v, j) => <td key={j}>{f(v)}</td>)}</tr>)}</tbody></table> : <p>Mixing is off, so it adds nothing.</p>}
      <p>Before each update a word’s numbers are shifted to average 0 and scaled to spread 1. Each head compares two of the four numbers, divides by √2 and turns the scores into shares. Working alone uses h = (larger of 0 and a − b, larger of 0 and c − d) = ({row.h.map(f).join(", ")}) and adds (h₂, h₁, −h₁, −h₂) / 2. All numbers were set by hand.</p>
    </>}>
    <Figure size={narrow ? [360, bottom + 16] : [1000, bottom + 26]} label={`Three floors, one for each word. ${edited ? `${words[s.source][0]} became ${words[s.source][1]}. Changed at the end: ${list(reached.map(word)) || "none"}.` : "Nothing has been changed."}`}>
      <svg x="0" y="0" width={narrow ? 360 : 1000} height={bottom + (narrow ? 16 : 26)}><g data-tf={856} data-values={[89, narrow ? 360 : 1000, bottom + (narrow ? 16 : 26), .5, 1].join(" ")} /></svg>
      <g data-tf={840} data-values={[g.left, g.top, g.right, bottom, g.stair, g.sw, narrow ? 1 : 0, narrow ? 22 : 35, narrow ? 5 : 6].join(" ")} />
      <g data-paper=""><path d={`M${g.left} ${g.top}H${g.right}V${bottom}H${g.left}Z`} fill="#efe2c6" stroke="none" />
        <rect x={g.stair} y={g.top} width={g.sw} height={3 * g.h} fill="#e0cfa8" />
        <path d={`M${g.left} ${g.top}H${g.right}`} stroke="#5c4b3c" strokeWidth={narrow ? 4 : 6} /></g>
      <text x={stairX} y={g.top - (narrow ? 6 : 8)} textAnchor="middle" className="is-strong">mix</text>
      <text x={g.mid + g.cw / 2} y={g.top - (narrow ? 6 : 8)} textAnchor="middle">after mixing</text>
      <text x={g.out + g.cw / 2} y={g.top - (narrow ? 6 : 8)} textAnchor="middle">{narrow ? "then alone" : "after working alone"}</text>
      {[0, 1, 2].map(i => <g key={i}>
        <g data-tf={841} data-values={storey(i)} />
        <g data-paper=""><path d={`M${g.left} ${floor(i)}H${g.stair}M${g.stair + g.sw} ${floor(i)}H${g.right}`} stroke="#5c4b3c" strokeWidth={narrow ? 4 : 6} />
        {i < 2 && (!s.att ? <path d={`M${g.stair} ${floor(i)}h${g.sw}`} stroke="#5c4b3c" strokeWidth={narrow ? 4 : 6} />
          : s.causal ? <g>
            {/* A trapdoor that only opens downwards. */}
            <path d={`M${g.stair} ${floor(i)}h${g.sw}`} stroke="#913e28" strokeWidth={narrow ? 9 : 14} />
            <path d={Array.from({ length: narrow ? 5 : 8 }, (_, n) => { const w = g.sw / (narrow ? 5 : 8); return `M${g.stair + n * w + w * .2} ${floor(i) + 4}l${w * .5} -8`; }).join("")} stroke="#f7ddb8" strokeWidth="2" />
            <path d={`M${g.stair + g.sw - (narrow ? 13 : 26)} ${floor(i) + 12}v${narrow ? 14 : 22}m-6 -7l6 7 6 -7`} fill="none" stroke="#913e28" strokeWidth="3" />
          </g> : <path d={`M${stairX - 24} ${floor(i) - 20}V${floor(i + 1)}m48 ${-g.h - 20}V${floor(i + 1)}${Array.from({ length: 6 }, (_, n) => `M${stairX - 24} ${floor(i) - 6 + n * g.h / 6}h48`).join("")}`} stroke="#8a5a14" strokeWidth={narrow ? 3 : 4.5} fill="none" />)}
        {!narrow && <path d={`M${g.mid + g.cw + 14} ${floor(i) - 54}h${g.out - g.mid - g.cw - 34}m-9 -7l9 7 -9 7`} stroke="#8a7258" strokeWidth="2.5" fill="none" />}</g>
        {card(i, "u", g.mid)}{card(i, "y", g.out)}
      </g>)}
      {words.map((_, i) => { const news = i === s.source && edited, y = floor(i) - g.ch - 8; return <Press key={i} label={news ? `Put ${words[i][0]} back` : `Change ${words[i][0]} to ${words[i][1]}`} pressed={news} onPress={() => swap(i)}>
        <g data-tf={844} data-values={[g.word, y, g.ww, g.ch, news ? 1 : 0, floor(i) - g.h + 3].join(" ")} />
        <rect data-paper="" x={g.word} y={y} width={g.ww} height={g.ch} rx="4" fill={news ? "#f3c98b" : "#fff9eb"} stroke={news ? "#913e28" : "#28584e"} strokeWidth="3.5" />
        <g data-ride=""><text x={g.word + g.ww / 2} y={y + g.ch * (news ? .7 : .48)} textAnchor="middle" className="is-strong" style={{ fontSize: narrow ? 21 : 33 }}>{word(i)}</text>
          {news ? <text x={g.word + g.ww / 2} y={y + g.ch * .32} textAnchor="middle" textDecoration="line-through" className="is-quiet">{words[i][0]}</text>
            : <text x={g.word + g.ww / 2} y={y + g.ch * .8} textAnchor="middle" style={{ fill: "#28584e", fontSize: narrow ? 12 : 16 }}>change</text>}</g>
      </Press>; })}
      <g pointerEvents="none"><g data-tf={843} data-values={[edited ? 1 : 0, s.source, stairX, middle(s.source), g.h, ...[0, 1, 2].map(i => edited && s.att && reached.includes(i) ? 1 : 0),
        walled ? 1 : 0, floor(s.source - 1) + (narrow ? 17 : 22), parcel.w, parcel.h, narrow ? 1 : 0, g.word + g.ww].join(" ")} />
      {edited && <g data-paper="" pointerEvents="none">
        {highest < s.source && <Arrow from={[stairX, middle(s.source)]} to={[stairX, middle(highest)]} color="#28584e" width={narrow ? 6 : 9} />}
        {lowest > s.source && <Arrow from={[stairX, middle(s.source)]} to={[stairX, middle(lowest)]} color="#28584e" width={narrow ? 6 : 9} />}
        {walled && <><path d={`M${stairX} ${middle(s.source)}V${floor(s.source - 1) + (narrow ? 17 : 24)}`} stroke="#913e28" strokeWidth={narrow ? 6 : 9} strokeDasharray={narrow ? "7 4" : "10 6"} />
          <path d={`M${stairX - 9} ${floor(s.source - 1) + (narrow ? 9 : 13)}l18 18m0 -18l-18 18`} stroke="#913e28" strokeWidth={narrow ? 4 : 5} strokeLinecap="round" /></>}
        <rect x={stairX - pill.w / 2} y={middle(s.source) - pill.h / 2} width={pill.w} height={pill.h} rx={pill.h / 2} fill="#f3c98b" stroke="#913e28" strokeWidth="3" />
      </g>}
      {edited && <text data-ride="" x={stairX} y={middle(s.source) + (narrow ? 5 : 8)} textAnchor="middle" className="is-strong" style={{ fontSize: narrow ? 16 : 24 }}>{words[s.source][1]}</text>}</g>
    </Figure>
    <div className="ls-below">
      <button type="button" aria-pressed={!s.causal} onClick={() => set({ causal: 1 - s.causal })}>Let words hear later ones</button>
      <Says><p>{!edited ? "Nothing has changed yet. Every word can listen to itself and to the words above it."
        : <><strong>{words[s.source][0]}</strong> became <strong>{words[s.source][1]}</strong>. {reached.length === 3 ? "All three floors came out different." : `Only ${list(reached.map(i => `“${word(i)}”`))} came out different.`}{" "}
          {!s.att ? "Mixing is off, so no floor hears about another." : !s.causal ? "With ladders in place of the hatches, news also goes up to earlier words." : s.source > 0 ? `The hatches open downwards only, so earlier words never hear the news.${s.source === 2 ? "" : ` It can still go down to “${word(2)}”.`}` : "News may always go down, to later words."}</>}</p></Says>
    </div>
    <More>
      <div className={styles.switches}><button type="button" aria-pressed={!!s.att} onClick={() => set({ att: 1 - s.att })}>Mixing {s.att ? "on" : "off"}</button>
        <button type="button" aria-pressed={!!s.mlp} onClick={() => set({ mlp: 1 - s.mlp })}>Working alone {s.mlp ? "on" : "off"}</button></div>
      <Range label={`How different the new “${words[s.source][0]}” is`} value={s.delta} min={-2} max={2} step={.1} onChange={delta => set({ delta })} format={f} />
      <p className={styles.wide}>The change adds this much to the first of the word’s four numbers ({inputs[s.source].map(f).join(", ")}).</p>
    </More>
  </Lesson>;
}
