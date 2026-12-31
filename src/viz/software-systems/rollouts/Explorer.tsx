"use client";

import { Figure, Handle, Lesson, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { rollout } from "./model";

const spec = { first: [10, 1, 100, 1], wait: [5, 0, 60, 1], fault: [12, 1, 60, 1] } as const;
const presets = [{}, { wait: 12 }, { first: 50, wait: 20 }, { first: 100, wait: 20 }, { wait: 30, fault: 45 }];
const tills = (n: number) => n === 1 ? "1 till" : `${n} tills`;

export default function Explorer() {
  const narrow = useNarrow();
  const { state: { first, wait, fault }, set, reset } = useExperiment(spec, presets);
  const { later, affected, protected: safe } = rollout(first, wait, fault);
  const s = narrow ? { w: 360, h: 342, x: 18, u: 5.4, y: 124, gy: 196, cw: 16.2, ch: 25, pin: 26 } : { w: 1000, h: 412, x: 50, u: 15, y: 144, gy: 226, cw: 45, ch: 34, pin: 36 };
  const t = (minute: number) => s.x + minute * s.u, end = t(60);
  const edge = s.x + first / 5 * s.cw, caught = later === 0;
  const flagLeft = t(wait) > s.w * (narrow ? .45 : .7);

  return (
    <Lesson reset={reset} ask="A few tills get the new version first. Drag the flag to choose when all the others get it. The red “!” is the minute when a fault shows up."
      working={<>
        <table><tbody>
          <tr><th scope="row">Updated at the start</th><td>{first}</td></tr>
          <tr><th scope="row">Updated at minute {wait}</th><td>{later}{caught ? ", because the shop stopped" : ""}</td></tr>
          <tr><th scope="row">Still on the old version</th><td>{safe}</td></tr></tbody></table>
        <p>The fault shows at minute {fault}. The others get the update at minute {wait}. {wait < fault ? `${wait} < ${fault}, so nobody knew about the fault yet.` : `${wait} ≥ ${fault}, so the fault was known in time.`}</p>
        <p>Waiting longer costs time: if there had been no fault, the other tills would have got the new version later. Choosing the wait means asking how long the faults you fear take to show.</p>
      </>}>
      <Figure size={[s.w, s.h]} label={`${tills(first)} get the update at minute 0. The fault shows at minute ${fault} and the others are due at minute ${wait}. ${affected} of 100 tills have the fault.`}>
        <g data-tf={697} data-values={[s.w, s.h, s.x, s.y, s.gy, s.ch, t(wait), t(fault), +caught].join(" ")} />
        <rect x={s.x} y={s.y} width={Math.max(0, wait * s.u)} height={narrow ? 9 : 13} fill="#8fb6a6" />
        <rect x={t(wait)} y={s.y} width={Math.max(0, end - t(wait))} height={narrow ? 9 : 13} fill={caught ? "#d9cbb3" : "#c0532f"} />
        <path d={`M${s.x} ${s.y}H${end}`} stroke="#382e27" strokeWidth="2.5" />
        {[0, 15, 30, 45, 60].map(m => <text key={m} x={t(m)} y={s.y + (narrow ? 26 : 38)} textAnchor={m === 60 ? "end" : "middle"} className="is-quiet">{m === 60 ? "60 min" : m}</text>)}
        <path d={`M${t(wait)} ${s.y}V${narrow ? 24 : 30}`} stroke="#382e27" strokeWidth={narrow ? 3 : 4} />
        <g data-tf={698} data-values={[t(wait), narrow ? 34 : 45, s.ch, flagLeft ? -1 : 1].join(" ")} />
        <path data-paper="" d={`M${t(wait)} ${narrow ? 24 : 30}h${flagLeft ? -(narrow ? 30 : 46) : narrow ? 30 : 46}l${flagLeft ? 8 : -8} ${narrow ? 10 : 15}l${flagLeft ? -8 : 8} ${narrow ? 10 : 15}H${t(wait)}Z`} fill={caught ? "#28584e" : "#c0532f"} />
        <text x={t(wait) + (flagLeft ? -1 : 1) * (narrow ? 38 : 58)} y={narrow ? 40 : 51} textAnchor={flagLeft ? "end" : "start"} className="is-strong ls-halo">{caught ? "stopped here" : "all the others"}</text>
        <text x={t(fault) + (fault > 45 ? -1 : 1) * (narrow ? 19 : 28)} y={s.y - s.pin + 6} textAnchor={fault > 45 ? "end" : "start"} className="is-strong ls-halo" style={{ fill: "#a3432f" }}>fault shows</text>
        {Array.from({ length: 100 }, (_, i) => {
          const x = s.x + Math.floor(i / 5) * s.cw, y = s.gy + i % 5 * s.ch, kind = i < first ? 0 : i < affected ? 1 : 2, w = s.cw * .8, h = s.ch * .76;
          return <g key={i}><g data-tf={695} data-values={[x, y, w, h, kind, i].join(" ")} /><rect data-paper="" x={x} y={y} width={w} height={h} rx="3" fill={["#c0532f", "#e2a48a", "#fffaf0"][kind]} stroke={kind === 2 ? "#28584e" : "#7c2f1a"} strokeWidth={narrow ? 1.2 : 2} />
            {kind === 2 ? <path d={`M${x + w * .24} ${y + h * .52}l${w * .18} ${h * .22}l${w * .34} ${-h * .44}`} fill="none" stroke="#28584e" strokeWidth={narrow ? 1.8 : 3} /> : <path d={`M${x + w * .3} ${y + h * .28}l${w * .4} ${h * .44}m0 ${-h * .44}l${-w * .4} ${h * .44}`} stroke={kind ? "#7c2f1a" : "#fffaf0"} strokeWidth={narrow ? 1.8 : 3} />}</g>;
        })}
        <path d={`M${edge - s.cw * .1} ${s.gy - 6}V${s.gy + 5 * s.ch}`} stroke="#382e27" strokeWidth={narrow ? 2.5 : 4} />
        <text x={s.x} y={s.gy - (narrow ? 14 : 16)} className="is-strong">trial: {tills(first)}</text>
        <text x={s.x + 20 * s.cw} y={s.gy - (narrow ? 14 : 16)} textAnchor="end" className="is-strong">{safe ? `${safe} safe` : "none safe"}</text>
        <Handle x={t(fault)} y={s.y - s.pin} axis="x" label="Minute when the fault shows" text={`minute ${fault}`} now={fault} min={1} max={60} onDrag={p => set({ fault: (p.x - s.x) / s.u })} onStep={dx => set({ fault: fault + dx })}>
          <path d={`M0 0V${s.pin}`} stroke="#7c2f1a" strokeWidth={narrow ? 3 : 4} /><g data-tf={696} data-values={[narrow ? 16 : 25, fault].join(" ")} />
          <circle data-paper="" r={narrow ? 13 : 19} fill="#c0532f" stroke="#7c2f1a" strokeWidth="2.5" />
          <text textAnchor="middle" y={narrow ? 6 : 9} className="is-strong" style={{ fontSize: narrow ? 18 : 27, fill: "#fffaf0" }}>!</text>
        </Handle>
        <Handle x={t(wait)} y={narrow ? 34 : 45} axis="x" label="Minute when all the others get the update" text={`minute ${wait}`} now={wait} min={0} max={60} onDrag={p => set({ wait: (p.x - s.x) / s.u })} onStep={dx => set({ wait: wait + dx })}><circle r={narrow ? 7 : 10} fill="#fffaf0" stroke="#382e27" strokeWidth="3" /></Handle>
        <Handle x={edge - s.cw * .1} y={s.gy + 5 * s.ch} axis="x" label="Tills in the trial" text={tills(first)} now={first} min={1} max={100} onDrag={p => set({ first: Math.round((p.x - s.x) / s.cw) * 5 })} onStep={dx => set({ first: first + dx })}><circle r={narrow ? 8 : 11} fill="#fffaf0" stroke="#382e27" strokeWidth="3" /></Handle>
      </Figure>
      <Says>
        {first === 100 ? <p><strong>All 100 tills have the fault.</strong> The trial was the whole shop, so there was nobody left to protect.</p>
          : caught ? <p><strong>{tills(affected)} {affected === 1 ? "has" : "have"} the fault and {safe} {safe === 1 ? "is" : "are"} safe.</strong> The fault showed at minute {fault}, {wait === fault ? "in the very minute" : `${wait - fault} min before`} the others were due, so the shop stopped.</p>
          : <p><strong>All 100 tills have the fault.</strong> The others were updated at minute {wait}. The fault showed {fault - wait} min later, when it was too late.</p>}
      </Says>
    </Lesson>
  );
}
