"use client";

import { Choices, Figure, Handle, Lesson, More, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { useView } from "@/viz/kit/useView";
import { editExperiment, readExperiment } from "@/viz/kit/experimentState";
import { sample, contexts, nextDraw, spec, words, type Settings } from "./experiment";
import styles from "./strip.module.css";

const keys = Object.keys(spec) as (keyof Settings)[];
const initial = readExperiment(spec, [], new URLSearchParams());
function read(params: URLSearchParams) {
  const values = new URLSearchParams();
  for (const key of keys) if (params.has(key)) values.set("v." + key, params.get(key)!);
  const past = (params.get("past") ?? "").split("|").slice(0, 8).filter(chunk => {
    const nums = chunk.split(",");
    return nums.length === keys.length && nums.every(n => n.length > 0 && n.length < 12 && Number.isFinite(Number(n)));
  }).join("|");
  if (params.has("step")) values.set("step", params.get("step")!);
  return { ...readExperiment(spec, [{}, { p: .75 }], values), past };
}
function unpack(chunk: string) {
  const values = chunk.split(",").map(Number);
  return editExperiment(spec, initial, Object.fromEntries(keys.map((key, i) => [key, values[i]])));
}
const f = (v: number) => v > 0 && v < .0005 ? "<0.001" : v.toFixed(3);
const percent = (v: number) => v > 0 && v < .005 ? "<1%" : `${Math.round(v * 100)}%`;
const palette = ["#e0b77d", "#b8c8b6", "#a9c0cf", "#f0a987", "#d3c4d8"];

export default function Explorer() {
  const narrow = useNarrow();
  const [s, change] = useView(read);
  const { past: _past, ...setting } = s;
  const history = s.past ? s.past.split("|") : [];
  const prefix: number[] = [];
  for (const chunk of history) prefix.push(sample(contexts[(prefix.at(-1) ?? -1) + 1], unpack(chunk)).selected.index);
  const masses = contexts[(prefix.at(-1) ?? -1) + 1];
  const { rows, selected, kept, greedy } = sample(masses, s);
  const plain = sample(masses, { ...s, temperature: 1, mode: 0 }).selected;
  const next = words[selected.index];
  const cut = rows.filter(r => !r.allowed);
  const resample = () => ({ seed: (s.seed + 1) % 10000, draw: nextDraw((s.seed + 1) % 10000) });

  // Two strips. The lower one has every word; the upper one is what is left after the cut, stretched to full length.
  const g = narrow ? { x: 4, w: 352, top: 66, h: 62, low: 176, lh: 32, pin: 24 } : { x: 8, w: 984, top: 98, h: 92, low: 250, lh: 42, pin: 36 };
  const X = (v: number) => g.x + v * g.w;
  const scissors = greedy ? 1 : s.mode === 1 ? s.p : s.mode === 2 ? kept : 1;
  const label = (mass: number, name: string) => mass * g.w > name.length * (narrow ? 8.5 : 14) + 8;

  return <Lesson reset={() => change({ ...initial, past: "" })}
    ask="The upper strip holds the possible next words, and the pin picks one. Leave the pin where it is and change the temperature: the words slide under it."
    working={<>
      <p>Each word has a score. Divide the scores by the temperature, raise e to each, and divide by the total. Below 1 the likely words grow. Above 1 the unlikely ones do. At 0 the top word always wins.</p>
      <p>The scissors keep the likeliest words until their chances reach the chosen total (top-p). The other way is to keep a fixed number of words (top-k). What is left is stretched to fill the strip: each kept chance is divided by {f(kept)}.</p>
      <table><thead><tr><th>Word</th><th>Score</th><th>Before the cut</th><th>After</th><th>Ends at</th></tr></thead><tbody>{rows.map(r => <tr key={r.index}>
        <th>{words[r.index]}</th><td>{r.logit.toFixed(3).replace("-", "−")}</td><td>{f(r.raw)}</td><td>{r.allowed ? f(r.mass) : "cut"}</td><td>{r.allowed ? f(r.bottom) : "cut"}</td></tr>)}</tbody></table>
      <p>The place of the pin is a random number between 0 and 1, now {f(s.draw)}. On an exact edge, the word to the right wins. The chances come from a small table made by hand that only looks at the last word.</p>
    </>}>
    <p className={styles.poem}>Weather poem: {prefix.map(i => words[i] + ", ").join("")}<b>{next}</b></p>
    <Figure size={narrow ? [360, 246] : [1000, 342]} label={`${greedy ? "The likeliest word always wins" : `Draw ${f(s.draw)}`}: ${next}. ${rows.filter(r => r.allowed).map(r => `${words[r.index]} ${percent(r.mass)}`).join(", ")}.`}>
      {rows.map(r => <g key={r.index}>
        <g data-tf={860} data-values={[X(r.start), g.w * r.raw, g.low, g.lh, r.allowed ? 1 : 0, X(r.left), X(r.bottom), g.top + g.h, r.index].join(" ")} />
        <g data-paper=""><rect x={X(r.start)} y={g.low} width={g.w * r.raw} height={g.lh} fill={r.allowed ? palette[r.index] : "#e8dcc5"} stroke="#5c4b3c" strokeWidth="1.5" strokeDasharray={r.allowed ? undefined : "4 4"} />
          {r.allowed && <path d={`M${X(r.start)} ${g.low}L${X(r.left)} ${g.top + g.h}H${X(r.bottom)}L${X(r.top)} ${g.low}Z`} fill={palette[r.index]} fillOpacity=".38" />}</g>
        {label(r.raw, words[r.index]) && <text data-ride="" x={X((r.start + r.top) / 2)} y={g.low + g.lh * .66} textAnchor="middle" className="is-quiet" textDecoration={r.allowed ? undefined : "line-through"}>{words[r.index]}</text>}
      </g>)}
      {rows.filter(r => r.allowed).map(r => { const on = r === selected, wide = g.w * r.mass; return <g key={r.index}>
        <g data-tf={861} data-values={[X(r.left), wide, g.top, g.h, r.index, narrow ? 1 : 0].join(" ")} />
        <rect data-paper="" x={X(r.left)} y={g.top} width={wide} height={g.h} fill={palette[r.index]} stroke="#382e27" strokeWidth={on ? 0 : 1.5} />
        <g data-ride="">{label(r.mass, words[r.index]) && <><text x={X((r.left + r.bottom) / 2)} y={g.top + g.h * .48} textAnchor="middle" className="is-strong" style={{ fontSize: narrow ? 17 : 29 }}>{words[r.index]}</text>
          <text x={X((r.left + r.bottom) / 2)} y={g.top + g.h * .82} textAnchor="middle">{percent(r.mass)}</text></>}
        {!label(r.mass, words[r.index]) && wide > 13 && <text transform={`translate(${X((r.left + r.bottom) / 2) + (narrow ? 4 : 6)} ${g.top + g.h / 2}) rotate(-90)`} textAnchor="middle" className="is-strong">{words[r.index]}</text>}</g>
      </g>; })}
      <g data-tf={862} data-values={[X(selected.left), g.w * selected.mass, g.top, g.h, narrow ? 1 : 0].join(" ")} />
      <rect data-paper="" x={X(selected.left)} y={g.top} width={g.w * selected.mass} height={g.h} fill="none" stroke="#913e28" strokeWidth={narrow ? 4 : 6} />
      <text x={g.x} y={narrow ? 14 : 22} className="is-quiet">{greedy ? "only the top word counts" : "wider = more likely"}</text>
      {!greedy && <Handle x={X(scissors)} y={g.low + g.lh / 2} axis="x" label="Scissors: how much of the strip to keep" text={`Keep the likeliest ${percent(scissors)}`} now={Math.round(scissors * 100)} min={1} max={100}
        onDrag={to => change({ mode: 1, p: editExperiment(spec, setting, { p: (to.x - g.x) / g.w }).p })} onStep={by => change({ mode: 1, p: editExperiment(spec, setting, { p: scissors + by * .05 }).p })}>
        <g data-tf={864} data-values={[X(scissors), g.lh, narrow ? 1 : 0, Math.min(0, (narrow ? 338 : 969) - X(scissors))].join(" ")} />
        <g data-paper=""><path d={`M0 ${-g.lh / 2 - 6}V${g.lh / 2 + 6}`} stroke="#231b16" strokeWidth="3" strokeDasharray="6 4" />
          <g transform={`translate(${scissors > .97 ? narrow ? -2 : -4 : 0} ${narrow ? 30 : 38}) scale(${narrow ? .8 : 1})`} fill="none" stroke="#231b16" strokeWidth="3.5">
            <path d="M-9 -20L6 3M9 -20L-6 3" /><circle cx="-9" cy="9" r="6" fill="#fff9eb" /><circle cx="9" cy="9" r="6" fill="#fff9eb" />
          </g></g>
      </Handle>}
      {!greedy && <Handle x={X(s.draw)} y={g.top - g.pin} axis="x" label="Place of the pin" text={`${f(s.draw)}, on ${next}`} now={Math.round(s.draw * 1000) / 1000} min={0} max={.999}
        onDrag={to => change({ draw: editExperiment(spec, setting, { draw: (to.x - g.x) / g.w }).draw })} onStep={by => change({ draw: editExperiment(spec, setting, { draw: s.draw + by * .025 }).draw })}>
        <g data-tf={863} data-values={[X(s.draw), g.pin + (narrow ? 8 : 12), narrow ? 10 : 14].join(" ")} />
        <g data-paper=""><path d={`M0 0V${g.pin + (narrow ? 8 : 12)}`} stroke="#231b16" strokeWidth={narrow ? 3 : 4} strokeLinecap="round" />
          <circle r={narrow ? 10 : 14} fill="#913e28" stroke="#231b16" strokeWidth={narrow ? 2.5 : 3} /></g>
      </Handle>}
    </Figure>
    <div className="ls-below">
      <div className={styles.heat}><Range label="Temperature" value={s.temperature} min={0} max={3} step={.05} onChange={temperature => change({ temperature })} format={v => v === 0 ? "0, always the top word" : String(v)} /></div>
      <Says><p>{greedy ? <>At temperature 0 nothing is left to chance. The likeliest word, <strong>{next}</strong>, wins every time.</>
        : <>The pin is on <strong>{next}</strong>, so that is the next word. {plain.index !== selected.index ? <>The pin has not moved, but before the change this spot was “{words[plain.index]}”.</>
          : s.temperature === 1 && !cut.length ? "Cool it down to make the likely words wider, or warm it up to give the rare ones a chance."
          : <>The words changed width, but this spot still belongs to {next}.</>} {cut.length > 0 && `The scissors cut off ${cut.map(r => words[r.index]).join(", ")}.`}</>}</p></Says>
    </div>
    <div className={styles.do}>
      <button type="button" disabled={history.length >= 8} onClick={() => change({ ...resample(), past: [...history, keys.map(key => s[key]).join(",")].join("|") })}>Keep “{next}” and go on</button>
      <button type="button" disabled={!history.length} onClick={() => change({ ...unpack(history.at(-1)!), past: history.slice(0, -1).join("|") })}>Take back a word</button>
      {!greedy && <button type="button" onClick={() => change(resample())}>Put the pin somewhere by chance</button>}
    </div>
    <More>
      <Choices label="Which words to keep" options={["All", "Up to a total chance", "A fixed number"]} value={s.mode} onChange={mode => change({ mode })} />
      {s.mode === 1 && <Range label="Keep the likeliest words up to a total of" value={s.p} min={.01} max={1} step={.01} onChange={p => change({ p })} format={percent} />}
      {s.mode === 2 && <Range label="Number of words to keep" value={s.k} min={1} max={5} step={1} onChange={k => change({ k })} />}
      <label>Exact spot <input key={s.draw} type="number" min="0" max=".999" step=".001" defaultValue={s.draw} aria-label="Exact spot, from 0 to 0.999"
        onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); }}
        onBlur={e => { const n = e.currentTarget.valueAsNumber; if (e.currentTarget.validity.valid && Number.isFinite(n)) change({ draw: n }); else e.currentTarget.value = String(s.draw); }} /></label>
    </More>
  </Lesson>;
}
