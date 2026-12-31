"use client";

import { Choices, Figure, Lesson, More, Press, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { useView } from "@/viz/kit/useView";
import { attention, decode, keys, queries, values, words, type Pair } from "./experiment";
import "./attention.css";

const colors = ["#a34326", "#206458", "#685484", "#7d5b06"];
const fmt = (n: number) => (Math.abs(n) < 1e-12 ? "0" : Math.abs(n) < .001 ? n.toPrecision(2) : Number(n.toFixed(3)).toString()).replace("-", "−");
const pair = (v: Pair) => "(" + v.map(fmt).join(", ") + ")";
const percent = (w: number) => w > 0 && w < .005 ? "<1%" : `${Math.round(w * 100)}%`;
const list = (items: string[]) => items.length < 2 ? items.join("") : items.slice(0, -1).join(", ") + " and " + items.at(-1);

function parse(p: URLSearchParams) {
  const index = (key: string, fallback: number) => {
    const n = Number(p.get(key)?.trim() || fallback);
    return Number.isFinite(n) ? Math.round(Math.min(3, Math.max(0, n))) : fallback;
  };
  return { query: index("query", 1), token: index("token", 0),
    causal: p.has("causal") ? p.get("causal") === "true" : p.get("step") !== "2",
    k: decode(p.get("k"), keys).flat().join(","), v: decode(p.get("v"), values).flat().join(","),
    pin: p.get("pin")?.split(",").length === 6 ? p.get("pin")! : "" };
}

export default function Explorer() {
  const narrow = useNarrow();
  const [view, set] = useView(parse);
  const { token, query, causal, pin } = view;
  const k = decode(view.k, keys), v = decode(view.v, values);
  const { weights, logits, path, output } = attention(query, causal, k, v);
  const saved = pin.split(",").map(Number);
  const pinned = !!pin && saved.every((n, i) => Number.isFinite(n) && Math.abs(n) <= (i < 2 ? 4 : 1));
  const start = () => parse(new URLSearchParams());
  function update(which: "k" | "v", axis: 0 | 1, value: number) {
    const rows = (which === "k" ? k : v).map(row => [...row] as Pair);
    rows[token][axis] = value;
    set({ [which]: rows.flat().join(",") });
  }

  // A shelf of jugs, one for each word, over the cup of the chosen word.
  const jug = narrow ? { first: 48, step: 88, w: 78, h: 82, shelf: 106 } : { first: 160, step: 226, w: 148, h: 112, shelf: 146 };
  const cup = narrow ? { w: 92, h: 110, base: 320 } : { w: 150, h: 148, base: 432 };
  const jx = (j: number) => jug.first + j * jug.step;
  const cx = narrow ? Math.max(56, Math.min(304, jx(query))) : jx(query);
  const mouth = cup.base - cup.h - (narrow ? 8 : 10);
  const side = query === words.length - 1 ? -1 : 1;
  const shut = words.filter((_, j) => weights[j] === 0);
  const others = words.map((_, j) => j).filter(j => j !== query && weights[j] > 0).sort((a, b) => weights[b] - weights[a]);
  const pourWidth = (w: number) => Math.max(1.5, w * (narrow ? 34 : 60));
  const y0 = jug.shelf + (narrow ? 20 : 26), y1 = mouth + 26;
  const widths = weights.map(w => w ? pourWidth(w) : 0), full = widths.reduce((sum, n) => sum + n, 0);
  const streams = widths.map((wide, j) => ({ wide, from: jx(j), to: cx - full / 2 + widths.slice(0, j).reduce((sum, n) => sum + n, 0) + wide / 2 }));
  // Where each share starts in the cup, from the bottom up.
  const lows = weights.map((_, j) => weights.slice(0, j).reduce((sum, n) => sum + n, 0)), inner = cup.h - 16;
  const half = (share: number) => cup.w / 2 - 12 + share * 9;
  const plot = (n: number) => 150 + 32 * n;

  return <Lesson reset={() => set(start())}
    ask="On its own, “taps” could mean many things. Press a word to see how much of the other words is poured into it."
    working={<>
      <p>Each word asks with two numbers (its query) and answers with two numbers (its key). Multiply them in pairs, add, and divide by √2 to get a score. Raise e to each score and divide by the total. Those shares always add up to 1. A shut jug is left out before the total.</p>
      <div className="att-scroll"><table><thead><tr>{["Word", "Query", "Key", "Score", "Share", "What it pours", "Share × pour"].map(s => <th key={s}>{s}</th>)}</tr></thead>
        <tbody>{words.map((word, j) => <tr key={word}><th>{word}</th><td>{pair(queries[j])}</td><td>{pair(k[j])}</td><td>{weights[j] ? fmt(logits[j]) : "shut"}</td><td>{fmt(weights[j])}</td><td>{pair(v[j])}</td><td>{pair([weights[j] * v[j][0], weights[j] * v[j][1]])}</td></tr>)}</tbody></table></div>
      <p>The last column adds up to {pair(output)}. That is the new “{words[query]}”. What a word pours (its value) and how it answers (its key) can be changed separately here. In a real model both come from the same word.</p>
      <div className="att-scroll"><table><caption>The recipe for every word</caption><thead><tr><th>Cup</th>{words.map(w => <th key={w}>{w}</th>)}</tr></thead>
        <tbody>{words.map((word, i) => <tr key={word}><th>{word}</th>{attention(i, causal, k, v).weights.map((a, j) => <td key={j}>{fmt(a)}</td>)}</tr>)}</tbody></table></div>
      <p>The numbers were set by hand to show one way of mixing. A trained model learns them.</p>
    </>}>
    <Figure size={narrow ? [360, 332] : [1000, 446]} label={`The cup for ${words[query]}: ${words.map((w, j) => weights[j] ? `${percent(weights[j])} ${w}` : `no ${w}`).join(", ")}.`}>
      <g data-tf={820} data-values={[query, y0, y1, ...streams.flatMap(p => [p.from, p.to, p.wide])].join(" ")} />
      <g data-paper="">{streams.map(({ from, to, wide }, j) => wide > 0 && <path key={j} d={`M${from} ${y0}C${from} ${(y0 + y1) / 2} ${to} ${(y0 + y1) / 2 - 10} ${to} ${y1}`} fill="none" stroke={colors[j]} strokeWidth={wide} strokeOpacity=".88" />)}</g>
      <g data-tf={823} data-values={[narrow ? 4 : 30, narrow ? 356 : 970, jug.shelf, narrow ? 5 : 8].join(" ")} />
      <path data-paper="" d={`M${narrow ? 4 : 30} ${jug.shelf}H${narrow ? 356 : 970}`} stroke="#5c4b3c" strokeWidth={narrow ? 5 : 8} />
      {words.map((word, j) => { const open = weights[j] > 0, x = jx(j), top = jug.shelf - jug.h, lip = jug.w / 2; return <Press key={word} x={x} y={0} pressed={j === query}
        label={`Mix the cup for ${word}. ${open ? `${percent(weights[j])} comes from this jug now` : "This jug is shut"}`} onPress={() => set({ query: j, token: j })}>
        <g data-tf={821} data-values={[jug.w, jug.h, jug.shelf, open ? 1 : 0, j === query ? 1 : 0, narrow ? 1 : 0, j].join(" ")} />
        <g data-paper=""><path d={`M${-lip} ${top + 12}h${jug.w}l${narrow ? -6 : -12} ${jug.h - 14}h${-(jug.w - (narrow ? 12 : 24))}Z`} fill={open ? colors[j] : "#d9cbb4"} stroke={j === query ? "#231b16" : "#5c4b3c"} strokeWidth={j === query ? 5 : 2} strokeDasharray={open ? undefined : "6 5"} />
          <path d={`M${-lip - 3} ${top + 8}h${jug.w + 6}`} stroke="#5c4b3c" strokeWidth={open ? 4 : narrow ? 8 : 11} strokeLinecap={narrow ? "butt" : "round"} />
          <path d={`M-7 ${jug.shelf + 3}h14v${narrow ? 14 : 20}h-14Z`} fill="#5c4b3c" />
          <path d={open ? `M0 ${jug.shelf + 6}v-13` : `M-15 ${jug.shelf + 11}h30`} stroke="#d99a2b" strokeWidth="6" strokeLinecap="round" /></g>
        <text textAnchor="middle" y={top + jug.h * .5} className="is-strong" style={{ fill: open ? "#fffaf0" : "#4c3f34", fontSize: narrow ? 17 : 26 }}>{word}</text>
        <text textAnchor="middle" y={top + jug.h * .8} style={{ fill: open ? "#fffaf0" : "#4c3f34", fontSize: narrow ? 15 : 21 }}>{open ? percent(weights[j]) : "shut"}</text>
      </Press>; })}

      <g data-tf={823} data-values={[narrow ? 4 : 30, narrow ? 356 : 970, cup.base, narrow ? 4 : 6].join(" ")} />
      <path data-paper="" d={`M${narrow ? 4 : 30} ${cup.base}H${narrow ? 356 : 970}`} stroke="#5c4b3c" strokeWidth={narrow ? 4 : 6} />
      <g transform={`translate(${cx} ${cup.base - 4})`}>
        <g data-tf={822} data-values={[cx, query, cup.w, cup.h, narrow ? 1 : 0, ...weights].join(" ")} />
        <g data-paper=""><path d={`M${-cup.w / 2} ${-cup.h}h${cup.w}l-10 ${cup.h}h${-cup.w + 20}Z`} fill="#fffaf0" stroke="none" />
          {weights.map((w, j) => w > 0 && <path key={j} d={`M${-half(lows[j])} ${-lows[j] * inner - 2}h${2 * half(lows[j])}L${half(lows[j] + w)} ${-(lows[j] + w) * inner - 2}h${-2 * half(lows[j] + w)}Z`} fill={colors[j]} />)}
          <path d={`M${-cup.w / 2} ${-cup.h}l10 ${cup.h}h${cup.w - 20}l10 ${-cup.h}`} fill="none" stroke="#382e27" strokeWidth={narrow ? 3 : 5} strokeLinejoin="round" /></g>
        <g data-ride="">{weights.map((w, j) => w * inner > (narrow ? 17 : 24) && <text key={j} textAnchor="middle" y={-(lows[j] + w / 2) * inner + 4} className="is-strong" style={{ fill: "#fffaf0" }}>{words[j]}</text>)}</g>
      </g>
      <text x={cx + side * (cup.w / 2 + (narrow ? 8 : 20))} y={cup.base - cup.h * .5} textAnchor={side > 0 ? "start" : "end"}>the cup for
        <tspan x={cx + side * (cup.w / 2 + (narrow ? 8 : 20))} dy={narrow ? 21 : 32} className="is-strong" style={{ fontSize: narrow ? 19 : 28 }}>{words[query]}</tspan></text>
    </Figure>
    <div className="ls-below">
      <button type="button" aria-pressed={causal} onClick={() => set({ causal: !causal })}>Shut the jugs of later words</button>
      <Says><p>{others.length ? <>The cup for <strong>{words[query]}</strong> gets {percent(weights[query])} of itself and {list(others.map(j => `${percent(weights[j])} of “${words[j]}”`))}.</>
        : <><strong>{words[query]}</strong> only gets itself. Every other word comes later.</>}{" "}
        {shut.length && others.length ? `${list(shut.map(w => `“${w}”`))} ${shut.length > 1 ? "come later, so their jugs stay" : "comes later, so its jug stays"} shut.` : query === 1 && !causal ? "Even the words after it now have a say." : ""} This mixing is called attention.</p></Says>
    </div>
    <More label="Change what a word pours">
      <div className="att-numbers">
        <svg viewBox="0 0 300 300" role="img" aria-label={`${words.map((w, j) => `${w} pours ${pair(v[j])}`).join("; ")}. The mix is at ${pair(output)}.`}>
          {[-4, -2, 0, 2, 4].map(n => <g key={n}><path d={`M22 ${plot(n)}H278M${plot(n)} 22V278`} stroke={n ? "#cdbb9f" : "#775f47"} />
            {n !== 0 && <><text x={plot(n)} y="294" textAnchor="middle">{fmt(n)}</text><text x="15" y={plot(-n) + 5} textAnchor="end">{fmt(n)}</text></>}</g>)}
          {weights.map((w, j) => <line key={j} x1={plot(path[j][0])} y1={plot(-path[j][1])} x2={plot(path[j + 1][0])} y2={plot(-path[j + 1][1])} stroke={colors[j]} strokeWidth="5" strokeLinecap="round" opacity={w ? 1 : 0} />)}
          {pinned && <circle cx={plot(saved[0])} cy={plot(-saved[1])} r="12" fill="none" stroke="#382e27" strokeDasharray="3 3" strokeWidth="2" />}
          {v.map(([a, b], j) => <g key={j}><circle cx={plot(a)} cy={plot(-b)} r={j === token ? 14 : 11} fill={weights[j] ? colors[j] : "#fff9ea"} stroke={colors[j]} strokeWidth="2.5" />
            <text x={plot(a)} y={plot(-b) + 5} textAnchor="middle" fill={weights[j] ? "#fffaf0" : colors[j]}>{words[j][0]}</text></g>)}
          <path d={`M${plot(output[0])} ${plot(-output[1]) - 9}l9 9 -9 9 -9 -9Z`} fill="#231b16" stroke="#fff9ea" strokeWidth="2" />
        </svg>
        <div className="nb-stack">
          <Choices label="Word to change" options={words} value={token} onChange={next => set({ token: next })} />
          <p>What each word pours is a place on this map. The black diamond is the mix, now at <strong>{pair(output)}</strong>.{" "}
            {weights[token] === 0 ? `The jug for ${words[token]} is shut, so moving it changes nothing.` : `Move ${words[token]} by 1 and the mix moves by ${fmt(weights[token])}. The shares stay the same.`}</p>
          <div className="att-ranges">
            <Range label="Pours, sideways" value={v[token][0]} min={-4} max={4} step={.1} onChange={n => update("v", 0, n)} format={fmt} />
            <Range label="Pours, up" value={v[token][1]} min={-4} max={4} step={.1} onChange={n => update("v", 1, n)} format={fmt} />
            <Range label="Answers, first number" value={k[token][0]} min={-4} max={4} step={.1} onChange={n => update("k", 0, n)} format={fmt} />
            <Range label="Answers, second number" value={k[token][1]} min={-4} max={4} step={.1} onChange={n => update("k", 1, n)} format={fmt} />
          </div>
          <p>“Answers” decides the share. “Pours” decides what goes in.</p>
          <div className="nb-row">
            <button type="button" onClick={() => set({ ...start(), pin, k: [1 + Math.SQRT2 * Math.log(3), 0, ...keys.slice(1).flat()].join(",") })}>Give Rain three shares to one</button>
            <button type="button" onClick={() => set({ pin: pinned ? "" : [...output, ...weights].join(",") })}>{pinned ? "Remove the dashed copy" : "Keep a copy of this mix"}</button>
          </div>
        </div>
      </div>
    </More>
  </Lesson>;
}
