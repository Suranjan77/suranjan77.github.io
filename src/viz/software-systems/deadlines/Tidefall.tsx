"use client";

import { useState } from "react";
import { Handle, Lesson, More, Press, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import { deadline, lockTime, schedule, urgentTime } from "./model";
import { shift } from "./tide";
import styles from "./deadlines.module.css";

const tips = [
  { title: "Who holds the key?", prompt: "Follow the file key from Low to Urgent. Who runs first?",
    observe: "Medium runs for 60 ms while Low holds the key. Urgent finishes at 84 ms, 9 ms late." },
  { title: "Lend the crown", prompt: "Look where the key starts now. Where did Medium go?",
    observe: "Low hands over the key at 4 ms. Urgent finishes at 24 ms, before Medium starts." },
  { title: "Just in time", prompt: "Urgent finishes on the deadline. Add 1 ms to Medium.",
    observe: "At 51 ms of Medium work, the two jobs have exactly 24 ms left. One more millisecond makes Urgent late." },
  { title: "No one in the way", prompt: "Medium needs no time. Tap the crown twice and watch the key.",
    observe: "The crown moves but the key stays put. Low can already run first." },
];

type Props = {
  medium: number; lend: number; result: ReturnType<typeof schedule>;
  set: (patch: { medium?: number; lend?: number }) => void; reset: () => void;
};

export default function Tidefall({ medium, lend, result, set, reset }: Props) {
  const small = useNarrow();
  const { release, finish, remaining, runs } = result;

  const [sent, send] = useState(false), [held, hold] = useState(false);
  const game = useGame("deadlines", replay => [0,1,2].map(round => {
    const { start, target, wins } = shift(round,replay);
    const common = { start: () => { hold(false); send(false); set(start); }, won: wins(result,sent) };
    if (round === 0) return { ...common, name: "Rescue",
      goal: <>Urgent needs Low’s key. Tap the crown to get them past {start.medium} ms of cargo before the 75 ms deadline.</>,
      why: <>Low borrowed the crown and kept the key for 4 ms. Urgent finished at {finish} ms, saving {medium} ms.</> };
    if (round === 1) return { ...common, name: "Dock",
      goal: <>Bring Urgent to the gate at exactly {target} ms. Try changing Medium while Low has the crown.</>,
      why: <>With the crown back on Urgent, Medium went first. {medium} + 4 + 20 put Urgent at the gate at {finish} ms.</> };
    return { ...common, name: "Dispatch",
      goal: <>Medium goes first. Load it so Urgent finishes at the {target} ms gate. You get one dispatch.</>,
      lost: sent && !common.won && <>Urgent finished at {finish} ms, {Math.abs(finish-target)} ms {finish>target ? "late" : "early"} for the gate. Allow 4 ms for Low and 20 for Urgent.</>,
      why: <>You left exactly 24 ms after Medium. Low handed over the key at {release} ms and Urgent finished at {finish} ms.</> };
  }));
  const free = game.at === null, waiting = game.at === 2 && !sent;
  const target = free ? deadline : shift(game.at ?? 0,game.replay).target;
  const ended = game.won || game.lost;
  const canLend = !ended && game.at !== 2;
  const canLoad = !ended && game.at !== 0 && (game.at !== 2 || waiting);
  const toggle = () => { hold(false); set({ lend: 1-lend }); };
  const change = (medium: number, drag = false) => { hold(drag); set({ medium }); };
  const action = lend ? "Return the crown" : "Lend the crown";
  const verdict = remaining === 0 ? "exactly on time" : `${Math.abs(remaining)} ms ${remaining < 0 ? "late" : "early"}`;
  const width = small ? 360 : 1000;
  const clamp = (x: number, half: number) => Math.min(width-half, Math.max(half,x));
  return <Lesson reset={reset} tips={tips} game={game} ask={lend
    ? "Low has the crown. Drag Medium’s blue handle. Does Urgent finish any later?"
    : "Urgent needs Low’s file key. Tap the crown to lend Low the highest priority."}
    working={<>
      <p>One track stands for one processor. It runs the highest priority job that is ready. Read from left to right. Each wagon’s length is its running time. The crane changes the order before work starts, so it costs no processing time.</p>
      <p>Low has the key and needs {lockTime} ms to release it. Urgent then needs {urgentTime} ms. The striped gate marks the requested finish. The deadline stays at {deadline} ms.</p>
      {waiting ? <p>Dispatch to see the running times.</p> : <>
      <table><thead><tr><th>Job</th><th>Starts</th><th>Ends</th></tr></thead><tbody>
        {runs.map(run => <tr key={run.name}><th scope="row">{run.name}</th><td>{run.start} ms</td><td>{run.start + run.duration} ms</td></tr>)}
      </tbody></table>
      <p>Low hands over the key at {release} ms. Urgent finishes at {release} + {urgentTime} = {finish} ms.</p>
      </>}
      <p>Medium can delay Urgent by keeping Low off the processor. This is priority inversion. Without lending, Medium can take at most {deadline} − {lockTime} − {urgentTime} = {deadline - lockTime - urgentTime} ms.</p>
      <p>Low borrows Urgent’s priority until it hands over the key. This is priority inheritance. The faint pointer marks the finish with the other order.</p>
    </>}>
    <Scene lesson="deadlines" size={[width,490]} onRest={game.rest}
      input={[+small,medium,lend,+waiting,target,+game.won,+held]}
      label={waiting ? `Medium needs ${medium} ms. Low and Urgent wait on the crane for dispatch to the ${target} ms gate.` :
        `${runs.map(r => r.name + " runs from " + r.start + " to " + (r.start+r.duration) + " ms").join(". ")}. Low hands Urgent the key at ${release} ms. Urgent finishes ${verdict} for the 75 ms deadline.`}>
      {(m,moving) => {
        const [grip,crown,low,urgent,end,key] = m;
        const [gate,tip,origin,hook] = m.slice(11);
        const lowX = small ? Math.max(41, Math.min(210,low.x-22)) : clamp(low.x-26,59);
        const urgentX = small ? lowX+98 : clamp(urgent.x+6,77);
        const cargo = clamp((grip.x+origin.x)/2,small ? 64 : 91);
        const shown = Math.round(grip.v);
        return <g textAnchor="middle">
          {canLend && <Press x={crown.x} y={crown.y} label={lend ? "Return the crown to Urgent" : "Lend the crown to Low"} onPress={toggle}>
            <rect x="-32" y="-26" width="64" height="52" fill="transparent" />
          </Press>}
          <g className="ls-halo" style={{ pointerEvents: "none" }}>
            <line x1={lowX} y1={low.y} x2={low.x} y2={low.y+16} stroke="#252a23" strokeWidth="1.5" />
            <text x={lowX} y={low.y} className="is-strong" style={{ fill:"#1f5d49" }}>Low 4 ms</text>
            {small && <line x1={urgentX} y1={urgent.y} x2={urgent.x} y2={urgent.y+22} stroke="#252a23" strokeWidth="1.5" />}
            <text x={urgentX} y={urgent.y} className="is-strong" style={{ fill:"#9a321f" }}>Urgent 20 ms</text>
            <text x={cargo} y="351" className="is-strong" style={{ fill:"#2b5480" }}>Medium {shown} ms</text>
            {target !== deadline && <text x={gate.x} y="377" className="is-strong" textAnchor="end" dx="-12">{target} ms</text>}
          </g>
          {!small && <text x={key.x+origin.v*8} y={key.y-16} className="is-strong" style={{ fill:"#fff9ed",fontSize:17 }}>File key</text>}
          {canLoad && <text x={grip.x} y={grip.y+5} className="is-strong" style={{ fill:"#fff9ed", fontSize:small?16:23 }} pointerEvents="none">↔</text>}
          {canLoad && <Handle x={grip.x} y={grip.y} axis="x" hit={28} label="Length of the medium job" text={`${medium} ms`} min={0} max={75} now={medium}
            onDrag={p => change((p.x-origin.x)/origin.v,true)} onStep={dx => change(medium+dx)} />}
          {m.slice(6,11).map(t => <text key={t.v} x={t.x-(t.v===100 ? 11 : 0)} y={t.y+7} className={t.v === deadline ? "is-strong" : undefined}
            style={{fontSize:small ? 14 : 19}}>{t.v === deadline ? "Due 75" : t.v === 100 ? "100 ms" : t.v}</text>)}
          {!waiting && hook.v === 0 && Math.abs(end.x-gate.x) > 8 && <line x1={end.x} y1={end.y} x2={tip.x} y2={tip.y} stroke="#9a321f" strokeWidth="1.5" />}
          <text x={width/2} y="458" className="is-strong ls-halo" style={{fontSize:small ? 18 : 24}}>
            {waiting ? "Low and Urgent await dispatch" : moving && hook.v > 0 ? "The crane is moving the pair" : moving && !game.won ? "Setting the order" : `Key at ${release} ms · Urgent ends at ${finish} ms`}
          </text>
        </g>;
      }}
    </Scene>
    <div className="ls-below">
      <div className={`ls-row ${styles.controls}`}>
        {canLend && <button type="button" className="is-main" onClick={toggle}>{action}</button>}
        {canLoad && [-1,1].map(d => <button type="button" key={d} disabled={medium+d < 0 || medium+d > deadline}
          aria-label={d < 0 ? "Take 1 ms off Medium" : "Add 1 ms to Medium"} onClick={() => change(medium+d)}>{d < 0 ? "−" : "+"}1 ms</button>)}
        {waiting && <button type="button" className="is-main" onClick={() => send(true)}>Dispatch</button>}
        {ended && <button type="button" onClick={game.leave}>Look around</button>}
      </div>
      <Says><p>{waiting ? <>Drag the blue handle to change Medium. The crane will lower Low and Urgent behind it.</> : <>
        {!medium ? "With no Medium job, Low hands over the key at 4 ms either way."
          : lend ? "Low borrows the crown and hands over the key at 4 ms, before Medium can run."
          : `Medium outranks Low, so Low waits ${medium} ms and keeps the key until ${release} ms.`} {target === deadline ? <>Urgent finishes <strong>{verdict}</strong>.</> : <>The gate is at {target} ms. Urgent finishes at <strong>{finish} ms</strong>.</>}</>}</p></Says>
    </div>
    {canLoad && <More label="Cargo">
      <Range label="Medium" min={0} max={deadline} step={1} value={medium} format={n => n+" ms"} onChange={n => change(n,true)} />
    </More>}
  </Lesson>;
}
