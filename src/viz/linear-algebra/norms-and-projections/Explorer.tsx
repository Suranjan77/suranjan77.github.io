"use client";

import { useId } from "react";
import { Choices, Figure, Handle, Lesson, More, Range, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import type { Vec2 } from "@/viz/kit/math/vec";
import { ballOutline, lineContacts } from "./model";

const norms = [2, Infinity, 1] as const;
const names = ["Straight across", "Like a chess king", "Along the streets"];
const short = ["straight", "king", "streets"];
const spec = {
  norm: [2, 0, 2, 1], radius: [0.55, 0, 6, 0.01], slope: [0.5, -1, 1, 0.01],
  x: [2, 1, 3, 0.05], y: [2, 0.5, 2, 0.05], offset: [-0.5, -1, 1, 0.05], contact: [0, 0, 1, 1],
} as const;
const presets = [{}, { norm: 2, contact: 1 }, { norm: 1, contact: 1 }, { norm: 0, contact: 1 }, { slope: 1, norm: 2, contact: 1 }, { slope: 0, contact: 1 }];
const say = (n: number) => String(Number(n.toFixed(2))).replace("-", "−");
const pair = (p: Vec2) => `(${say(p[0])}, ${say(p[1])})`;

export default function Explorer() {
  const narrow = useNarrow();
  const reach = useId();
  const { state, set, reset } = useExperiment(spec, presets);
  const home: Vec2 = [state.x, state.y];
  const contacts = norms.map(norm => lineContacts(home, state.slope, state.offset, norm));
  const { points: [a, b], radius: first } = contacts[state.norm];
  const reached = state.contact === 1 || state.radius >= first;
  const radius = reached ? first : state.radius;
  const tie = Math.hypot(a[0] - b[0], a[1] - b[1]) > 1e-9;
  const end: Vec2 = tie ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] : a;
  // Street walks turn a corner. A king goes diagonally, then straight.
  const dx = end[0] - home[0], dy = end[1] - home[1], both = Math.min(Math.abs(dx), Math.abs(dy));
  const corner: Vec2 = state.norm === 2 ? [end[0], home[1]] : state.norm === 1 ? [home[0] + Math.sign(dx) * both, home[1] + Math.sign(dy) * both] : end;

  const s = narrow ? { w: 360, h: 290, x: 10, y: 246, u: 88 } : { w: 1000, h: 400, x: 190, y: 356, u: 128 };
  const at = (p: Vec2): [number, number] => [s.x + p[0] * s.u, s.y - p[1] * s.u];
  const shape = ballOutline(norms[state.norm], radius).map(([x, y]) => at([x + home[0], y + home[1]]).map(n => n.toFixed(1)).join()).join(" ");
  const road = (x: number): Vec2 => [x, state.slope * x + state.offset];
  const side = state.slope < 0 ? 1 : -1;

  return (
    <Lesson reset={reset} ask="You leave the house for the nearest point on the road. Which point is nearest depends on how you may walk. Press “Walk to the road”, then change the rule."
      working={<>
        <p>Home is at {pair(home)}. The road is y = {say(state.slope)}x{state.offset ? ` ${state.offset < 0 ? "−" : "+"} ${say(Math.abs(state.offset))}` : ""}. The shape holds every place you could reach with the same length of walk.</p>
        <table><thead><tr><th>Rule</th><th>Length of a walk (x, y)</th><th>Nearest point</th><th>Walk</th></tr></thead><tbody>
          {([[2, "ℓ₁ = |x| + |y|"], [0, "ℓ₂ = √(x² + y²)"], [1, "ℓ∞ = the larger of |x| and |y|"]] as const).map(([i, rule]) => { const c = contacts[i], [p, q] = c.points; return <tr key={i}><th scope="row">{names[i]}</th><td>{rule}</td><td>{Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-9 ? `anywhere from ${pair(p)} to ${pair(q)}` : pair(p)}</td><td>{say(c.radius)}</td></tr>; })}</tbody></table>
        <p>With the straight rule the nearest point is the projection: the walk meets the road at a right angle. A shape with corners can touch at a corner, or along a whole side.</p>
      </>}>
      <Figure size={[s.w, s.h]} label={`Home at ${pair(home)} and a sloping road. ${reached ? `Walking ${names[state.norm].toLowerCase()}, the nearest point is ${pair(end)} after ${say(first)}.` : `You can go ${say(radius)} so far. The road is still out of reach.`}`}>
        <g data-tf={133} data-values={[88, 0, 0, s.w, s.h].join(" ")} />
        <defs>
          <clipPath id="norm-frame"><rect width={s.w} height={s.h} /></clipPath>
          <clipPath id={reach}><polygon points={shape} /></clipPath>
        </defs>
        <g clipPath="url(#norm-frame)">
          <g data-tf={135} data-values={[s.x, s.y, s.u, s.w, s.h].join(" ")} />
          <g data-paper="">{Array.from({ length: 40 }, (_, i) => i / 2 - 6).map(n => <path key={n} d={`M${at([n, 0])[0]} 0V${s.h}M0 ${at([0, n])[1]}H${s.w}`} stroke="#d3c4ad" strokeWidth={n % 1 ? 1 : 2} />)}</g>
          <g data-tf={116} data-values={[...at(road(-4)), ...at(road(9)), narrow ? 15 : 24].join(" ")} />
          <g data-paper=""><path d={`M${at(road(-4))}L${at(road(9))}`} stroke="#6b5f55" strokeWidth={narrow ? 15 : 24} />
          <path d={`M${at(road(-4))}L${at(road(9))}`} stroke="#fffaf0" strokeWidth="2.5" strokeDasharray="14 12" /></g>
          <g data-tf={117} data-values={[...at(home), radius * s.u, state.norm, narrow ? 3 : 4].join(" ")} />
          <polygon data-paper="" points={shape} fill="#f0b64b" fillOpacity=".32" stroke="#b0721c" strokeWidth={narrow ? 3 : 4} />
          <g clipPath={`url(#${reach})`}>
            <g data-tf={127} data-values={[0, 0, s.w, s.h, 66, .23].join(" ")} />
          </g>
          {reached && contacts.map((c, i) => i !== state.norm && <g key={i}>
            <circle cx={at(c.points[0])[0]} cy={at(c.points[0])[1]} r={narrow ? 5 : 7} fill="#fffaf0" stroke="#382e27" strokeWidth="2.5" />
            <text x={at(c.points[0])[0]} y={at(c.points[0])[1] + (narrow ? 27 : 38)} textAnchor="middle" className="is-quiet ls-halo">{short[i]}</text>
          </g>)}
          <g data-tf={118} data-values={[...at(home), ...at(corner), ...at(end), reached ? 1 : 0, narrow ? 5 : 8].join(" ")} />
          {reached && <path data-paper="" d={`M${at(home)}L${at(corner)}L${at(end)}`} fill="none" stroke="#a3432f" strokeWidth={narrow ? 4 : 6} strokeLinejoin="round" />}
          {reached && tie && <path d={`M${at(a)}L${at(b)}`} stroke="#a3432f" strokeWidth={narrow ? 9 : 14} strokeLinecap="round" />}
        </g>
        <g data-tf={119} data-values={[...at(home)].join(" ")} />
        <path data-paper="" d={`M${at(home)[0]} ${at(home)[1]}m-13 4v-14l13 -11l13 11v14Z`} fill="#fffaf0" stroke="#382e27" strokeWidth="2.5" />
        {reached && <g transform={`translate(${at(end)})`}>
          <circle r={narrow ? 8 : 12} fill="#a3432f" stroke="#fffaf0" strokeWidth="3" />
          <text x={side * (narrow ? 14 : 22)} y={narrow ? -14 : -22} textAnchor={side < 0 ? "end" : "start"} className="is-strong ls-halo" style={{ fill: "#7d2f1c", fontSize: narrow ? 16 : 24 }}>{say(first)}</text>
        </g>}
        <Handle x={at(home)[0]} y={at(home)[1]} label="Home" text={`at ${pair(home)}`}
          onDrag={to => set({ x: (to.x - s.x) / s.u, y: (s.y - to.y) / s.u })} onStep={(mx, my) => set({ x: state.x + mx * .05, y: state.y + my * .05 })} />
      </Figure>
      <Choices label="How you may walk" options={[names[2], names[0], names[1]]} value={[1, 2, 0][state.norm]} onChange={i => set({ norm: [2, 0, 1][i] })} />
      <div className="ls-below">
        <button type="button" className="is-main" onClick={() => set(reached ? { contact: 0, radius: .55 } : { contact: 1 })}>{reached ? "Back home" : "Walk to the road"}</button>
        <Says>
          {!reached ? <p>The gold shape is everywhere you can be after walking {say(radius)}. It does not touch the road yet.</p>
            : tie ? <p>A whole side of the shape touches at once, so <strong>every point along it is equally near</strong>: {say(first)}. This rule has no single winner here.</p>
            : <p>{["Straight across, you meet the road at a right angle", "A king can go diagonally, so the square touches with its corner", "On streets you may not cut corners, so the diamond touches with its tip"][state.norm]}. The walk is <strong>{say(first)}</strong> long. The other rules stop at the white dots.</p>}
        </Says>
      </div>
      <More>
        {!reached && <Range label="How far you can go" value={state.radius} min={0} max={3} step={.01} onChange={r => set({ radius: r, contact: 0 })} format={say} />}
        <Range label="Slope of the road" value={state.slope} min={-1} max={1} step={.05} onChange={slope => set({ slope })} format={say} />
      </More>
    </Lesson>
  );
}
