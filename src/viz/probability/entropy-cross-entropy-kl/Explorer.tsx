"use client";

import { Choices, Figure, Handle, Lesson, More, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { compareModels, dividedModel } from "./experiment";

const DAYS = 8;
const data = [[0.5, 0.25, 0.25], [0.5, 0.5], [0.75, 0.25]];
const names = ["sun", "rain", "snow"];
const tints = ["#f0b64b", "#7fa9b8", "#cfd6da"];
const spec = { data: [0, 0, 2, 1], left: [38, 0, 300, 1], right: [94, 0, 300, 1] } as const;
const presets = [{}, { data: 1, left: 225 }, { data: 2, left: 150 }, { data: 1, left: 300 }];
const say = (n: number) => Number.isFinite(n) ? String(Number(n.toFixed(2))) : "∞";
const percent = (n: number) => `${Math.round(n * 100)}%`;

function Weather({ kind, r }: { kind: number; r: number }) {
  if (kind === 0) return <g stroke="#8a5a14" strokeWidth={r * .16}><circle r={r * .55} fill={tints[0]} />{[0, 45, 90, 135, 180, 225, 270, 315].map(a => <path key={a} transform={`rotate(${a})`} d={`M0 ${-r * .75}V${-r}`} />)}</g>;
  if (kind === 1) return <path d={`M0 ${-r}C${r * .3} ${-r * .4} ${r * .65} 0 ${r * .65} ${r * .35}A${r * .65} ${r * .65} 0 0 1 ${-r * .65} ${r * .35}C${-r * .65} 0 ${-r * .3} ${-r * .4} 0 ${-r}Z`} fill={tints[1]} stroke="#2f5a69" strokeWidth={r * .14} />;
  return <g stroke="#5b6870" strokeWidth={r * .2} strokeLinecap="round">{[0, 60, 120].map(a => <path key={a} transform={`rotate(${a})`} d={`M0 ${-r * .85}V${r * .85}M${-r * .28} ${-r * .75}L0 ${-r * .45}L${r * .28} ${-r * .75}`} fill="none" />)}</g>;
}

export default function Explorer() {
  const narrow = useNarrow();
  const { state, set, reset } = useExperiment(spec, presets);
  const p = data[state.data], two = p.length === 2;
  const left = two ? state.left : Math.min(state.left, state.right);
  const q = dividedModel(state.left, state.right, two);
  const { heights, reference, terms, entropy, total, kl } = compareModels(p, q);
  const extra = kl * DAYS, matched = kl < .0005;
  const days = p.flatMap((share, kind) => Array.from({ length: Math.round(share * DAYS) }, () => kind));

  const c = narrow ? { x: 6, w: 33, base: 214, bit: 25, pile: 317, coin: 40 } : { x: 20, w: 92, base: 268, bit: 36, pile: 876, coin: 82 };
  const wide = c.w * DAYS, top = narrow ? 22 : 30;
  const strip = { y: c.base + (narrow ? 62 : 72), h: narrow ? 40 : 46 };
  const cuts = two ? [left] : [left, state.right];
  const edges = [0, ...cuts.map(n => n / 300), 1];
  const move = (i: number, to: number) => {
    const n = Math.round(to);
    if (two) set({ left: n });
    else if (i === 0) set({ left: Math.min(n, state.right) });
    else set({ left, right: Math.max(n, left) });
  };
  const worst = terms.indexOf(Math.max(...terms));
  // The coins a matching plan would have saved, for all eight days. A tall pile is drawn with thinner coins.
  const pile = Math.min(24, extra), coin = Math.min(c.bit, (c.base - top - 4) / Math.max(1, pile));

  return (
    <Lesson reset={reset} ask="Each day’s weather is sent as a code. You plan the codes in advance: the weather you expect most gets the shortest one. Drag the edges in your plan and watch what each day costs."
      working={<>
        <p>A code planned for a chance q uses −log₂ q bits. Here is the plan against what happened.</p>
        <table><thead><tr><th>Weather</th><th>Really</th><th>Planned</th><th>Best code</th><th>Your code</th><th>Extra, on average</th></tr></thead>
          <tbody>{p.map((share, i) => <tr key={i}><th scope="row">{names[i]}</th><td>{percent(share)}</td><td>{percent(q[i])}</td><td>{say(reference[i])} bits</td><td>{say(heights[i])} bits</td><td>{say(terms[i])}</td></tr>)}</tbody></table>
        <p>Averaged over the days, the best possible code costs {say(entropy)} bits a day. That is the entropy. Your plan costs {say(total)}, the cross-entropy. The difference, {say(kl)}, is the KL divergence. It is never below zero: a code that is too short for one kind of weather must be too long for another.</p>
        <p>With a planned chance of 0 there is no code at all for that weather, so the cost is infinite.</p>
      </>}>
      <Figure size={narrow ? [360, 330] : [1000, 392]} label={`Cost of each of ${DAYS} days in bits. ${p.map((_, i) => `${names[i]}: ${say(heights[i])} each`).join(", ")}. Extra for all days: ${say(extra)} bits.`}>
        <g data-tf={590} data-values={[90, 0, 0, narrow ? 360 : 1000, narrow ? 330 : 392, .32].join(" ")} />
        <g data-tf={432} data-values={[c.x, c.base, c.w, DAYS, c.pile, c.coin, strip.y, strip.h].join(" ")} />
        {days.map((kind, day) => {
          const x = c.x + day * c.w, cost = heights[kind], fair = reference[kind];
          const shown = Math.min(cost, 5.4), h = c.bit;
          return <g key={day}>
            {/* One coin is one bit. The last coin can be a part of one. */}
            <g data-tf={430} data-values={[x + 5, c.base, c.w - 10, h, shown, fair].join(" ")} />
            <g data-paper="">{Array.from({ length: Math.ceil(Math.max(shown, fair) - 1e-9) }, (_, n) => {
              const paid = Math.min(1, Math.max(0, shown - n)), due = Math.min(1, Math.max(0, fair - n));
              const bar = (from: number, to: number, fill: string, dash = false) => to - from > .01 && <rect key={fill} x={x + 5} width={c.w - 10} y={c.base - (n + to) * h + 1.5} height={(to - from) * h - 3 > 1 ? (to - from) * h - 3 : 1} rx={narrow ? 4 : 7}
                fill={fill} stroke={dash ? "#7a6a5a" : "#3a2b1e"} strokeWidth={dash ? 1.4 : 1.5} strokeDasharray={dash ? "4 4" : undefined} />;
              return <g key={n}>{bar(0, Math.min(paid, due), "#e9c266")}{bar(due, paid, "#c4573a")}{bar(paid, due, "none", true)}</g>;
            })}</g>
            {cost > 5.4 && <text x={x + c.w / 2} y={c.base - 5.4 * h - 8} textAnchor="middle" className="is-strong">{Number.isFinite(cost) ? "↑" : "∞"}</text>}
            <g transform={`translate(${x + c.w / 2} ${c.base + (narrow ? 17 : 22)})`}><Weather kind={kind} r={narrow ? 11 : 16} /></g>
          </g>;
        })}
        <path d={`M${c.x} ${c.base}H${c.x + wide}`} stroke="#382e27" strokeWidth="2" />
        <text x={c.x + 4} y={narrow ? 14 : 18} className="is-quiet">{narrow ? "coins paid each day" : "coins paid each day (one coin is one bit)"}</text>
        {p.slice(0, -1).map((_, i) => { const at = c.x + wide * p.slice(0, i + 1).reduce((a, b) => a + b, 0); return <path key={i} d={`M${at} ${top}V${strip.y}`} stroke="#8a7a68" strokeDasharray="3 6" strokeWidth="2" />; })}

        <text x={c.x + 4} y={strip.y - (narrow ? 11 : 13)} className="is-strong">your plan</text>
        {q.map((share, i) => <g key={i}>
          <g data-tf={433} data-values={[c.x + wide * edges[i], strip.y, wide * share, strip.h, parseInt(tints[i].slice(1), 16)].join(" ")} />
          <rect data-paper="" x={c.x + wide * edges[i]} y={strip.y} width={wide * share} height={strip.h} fill={tints[i]} stroke="#3a2b1e" strokeWidth="1.5" />
          {share * wide > (narrow ? 34 : 70) && <text x={c.x + wide * (edges[i] + edges[i + 1]) / 2} y={strip.y + strip.h / 2 + 6} textAnchor="middle" className="is-strong">{narrow ? percent(share) : `${names[i]} ${percent(share)}`}</text>}
        </g>)}
        {cuts.map((cut, i) => <Handle key={i} x={c.x + wide * cut / 300} y={strip.y + strip.h / 2} axis="x" label={`Edge between ${names[i]} and ${names[i + 1]} in the plan`}
          text={`${names[i]} ${percent(q[i])}, ${names[i + 1]} ${percent(q[i + 1])}`} now={cut} min={0} max={300} hit={narrow ? 20 : 26}
          onDrag={to => move(i, (to.x - c.x) / wide * 300)} onStep={dx => move(i, cut + dx * 3)}>
          <rect x={narrow ? -5 : -7} y={-strip.h / 2 - 6} width={narrow ? 10 : 14} height={strip.h + 12} rx="5" fill="#fffaf0" stroke="#913e28" strokeWidth="3" />
        </Handle>)}

        <g data-tf={431} data-values={[c.pile - c.coin / 2, c.base, c.coin, coin, pile].join(" ")} />
        <g data-paper="">{Array.from({ length: Math.ceil(pile - .02) }, (_, n) => { const part = Math.min(1, pile - n); return <rect key={n} x={c.pile - c.coin / 2} width={c.coin} y={c.base - (n + part) * coin + 1.5} height={Math.max(1, part * coin - 3)} rx={Math.min(coin / 3, narrow ? 4 : 7)} fill="#c4573a" stroke="#3a2b1e" strokeWidth="1.4" />; })}</g>
        <path d={`M${c.pile - c.coin / 2 - 8} ${c.base}h${c.coin + 16}`} stroke="#382e27" strokeWidth="2" />
        <text x={c.pile} y={c.base + (narrow ? 20 : 28)} textAnchor="middle" className="is-strong" style={{ fill: "#a3432f" }}>{say(extra)} extra</text>
      </Figure>
      <Says>
        {matched ? <p>The plan matches the weather, so nobody could pay less: {say(total)} coins a day on average. The extra pile is empty.</p>
          : !Number.isFinite(kl) ? <p>You planned for no {names[worst]} at all, so there is <strong>no code for it</strong>. When it comes, no number of coins is enough. Give it a little room in the plan.</p>
          : <p>Over eight days you pay <strong>{say(extra)} extra coins</strong>. Most of it is for {names[worst]}: it came on {percent(p[worst])} of days and you planned for {percent(q[worst])}. Line your plan up with the dotted edges.</p>}
      </Says>
      <More>
        <Choices label="The weather that came" options={["Sun, rain and snow", "Half sun, half rain", "Mostly sun"]} value={state.data} onChange={next => set({ data: next, left: [38, 225, 150][next], right: next ? 300 : 94 })} />
        <button type="button" onClick={() => set({ left: Math.round(p[0] * 300), right: Math.round((p[0] + p[1]) * 300) })}>Make the plan match</button>
      </More>
    </Lesson>
  );
}
