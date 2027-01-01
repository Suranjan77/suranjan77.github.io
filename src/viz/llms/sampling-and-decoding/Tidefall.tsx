"use client";

import { useState } from "react";
import { Choices, Handle, Lesson, More, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import { editExperiment, readExperiment } from "@/viz/kit/experimentState";
import { sample, contexts, nextDraw, spec, words, type Settings } from "./experiment";
import { catches, input, orders } from "./tide";

type State = Settings & { past: string };
const keys = Object.keys(spec) as (keyof Settings)[];
const initial = readExperiment(spec, [], new URLSearchParams());
const f = (v: number) => v > 0 && v < .0005 ? "<0.001" : v.toFixed(3);
const percent = (v: number) => v > 0 && v < .0005 ? "<0.1%" : v < 1 && v > .9995 ? ">99.9%" : `${Number((v * 100).toFixed(1))}%`;
const tips = [
  { title: "Which side owns a seam?", prompt: "Drag the red pin to 0.500, between sky and sun.", observe: "Sun owns the seam. Each word includes its left edge and stops just short of its right edge." },
  { title: "Cut whole threads", prompt: "The scissors ask for 75%. Follow the gold thread at the right edge of sky.", observe: "Keeping all of sun takes the total to 80%. Sky stretches from 0.500 to 0.625, past the pin at 0.600." },
];

export default function Tidefall({ s, change, reset, unpack }: {
  s: State; change: (patch: Partial<State>) => void; reset: () => void; unpack: (chunk: string) => Settings;
}) {
  const narrow = useNarrow();
  const [guide, aim] = useState(1), [fired, fire] = useState(false);
  const history = s.past ? s.past.split("|") : [];
  const prefix: number[] = [];
  for (const chunk of history) prefix.push(sample(contexts[(prefix.at(-1) ?? -1) + 1], unpack(chunk)).selected.index);
  const masses = contexts[(prefix.at(-1) ?? -1) + 1];
  const { rows, selected, kept, greedy } = sample(masses, s);
  const plain = sample(masses, { ...s, temperature: 1, mode: 0 }).selected;
  const next = words[selected.index];
  const left = rows.filter(r => r.allowed).length;
  const resample = () => ({ seed: (s.seed + 1) % 10000, draw: nextDraw((s.seed + 1) % 10000) });


  const game = useGame("sampling-and-decoding", replay => orders(replay).map((order, i) => {
    const got = catches(s, order) && !history.length, wanted = words[order.word];
    return {
      name: ["Heat", "Trim", "One cut"][i],
      start: () => { fire(false); aim(1); change({ ...initial, draw:order.draw, past:"" }); },
      goal: [
        `Catch “${wanted}” under the red pin. Change the temperature of the silk.`,
        "Catch sky without cutting away sun. Keep the pin still.",
        `Catch “${wanted}” with one cut. Keep as many words as possible. Set the scissors, then cut.`,
      ][i],
      won: got && (i !== 2 || fired),
      lost: i === 2 && fired && !got && `You kept ${left} of 5. The pin at ${f(s.draw)} caught ${next}. The next cut needs ${order.threads} whole words.`,
      why: i === 0 ? `At temperature ${s.temperature}, ${next} spans ${f(selected.left)} to ${f(selected.bottom)}. The pin stayed at ${f(s.draw)}.`
        : `You kept ${percent(kept)} of the silk. Dividing ${percent(selected.raw)} by ${percent(kept)} gives ${next} a ${percent(selected.mass)} share under the same pin.`,
    };
  }));
  const free = game.at === null, one = game.at === 2, staging = one && !fired;
  const scissors = staging ? guide : s.mode === 1 ? s.p : s.mode === 2 ? kept : 1;
  const cut = (n: number) => {
    if (game.won) game.leave();
    const p = editExperiment<keyof Settings>(spec, s, {p:n}).p;
    if (staging) aim(p); else change({ mode: 1, p });
  };
  const pin = (n: number) => change({ draw: editExperiment<keyof Settings>(spec, s, { draw:n }).draw });
  const result = greedy ? `Greedy selection always takes ${next}.`
    : `The pin at ${f(s.draw)} catches ${next}. ${left} words kept, ${percent(kept)} of the original width.`;
  return <Lesson reset={reset} game={game} tips={tips}
    ask="The pin picks the next word. Cool the silk or slide the scissors. Watch the threads stretch under the pin."
    working={<>
      <p>Each word has a score. Divide the scores by the temperature, raise e to each, and divide by the total. Below 1 the likely words grow. Above 1 the unlikely ones do. At 0 the top word always wins. Equal scores keep vocabulary order.</p>
      <p>The scissors keep the likeliest words until their chances reach the chosen total (top-p). The other way is to keep a fixed number of words (top-k). What is left is stretched to fill the loom. Each kept chance is divided by {f(kept)}.</p>
      <table><thead><tr><th>Word</th><th>Score</th><th>Before the cut</th><th>After</th><th>Ends at</th></tr></thead><tbody>{rows.map(r => <tr key={r.index}>
        <th>{words[r.index]}</th><td>{r.logit.toFixed(3).replace("-", "−")}</td><td>{f(r.raw)}</td><td>{r.allowed ? f(r.mass) : "cut"}</td><td>{r.allowed ? f(r.bottom) : "cut"}</td></tr>)}</tbody></table>
      <p>The place of the pin is a random number between 0 and 1, now {f(s.draw)}. At zero temperature the pin is set aside. On an exact edge, the word to the right wins. The chances come from a small table made by hand that only looks at the last word.</p>
    </>}>

    <Scene lesson="sampling-and-decoding" size={narrow ? [360, 417] : [1000, 476]} onRest={game.rest}
      input={input(narrow, masses, s, scissors, game.won, one && fired)} label={result + " " + rows.map(r => words[r.index]+" "+(r.allowed ? percent(r.mass) : "cut")).join(", ")}>
      {marks => {
        const [needle, shears, edge, start] = marks.slice(10);
        const room = start.v;
        const at = (x: number) => (x-start.x)/room;
        const style = { fontSize: narrow ? 14 : 22, fill: "#fffaf0", stroke: "#302a28", strokeWidth: 3, paintOrder: "stroke" };
        return <g textAnchor="middle">
          {rows.map((r, i) => {
            const before = marks[i*2], after = marks[i*2+1], name = words[r.index];
            const fits = (n: number) => n*room > Math.max(4, name.length)*(narrow ? 9 : 14)+10;
            return <g key={name}>
              {!fits(before.v) && before.v*room >= (narrow?17:26) && <text transform={`translate(${before.x+4} ${before.y}) rotate(-90)`} style={{ ...style, fontSize:narrow?13:16 }} textDecoration={r.allowed ? undefined : "line-through"}>{name}</text>}
              {fits(before.v) && <text x={before.x} y={before.y+6} textDecoration={r.allowed ? undefined : "line-through"} style={style}>{name}</text>}
              {!fits(after.v) && after.v*room >= (narrow?17:26) && <text transform={`translate(${after.x+4} ${after.y}) rotate(-90)`} style={{ ...style,fontSize:narrow?13:16 }}>{name}</text>}
              {fits(after.v) && <text x={after.x} y={after.y-3} style={style} className="is-strong">{name}
                <tspan x={after.x} dy={narrow?19:23} style={{fontSize:narrow?13:17}}>{percent(after.v)}</tspan></text>}
            </g>;
          })}
          {!greedy && <>
            <text x={Math.max(40, Math.min(narrow ? 320 : 954, needle.x))} y={needle.y-29} className="is-strong ls-halo">{f(s.draw)}</text>
            {free && <Handle x={needle.x} y={needle.y} axis="x" label="Place of the pin" text={f(s.draw)+", on "+next} now={s.draw} min={0} max={.999}
              onDrag={p => pin(at(p.x))} onStep={dx => pin(s.draw+dx*.001)}><text dy=".32em" style={style}>↔</text></Handle>}
            {(free || game.at===1 || staging) && <Handle x={shears.x} y={shears.y+14} hit={26} axis="x" label="Scissors" text={percent(scissors)} now={Math.round(scissors*100)} min={1} max={100}
              onDrag={p => cut(at(p.x))} onStep={dx => cut(scissors+dx*.01)} /> }
            <text x={Math.max(32,Math.min(narrow?328:968,shears.x))} y={shears.y+56} className="ls-halo is-strong">{percent(scissors)}</text>
            {!staging && left<5 && <text x={Math.min(narrow?307:942,edge.x)} y={edge.y-36} className="ls-halo is-strong">keep {percent(kept)}</text>}
          </>}
        </g>;
      }}
    </Scene>
    <div className="ls-below">
      <div style={{ minWidth:narrow ? 0:290 }}>
        {(free || game.at===0) && <Range label="Temperature" value={s.temperature} min={free?0:.05} max={3} step={.05} onChange={temperature => { if (game.won) game.leave(); change({temperature}); }} />}
        {(game.at===1 || staging) && <Range label="Scissors" value={scissors} min={.01} max={1} step={.01} format={percent} onChange={cut} />}
      </div>
      <div className="ls-row">
        {staging && <button className="is-main" type="button" onClick={() => { fire(true); change({p:guide,mode:1}); }}>Cut once</button>}
        <Says><p>{prefix.length>0 && <em>{prefix.map(i=>words[i]).join(", ")}, </em>}<strong>{next}</strong>. {greedy ? "Only the highest score counts." : staging ? "Cut at a word and its whole width stays." :
          <>Pin {f(s.draw)}. {left<5 ? `Kept ${percent(kept)}, stretched to 100%. ` : ""}{plain.index!==selected.index ? `At temperature 1 without a cut, this was ${words[plain.index]}.` : "Wider silk gives a word more chances."}</>}</p></Says>
      </div>
    </div>
    <More label="Words and cuts">
      <div style={{maxHeight:"56vh", overflow:"auto", display:"grid", gap:10}}>
        {!free && <button type="button" onClick={game.leave}>Explore all the controls</button>}
        {free && <>
    <div className="ls-row">
      <button type="button" disabled={history.length >= 8} onClick={() => change({ ...resample(), past: [...history, keys.map(key => s[key]).join(",")].join("|") })}>Keep “{next}” and go on</button>
      <button type="button" disabled={!history.length} onClick={() => change({ ...unpack(history.at(-1)!), past: history.slice(0, -1).join("|") })}>Take back a word</button>
      {!greedy && <button type="button" onClick={() => change(resample())}>Put the pin somewhere by chance</button>}
    </div>

      <Choices label="Which words to keep" options={["All", "Up to a total chance", "A fixed number"]} value={s.mode} onChange={mode => change({ mode })} />
      {s.mode === 1 && <Range label="Keep the likeliest words up to a total of" value={s.p} min={.01} max={1} step={.01} onChange={cut} format={percent} />}
      {s.mode === 2 && <Range label="Number of words to keep" value={s.k} min={1} max={5} step={1} onChange={k => change({ k })} />}
      <label>Exact spot <input key={s.draw} type="number" min="0" max=".999" step=".001" defaultValue={s.draw} aria-label="Exact spot, from 0 to 0.999"
        onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); }}
        onBlur={e => { const n = e.currentTarget.valueAsNumber; if (e.currentTarget.validity.valid && Number.isFinite(n)) change({ draw: n }); else e.currentTarget.value = String(s.draw); }} /></label>

        </>}
      </div>
    </More>
  </Lesson>;
}
