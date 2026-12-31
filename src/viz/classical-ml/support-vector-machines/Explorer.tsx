"use client";

import { useId, useMemo } from "react";
import { Choices, Figure, Handle, Lesson, More, Range, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { fixtureHardFit, marginFixture, projectContacts, signedMargin, trainSvm, weights } from "./model";

const spec = { extra: [4, -3, 4, .05], angle: [0, -90, 90, 1], offset: [0, -1.5, 1.5, .05], mode: [0, 0, 1, 1], penalty: [1, .05, 2, .05], reference: [4, -3, 4, .05] } as const;
const presets = [{}, { extra: 1 }, { extra: -2.5, mode: 1 }, { extra: 1, offset: .6 }, { angle: 75 }];
const names = ["A", "B", "C", "D", "E"];
/** One unit is 5 metres. */
const metres = (width: number) => `${Number((width * 5).toFixed(1))} m`;
const fmt = (v: number) => v.toFixed(3).replace("-", "−");

function House({ size }: { size: number }) {
  return <g transform={`scale(${size / 40})`} stroke="#382e27" strokeWidth="2.6" strokeLinejoin="round"><rect x="-14" y="-6" width="28" height="22" fill="#f0cdb8" /><path d="M-20-5L0-22 20-5Z" fill="#b0522f" /><rect x="-4" y="4" width="8" height="12" fill="#5c3425" /></g>;
}
function Tree({ size, pot }: { size: number; pot: boolean }) {
  return <g transform={`scale(${size / 40})`} stroke="#382e27" strokeWidth="2.6" strokeLinejoin="round"><path d="M0 4V16" strokeWidth="5" /><circle cy="-7" r="14" fill="#5d9368" />{pot && <path d="M-10 8H10L7 20H-7Z" fill="#cf6b4c" />}</g>;
}

export default function Explorer() {
  const clip = useId();
  const narrow = useNarrow();
  const { state, set, reset } = useExperiment(spec, presets);
  const points = useMemo(() => marginFixture(state.extra), [state.extra]);
  const soft = useMemo(() => trainSvm(points, { id: "linear", gamma: 1, degree: 1 }, state.penalty), [points, state.penalty]);
  const trial = projectContacts(points, state.angle);
  const before = projectContacts(marginFixture(state.reference), state.angle);
  const best = fixtureHardFit(state.extra);
  const loose = state.mode === 1;
  const [wx, wy] = weights(soft), length = Math.hypot(wx, wy);

  // The road that is drawn: a direction across it, its middle and its width.
  const open = loose ? length > 1e-7 : trial.gap > 1e-9;
  const across = loose ? [wx / (length || 1), wy / (length || 1)] as const : trial.normal;
  const middle = loose ? -soft.b / (length || 1) : trial.center + state.offset;
  const width = loose ? 2 / (length || 1) : Math.max(0, trial.gap);
  const line = open ? loose ? { wx, wy, b: soft.b } : { wx: 2 * across[0] / width, wy: 2 * across[1] / width, b: -2 * middle / width } : null;
  const table = points.map(p => line && signedMargin(p.c, line.wx * p.x + line.wy * p.y + line.b));
  const reach = points.map(p => across[0] * p.x + across[1] * p.y - middle);
  const inside = open ? points.flatMap((p, i) => (table[i]!.slack > 1e-3 ? [i] : [])) : [];
  const holds = loose ? soft.alpha.flatMap((a, i) => a > 1e-7 ? [i] : []) : open ? points.flatMap((p, i) => Math.abs(trial.projected[i] - (p.c ? trial.upper : trial.lower)) < 1e-9 ? [i] : []) : [];
  const turned = !loose && (state.angle !== 0 || state.offset !== 0);

  const wide = narrow ? 360 : 1000, high = narrow ? 262 : 420, unit = narrow ? 43 : 101;
  const px = (x: number) => wide / 2 + (x - (narrow ? .5 : .5)) * unit, py = (y: number) => high / 2 - y * unit;
  const cx = px(across[0] * middle), cy = py(across[1] * middle);
  const turn = -Math.atan2(across[1], across[0]) * 180 / Math.PI;
  const half = width * unit / 2, head = Math.min(narrow ? 9 : 14, half * .5);
  const mark = narrow ? 30 : 50;
  const said = (list: number[]) => list.map((i, at) => `${at ? at === list.length - 1 ? " and " : ", " : ""}${names[i]}`).join("");

  return <Lesson reset={reset}
    ask="The widest road that fits runs between the houses and the trees. Drag tree E to the left. When does the road start to change?"
    working={<>
      <p>The road is the set of places where w · x + b lies between −1 and 1, and its width is 2 / |w|. The widest road has the smallest |w| that still gives every house −1 or less and every tree 1 or more. The points that end up exactly on the edge are the <b>support vectors</b>.</p>
      <p>{best ? `The widest clean road here is ${metres(best.gap)} and runs straight up the picture.` : "Tree E stands among the houses, so no straight line can keep them apart."} One step on the map is 5 metres.</p>
      <p>The forgiving road also pays C × slack for everything that stands in it. Slack is 0 outside the road, between 0 and 1 inside it on the right side, and above 1 on the wrong side. {loose && `Here C = ${state.penalty.toFixed(2)}.`}</p>
      {line && <table><thead><tr><th>Point</th><th>Margin</th><th>Slack</th><th>Side</th>{loose && <th>Pull on the road</th>}</tr></thead><tbody>{points.map((p, i) => <tr key={i}><td>{names[i]}, a {p.c ? "tree" : "house"}</td><td>{fmt(table[i]!.margin)}</td><td>{fmt(table[i]!.slack)}</td><td>{table[i]!.prediction === p.c ? "right" : "wrong"}</td>{loose && <td>{fmt(soft.alpha[i])}</td>}</tr>)}</tbody></table>}
    </>}>
    <Figure size={[wide, high]} label={open ? `A road ${metres(width)} wide between two houses and three trees. Tree E is at ${state.extra.toFixed(2)}.` : "No straight road fits between the houses and the trees."}>
      <defs><clipPath id={clip}><rect width={wide} height={high} rx="4" /></clipPath></defs>
      <g data-tf={232} data-values={[wide, high].join(" ")} />
      <rect data-paper="" width={wide} height={high} rx="4" fill="#dfe3bd" stroke="#7c6a42" strokeWidth="1.5" />
      <g clipPath={`url(#${clip})`}>
        <g data-tf={230} data-values={[cx, cy, turn * Math.PI / 180, open ? half : 0, wide, narrow ? 1 : 0].join(" ")} />
        <g data-paper="" transform={`translate(${cx} ${cy}) rotate(${turn})`} visibility={open ? undefined : "hidden"}>
          <rect x={-width * unit / 2} y={-wide} width={width * unit} height={2 * wide} fill="#c9c2b4" />
          <path d={`M${-width * unit / 2} ${-wide}V${wide}M${width * unit / 2} ${-wide}V${wide}`} stroke="#382e27" strokeWidth="3.5" />
          <path d={`M0 ${-wide}V${wide}`} stroke="#fffaf0" strokeWidth={narrow ? 3 : 5} strokeDasharray={narrow ? "12 10" : "24 18"} />
        </g>
        {!loose && state.extra < 2 && state.reference >= 2 && open && <path d={`M${px(before.upper * across[0]) - 900 * across[1]} ${py(before.upper * across[1]) - 900 * across[0]}L${px(before.upper * across[0]) + 900 * across[1]} ${py(before.upper * across[1]) + 900 * across[0]}`} stroke="#6b5a49" strokeWidth="2" strokeDasharray="6 7" />}
        {turned && best && <path d={`M${px(-2)} 0V${high}M${px(best.gap - 2)} 0V${high}`} stroke="#28584e" strokeWidth="3" strokeDasharray="10 8" />}
        {open && <><path transform={`translate(${cx} ${cy}) rotate(${turn})`} d={`M${-half + 4} 0H${half - 4}M${-half + 4 + head} ${-head * .7}L${-half + 4} 0L${-half + 4 + head} ${head * .7}M${half - 4 - head} ${-head * .7}L${half - 4} 0L${half - 4 - head} ${head * .7}`} fill="none" stroke="#913e28" strokeWidth={narrow ? 3 : 5} strokeLinejoin="round" />
          <text x={cx} y={cy - (narrow ? 14 : 22)} textAnchor="middle" className="is-strong" style={{ fill: "#7d2f1b", fontSize: narrow ? 17 : 27, paintOrder: "stroke", stroke: "#c9c2b4", strokeWidth: narrow ? 7 : 11, strokeLinejoin: "round" }}>{metres(width)}</text></>}
      </g>
      {points.map((p, i) => {
        const labelRight = px(p.x) < mark * 1.06 || (p.c === 1 && px(p.x) < wide - mark * 1.06);
        const mine = <>
          <g data-tf={231} data-values={[p.c, mark, Number(i === 4), Number(holds.includes(i)), Number(inside.includes(i)), across[0], -across[1], Number(loose)].join(" ")} />
          <g data-paper="">
            {holds.includes(i) && <circle r={mark * .74} fill="#fffaf0" fillOpacity=".7" stroke="#913e28" strokeWidth="3.5" />}
            {p.c ? <Tree size={mark} pot={i === 4} /> : <House size={mark} />}
          </g>
          <text x={labelRight ? mark * .78 : -mark * .78} y={narrow ? -10 : -20} textAnchor={labelRight ? "start" : "end"} className="is-strong" style={{ paintOrder: "stroke", stroke: "#dfe3bd", strokeWidth: 5 }}>{names[i]}</text>
        </>;
        return i < 4 ? <g key={i} transform={`translate(${px(p.x)} ${py(p.y)})`}>{mine}</g>
          : <Handle key={i} x={px(p.x)} y={py(p.y)} axis="x" label="Tree E" text={`${state.extra.toFixed(2)} across. ${open ? `The road is ${metres(width)} wide.` : "No road fits."}`} now={state.extra} min={-3} max={4} hit={narrow ? 26 : 40}
              onDrag={to => set({ extra: (to.x - px(0)) / unit })} onStep={dx => set({ extra: state.extra + dx * .1 })}>{mine}
              <path transform={`translate(0 ${mark * 1.02})`} d="M-6-5l-7 5 7 5M6-5l7 5-7 5M-12 0H12" fill="none" stroke="#382e27" strokeWidth="2.4" /></Handle>;
      })}
    </Figure>
    <Says>{!open && best ? <p>No straight road fits at this angle. Under More to change, turn the road back towards upright.</p>
      : !open ? <p>Tree E now stands among the houses. No straight road fits between them. {!loose && "Under More, let the road be forgiving."}</p>
      : loose ? <p>This forgiving road is <strong>{metres(width)}</strong> wide. {inside.length ? `${said(inside)} ${inside.length > 1 ? "are" : "is"} past the edge on ${inside.length > 1 ? "their" : "its"} side, and that costs a fine.` : "Nothing stands in it."} {holds.length ? `It is held in place by ${said(holds)}.` : ""}</p>
      : inside.length ? <p>Shifted this way, the road runs into {said(inside)}. Put it back in the middle of the gap.</p>
      : turned ? <p>Turned like this, the road is only <strong>{metres(width)}</strong> wide. The green dashes show the widest one{best && `, ${metres(best.gap)}`}.</p>
      : state.extra > 2 ? <p>The road is <strong>{metres(width)}</strong> wide. {said(holds)} touch it and hold it there. E stands well back, so moving it changes nothing yet.</p>
      : state.extra === 2 ? <p>The road is still <strong>{metres(width)}</strong> wide, but E now touches the edge. One more step and it pushes.</p>
      : <p>Now E is on the edge and squeezes the road to <strong>{metres(width)}</strong>. C and D no longer matter. The points that hold the edge are called <strong>support vectors</strong>.</p>}</Says>
    <More>
      <Range label="Turn the road" value={state.angle} min={-90} max={90} step={1} format={v => `${v}°`.replace("-", "−")} onChange={angle => set({ angle, mode: 0 })} />
      <Range label="Move the road sideways" value={state.offset} min={-1.5} max={1.5} step={.05} format={v => metres(v).replace("-", "−")} onChange={offset => set({ offset, mode: 0 })} />
      <Choices label="Kind of road" options={["Nothing may stand in it", "Forgiving"]} value={state.mode} onChange={mode => set({ mode })} />
      {loose && <Range label="Fine for standing in the road (C)" value={state.penalty} min={.05} max={2} step={.05} format={v => v.toFixed(2)} onChange={penalty => set({ penalty })} />}
      <button type="button" onClick={() => set({ extra: 4, angle: 0, offset: 0, mode: 0 })}>Put everything back</button>
    </More>
  </Lesson>;
}
