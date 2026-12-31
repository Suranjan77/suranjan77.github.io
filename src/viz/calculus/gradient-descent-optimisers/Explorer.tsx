"use client";

import { useId, useMemo } from "react";
import { Figure, Lesson, Range, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { bottom, error, inside, methods, replay, slope, step } from "./experiment";
import styles from "./valley.module.css";

const most = 60;
const spec = { selected: [0, 0, 2, 1], count: [0, 0, most, 1], rate: [0.4, 0.1, 2, 0.1] } as const;
const presets = [{}, { count: 20 }, { selected: 1, count: 6 }, { selected: 2, count: 8 }, { rate: 2, count: 16 }];
const cards = [["Plain", "follows only the slope here"], ["Momentum", "adds the speed it already has"], ["Adam", "evens out steep and flat"]] as const;
const push = "#a4532b", kept = "#1f5f86";
const say = (n: number) => String(Number(n.toFixed(2))).replace("-", "−");

export default function Explorer() {
  const narrow = useNarrow();
  const earth = useId();
  const { state, set, reset } = useExperiment(spec, presets);
  const { selected, count, rate } = state;
  const method = methods[selected];
  const runs = useMemo(() => methods.map((m) => replay(m, count, rate)), [count, rate]);
  const trail = runs[selected], now = trail[trail.length - 1], { at } = now;
  const next = step(method, now, rate), gone = !inside(next.next.at) || trail.length <= count;
  const steps = trail.length - 1, last = steps ? at - trail[steps - 1].at : 0;
  const flat = at > 2.2 && at < 6.2, there = Math.abs(at - bottom) < .12 && Math.abs(next.move) < .1;
  const jumping = steps > 2 && rate > .9 && !there && Math.sign(last) !== Math.sign(next.move) && Math.abs(last) > .25;
  const past = at > bottom + .4;

  const W = narrow ? 360 : 1000, H = narrow ? 262 : 372, pad = narrow ? 8 : 24, floor = H - (narrow ? 34 : 46);
  const x = (v: number) => pad + (v / 10.4) * (W - 2 * pad), y = (v: number) => floor - (narrow ? 14 : 22) - error(v) * (floor - (narrow ? 84 : 110)) / error(0);
  const ridge = Array.from({ length: 131 }, (_, i) => { const v = i * .08; return [x(v), y(v)]; });
  const ground = ridge.map(p => p.map(n => n.toFixed(1)).join(" ")).join("L");
  const r = narrow ? 9 : 15;
  const hops = Array.from({ length: most + 1 }, (_, i) => {
    const place = trail[Math.min(i, steps)].at;
    return [x(place), y(place)];
  });
  /** A hop from one place to the next, higher when the step is longer. */
  const hop = (from: number, to: number) => {
    const a = x(from), b = x(to), top = Math.min(y(from), y(to)) - r - 4 - Math.min(narrow ? 40 : 74, Math.abs(b - a) * .32);
    return `M${a} ${y(from) - r}Q${(a + b) / 2} ${top * 2 - (y(from) + y(to)) / 2 + r} ${b} ${y(to) - r}`;
  };
  // The slope under the ball, as a line that lies on the ground. Its ends are rounded, because a browser and the
  // build can disagree about the last digit of a sine.
  const tilt = Math.atan2(y(at + .01) - y(at - .01), x(at + .01) - x(at - .01)), long = narrow ? 32 : 58;
  const target = Math.max(-.6, Math.min(10.9, next.next.at)), arrow = y(at) - r * 2.7, tip = x(target), way = Math.sign(next.move), big = Math.abs(tip - x(at)) > (narrow ? 9 : 14);
  // Speed and push in opposite directions lie one above the other, so that both can be seen.
  const against = selected === 1 && next.kept * (next.move - next.kept) < 0 ? (narrow ? 8 : 14) : 0;
  const own = x(Math.max(-.6, Math.min(10.9, at + next.kept)));

  return (
    <Lesson reset={reset} ask="Get the ball to the lowest point. It cannot see the valley: it only feels how steep the ground is where it stands."
      working={<>
        <p>The ball is at {say(at)}. The slope there is g = {say(slope(at))} and the step size is η = {say(rate)}.</p>
        {selected === 0 && <p>Plain step: −η × g = −{say(rate)} × {say(slope(at))} = {say(next.move)}.</p>}
        {selected === 1 && <p>Momentum keeps nine tenths of its last move, {say(next.kept)}, and adds the push from the slope, {say(next.move - next.kept)}. The next step is {say(next.move)}.</p>}
        {selected === 2 && <p>Adam divides an average of the recent slopes by their usual size. On the first step the two are equal, so it moves exactly η. The next step is {say(next.move)}.</p>}
        <table><thead><tr><th>Method</th><th>Steps taken</th><th>Error</th></tr></thead><tbody>
          {runs.map((run, i) => <tr key={i}><th scope="row">{cards[i][0]}</th><td>{run.length - 1}</td><td>{say(error(run[run.length - 1].at))}</td></tr>)}</tbody></table>
      </>}>
      <Figure size={[W, H]} label={`A valley seen from the side. The ball has taken ${steps} steps. Its error is ${say(error(at))}, and the lowest possible is 0.`}>
        <g data-tf={133} data-values={[89, 0, 0, W, H].join(" ")} />
        <g data-tf={111} data-values={[H, narrow ? 3 : 5, ...ridge.flat()].join(" ")} />
        <g data-paper=""><path d={`M${ground}L${W - pad} ${floor}L${pad} ${floor}Z`} fill="#c9d6c4" />
        <path d={`M${ground}`} fill="none" stroke="#382e27" strokeWidth={narrow ? 2.4 : 3.5} strokeLinejoin="round" /></g>
        <defs><clipPath id={earth}>
          <path d={`M0 ${ridge[0][1]}L${ridge.map(([px, py]) => `${px} ${py + (narrow ? 6 : 11)}`).join("L")}L${W} ${ridge[ridge.length - 1][1]}V${H}H0Z`} />
        </clipPath></defs>
        <g clipPath={`url(#${earth})`}>
          <g data-tf={127} data-values={[0, 0, W, H, 66, .64].join(" ")} />
        </g>
        <g className="is-quiet"><path d={`M${x(bottom)} ${y(bottom) + 3}V${floor + 6}`} stroke="#28584e" strokeWidth="2" strokeDasharray="3 4" />
          <text x={x(bottom)} y={floor + (narrow ? 22 : 30)} textAnchor="middle" className="is-strong ls-halo" style={{ fill: "#28584e" }}>lowest error</text>
          <text x={pad} y={floor + (narrow ? 22 : 30)} className="is-quiet ls-halo">{narrow ? "a setting →" : "one setting of the model →"}</text></g>
        <text x={pad} y={narrow ? 14 : 22} className="is-quiet ls-halo">↑ error</text>
        {trail.slice(1).map((s, i) => <path key={i} d={hop(trail[i].at, s.at)} fill="none" stroke={push} strokeWidth={i === steps - 1 ? 3 : 2} opacity={i === steps - 1 ? .9 : .4} />)}
        {trail.slice(0, -1).map((s, i) => <circle key={i} cx={x(s.at)} cy={y(s.at) - 1} r={narrow ? 2.6 : 4} fill={push} opacity=".6" />)}
        <path d={`M${(x(at) - long * Math.cos(tilt)).toFixed(1)} ${(y(at) - long * Math.sin(tilt)).toFixed(1)}L${(x(at) + long * Math.cos(tilt)).toFixed(1)} ${(y(at) + long * Math.sin(tilt)).toFixed(1)}`} stroke="#d49a2a" strokeWidth={narrow ? 4 : 7} strokeLinecap="round" />
        {!there && <g>
          {selected === 1 && <path d={`M${x(at)} ${arrow - against}H${own}`} stroke={kept} strokeWidth={narrow ? 5 : 9} />}
          <path d={`M${selected === 1 ? own : x(at)} ${arrow}H${big ? tip - way * (narrow ? 6 : 11) : tip}`} stroke={push} strokeWidth={narrow ? 5 : 9} />
          {big && <path d={`M${tip} ${arrow}l${-way * (narrow ? 10 : 18)} ${narrow ? -7 : -12}v${narrow ? 14 : 24}Z`} fill={push} />}
          {big && !gone && <><path d={`M${tip} ${arrow}V${y(target) - r}`} stroke="#6d6257" strokeWidth="1.5" strokeDasharray="3 4" /><circle cx={tip} cy={y(target) - r} r={r} fill="none" stroke={push} strokeWidth="2" strokeDasharray="4 4" /></>}
          <text x={Math.max(narrow ? 34 : 60, Math.min(W - 60, (x(at) + tip) / 2))} y={arrow - against - (narrow ? 11 : 18)} textAnchor="middle" className="is-strong ls-halo" style={{ fill: push }}>next step</text>
        </g>}
        <g data-tf={112} data-values={[r, selected, steps, narrow ? 40 : 74, rate, ...hops.flat()].join(" ")} />
        <g data-paper="" className="ls-glide" style={{ transform: `translate(${x(at)}px, ${y(at) - r}px)`, transitionDuration: ".35s" }}><circle r={r} fill="#28584e" stroke="#14312b" strokeWidth="2" /></g>
      </Figure>
      <div className="ls-below">
        <div className="ls-row">
          <button type="button" className="is-main" disabled={count >= most || gone} onClick={() => set({ count: count + 1 })}>Take a step</button>
          <button type="button" disabled={count >= most || gone} onClick={() => set({ count: Math.min(most, count + 10) })}>Take ten</button>
          <button type="button" disabled={!count} onClick={() => set({ count: 0 })}>Start again</button>
          <Range label="Step size" value={rate} min={.1} max={2} step={.1} onChange={(value) => set({ rate: value })} />
        </div>
        <Says>
          {gone ? <p><strong>The next step leaves the valley.</strong> Each one is bigger than the last. Make the step size smaller.</p>
            : there ? <p><strong>At the lowest point after {steps} steps.</strong> The ground is flat here, so there is no push any more.</p>
            : jumping ? <p><strong>The steps are too big.</strong> The ball jumps over the lowest point, feels the slope on the other side, and jumps back.</p>
            : steps === 0 ? <p>The ground goes down to the right, so the next step goes right. {selected === 2 ? "Adam’s first step is exactly the step size." : "The steeper it is, the longer the step."}</p>
            : selected === 0 ? <p>{flat ? <>The ground is almost flat here, so there is hardly any push. <strong>The steps are tiny,</strong> and the lowest point is still far away.</> : past ? "It has gone past the lowest point, so the slope now sends it back." : "A plain step is the slope times the step size: long where it is steep, short where it is flat."}</p>
            : selected === 1 ? <p>{past ? <><strong>It was going too fast to stop.</strong> The slope now pushes back and slows it down.</> : flat ? <>The slope gives almost no push here, but the ball <strong style={{ color: kept }}>keeps most of its speed</strong> (blue) and rolls on.</> : <>The next step is <strong style={{ color: kept }}>the speed it has</strong> (blue) plus the push from the slope.</>}</p>
            : <p>{past ? "It has gone past the lowest point. The average turns round after a few steps." : <>Adam compares the slope with the slopes it has met so far. <strong>Steep or flat, its steps stay about the same size.</strong></>}</p>}
        </Says>
      </div>
      <div className={styles.methods} role="group" aria-label="How it steps">
        {cards.map(([name, how], i) => {
          const run = runs[i], place = run[run.length - 1].at;
          return <button key={name} type="button" aria-pressed={i === selected} onClick={() => set({ selected: i })} style={{ "--way": `${Math.max(1, 100 * (1 - Math.min(1, error(place) / error(.4))))}%` } as React.CSSProperties}>
            <b>{name}</b><small>{how}</small><i aria-hidden="true" /><small>error {error(place).toFixed(1)} after {run.length - 1} {run.length === 2 ? "step" : "steps"}</small></button>;
        })}
      </div>
    </Lesson>
  );
}
