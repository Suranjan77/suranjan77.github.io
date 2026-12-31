"use client";

import { Choices, Figure, Handle, Lesson, More, Press, Range, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { compareBlocks, type Features } from "./block";

const spec = { gain: [0, -1, 1, .05], layout: [0, 0, 1, 1], channel: [2, 0, 2, 1], constant: [0, 0, 1, 1] } as const;
const presets = [{}, { layout: 1, channel: 1 }, { gain: 1 }, { gain: 1, layout: 1 }, { constant: 1, layout: 1 }];
const n = (v: number) => Number(v.toFixed(2)).toString().replace("-", "−");
const list = (v: Features | readonly number[]) => v.map(n).join(", ");

export default function Explorer() {
  const narrow = useNarrow();
  const { state, set, reset } = useExperiment(spec, presets);
  const { gain, layout, channel } = state;
  const x: Features = state.constant ? [2, 2, 2] : [1, 2, 3];
  const { pre, post } = compareBlocks(x, gain);
  const active = layout ? post : pre;
  const out = active.output[channel], left = x[channel];

  const unit = narrow ? 17 : 31, step = narrow ? 58 : 76;
  const start = narrow ? { x: 58, y: 82 } : { x: 48, y: 204 }, end = narrow ? { x: 58, y: 444 } : { x: 806, y: 204 };
  const track = narrow ? { bypass: "M80 122V314Q80 320 86 320H180", branch: "M270 122V314Q270 320 264 320H186Q180 320 180 326V371", top: "M80 122H270" } : { bypass: "M262 204C300 204 280 84 330 84H590C640 84 620 204 664 204H766", branch: "M262 204C300 204 280 330 330 330H590C640 330 620 204 664 204", top: "" };
  const spots = narrow ? [[270, 170], [180, 360]] : [[372, 330], [728, 204]];
  const shop = narrow ? [270, 238] : [510, 330], join = narrow ? [180, 320] : [664, 204];
  const [gx, gy] = spots[layout], r = narrow ? 24 : 38;

  const group = (values: Features | readonly number[], at: { x: number; y: number }) => <g>
    <path d={`M${at.x - step * .5} ${at.y + 3}h${step * 3}`} stroke="#6b4a30" strokeWidth={narrow ? 5 : 8} strokeLinecap="round" />
    {values.map((value, i) => {
      const cx = at.x + i * step, tall = Math.max(3, Math.abs(value) * unit), under = value < 0;
      const w = narrow ? 24 : 40;
      return <g key={i}>
        <g data-tf={310} data-values={[cx, at.y, w, value * unit, Number(i === channel)].join(" ")} />
        <g data-paper="" transform={`translate(${cx} ${at.y + (under ? 8 : 0)})`}><rect x={-w / 2} y={under ? 0 : -tall} width={w} height={tall} rx="4" fill={i === channel ? "#5fa38f" : under ? "#e2a58b" : "#c99a5f"} stroke="#4a331f" strokeWidth="2.5" />{tall > 18 && <path d={`M${-w / 4} ${under ? 0 : -tall}v${tall}M${w / 4} ${under ? 0 : -tall}v${tall}`} stroke="#4a331f" strokeWidth="2" />}</g>
        <text x={cx} y={at.y + 1 + (under ? tall + (narrow ? 22 : 30) : narrow ? 20 : 28)} textAnchor="middle" className="is-strong" style={i === channel ? { fill: "#1f5a4d" } : undefined}>{n(value)}</text>
      </g>;
    })}
  </g>;

  return <Lesson reset={reset}
    ask={`Three cases leave with sizes ${list(x)}. Drag the yellow resizing gate to the dashed circle after the join. Does the green case still arrive at the size it left?`}
    working={<>
      <p>Three numbers travel together: {list(x)}. The bypass carries them unchanged. The other line passes them through a workshop F, and at the join the two are added. Adding a line that skips the work is called a <b>residual connection</b>.</p>
      <p>The gate is <b>layer normalisation</b>. It subtracts the average of the three numbers and divides by their typical spread: LN(v) = (v − average) / √(variance + 0.00001). Here it receives {list(active.normInput)}, with average {n(active.stats.mean)} and variance {n(active.stats.variance)}.</p>
      <table><thead><tr><th>Case</th><th>Bypass</th><th>Workshop adds</th><th>After the join</th><th>Gate on the workshop line</th><th>Gate after the join</th></tr></thead><tbody>{x.map((value, i) => <tr key={i}><td>{i + 1}{i === channel && ", green"}</td><td>{n(value)}</td><td>{n(active.branch[i])}</td><td>{n(active.sum[i])}</td><td>{n(pre.output[i])}</td><td>{n(post.output[i])}</td></tr>)}</tbody></table>
      <p>The workshop multiplies the three numbers by {list([gain, -.5 * gain, .75 * gain])}. With the gate first the block is x + F(LN(x)). With the gate last it is LN(x + F(x)). If all three numbers are equal, the gate has nothing to spread out and gives 0, 0, 0.</p>
    </>}>
    <Figure size={narrow ? [360, 494] : [1000, 400]} label={`The green case leaves with size ${n(left)} and arrives with size ${n(out)}. The gate stands ${layout ? "after the join" : "on the workshop line"}.`}>
      <g data-tf={313} data-values={[narrow ? 360 : 1000, narrow ? 494 : 400, Number(narrow)].join(" ")} />
      {[track.top, track.branch, track.bypass].map((d, i) => d && <g key={i} fill="none" strokeLinejoin="round"><path d={d} stroke="#8a765f" strokeWidth={narrow ? 14 : 22} strokeDasharray={narrow ? "4 8" : "6 12"} /><path d={d} stroke="#382e27" strokeWidth={narrow ? 9 : 14} /><path d={d} stroke="#eee4cf" strokeWidth={narrow ? 5 : 9} /></g>)}
      <text x={narrow ? 92 : 460} y={narrow ? 200 : 62} textAnchor={narrow ? "start" : "middle"}>bypass</text>
      <text x={narrow ? 92 : 460} y={narrow ? 218 : 118} textAnchor={narrow ? "start" : "middle"} className="is-quiet">{list(x)}</text>
      <g transform={`translate(${shop[0]} ${shop[1]})`}><g data-tf={311} data-values={[narrow ? 1 : 0, gain].join(" ")} /><path data-paper="" d={narrow ? "M-34 20V-14L0-32 34-14V20Z" : "M-56 30V-22L0-52 56-22V30Z"} fill="#f3d3c0" stroke="#382e27" strokeWidth="2.6" /><text y={narrow ? 6 : 8} textAnchor="middle" style={{ fontSize: narrow ? 13 : 18, paintOrder: "stroke", stroke: "#efd9af", strokeWidth: 3 }}>workshop</text></g>
      <text x={narrow ? 270 : 510} y={narrow ? 278 : 386} textAnchor="middle" className="is-quiet" style={{ paintOrder: "stroke", stroke: "#eee4cf", strokeWidth: 5 }}>{gain ? `adds ${list(active.branch)}` : "adds nothing"}</text>
      <circle cx={join[0]} cy={join[1]} r={narrow ? 13 : 20} fill="#fffaf0" stroke="#382e27" strokeWidth="3" /><path d={`M${join[0] - 7} ${join[1]}h14M${join[0]} ${join[1] - 7}v14`} stroke="#382e27" strokeWidth="3.5" />
      <Press x={spots[1 - layout][0]} y={spots[1 - layout][1]} label={`Put the resizing gate ${layout ? "on the workshop line" : "after the join"}`} onPress={() => set({ layout: 1 - layout })}><path d={`M${-r * .66} ${r * .56}V0a${r * .66} ${r * .66} 0 0 1 ${r * 1.32} 0v${r * .56}`} fill="none" stroke="#8a5a14" strokeWidth="2.3" strokeDasharray="5 4" /></Press>
      <g data-tf={314} data-values={[Number(narrow), join[0], join[1], end.x + channel * step, end.y, out, channel, layout].join(" ")} />
      {group(x, start)}{group(active.output, end)}
      {!narrow && <text x={start.x + step} y="64" textAnchor="middle" className="is-quiet">leaves</text>}{!narrow && <text x={end.x + step} y="64" textAnchor="middle" className="is-quiet">arrives</text>}
      {narrow && <><text x="222" y="84" className="is-quiet">leaves</text><text x="222" y="446" className="is-quiet">arrives</text></>}
      <Handle x={gx} y={gy} label="Resizing gate" text={layout ? "after the join" : "on the workshop line"} now={layout} min={0} max={1} hit={r + 4} onPress={() => set({ layout: 1 - layout })}
        onDrag={to => set({ layout: Math.hypot(to.x - spots[0][0], to.y - spots[0][1]) < Math.hypot(to.x - spots[1][0], to.y - spots[1][1]) ? 0 : 1 })} onStep={(dx, dy) => set({ layout: layout + Math.sign(dx + dy) })}>
        <g data-tf={312} data-values={[r, ...active.normInput, gx, gy].join(" ")} />
        <g data-paper="" transform={`scale(${r / 38})`}><path d="M-34 34V-8A34 34 0 0 1 34-8V34H18V-6A18 18 0 0 0-18-6V34Z" fill="#f0b64b" stroke="#382e27" strokeWidth="3.4" strokeLinejoin="round" /><path d="M-9 12h18M-9 12l5-5M-9 12l5 5M9 12l-5-5M9 12l-5 5" stroke="#382e27" strokeWidth="2.6" fill="none" /></g>
      </Handle>
    </Figure>
    <Says><p>{layout ? state.constant ? <>All three were the same size, so after the gate there is no difference left to show: every case arrives as <strong>0</strong>.</>
      : <>The gate now stands where everything comes through. It shifts the three so that they average 0 and gives them a standard spread. The green case left at {n(left)} and arrives at <strong>{n(out)}</strong>{gain ? "." : ", even though the workshop added nothing."}</>
      : <>The gate only touches what goes into the workshop. The green case left at {n(left)}, {gain ? <>the workshop added {n(active.branch[channel])}, and it arrives at <strong>{n(out)}</strong>.</> : <>the workshop added nothing, and it arrives at <strong>{n(out)}, just as it left</strong>.</>}</>}</p></Says>
    <More>
      <Range label="How strongly the workshop works" min={-1} max={1} step={.05} value={gain} onChange={value => set({ gain: value })} />
      <Choices label="Follow case number" options={["1", "2", "3"]} value={channel} onChange={value => set({ channel: value })} />
      <Choices label="Sizes at the start" options={["1, 2, 3", "2, 2, 2"]} value={state.constant} onChange={value => set({ constant: value })} />
    </More>
  </Lesson>;
}
