"use client";

import { Choices, Figure, Handle, Lesson, More, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { likelihoodComparison } from "./experiment";
import { logDensity } from "./model";

const dataset = [[-1, 0, 1], [-1, 0, 1, 5], [1, 1, 1]];
const spec = {
  mu: [0, -2, 5, 0.05], width: [1, 0.4, 3.5, 0.01], data: [1, 0, 2, 1], showOptimum: [0, 0, 1, 1],
} as const;
const presets = [{}, { width: 2 }, { mu: 1.25, width: 2.28, showOptimum: 1 }, { data: 2, mu: 1, width: 0.6 }];
const say = (n: number) => String(Number(n.toFixed(2))).replace("-", "−");
const when = (n: number) => n === 0 ? "on time" : `${Math.abs(n)} min ${n < 0 ? "early" : "late"}`;

export default function Explorer() {
  const narrow = useNarrow();
  const { state, set, reset } = useExperiment(spec, presets);
  const { mu, width } = state;
  const data = dataset[state.data];
  const { rows, total, optimum } = likelihoodComparison(data, [mu, width], [0, 1]);
  const density = (x: number, m = mu, w = width) => Math.exp(logDensity(x, m, w));
  const worst = rows.reduce((low, row, i) => row.current < rows[low].current ? i : low, 0);
  const best = optimum.sigma > 0 ? data.reduce((sum, x) => sum + logDensity(x, optimum.mu, optimum.sigma), 0) : null;
  const gap = best === null ? null : best - total;

  const g = narrow ? { x: 58, u: 36, base: 262, v: 212, bar: 336, barTop: 44 } : { x: 170, u: 92, base: 334, v: 282, bar: 922, barTop: 56 };
  const px = (x: number) => g.x + (x + 1) * g.u, py = (d: number) => g.base - d * g.v;
  const curve = (m: number, w: number) => Array.from({ length: 141 }, (_, i) => -2.6 + i * 9.6 / 140).map(x => `${px(x).toFixed(1)},${py(density(x, m, w)).toFixed(1)}`).join(" ");
  const here = data[worst];
  // The gauge shows the 12 units of score below the best one.
  const full = g.base - g.barTop, filled = gap === null ? 1 : Math.max(0, 1 - gap / 12);
  const repeats = data.map((x, i) => data.slice(0, i).filter(other => other === x).length);

  return (
    <Lesson reset={reset} ask={<>Each mark shows how late a bus came. Drag the hump sideways, or pull its edge, so that it is high over <em>every</em> mark.</>}
      working={<>
        <p>The height of the curve at a reading says how expected that reading was. Multiplying the heights gives the likelihood. Adding their logarithms is easier and picks the same winner.</p>
        <table><thead><tr><th>Bus</th><th>Height of the curve</th><th>Log of the height</th></tr></thead>
          <tbody>{rows.map((row, i) => <tr key={i}><th scope="row">{when(row.x)}</th><td>{density(row.x).toPrecision(2)}</td><td>{say(row.current)}</td></tr>)}<tr><th scope="row">Score (sum)</th><td /><td>{say(total)}</td></tr></tbody></table>
        <p>{optimum.sigma > 0 ? `The best bell has its centre at the average, ${say(optimum.mu)}, and its width is the standard deviation, ${say(optimum.sigma)}.` : "All readings are the same, so a narrower bell always scores higher and there is no best width."} The curve here is a normal density with centre {say(mu)} and width {say(width)}.</p>
      </>}>
      <Figure size={narrow ? [360, 318] : [1000, 400]} label={`Bell centred at ${say(mu)} with width ${say(width)} over readings ${data.map(when).join(", ")}. Score ${say(total)}.`}>
        <g data-tf={590} data-values={[89, 0, 0, narrow ? 360 : 1000, narrow ? 318 : 400, .24].join(" ")} />
        <g data-tf={440} data-values={[g.base, ...curve(mu, width).split(" ").flatMap(pair => pair.split(",").map(Number))].join(" ")} />
        <polygon data-paper="" points={`${px(-2.6)},${g.base} ${curve(mu, width)} ${px(7)},${g.base}`} fill="#e7cfa0" fillOpacity=".7" />
        <polyline points={curve(mu, width)} fill="none" stroke="#913e28" strokeWidth={narrow ? 4 : 6} />
        {state.showOptimum === 1 && optimum.sigma > 0 && <polyline points={curve(optimum.mu, optimum.sigma)} fill="none" stroke="#25594e" strokeWidth="3" strokeDasharray="9 7" />}
        <g data-tf={443} data-values={[px(-2.6), g.base, px(7) - px(-2.6), narrow ? 1 : 0].join(" ")} />
        <path data-paper="" d={`M${px(-2.6)} ${g.base}H${px(7)}`} stroke="#382e27" strokeWidth="2" />
        {[-2, -1, 0, 1, 2, 3, 4, 5, 6].map(n => <text key={n} x={px(n)} y={g.base + (narrow ? 36 : 46)} textAnchor="middle" className="is-quiet">{n === 0 && !narrow ? "on time" : say(n)}</text>)}
        <text x={px(narrow ? 2.2 : 2.5)} y={g.base + (narrow ? 53 : 66)} textAnchor="middle" className="is-quiet">minutes late</text>
        {data.map((x, i) => <g key={i}>
          <g data-tf={441} data-values={[px(x), g.base, py(density(x)), g.base + (narrow ? 10 : 14) - repeats[i] * (narrow ? 9 : 13), narrow ? 6 : 9, Number(i === worst)].join(" ")} />
          <g data-paper=""><path d={`M${px(x)} ${g.base}V${py(density(x))}`} stroke={i === worst ? "#a3432f" : "#382e27"} strokeWidth={narrow ? 4 : 6} />
          <circle cx={px(x)} cy={g.base + (narrow ? 10 : 14) - repeats[i] * (narrow ? 9 : 13)} r={narrow ? 6 : 9} fill={i === worst ? "#a3432f" : "#382e27"} stroke="#fffaf0" strokeWidth="1.5" /></g>
        </g>)}
        <Handle x={px(mu)} y={Math.max(14, py(density(mu)))} axis="x" label="Middle of the hump" text={when(Number(mu.toFixed(2)))} now={mu} min={-2} max={5}
          onDrag={to => set({ mu: (to.x - g.x) / g.u - 1 })} onStep={dx => set({ mu: mu + dx * .05 })}>
          <circle r={narrow ? 10 : 13} fill="#fffaf0" stroke="#913e28" strokeWidth="4" /><path d="M-4 0H4" stroke="#913e28" strokeWidth="3" />
        </Handle>
        <Handle x={px(mu + width)} y={py(density(mu + width))} axis="x" label="Edge of the hump" text={`width ${say(width)} minutes`} now={width} min={.4} max={3.5}
          onDrag={to => set({ width: (to.x - g.x) / g.u - 1 - mu })} onStep={dx => set({ width: width + dx * .05 })}>
          <rect x={narrow ? -8 : -11} y={narrow ? -8 : -11} width={narrow ? 16 : 22} height={narrow ? 16 : 22} rx="4" fill="#fffaf0" stroke="#913e28" strokeWidth="4" /><path d={`M${narrow ? -4 : -6} 0H${narrow ? 4 : 6}`} stroke="#913e28" strokeWidth="3" />
        </Handle>

        <text x={g.bar} y={g.barTop - (narrow ? 26 : 32)} textAnchor="middle" className="is-strong">score</text>
        <text x={g.bar} y={g.barTop - 9} textAnchor="middle" className="is-strong" style={{ fill: "#913e28" }}>{say(total)}</text>
        <g data-tf={442} data-values={[g.bar - (narrow ? 11 : 20), g.barTop, narrow ? 22 : 40, full, filled, Number(gap !== null && gap < .05)].join(" ")} />
        <g data-paper=""><rect x={g.bar - (narrow ? 11 : 20)} y={g.barTop} width={narrow ? 22 : 40} height={full} fill="#fffaf0" stroke="#382e27" strokeWidth="2" />
        <rect x={g.bar - (narrow ? 11 : 20) + 2} y={g.barTop + full * (1 - filled) + 1} width={(narrow ? 22 : 40) - 4} height={Math.max(0, full * filled - 2)} fill={gap !== null && gap < .05 ? "#25594e" : "#d98b63"} /></g>
        <text x={g.bar} y={g.base + (narrow ? 18 : 24)} textAnchor="middle" className="is-quiet">{best === null ? "no top" : narrow ? "" : "top is best"}</text>
      </Figure>
      <Says>
        {best === null ? <p>All three buses came at the same minute. A narrower hump always scores higher, so here there is <strong>no best answer</strong>.</p>
          : gap! < .05 ? <p>This is as good as a hump can do. It is centred on the average, and wide enough that no bus is a great surprise. This is the <strong>maximum likelihood</strong> fit.</p>
          : <p>The red bus is the one this hump explains worst. It was <strong>{when(here)}</strong>. {density(here) < .02 ? "The hump says it could hardly happen, and that ruins the whole score. Pull the edge out to reach it." : Math.abs(mu - optimum.mu) > .25 ? `Lift the low ones without dropping the others: try moving the hump ${mu < optimum.mu ? "right" : "left"}.` : width > optimum.sigma ? "Now the hump is so wide that it is low everywhere. Pull the edge in a little." : "A wider hump would lift the red one and lower the ones in the middle."}</p>}
      </Says>
      <More>
        <Choices label="Buses" options={["Three buses", "One came 5 min late", "All at 1 min late"]} value={state.data} onChange={next => set({ data: next, mu: next === 2 ? 1 : 0, width: 1, showOptimum: 0 })} />
        {optimum.sigma > 0 && <button type="button" aria-pressed={state.showOptimum === 1} onClick={() => set({ showOptimum: 1 - state.showOptimum })}>Show the best hump</button>}
      </More>
    </Lesson>
  );
}
