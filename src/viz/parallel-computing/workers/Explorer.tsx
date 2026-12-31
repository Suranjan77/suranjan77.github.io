"use client";

import { Figure, Handle, Lesson, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { laneLoads } from "./model";

const minutes = [10, 9, 2, 2, 8, 7, 1, 1], workers = 4;
const even = minutes.reduce((a, b) => a + b) / workers;
// One digit for each file, the number of the worker who has it.
const spec = { share: [11223344, 11111111, 44444444, 1] } as const;
const presets = [{}, { share: 12343424 }];
const tones = ["#8fb6a6", "#e2a48a", "#efcf87", "#a9c0cc"];

export default function Explorer() {
  const narrow = useNarrow();
  const { state, set, reset } = useExperiment(spec, presets);
  const lanes = String(state.share).split("").map(d => Math.max(0, Math.min(workers - 1, Number(d) - 1)));
  const loads = laneLoads(minutes, lanes, workers), end = Math.max(...loads), last = loads.indexOf(end), alone = loads.filter(l => l === end).length === 1;
  const s = narrow ? { w: 360, h: 300, x: 26, u: 7.7, y: 44, gap: 62, bar: 38 } : { w: 1000, h: 410, x: 118, u: 20.4, y: 58, gap: 84, bar: 50 };
  const give = (file: number, lane: number) => set({ share: Number(lanes.map((l, i) => (i === file ? Math.max(0, Math.min(workers - 1, lane)) : l) + 1).join("")) });
  const placed = loads.flatMap((_, lane) => {
    let from = 0;
    // The longest file first, so that the short ones stay easy to reach.
    return minutes.map((m, i) => ({ m, i })).filter(f => lanes[f.i] === lane).toSorted((a, b) => b.m - a.m || a.i - b.i).map(f => { const at = from; from += f.m; return { ...f, lane, at }; });
  }).toSorted((a, b) => a.i - b.i);
  const top = (lane: number) => s.y + lane * s.gap;
  const far = s.x + end * s.u > s.w - (narrow ? 112 : 160);
  const waste = loads.reduce((sum, l) => sum + end - l, 0);

  return (
    <Lesson reset={reset} ask="Four workers share eight files, and the numbers are minutes. The job ends when the last worker is done. Drag files from one worker to another so that it ends earlier."
      working={<>
        <table><thead><tr><th>Worker</th><th>Files, in minutes</th><th>Done after</th><th>Then waits</th></tr></thead><tbody>
          {loads.map((l, w) => <tr key={w}><th scope="row">{w + 1}</th><td>{minutes.filter((_, i) => lanes[i] === w).join(" + ") || "none"}</td><td>{l} min</td><td>{end - l} min</td></tr>)}</tbody></table>
        <p>The job ends with the longest queue: max({loads.join(", ")}) = {end} min. All files together take {even * workers} min, so four workers need at least {even * workers} ÷ 4 = {even} min.</p>
      </>}>
      <Figure size={[s.w, s.h]} label={`Four workers. ${loads.map((l, i) => `Worker ${i + 1}: ${l} minutes`).join(". ")}. The job is done after ${end} minutes.`}>
        <g data-tf={663} data-values={[s.w, s.h, s.x, s.y, s.gap, s.bar, s.u].join(" ")} />
        <path d={`M${s.x + even * s.u} ${s.y - 14}V${top(3) + s.bar + 14}`} stroke="#28584e" strokeWidth={narrow ? 2 : 3} strokeDasharray="7 6" />
        <text x={s.x + even * s.u} y={s.y - (narrow ? 22 : 26)} textAnchor="middle" className="is-quiet">best possible: {even} min</text>
        {loads.map((l, w) => <g key={w}>
          <g data-tf={662} data-values={[s.x, top(w), s.bar, w, l].join(" ")} />
          <text x="0" y={top(w) + s.bar / 2 + 6} className="is-strong">{narrow ? w + 1 : `worker ${w + 1}`}</text>
          <path d={`M${s.x} ${top(w) + s.bar + 2}H${s.w}`} stroke="#a4937f" strokeWidth="2" />
          {l < end && <path d={`M${s.x + l * s.u + 5} ${top(w) + s.bar / 2}H${s.x + end * s.u}`} stroke="#8d7f72" strokeWidth="2" strokeDasharray="2 7" />}
        </g>)}
        <g data-tf={661} data-values={[s.x + end * s.u + 2, s.y - 6, top(3) + s.bar + 14, +narrow].join(" ")} />
        <path data-paper="" d={`M${s.x + end * s.u + 2} ${s.y - 6}V${top(3) + s.bar + 14}`} stroke="#a3432f" strokeWidth={narrow ? 3 : 4} />
        <text x={far ? s.w : s.x + end * s.u + (narrow ? 8 : 14)} y={far ? top(last) - 13 : top(last) + s.bar / 2 + 7} textAnchor={far ? "end" : "start"} className="is-strong ls-halo" style={{ fill: "#a3432f" }}>ends at {end} min</text>
        {placed.map(({ m, i, lane, at }) => <Handle key={i} x={s.x + (at + m / 2) * s.u} y={top(lane) + s.bar / 2} axis="y" label={`File of ${m} minutes`} text={`worker ${lane + 1}`} now={workers - lane} min={1} max={workers}
          hit={narrow ? 15 : 22} onDrag={p => give(i, Math.round((p.y - s.bar / 2 - s.y) / s.gap))} onStep={(_, dy) => give(i, lane - Math.sign(dy))}>
          <g data-tf={660} data-values={[m * s.u - 2, s.bar, parseInt(tones[i >> 1].slice(1), 16), lane, at, (at + m / 2) * s.u, top(lane)].join(" ")} />
          <rect data-paper="" x={-m * s.u / 2 + 1} y={-s.bar / 2} width={m * s.u - 2} height={s.bar} rx={narrow ? 2 : 4} fill={tones[i >> 1]} stroke="#382e27" strokeWidth={narrow ? 1.5 : 2.2} />
          {m * s.u <= 13 && <text className="tf-minute" data-ride="" textAnchor="middle" y="3" style={{ fontSize: 10 }}>{m}</text>}
          {m * s.u > 13 && <text data-ride="" textAnchor="middle" y={narrow ? 5 : 7} className="is-strong">{m}</text>}
        </Handle>)}
      </Figure>
      <Says>
        {end === even ? <p><strong>All four stop after {even} minutes.</strong> Nobody waits, so four workers cannot do it faster.</p>
          : <p>The job takes <strong>{end} minutes</strong>. {alone ? `Everyone waits for worker ${last + 1}. Only a shorter queue there ends the job earlier.` : "More than one worker finishes last, so all of their queues have to get shorter."} The others wait {waste} minutes in total.</p>}
      </Says>
    </Lesson>
  );
}
