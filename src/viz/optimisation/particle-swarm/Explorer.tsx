"use client";

import { useId } from "react";
import { Choices, Figure, Lesson, More, Press, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { snapshotCase, snapshotGeneration, swarmBound, type SwarmVec } from "./model";
import styles from "./ropes.module.css";

const logKeys = ["s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8"] as const;
const spec = { caseId: [0, 0, 3, 1], point: [1, 0, 3, 1], muted: [0, 0, 7, 1], generation: [5, 0, 8, 1], s1: [0, 0, 7, 1], s2: [0, 0, 7, 1], s3: [0, 0, 7, 1], s4: [0, 0, 7, 1], s5: [0, 0, 7, 1], s6: [0, 0, 7, 1], s7: [0, 0, 7, 1], s8: [0, 0, 7, 1] } as const;
const start = { point: 0, generation: 0 };
const presets = [{}, { ...start, caseId: 1 }, { ...start, caseId: 2, muted: 1 }, { ...start, caseId: 3 }];
const calm = Object.fromEntries(logKeys.map(key => [key, 0]));
const fmt = (value: number) => value.toFixed(2).replace("-", "−");
const pair = ([x, y]: SwarmVec) => `(${fmt(x)}, ${fmt(y)})`;
const add = (a: SwarmVec, b: SwarmVec): SwarmVec => [a[0] + b[0], a[1] + b[1]];
const ropes = [
  { name: "Its own speed", short: "its own speed", color: "#4b3a6e" },
  { name: "The best place it found", short: "the best place it found", color: "#a03f26" },
  { name: "The best place any dot found", short: "the best place any dot found", color: "#1f5b50" },
];
const letters = ["A", "B", "C", "D"];

export default function Explorer() {
  const id = useId();
  const narrow = useNarrow();
  const { state, set, reset } = useExperiment(spec, presets);
  let swarm = snapshotCase(state.caseId);
  for (let i = 0; i < state.generation; i++) swarm = snapshotGeneration(swarm, state.caseId, i, state[logKeys[i]]).next;
  const every = snapshotGeneration(swarm, state.caseId, state.generation, 0).moves[state.point];
  const { moves, global } = snapshotGeneration(swarm, state.caseId, state.generation, state.muted);
  const dot = swarm[state.point], move = moves[state.point], letter = letters[state.point];
  const pulls = [move.inertia, move.personal, move.social];
  const natural = [every.inertia, every.personal, every.social];
  const chain = pulls.reduce<SwarmVec[]>((path, pull) => [...path, add(path.at(-1)!, pull)], [dot.position]);
  const off = (i: number) => Boolean(state.muted & 1 << i);
  const fenced = move.proposed.some((value, i) => value !== move.accepted[i]);
  const still = Math.hypot(...move.total) < .005;
  const past = (move.accepted[0] - global.best[0]) * (dot.position[0] - global.best[0]) + (move.accepted[1] - global.best[1]) * (dot.position[1] - global.best[1]) < -.01;

  // A field seen from the side of a hill: across is stretched and up is squeezed, so arrows still add.
  const wide = narrow ? 360 : 1000, high = narrow ? 306 : 404;
  const sx = narrow ? 47 : 139, sy = narrow ? 45 : 60;
  const px = (x: number) => wide / 2 + x * sx, py = (y: number) => high / 2 + (narrow ? 8 : 8) - y * sy;
  const at = (p: SwarmVec) => [px(p[0]), py(p[1])] as const;
  const [hx, hy] = at(dot.position), [lx, ly] = at(move.accepted), [ax, ay] = at(every.accepted), [fx, fy] = at(global.best), [bx, by] = at(dot.best);
  const body = narrow ? 12 : 18, badge = narrow ? 11 : 15;
  const ended = Math.hypot(dot.best[0] - dot.position[0], dot.best[1] - dot.position[1]) > .02;
  // Arrows that run the same way lie side by side.
  const beside = (i: number, dx: number, dy: number) => {
    const gap = (i - 1) * (narrow ? 9 : 14) / (Math.hypot(dx, dy) || 1);
    return [-dy * gap, dx * gap] as const;
  };
  const numbers = natural.flatMap((pull, i) => {
    // The number sits on its arrow, or past the end of a short one. Two arrows that run together get theirs apart.
    const [ex, ey] = at(add(dot.position, pull));
    const length = Math.hypot(ex - hx, ey - hy);
    if (length < 4) return [];
    const away = length > badge * 7.4 ? length * (i === 2 ? .65 : .38) : Math.max(length, body) + badge + 8 + (i === 2 ? badge * 2 : 0);
    const [ox, oy] = beside(i, ex - hx, ey - hy), room = badge + 2, apart = body + badge + 3;
    // An arrow may leave the picture, but its number stays inside and clear of the dot.
    const y = Math.max(room, Math.min(high - room, hy + oy + (ey - hy) / length * away));
    let x = Math.max(room, Math.min(wide - room, hx + ox + (ex - hx) / length * away));
    if (Math.hypot(x - hx, y - hy) < apart) x = hx + (ex < hx ? -1 : 1) * Math.sqrt(apart ** 2 - (y - hy) ** 2);
    return [{ i, x, y }];
  });
  // Place the landing caption clear of the rope badges and the flag caption.
  const labelWidth = narrow ? 76 : 112;
  const flagLeft = fx + (narrow ? 21 : 34), flagY = fy - (narrow ? 23 : 36);
  const landX = Math.max(labelWidth, Math.min(wide - 5, lx + (narrow ? 18 : 30)));
  const above = ly - (narrow ? 15 : 23), below = ly + (narrow ? 25 : 36);
  const candidates = narrow && lx > 290 ? [below, above] : [above, below];
  const landY = [...candidates, above - badge * 2, below + badge * 2].find(y =>
    y > 14 && y < high - 3 &&
    (Math.abs(y - flagY) >= 19 || landX < flagLeft || landX - labelWidth > flagLeft + labelWidth) &&
    numbers.every(number => Math.abs(y - number.y) > badge + 7 || landX < number.x - badge || landX - labelWidth > number.x + badge)
  ) ?? candidates[0];
  const mute = (i: number) => set({ muted: state.muted ^ 1 << i });
  const cut = ropes.filter((_, i) => off(i)).map(rope => rope.short);

  return <Lesson reset={reset}
    ask="Four dots search a field for its lowest spot. The three arrows are pulls on the large dot. Switch one off and see where the dot would land."
    working={<>
      <p>New move = ωv + c₁r₁(p − x) + c₂r₂(g − x). Here ω, c₁ and c₂ are all 1. v is the dot’s last move, p the best place it found and g the best place any dot found. r₁ and r₂ are random numbers from 0 to 1, drawn separately for across and up, so an arrow covers only part of the way.</p>
      <table><thead><tr><th>Pull</th><th>Across, up</th><th>Random draws</th></tr></thead><tbody>{pulls.map((pull, i) => <tr key={i}><td>{ropes[i].name}</td><td>{pair(pull)}</td><td>{i === 0 ? "none" : pair(i === 1 ? move.r1 : move.r2)}</td></tr>)}</tbody></table>
      <p>From {pair(dot.position)} the sum leads to {pair(move.proposed)}. The field runs from −3 to 3 each way, so the dot stops at {pair(move.accepted)} and carries the speed {pair(move.carried)} into the next move. At the fence the speed across it is set to 0.</p>
      <p>All four dots move at once and compare notes afterwards. The best place so far is {pair(global.best)}, with height {fmt(global.bestCost)}.</p>
    </>}>
    <Figure size={[wide, high]} label={`Dot ${letter} at ${pair(dot.position)}. The pulls add up to a landing at ${pair(move.accepted)}. The best place any dot found is ${pair(global.best)}.`}>
      <defs>{ropes.map((rope, i) => <marker key={i} id={id + i} markerWidth="4" markerHeight="4" refX="2" refY="2" orient="auto"><path d="M0 0L4 2 0 4Z" fill={rope.color} /></marker>)}<clipPath id={`${id}edge`}><rect width={wide} height={high} /></clipPath></defs>
      <g data-tf={470} data-values={[px(-swarmBound) - 19, py(swarmBound) - 8, 6 * sx + 38, 6 * sy + 16, narrow ? 1 : 0].join(" ")} />
      <g data-paper=""><rect x={px(-swarmBound) - 19} y={py(swarmBound) - 8} width={6 * sx + 38} height={6 * sy + 16} rx="6" fill="#dfe3bd" stroke="#7c6a42" strokeWidth="2" />
      <path d={Array.from({ length: 21 }, (_, i) => { const x = px(-2.85 + (i * 37 % 58) / 10), y = py(-2.7 + (i * 23 % 55) / 10); return `M${x} ${y}l-4-8M${x} ${y}l1-10M${x} ${y}l6-7`; }).join("")} stroke="#aab377" strokeWidth="2" strokeLinecap="round" /></g>
      {/* The best places. */}
      {ended && <path d={`M${hx} ${hy}L${bx} ${by}`} stroke={ropes[1].color} strokeWidth="1.5" strokeDasharray="2 7" />}
      <path d={`M${hx} ${hy}L${fx} ${fy}`} stroke={ropes[2].color} strokeWidth="1.5" strokeDasharray="2 7" />
      {ended && <circle cx={bx} cy={by} r={narrow ? 5 : 7} fill="#fffaf0" stroke={ropes[1].color} strokeWidth="3" />}
      <g data-tf={475} data-values={[fx, fy, narrow ? 33 : 49].join(" ")} />
      <path data-paper="" d={`M${fx} ${fy}v${narrow ? -34 : -50}l${narrow ? 18 : 28} ${narrow ? 8 : 12} ${narrow ? -18 : -28} ${narrow ? 7 : 11}`} fill={ropes[2].color} stroke={ropes[2].color} strokeWidth="3" strokeLinejoin="round" />

      {swarm.map((one, i) => i !== state.point && <Press key={i} label={`Follow dot ${letters[i]}`} onPress={() => set({ point: i })}>
        <g className="ls-glide" style={{ transform: `translate(${px(one.position[0])}px, ${py(one.position[1])}px)` }}>
          <circle r="23" fill="transparent" />
          <g data-tf={476} data-values={[narrow ? 9 : 13].join(" ")} />
          <circle data-paper="" r={narrow ? 9 : 13} fill="#f4f1d8" stroke="#6b5a49" strokeWidth="2" /><text y={narrow ? 4.5 : 6} textAnchor="middle" style={{ fill: "#4a3d31", fontSize: narrow ? 13 : 17 }}>{letters[i]}</text>
        </g>
      </Press>)}

      {/* The arrows one after another: that is adding. */}
      <g clipPath={`url(#${id}edge)`}>{chain.slice(1).map((end, i) => !off(i) && i > 0 && <path key={i} d={`M${at(chain[i]).join(" ")}L${at(end).join(" ")}`} stroke={ropes[i].color} strokeWidth="3" strokeOpacity=".55" strokeDasharray="7 6" />)}</g>
      {state.muted > 0 && <g><ellipse cx={ax} cy={ay} rx={narrow ? 16 : 26} ry={narrow ? 8 : 12} fill="none" stroke="#6b5a49" strokeWidth="2" strokeDasharray="4 4" /></g>}
      <g data-tf={471} data-values={[lx, ly, narrow ? 19 : 32, narrow ? 10 : 15].join(" ")} />
      <ellipse data-paper="" cx={lx} cy={ly} rx={narrow ? 19 : 32} ry={narrow ? 10 : 15} fill="#ffd774" fillOpacity=".75" stroke="#382e27" strokeWidth="3" />
      <g clipPath={`url(#${id}edge)`}>{natural.map((pull, i) => {
        const [ex, ey] = at(add(dot.position, pull));
        const length = Math.hypot(ex - hx, ey - hy);
        if (length < 4) return null;
        const reach = off(i) ? Math.min(.4, 26 / length) : 1;
        const [ox, oy] = beside(i, ex - hx, ey - hy);
        const tx = hx + (ex - hx) * reach, ty = hy + (ey - hy) * reach;
        return <g key={i} style={{ cursor: "pointer" }} aria-hidden="true" onClick={() => mute(i)} transform={`translate(${ox} ${oy})`}>
          <path d={`M${hx} ${hy}L${ex} ${ey}`} stroke="transparent" strokeWidth="26" />
          <g data-tf={472} data-values={[hx, hy, tx, ty, narrow ? 5 : 8, parseInt(ropes[i].color.slice(1), 16), Number(off(i))].join(" ")} />
          <g data-paper=""><path d={`M${hx} ${hy}L${tx} ${ty}`} stroke={ropes[i].color} strokeWidth={narrow ? 5 : 8} strokeDasharray={off(i) ? "4 5" : undefined} markerEnd={off(i) ? undefined : `url(#${id + i})`} />
          {!off(i) && <path d={`M${hx} ${hy}L${tx} ${ty}`} stroke="#fff5dc" strokeOpacity=".6" strokeWidth="2" strokeDasharray="5 6" />}</g>
        </g>;
      })}</g>
      <g className={styles.tag}><text x={flagLeft} y={flagY}>best so far</text><text x={landX} y={landY} textAnchor="end" className="is-strong">lands here</text></g>
      <g key={`${state.caseId}-${state.point}`} className="ls-glide" style={{ transform: `translate(${hx}px, ${hy}px)`, pointerEvents: "none" }}>
        <g data-tf={474} data-values={[body, hx, hy, lx - hx].join(" ")} />
        <circle data-paper="" r={body} fill="#382e27" stroke="#fffaf0" strokeWidth="3" /><text y={body + (narrow ? 10 : 13)} textAnchor="middle" className="is-strong" style={{ fill: "#364335", stroke: "#f2e5bc", strokeWidth: 3, paintOrder: "stroke" }}>{letter}</text>
      </g>
      {numbers.map(({ i, x, y }) => <g key={i} aria-hidden="true" style={{ cursor: "pointer" }} onClick={() => mute(i)} transform={`translate(${x} ${y})`}>
        <circle r={badge} fill={off(i) ? "#fffaf0" : ropes[i].color} stroke={ropes[i].color} strokeWidth="2" />
        <text y={narrow ? 5 : 6} textAnchor="middle" className="is-strong" style={{ fill: off(i) ? ropes[i].color : "#fff" }}>{i + 1}</text>
      </g>)}
    </Figure>
    <div className={styles.bar}>
      <div className={styles.ropes}>{ropes.map((rope, i) => <button key={i} type="button" aria-pressed={!off(i)} style={{ ["--rope" as string]: rope.color }} onClick={() => mute(i)}>
        <b>{i + 1}</b><span>{rope.name}<small>{off(i) ? "off" : Math.hypot(...pulls[i]) < .005 ? "no pull now" : "pulling"}</small></span></button>)}</div>
      <button type="button" className={styles.main} disabled={state.generation === 8} onClick={() => set({ generation: state.generation + 1, [logKeys[state.generation]]: state.muted })}>Move all four dots</button>
    </div>
    <Says>{state.muted === 7 ? <p>All three pulls are off, so dot {letter} stays where it is.</p>
      : still ? <p>The pulls cancel out. Dot {letter} stays where it is.</p>
      : cut.length ? <p>Without {cut.join(" and ")}, the rest add up to a different move. Dot {letter} would land in the yellow ring, not the dashed one{fenced ? ", stopped by the fence" : ""}.</p>
      : <p>Three pulls, but dot {letter} makes <strong>one move</strong>: laid end to end, the arrows lead to the yellow ring{fenced ? ", where the fence stops it" : ""}.{past && !fenced ? " That takes it past the flag: each pull is sensible and the sum still goes too far." : ""}</p>}</Says>
    <More>
      <Choices label="Start from" options={["Four dots", "Too much speed", "Two strong pulls", "At the fence"]} value={state.caseId}
        onChange={caseId => set({ ...calm, muted: 0, caseId, ...(caseId ? start : { point: 1, generation: 5 }) })} />
      <Choices label="Follow" options={["A", "B", "C", "D"]} value={state.point} onChange={point => set({ point })} />
      <button type="button" disabled={state.generation === 0} onClick={() => set({ generation: state.generation - 1, muted: state[logKeys[state.generation - 1]] })}>Back one move ({state.generation} made)</button>
    </More>
  </Lesson>;
}
