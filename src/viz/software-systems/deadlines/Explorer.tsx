"use client";

import { Figure, Handle, Lesson, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { deadline, lockTime, schedule, urgentTime } from "./model";

const spec = { medium: [60, 0, 75, 1], lend: [0, 0, 1, 1] } as const;
const presets = [{}, { lend: 1 }, { medium: 51 }, { medium: 0 }];
const fills = { Low: "#2c8277", Medium: "#c3ae8d", Urgent: "#c0532f" } as Record<string, string>;
const crown = "M-15 11L-19 -8L-8 0L0 -13L8 0L19 -8L15 11Z";

export default function Explorer() {
  const narrow = useNarrow();
  const { state: { medium, lend }, set, reset } = useExperiment(spec, presets);
  const { runs, release, finish, remaining } = schedule(medium, lend === 1);
  const s = narrow ? { w: 360, h: 210, x: 10, u: 3.4, y: 90, h2: 48, card: 40 } : { w: 1000, h: 304, x: 40, u: 9.2, y: 136, h2: 76, card: 64 };
  const t = (ms: number) => s.x + ms * s.u;
  const low = runs.find(run => run.name === "Low")!, middle = runs.find(run => run.name === "Medium"), urgent = runs.find(run => run.name === "Urgent")!;
  const grip = middle ? middle.start + medium : lend ? finish : 0, late = remaining < 0;
  const spot = Math.max(t(low.start + lockTime / 2), s.x + s.card * .5);

  return (
    <Lesson reset={reset} ask="The urgent job needs a file that the low job is holding, and the low job needs only 4 ms more. The crown marks who goes first. Lend it to the low job and see what changes."
      working={<>
        <table><thead><tr><th>Job</th><th>Importance</th><th>Runs</th></tr></thead><tbody>
          {runs.map(run => <tr key={run.name}><th scope="row">{run.name === "Low" ? "Low, holds the file" : run.name}</th><td>{run.name === "Low" ? lend ? "lent: highest" : "lowest" : run.name === "Medium" ? "in between" : "highest"}</td><td>{run.start} to {run.start + run.duration} ms</td></tr>)}</tbody></table>
        <p>The processor always takes the most important job that can run. The urgent job cannot run until the file is free, at {release} ms. It ends at {release} + {urgentTime} = {finish} ms.</p>
        <p>When a less important job holds up a more important one, it is called priority inversion. Lending the priority is called priority inheritance. Without it, the medium job may take at most {deadline} − {lockTime} − {urgentTime} = {deadline - lockTime - urgentTime} ms.</p>
      </>}>
      <Figure size={[s.w, s.h]} label={`Order of the jobs: ${runs.map(run => `${run.name} from ${run.start} to ${run.start + run.duration} ms`).join(", ")}. The deadline is at ${deadline} ms.`}>
        <g data-tf={693} data-values={[s.w, s.h, s.x, s.y, s.h2, t(deadline), t(finish), +late].join(" ")} />
        <rect x={s.x} y={s.y} width={100 * s.u} height={s.h2} fill="#efe3cb" stroke="#a4937f" strokeWidth="1.5" />
        <path d={`M${t(deadline)} ${s.y - (narrow ? 22 : 34)}V${s.y + s.h2 + (narrow ? 34 : 44)}`} stroke="#382e27" strokeWidth={narrow ? 2.5 : 4} strokeDasharray="8 6" />
        {runs.map(run => <g key={run.name}>
          <g data-tf={690} data-values={[t(run.start), s.y, run.duration * s.u, s.h2, parseInt(fills[run.name].slice(1), 16)].join(" ")} />
          <rect data-paper="" x={t(run.start)} y={s.y} width={run.duration * s.u} height={s.h2} fill={fills[run.name]} stroke="#382e27" strokeWidth="2.5" />
          {run.name !== "Low" && run.duration * s.u > (narrow ? 50 : 80) && <text x={t(run.start + run.duration / 2)} y={s.y + s.h2 / 2 + (narrow ? 5 : 7)} textAnchor="middle" className="is-strong" style={{ fill: run.name === "Urgent" ? "#fffaf0" : undefined }}>{run.name === "Urgent" ? "urgent" : narrow ? `medium` : `medium, ${medium} ms`}</text>}
        </g>)}
        {[0, 25, 50, 100].map(ms => <text key={ms} x={t(ms)} y={s.y + s.h2 + (narrow ? 19 : 28)} textAnchor={ms ? ms === 100 ? "end" : "middle" : "start"} className="is-quiet">{ms === 100 ? "100 ms" : ms}</text>)}
        <text x={t(deadline)} y={s.y + s.h2 + (narrow ? 50 : 66)} textAnchor="middle" className="is-strong">deadline, {deadline} ms</text>
        <path d={`M${spot} ${s.y - (narrow ? 12 : 16)}V${s.y}`} stroke="#382e27" strokeWidth="2.5" />
        <g data-tf={692} data-values={[spot, s.y - (narrow ? 35 : 48), s.card, narrow ? 23 : 32, lend].join(" ")} />
        <rect data-paper="" x={spot - s.card / 2} y={s.y - (narrow ? 35 : 48)} width={s.card} height={narrow ? 23 : 32} rx="3" fill="#fffaf0" stroke="#382e27" strokeWidth="2.5" />
        <text data-ride="" x={spot} y={s.y - (narrow ? 19 : 26)} textAnchor="middle">file</text>
        <text x={spot} y={s.y - (narrow ? 43 : 58)} textAnchor="middle" className="is-strong ls-halo" style={{ fill: "#1f5a4d" }}>low job</text>
        <g data-tf={691} data-values={[lend ? spot : t(urgent.start + urgentTime / 2), s.y - (lend ? (narrow ? 70 : 94) : narrow ? 14 : 18), narrow ? .75 : 1.1, lend].join(" ")} />
        <path data-paper="" className="ls-glide" d={crown} fill="#efbd52" stroke="#382e27" strokeWidth="2.5" style={{ transform: lend ? `translate(${spot}px, ${s.y - (narrow ? 70 : 94)}px) scale(${narrow ? .75 : 1.1})` : `translate(${t(urgent.start + urgentTime / 2)}px, ${s.y - (narrow ? 14 : 18)}px) scale(${narrow ? .75 : 1.1})` }} />
        <Handle x={t(grip)} y={s.y + s.h2 / 2} axis="x" label="Length of the medium job" text={`${medium} ms`} now={medium} min={0} max={75}
          onDrag={p => set({ medium: (p.x - s.x) / s.u - (lend ? lockTime + urgentTime : 0) })} onStep={dx => set({ medium: medium + dx })}><circle r={narrow ? 8 : 12} fill="#fffaf0" stroke="#382e27" strokeWidth="3" /></Handle>
      </Figure>
      <div className="ls-below">
        <button type="button" className="is-main" aria-pressed={lend === 1} onClick={() => set({ lend: 1 - lend })}>{lend ? "Take the crown back" : "Lend it the crown"}</button>
        <Says>
          {!medium ? <p>No job pushes in front of the low one, so the crown makes no difference. The urgent job ends at <strong>{finish} ms</strong>.</p>
            : lend ? <p>The low job counts as urgent for a moment, so it runs first and hands over the file. The urgent job ends at <strong>{finish} ms</strong>, {remaining} ms early.</p>
            : <p>The medium job is more important than the low one, so the low job waits {medium} ms and keeps the file. The urgent job ends at <strong>{finish} ms: {late ? `${-remaining} ms late` : remaining ? `${remaining} ms early` : "exactly on time"}</strong>.</p>}
        </Says>
      </div>
    </Lesson>
  );
}
