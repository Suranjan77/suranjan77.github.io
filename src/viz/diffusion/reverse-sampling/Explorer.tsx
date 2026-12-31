"use client";

import { Figure, Lesson, More, Press, Range, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { fork, predecessor } from "./forks";
import styles from "./drops.module.css";

const spec = { t: [5, 1, 8, 1], xt: [0, -8, 8, .000000001], branch: [0, 0, 15, 1], component: [7, 0, 999, 1], noise: [4, 0, 999, 1] } as const;
const presets = [{}, { branch: 1 }, { noise: 5 }, { t: 1 }, { t: 8, xt: 1 }, { t: 4, xt: fork(5, 0, 0, 7, 4).value }];
const fmt = (n: number) => (Math.abs(n) < .005 ? "0" : Number(n.toFixed(2)).toString()).replace("-", "−");
const colours = ["#a44a34", "#25594e"];
const sideNames = ["left", "right"];

export default function Explorer() {
  const narrow = useNarrow();
  const { state, set, reset } = useExperiment(spec, presets);
  const { t, xt, branch, component, noise } = state;
  const p = predecessor(t, xt);
  const forks = Array.from({ length: 16 }, (_, i) => fork(t, xt, i, component, noise));
  const chosen = forks[branch];
  const sides = [0, 1].map(home => forks.filter(f => f.component === home).length);

  const g = narrow ? { w: 164, mid: 180, start: 50, gate: 118, floor: 302, drop: 23, hero: 32 } : { w: 470, mid: 500, start: 66, gate: 142, floor: 358, drop: 38, hero: 50 };
  const reach = Math.max(1.5, Math.abs(xt), ...p.centres.map(c => Math.abs(c) + 3 * Math.sqrt(p.variance)), ...forks.map(f => Math.abs(f.value)));
  const x = (v: number) => g.mid + v * g.w / reach;
  // Dots that land close together pile up, the chosen one at the bottom.
  const columns = new Map<number, number>();
  const heap = [0, 0];
  const spots = [branch, ...forks.map((_, i) => i).filter(i => i !== branch)].map(i => {
    if (t === 1) {
      // Every dot lands on exactly the same number, so they stand in a heap with the chosen one on top.
      const side = forks[i].component, wide = g.drop * 1.1, rows = Math.ceil((sides[side] - Number(side === chosen.component)) / 4);
      if (i === branch) return { i, x: x(forks[i].value), y: g.floor - rows * g.drop * .90 };
      const n = heap[side]++, row = Math.floor(n / 4), last = Math.min(4, sides[side] - Number(side === chosen.component) - row * 4);
      return { i, x: x(forks[i].value) + (n % 4 - (last - 1) / 2) * wide, y: g.floor - row * g.drop * .90 };
    }
    const column = Math.round((x(forks[i].value) - g.mid) / (g.drop * 1.12)), level = columns.get(column) ?? 0;
    const hero = i === branch;
    columns.set(column, level + (hero ? g.hero / g.drop : 1));
    return { i, x: hero ? x(forks[i].value) : g.mid + column * g.drop * 1.12, y: g.floor - level * g.drop * .90 };
  }).sort((a, b) => a.i - b.i);
  const home = t === 1;

  return <Lesson reset={reset} ask="A model turns noise into a clean answer, one step at a time. Here one step is tried 16 times from the same noisy start. Press a dot to follow its path."
    working={<>
      <p>There are two clean answers, −1 and 1. From here ({fmt(xt)}, with {t} {t === 1 ? "step" : "steps"} of noise left) the left one has a {Math.round(p.left * 100)}% chance. Each dot first draws which one it heads for.</p>
      <p>That gives a middle point: {fmt(p.c0)} × clean answer + {fmt(p.ct)} × where it is now = {fmt(p.centres[0])} or {fmt(p.centres[1])}. The step shared by all is the second part. Then each dot gets its own random nudge, with spread {fmt(Math.sqrt(p.variance))}. {home && "In the last step the nudge is exactly 0."}</p>
      <table><thead><tr><th>Dot</th><th>Heads for</th><th>Middle point</th><th>Own nudge</th><th>Lands at</th></tr></thead><tbody>{forks.map((f, i) => <tr key={i} style={{ background: i === branch ? "#f4dfba" : undefined }}>
        <td>{i + 1}</td><td>{sideNames[f.component]}</td><td>{fmt(f.centre)}</td><td>{fmt(f.displacement)}</td><td>{fmt(f.value)}</td></tr>)}</tbody></table>
      <p>Always taking the average, {fmt(p.mean)}, would remove the randomness and every start would have one end. This small example knows the exact chances (each step keeps 0.78 of the signal’s variance). A trained model has to estimate them.</p>
    </>}>
    <Figure size={narrow ? [360, 336] : [1000, 396]} label={`From ${fmt(xt)}, ${sides[0]} dots head left and ${sides[1]} head right. The chosen dot lands at ${fmt(chosen.value)}.`}>
      <g data-tf={590} data-values={[91, 0, 0, narrow ? 360 : 1000, g.floor, .41].join(" ")} />
      <g data-tf={513} data-values={[g.mid - g.w - 14, g.mid + g.w + 14, g.floor, narrow ? 1 : 0].join(" ")} />
      <path data-paper="" d={`M${g.mid - g.w - 14} ${g.floor + 2}H${g.mid + g.w + 14}`} stroke="#5c4b3c" strokeWidth={narrow ? 4 : 6} />
      {[-1, 1].map((clean, i) => x(clean) > g.mid - g.w - 8 && x(clean) < g.mid + g.w + 8 && <g key={clean}><path d={`M${x(clean)} ${g.floor + 5}l-8 11h16Z`} fill={colours[i]} />
        <text x={x(clean)} y={g.floor + (narrow ? 31 : 35)} textAnchor="middle" className="is-strong" style={{ fill: colours[i] }}>{narrow ? sideNames[i] : `clean answer, ${sideNames[i]}`}</text></g>)}
      {spots.map(({ i, x: sx, y: sy }) => { const f = forks[i], on = i === branch, top = sy - (on ? g.hero : g.drop); return <g key={i}>
        <g data-tf={510} data-values={[x(xt), g.start - 6, x(f.centre), g.gate, sx, top, f.component, Number(on), narrow ? 1 : 0, component, noise, t].join(" ")} />
        <path data-paper="" d={`M${x(xt)} ${g.start - 6}C${x(xt)} ${g.gate - 10} ${x(f.centre)} ${g.gate - 30} ${x(f.centre)} ${g.gate + 6}S${sx} ${top - 40} ${sx} ${top}`}
        fill="none" stroke={colours[f.component]} strokeWidth={on ? narrow ? 4 : 6 : 1.5} strokeOpacity={on ? 1 : .45} /></g>; })}
      {p.centres.map((centre, i) => sides[i] > 0 && <g key={i}><rect x={x(centre) - (narrow ? 17 : 26)} y={g.gate - 4} width={narrow ? 34 : 52} height={narrow ? 22 : 32} rx="4" fill="#fff9eb" stroke={colours[i]} strokeWidth="3" />
        <text x={x(centre)} y={g.gate + (narrow ? 12 : 19)} textAnchor="middle" className="is-strong" style={{ fill: colours[i] }}>{sides[i]}</text></g>)}
      <g data-tf={511} data-values={[x(xt), g.start - g.hero * .46, g.hero * .46].join(" ")} />
      <circle data-paper="" cx={x(xt)} cy={g.start - g.hero * .46} r={g.hero * .46} fill="#8a7a68" stroke="#231b16" strokeWidth="3" />
      <text x={x(xt) + (xt > 0 ? -1 : 1) * g.hero * .7} y={g.start - g.hero * .46 + 6} textAnchor={xt > 0 ? "end" : "start"}>noisy start</text>
      <text x={narrow ? 4 : 30} y={narrow ? 16 : 32} className="is-strong">{t} noisy {t === 1 ? "step" : "steps"} left</text>
      {spots.map(({ i, x: sx, y: sy }) => { const f = forks[i], on = i === branch; return <Press key={i} pressed={on} label={`Dot ${i + 1}, heading ${sideNames[f.component]}, lands at ${fmt(f.value)}`} onPress={() => set({ branch: i })}>
        <g className={styles.drop} style={{ transform: `translate(${sx}px, ${sy}px)` }}>
          <rect x={-g.drop * .56} y={-g.drop * 1.05} width={g.drop * 1.12} height={g.drop * 1.05} fill="transparent" />
          <g data-tf={512} data-values={[on ? g.hero * .5 : g.drop * .5, on ? g.hero * .44 : g.drop * .42, f.component, Number(on), component, noise, t].join(" ")} />
          <g data-paper="">{on ? <circle cy={-g.hero * .5} r={g.hero * .44} fill="#f0b64b" stroke={colours[f.component]} strokeWidth={narrow ? 5 : 7} />
            : <circle cy={-g.drop * .5} r={g.drop * .42} fill={colours[f.component]} />}</g>
        </g>
      </Press>; })}
    </Figure>
    <div className="ls-below"><div className={styles.do}>
      <button type="button" className={styles.main} onClick={() => set({ component: (component + 1) % 1000, noise: (noise + 1) % 1000 })}>Try the step again</button>
      <button type="button" disabled={home} onClick={() => set({ t: t - 1, xt: chosen.value })}>Go on from the yellow dot</button>
    </div>
    <Says><p>Same start, different ends: {sides[0]} of 16 dots went left and {sides[1]} went right. {home ? <>This was the last step, so each dot is now <strong>exactly a clean answer</strong>.</>
      : <>The yellow one lands at <strong>{fmt(chosen.value)}</strong>. Press another dot, or go on from this one.</>}</p></Says></div>
    <More>
      <button type="button" disabled={home} onClick={() => set({ noise: (noise + 1) % 1000 })}>Keep each dot’s side, change its nudge</button>
      <button type="button" onClick={() => set({ component: (component + 1) % 1000 })}>Change only which side they head for</button>
      <Range label="Noisy steps left" value={t} min={1} max={8} step={1} onChange={t => set({ t })} />
      <Range label="Where the noisy start is" value={xt} min={-8} max={8} step={.05} format={fmt} onChange={xt => set({ xt })} />
    </More>
  </Lesson>;
}
