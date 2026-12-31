"use client";

import { useId, useRef, useState } from "react";
import { Choices, Figure, Handle, Lesson, More, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { annealingSchedule, freshEnergy, proposalDecision, toyEnergy } from "./model";
import styles from "./jump.module.css";

const spec = { mode: [0, 0, 1, 1], profile: [0, 0, 1, 1], temp: [2, 0, 5, .001], index: [1, 1, 30, 1], seed: [6, 0, 99, 1], commit: [0, 0, 1, 1], saved: [2, 0, 5, .001] } as const;
const presets = [{}, { temp: 2.3 }, { profile: 1 }, { mode: 1, temp: 3, index: 8 }];
const luck = .4, slowRate = .94, fastRate = .65;
const short = (n: number, digits = 1) => String(Number(n.toFixed(digits))).replace("-", "−");
/** With a fixed draw u, a rise is accepted when it is below −T ln u. That is how high the ball can jump. */
const spring = (temperature: number, draw: number) => temperature > 0 && draw > 0 ? -temperature * Math.log(draw) : 0;

export default function Explorer() {
  const id = useId();
  const narrow = useNarrow();
  const jumper = useRef<SVGGElement>(null);
  const [attempt, setAttempt] = useState(0);
  const { state, set, reset } = useExperiment(spec, presets);
  const costs = state.profile ? freshEnergy : toyEnergy;
  const paired = Boolean(state.mode);
  const slow = annealingSchedule(costs, state.temp, slowRate, 30, state.seed);
  const fast = annealingSchedule(costs, state.temp, fastRate, 30, state.seed);
  const fork = fast.findIndex((move, i) => move.next !== slow[i].next);
  const single = proposalDecision(costs, 0, 1, luck, state.temp);
  const over = !paired && Boolean(state.commit) && proposalDecision(costs, 0, 1, luck, state.saved).accepted;
  const move = paired ? slow[state.index - 1] : single;
  const other = fast[state.index - 1];
  const reach = spring(single.temperature, luck);

  const wide = narrow ? 360 : 1000, high = narrow ? 352 : 430;
  const left = narrow ? 52 : 150, w = (wide - left) / costs.length, unit = narrow ? 38 : 54;
  const zero = narrow ? 236 : 288;
  const mid = (i: number) => left + (i + .5) * w, top = (cost: number) => zero - cost * unit;
  const r = narrow ? 11 : 19;
  const hot = state.temp / 5;
  const ground = costs.map((cost, i) => `${i ? "" : `M${left} ${high}`}V${top(cost)}H${left + (i + 1) * w}`).join("") + `V${high}Z`;
  // The thermometer.
  const tx = narrow ? 24 : 62, t0 = narrow ? 298 : 362, t5 = narrow ? 40 : 40;
  const mercury = t0 - (t0 - t5) * hot;
  const temper = (temp: number) => set({ temp, commit: 0 });

  function jump() {
    setAttempt(previous => previous + 1);
    set({ commit: 1, saved: state.temp });
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (single.accepted) {
      // Up from the dip, as high as this push goes, and down onto the step.
      const dip = single.delta * unit;
      jumper.current?.animate([
        { transform: `translate(${-w}px, ${dip}px)`, easing: "ease-out" },
        { transform: `translate(${-w * .45}px, ${dip - reach * unit}px)`, offset: .5, easing: "ease-in" }, { transform: "none" },
      ], { duration: 760 });
      return;
    }
    // Not high enough: up, into the side of the step, and back down.
    const lift = -Math.min(reach, single.delta) * unit, push = w / 2 - r;
    jumper.current?.animate([
      { transform: "none" }, { transform: `translate(${push}px, ${lift * .96}px)`, offset: .42, easing: "ease-in" },
      { transform: `translate(${push * .5}px, 0)`, offset: .8 }, { transform: "none" },
    ], { duration: 720, easing: "ease-out" });
  }

  const slowAt = move.next, fastAt = other.next, together = slowAt === fastAt;
  const verdict = (one: typeof move) => one.outside ? "stays, because there is no ground that way"
    : one.delta <= 0 ? one.delta < 0 ? "steps down" : "steps across" : one.accepted ? `clears a step of ${one.delta}` : `fails at a step of ${one.delta}`;

  return <Lesson reset={reset}
    ask={paired ? "Two balls start in the same dip and get the same pushes. One cools slowly and one cools fast. Press Next push and see where they part." : "A ball is stuck in a dip, and there is a deeper hole further on. Drag the thermometer up to heat the ball, then press Try the jump."}
    working={<>
      <p>A move that goes down is always taken. A move that rises by ΔE is taken with chance exp(−ΔE / T), where T is the temperature. The program draws a number u between 0 and 1 and moves if u is below that chance.</p>
      <p>Here the same thing is shown as a jump. u &lt; exp(−ΔE / T) is true exactly when ΔE &lt; −T ln u, so −T ln u is how high this push can carry the ball. At T = {short(move.temperature, 3)} and u = {short(move.draw, 3)} that is {short(spring(move.temperature, move.draw), 2)}. The rise is {short(move.delta)}, the chance is {move.probability.toFixed(3)} and the move is {move.accepted ? "taken" : "refused"}. At T = 0 every rise is refused.</p>
      {paired && <><p>The slow ball multiplies T by {slowRate} after each push and the fast ball by {fastRate}. {fork < 0 ? "They follow the same path for all 30 pushes." : `They part at push ${fork + 1}.`}</p>
        <table><thead><tr><th>Push</th><th>Way</th><th>u</th><th>Slow: height, lowest so far</th><th>Fast: height, lowest so far</th></tr></thead><tbody>{slow.slice(0, state.index).map((one, i) => <tr key={i}><td>{i + 1}</td><td>{one.offset > 0 ? "right" : "left"}</td><td>{one.draw.toFixed(3)}</td><td>{costs[one.next]}, {costs[one.best]}</td><td>{costs[fast[i].next]}, {costs[fast[i].best]}</td></tr>)}</tbody></table></>}
    </>}>
    <Figure size={[wide, high]} label={paired ? `Push ${state.index}. The slow ball is at height ${costs[slowAt]}, the fast ball at height ${costs[fastAt]}.` : `Ground heights ${costs.join(", ")}. The ball is at height ${over ? costs[1] : costs[0]}. At temperature ${short(state.temp, 2)} this push lifts it ${short(reach, 2)}.`}>
      <g data-tf={590} data-values={[89, 0, 0, wide, high, .25].join(" ")} />
      <defs><linearGradient id={id} x2="0" y2="1"><stop stopColor="#e2682a" stopOpacity="0" /><stop offset="1" stopColor="#e2682a" /></linearGradient></defs>
      <g data-tf={480} data-values={[left, w, high, hot, ...costs.map(top)].join(" ")} />
      <g data-paper=""><rect x={left} y="0" width={wide - left} height={high} fill={`url(#${id})`} opacity={.1 + hot * .8} />
      <path d={`M${left - (narrow ? 6 : 16)} ${top(3.6)}H${left}V${high}H${left - (narrow ? 6 : 16)}Z`} fill="#3c575e" stroke="#26383d" strokeWidth="2.5" strokeLinejoin="round" />
      <path d={ground} fill="#587b83" stroke="#382e27" strokeWidth="2.5" strokeLinejoin="round" /></g>
      {costs.map((cost, i) => <text key={i} x={mid(i)} y={top(cost) + (narrow ? 20 : 30)} textAnchor="middle" className="is-strong" style={{ fill: "#fff", paintOrder: "stroke", stroke: "#2d454b", strokeWidth: 4 }}>{short(cost)}</text>)}

      {paired ? <>
        {[[slowAt, -1, "#28584e"], [fastAt, 1, "#b6472f"]].map(([place, side, fill]) => <g key={fill}>
          <g data-tf={481} data-values={[mid(+place) + (together ? +side * (r + 2) : 0), top(costs[+place]) - r - 1, r, parseInt(String(fill).slice(1), 16), 0, 0, 0, 0, mid(+place), top(costs[+place]) - r - 1].join(" ")} />
          <circle data-paper="" className="ls-glide" r={r} fill={String(fill)} stroke="#fffaf0" strokeWidth="2.5"
          style={{ transform: `translate(${mid(+place) + (together ? +side * (r + 2) : 0)}px, ${top(costs[+place]) - r - 1}px)` }} /></g>)}
        <text x={mid(slowAt)} y={top(costs[slowAt]) - 2 * r - 9} textAnchor="middle" className="is-strong" style={{ fill: "#1c4a40" }}>{together ? "both" : "slow"}</text>
        {!together && <text x={mid(fastAt)} y={top(costs[fastAt]) - 2 * r - 9} textAnchor="middle" className="is-strong" style={{ fill: "#7d2f1b" }}>fast</text>}
      </> : <>
        {!over && <><path d={`M${left + 4} ${top(reach)}H${left + 2 * w - 6}`} stroke={single.accepted ? "#28584e" : "#913e28"} strokeWidth="3.5" strokeDasharray="9 6" />
        <path d={`M${left + (narrow ? 9 : 16)} ${top(0) - 3}V${top(reach) + 4}`} stroke={single.accepted ? "#28584e" : "#913e28"} strokeWidth="2" />
        <text x={left + 6} y={top(reach) - (narrow ? 7 : 10)} className="is-strong" style={{ fill: single.accepted ? "#28584e" : "#913e28" }}>jump {short(reach, 2)}</text></>}
        <g data-tf={481} data-values={[mid(over ? 1 : 0), top(costs[over ? 1 : 0]) - r - 1, r, 0x52453e, state.commit ? attempt : 0, single.accepted ? reach * unit : Math.min(reach, single.delta) * unit, w / 2 - r, Number(over), mid(0), top(costs[0]) - r - 1, hot].join(" ")} />
        <g data-paper="" ref={jumper}><circle cx={mid(over ? 1 : 0)} cy={top(costs[over ? 1 : 0]) - r - 1} r={r} fill="#382e27" stroke="#fffaf0" strokeWidth="2.5" /></g>
      </>}

      <g data-tf={482} data-values={[tx, t5, t0, mercury, narrow ? 1 : 0].join(" ")} />
      <g data-paper=""><path d={`M${tx} ${t5 - 14}V${t0 + 14}`} stroke="#382e27" strokeWidth={narrow ? 20 : 28} strokeLinecap="round" />
      <path d={`M${tx} ${t5 - 14}V${t0 + 14}`} stroke="#fffaf0" strokeWidth={narrow ? 15 : 22} strokeLinecap="round" />
      <circle cx={tx} cy={t0 + (narrow ? 24 : 30)} r={narrow ? 18 : 27} fill="#c5472b" stroke="#382e27" strokeWidth="3" />
      <path d={`M${tx} ${mercury}V${t0 + 20}`} stroke="#c5472b" strokeWidth={narrow ? 9 : 13} /></g>
      {[0, 1, 2, 3, 4, 5].map(n => <g key={n}><path d={`M${tx + (narrow ? 10 : 15)} ${t0 - (t0 - t5) * n / 5}h${narrow ? 5 : 9}`} stroke="#382e27" strokeWidth="2" />{!narrow && <text x={tx + 30} y={t0 - (t0 - t5) * n / 5 + 6} className="is-quiet">{n}</text>}</g>)}
      <Handle x={tx} y={mercury} axis="y" label="Temperature" text={`${short(state.temp, 2)}. This push lifts the ball ${short(reach, 2)}.`} now={state.temp} min={0} max={5}
        onDrag={to => temper(Math.round((t0 - to.y) / (t0 - t5) * 100) / 20)} onStep={(_, dy) => temper(state.temp + dy * .1)}>
        <circle r={narrow ? 13 : 17} fill="#fffaf0" stroke="#382e27" strokeWidth="3" /><path d="M-5-2l5-6 5 6M-5 3l5 6 5-6" fill="none" stroke="#382e27" strokeWidth="2.4" />
      </Handle>
    </Figure>
    <div className="ls-below">
      <div className={styles.act}>{paired ? <>
        <button type="button" className={styles.main} disabled={state.index === 30} onClick={() => set({ index: state.index + 1 })}>Next push</button>
        <button type="button" disabled={state.index === 1} onClick={() => set({ index: state.index - 1 })}>Back</button>
        <button type="button" disabled={fork < 0 || state.index === fork + 1} onClick={() => set({ index: fork + 1 })}>Where they part</button>
      </> : <>
        <button type="button" className={styles.main} disabled={over} onClick={jump}>Try the jump</button>
        <button type="button" disabled={!state.commit} onClick={() => set({ commit: 0 })}>Put it back</button>
      </>}</div>
      <Says>{paired ? <p>Push {state.index}, to the {move.offset > 0 ? "right" : "left"}. The slow ball {verdict(move)}. The fast ball {verdict(other)}. {together ? "They are in the same place." : <>They stand at {short(costs[slowAt])} and <strong>{short(costs[fastAt])}</strong>: {fork < 0 ? "" : `they first parted at push ${fork + 1}.`}</>}</p>
        : over ? <p>The ball went <strong>up</strong> to {costs[1]}, which is worse than 0. From here it can go on towards the deep hole at −2. Heat lets the search accept a worse place for a while.</p>
        : state.commit ? <p>The ball fell back. At temperature {short(state.temp, 2)} this push lifts it {short(reach, 2)} and the step is {costs[1]}. {state.temp < 5 ? "Make it warmer and try the same push again." : ""}</p>
        : <p>The step is {costs[1]} high. At temperature {short(state.temp, 2)} the ball can jump {short(reach, 2)}, so this push {single.accepted ? <strong>will clear it</strong> : <strong>is too weak</strong>}. About {Math.round(single.probability * 100)} pushes in 100 would do it.</p>}</Says>
    </div>
    <More>
      <Choices label="First step" options={["2 high", "1 high"]} value={state.profile} onChange={profile => set({ profile, commit: 0 })} />
      <Choices label="Show" options={["One push", "Slow and fast cooling"]} value={state.mode} onChange={mode => set({ mode, commit: 0, index: 1, temp: mode ? 3 : 2 })} />
      {paired && <button type="button" onClick={() => set({ seed: (state.seed + 1) % 100 })}>Different pushes ({state.seed})</button>}
    </More>
  </Lesson>;
}
