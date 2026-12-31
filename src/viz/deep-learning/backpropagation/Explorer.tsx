"use client";

import { Figure, Lesson, More, Press, Range, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { nudgeOne } from "./trace";
import styles from "./taps.module.css";

const spec = { w: [1, -2, 2, .001], delta: [.1, -.1, .1, .001], pick: [0, 0, 2, 1] } as const;
const presets = [{}, { delta: .001 }, { w: -1 }, { w: -.005, delta: .01 }, { w: 0 }];
const n = (v: number, digits = 3) => Number(v.toFixed(digits)).toString().replace("-", "−");
const change = (v: number) => `${v > 0 ? "+" : ""}${Math.abs(v) < .01 && v ? Number(v.toPrecision(3)).toFixed(6).replace("-", "−") : n(v)}`;
const names = ["the main tap", "the top tap", "the bottom tap"], short = ["the main tap", "the left tap", "the right tap"];

const desk = {
  size: [1000, 424], valve: [[250, 196], [610, 96], [610, 296]], bore: 18,
  pipe: ["M0 196H430", "M430 196V96H800V124", "M430 196V296H800V324"],
  blame: ["M420 236H30", "M770 134H464V236H420", "M690 342H400V236"],
  sum: [[330, 236], [545, 134], [545, 342]],
  pool: [[800, 152], [800, 352]], room: [[905, 158], [905, 358]],
} as const;
const phone = {
  size: [360, 356], valve: [[180, 62], [70, 196], [282, 196]], bore: 13,
  pipe: ["M180 0V126", "M180 126H70V268", "M180 126H282V268"],
  blame: ["M214 118V14", "M104 262V152H143V136H214V118", "M248 262V152H214V118"],
  sum: [[214, 66], [104, 214], [248, 214]],
  pool: [[70, 284], [282, 284]], room: [[70, 316], [282, 316]],
} as const;

const pipePoints = (d: string) => {
  let x = 0, y = 0;
  return [...d.matchAll(/([MHV])(\d+)(?: (\d+))?/g)].flatMap(([, axis, first, second]) => {
    if (axis !== "V") x = Number(first);
    if (axis !== "H") y = Number(second ?? first);
    return [x, y];
  });
};

export default function Explorer() {
  const narrow = useNarrow();
  const { state, set, reset } = useExperiment(spec, presets);
  const { w, delta } = state, pick = state.pick as 0 | 1 | 2;
  const { now, blame, predicted, measured } = nudgeOne(w, pick, delta);
  const at = narrow ? phone : desk, called = narrow ? short : names;
  const flows = [now.gradient, now.returns[0], now.returns[1]];
  const strong = (narrow ? 15 : 24) / Math.max(5, ...flows);
  const crossed = pick === 0 && (w > 0) !== (w + delta > 0);
  const longest = Math.max(Math.abs(predicted), Math.abs(measured), 1e-12);
  const paper = "#eee4cf";
  const settings = [n(w), "× 1", "× 2"];

  return <Lesson reset={reset}
    ask="Water runs through three taps and makes two puddles. Both spots should be dry. Press a tap to give it a tiny turn and see how the mess changes."
    working={<>
      <p>The main tap lets through h = max(0, w) litres. The two pipes pass on 1 × h and 2 × h, and both spots should get 0. The mess is L = ½(h² + (2h)²), here {n(now.loss)}.</p>
      <p>The blame is a slope: how fast L changes when a tap turns. At its spot each pipe starts with the spilled litres, {n(now.residuals[0])} and {n(now.residuals[1])}. Going back through a pipe multiplies by what that pipe multiplies by: {n(now.residuals[0])} × 1 = {n(now.returns[0])} and {n(now.residuals[1])} × 2 = {n(now.returns[1])}. Where the pipes meet, the two are added. Working backwards like this is called <b>backpropagation</b>.</p>
      <table><thead><tr><th>Tap</th><th>Setting</th><th>Its blame</th></tr></thead><tbody>{names.map((name, i) => <tr key={name}><td>{name}</td><td>{settings[i]}</td><td>{n(blame[i])}</td></tr>)}</tbody></table>
      <p>For a turn of {n(delta)} the blame predicts {change(predicted)}. The real change is {change(measured)}, a difference of {change(measured - predicted)}. A turn ten times smaller makes that difference about a hundred times smaller, as long as the tap is not opened or shut on the way.</p>
      <p>A shut tap (w at 0 or below) passes nothing, so its blame is taken to be 0. At exactly 0 the slope has two possible values, and 0 is the usual choice.</p>
    </>}>
    <Figure size={at.size} label={`Water spills ${n(now.outputs[0])} and ${n(now.outputs[1])} litres. The main tap gets blame ${n(now.gradient)}.`}>
      {at.pool.map(([x, y], i) => { const r = Math.sqrt(Math.max(0, now.outputs[i])) * (narrow ? 27 : 60); return <g key={i}>
        <ellipse cx={x} cy={y} rx={narrow ? 50 : 100} ry={narrow ? 12 : 24} fill="none" stroke="#776656" strokeWidth="1.6" strokeDasharray="5 5" />
        <g data-tf={280} data-values={[x, y, Math.min(r, narrow ? 50 : 100), pick, delta].join(" ")} />
        {r > 0 && <ellipse data-paper="" cx={x} cy={y} rx={Math.min(r, narrow ? 50 : 100)} ry={Math.min(r, narrow ? 50 : 100) * .24} fill="#7fb2c6" stroke="#2f5d70" strokeWidth="2" />}
      </g>; })}
      {at.room.map(([x, y], i) => <text key={i} x={x} y={y} textAnchor={narrow ? "middle" : "start"} style={{ paintOrder: "stroke", stroke: paper, strokeWidth: 4 }}>{now.outputs[i] ? <tspan className="is-strong">{n(now.outputs[i], 2)} {now.outputs[i] === 1 ? "litre" : "litres"}</tspan> : "dry"}</text>)}
      {at.pipe.map((d, i) => <g key={i}>
        <g data-tf={281} data-values={[at.bore, Math.min(1, now.h), pick, delta, ...pipePoints(d)].join(" ")} />
        <g data-paper="" fill="none" strokeLinejoin="round"><path d={d} stroke="#4d6470" strokeWidth={at.bore + 6} /><path d={d} stroke={now.h ? "#8fc0d2" : "#efe6d2"} strokeWidth={at.bore} /></g>
      </g>)}
      {/* Blame comes back the other way, as wide as its number. */}
      {flows.map((value, i) => {
        const [x, y] = at.sum[i], used = pick === 0 || pick === i;
        return <g key={i} opacity={used ? 1 : .45}>
          <g data-tf={282} data-values={[value ? Math.max(2.5, value * strong) : 1.6, value, pick, delta, ...pipePoints(at.blame[i])].join(" ")} />
          <path data-paper="" d={at.blame[i]} fill="none" stroke={value ? "#cf6b4c" : "#9b8a77"} strokeWidth={value ? Math.max(2.5, value * strong) : 1.6} strokeDasharray={value ? undefined : "4 6"} strokeLinejoin="round" />
          {i === 0 && <path transform={narrow ? `translate(214 14) rotate(-90)` : "translate(30 236)"} d={narrow ? "M0-14L16 0 0 14Z" : "M0-20L-24 0 0 20Z"} fill={value ? "#cf6b4c" : "#9b8a77"} />}
          <rect x={x - (narrow ? 17 : 26)} y={y - (narrow ? 11 : 16)} width={narrow ? 34 : 52} height={narrow ? 22 : 32} rx={narrow ? 11 : 16} fill="#fffaf0" stroke="#7d2f1b" strokeWidth="2" /><text x={x} y={y + (narrow ? 5 : 7)} textAnchor="middle" className="is-strong" style={{ fill: "#7d2f1b" }}>{n(value, 2)}</text>
        </g>;
      })}
      {!narrow && <text x="30" y="284" style={{ fill: "#7d2f1b" }}>blame flows back</text>}
      {at.valve.map(([x, y], i) => {
        const turn = (i ? 0 : w * 60) + (pick === i ? delta * 200 : 0), r = narrow ? 14 : 22;
        return <Press key={i} x={x} y={y} label={`Turn ${called[i]}, blame ${n(blame[i])}`} pressed={pick === i} onPress={() => set({ pick: i })}>
          <g data-tf={283} data-values={[r, turn, Number(pick === i)].join(" ")} />
          <g data-paper="">
            <circle r={narrow ? 24 : 32} fill={pick === i ? "#f0b64b" : "transparent"} fillOpacity=".7" />
            <g transform={`rotate(${turn})`}><circle r={r} fill="#fffaf0" stroke="#382e27" strokeWidth="4" /><path d={`M${-r} 0H${r}M0 ${-r}V${r}`} stroke="#382e27" strokeWidth="4" /></g>
          </g>
          <text x={narrow ? i === 1 ? -4 : i ? 4 : -30 : 0} y={narrow ? i ? -28 : 4 : -38} textAnchor={narrow && !i ? "end" : "middle"} className="is-strong" style={{ paintOrder: "stroke", stroke: paper, strokeWidth: 5 }}>{settings[i]}</text>
        </Press>;
      })}
    </Figure>
    <div className={styles.under}>
      <div className={styles.check} aria-label="Change in the mess">
        <p>The mess is {n(now.loss)}. Turning {called[pick]} by {n(delta)} changes it by:</p>
        {([["Blame predicts", predicted], ["Real change", measured]] as const).map(([label, value], i) => <div key={label}><span>{label}</span><i><b data-real={i === 1 || undefined} style={{ width: `${Math.abs(value) / longest * 100}%` }} /></i><strong>{change(value)}</strong></div>)}
      </div>
      <div>
        <Says><p>{crossed ? <>The tap was shut, so its blame was 0. The turn <strong>opened it</strong>, and the prediction could not know that.</>
          : !now.gate ? <>The main tap is shut. No water gets out, and <strong>no blame gets back</strong> to any tap.</>
          : pick === 0 ? <>{narrow ? "The right" : "The bottom"} puddle sends back more, because its pipe doubles everything. The main tap feeds both, so it takes the blame from both: {n(now.returns[0], 2)} + {n(now.returns[1], 2)} = <strong>{n(now.gradient, 2)}</strong>.</>
          : <>This tap only reaches one puddle, so only that puddle blames it. Its blame is <strong>{n(blame[pick], 2)}</strong>.</>}</p></Says>
        <button type="button" className={styles.main} disabled={!now.gradient} onClick={() => set({ w: w - .1 * now.gradient })}>Turn the main tap down by a tenth of its blame</button>
      </div>
    </div>
    <More>
      <Range label="How far the main tap is open" min={-2} max={2} step={.05} value={w} format={v => v <= 0 ? `${n(v)}, shut` : n(v)} onChange={value => set({ w: value })} />
      <Range label="Size of the tiny turn" min={-.1} max={.1} step={.001} value={delta} onChange={value => set({ delta: value })} />
      <button type="button" onClick={() => set({ w: -.005, delta: .01, pick: 0 })}>Start with a tap that is only just shut</button>
    </More>
  </Lesson>;
}
