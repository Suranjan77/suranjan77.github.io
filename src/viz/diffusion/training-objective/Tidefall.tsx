"use client";

import { Choices, Handle, Lesson, More, Press, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import type { spec } from "./Explorer";
import { keys, levels, loom, loomInput } from "./tide";

type State = Record<keyof typeof spec, number>;
type Props = { state: State; set: (patch: Partial<State>) => void; reset: () => void };
const fmt = (n: number) => String(n && Math.abs(n) < .001 ? +n.toPrecision(2) : +n.toFixed(3)).replace("-", "−");
const tips = [
  { title: "Opposite targets", prompt: "Both readings are 1. Slide the shuttle towards either pin.", observe: "At zero each square costs 1. The slopes cancel. Moving away saves less silk on one side than it spends on the other." },
  { title: "Follow the raw noise", prompt: "Slide the shuttle towards the raw noise pin. Try Next one and open the envelope.", observe: "Only a fraction of the noise went into the reading. The loom measures the gap to the full draw." },
];

export default function Tidefall({ state, set, reset }: Props) {
  const phone = useNarrow(), { time, seed, mode, index, hide } = state;
  const key = keys[time], w = state[key], alpha = levels[time], open = !hide;
  const { batch, draw, i, picture, portion, input } = loomInput(phone, alpha, seed, mode, index, w, open);
  const game = useGame("training-objective", replay => [0, 1, 2].map(j => {
    const { start, done } = loom(j, replay);
    const { loss, gradient } = batch;
    return {
      name: ["Wind up", "Balance", "One cut"][j], start: () => set(start), won: mode === start.mode && done(w, open),
      goal: j === 0 ? `Wind up all the ${start.index ? "upper" : "lower"} silk. Slide the red shuttle to its pin.`
        : j === 1 ? "Balance the two pulls. Both readings are 1, but one pin is at −1 and one at +1."
        : `${mode === 2 ? "Three orders for +1 and one for −1" : "One order each for +1 and −1"}. Choose one guess to use the least silk, then cut once.`,
      lost: j === 2 && open && `At ${fmt(w)} the average cost was ${fmt(loss)}. The average slope was ${fmt(gradient)}. Try moving ${gradient > 0 ? "left" : "right"} towards the average order.`,
      why: j === 0 ? `The guess met the raw noise at ${fmt(w)}. Zero gap needs no silk.`
        : `At ${fmt(w)}, the slopes cancel. The least average area is still ${fmt(loss)} because the same reading hides two targets.`,
    };
  }));
  const free = game.at === null, cutting = game.at === 2, locked = game.won || game.lost || (cutting && open);
  const mid = phone ? 180 : 500, pad = phone ? 64 : 98;
  const safe = (x: number) => Math.max(pad, Math.min(2 * mid - pad, x));
  const cap = free ? Math.min(3, Math.abs(draw.noisy) * 20) : 1;
  const guess = (v: number) => {
    if (!free) v = Math.round(v * 10) / 10;
    if (!locked && draw.noisy) set({ [key]: Math.min(cap, Math.max(-cap, v)) / draw.noisy });
  };
  const next = () => set(mode || i < batch.rows.length - 1 ? { index: (i + 1) % batch.rows.length, hide: 1 } : { index: 0, seed: (seed + 1) % 1000, hide: 1 });
  const label = `Reading ${fmt(draw.noisy)}. Guess ${fmt(draw.prediction)}. ${open ? `Raw noise ${fmt(draw.noise)}. Squared gap ${fmt(draw.loss)}. Average area ${fmt(batch.loss)}, slope ${fmt(batch.gradient)}.` : "Envelope sealed."}`;
  return <Lesson reset={reset} game={game} tips={tips}
    ask={open && mode ? "Both pins share one guess. Slide the shuttle to see how saving silk on one side affects the other." : open ? "The silk is a square. Pull the shuttle towards the raw noise pin to shrink the squared error." : "The model sees a noisy reading. Slide the red shuttle to guess the raw noise, then break the seal."}
    working={<>
      <p>Reading = √{alpha} × clean + √{fmt(1 - alpha)} × raw noise. {open && <>Turn {i + 1} used clean {fmt(draw.clean)} and raw noise {fmt(draw.noise)}. The two contributions are {fmt(picture)} and {fmt(portion)}, giving {fmt(draw.noisy)}.</>}</p>
      <p>Guess = w × reading = {fmt(w)} × {fmt(draw.noisy)} ≈ {fmt(draw.prediction)}. The shuttle sets w for this noise level. The shuttle moves up to three units either way in free play. The rule limits w to ±20. The loom widens its scale for large gaps.</p>
      <p>Pale outlines on paired turns show the squares for a guess of zero. Each side equals the absolute gap. Area = (guess − raw noise)². The slope with respect to w is 2 × (guess − raw noise) × reading. One learning step subtracts 0.1 times the average slope from w.</p>
      {open && <table><thead><tr><th>Turn</th><th>Sees</th><th>Raw noise</th><th>Guess</th><th>Area</th><th>Slope</th></tr></thead>
        <tbody>{batch.rows.map((r, j) => <tr key={j} style={{ background: j === i ? "#f4dfba" : undefined }}><th>{j + 1}</th>
          {[r.noisy, r.noise, r.prediction, r.loss, r.gradient].map((x, k) => <td key={k}>{fmt(x)}</td>)}</tr>)}
          <tr><th>Mean</th><td /><td /><td /><td>{fmt(batch.loss)}</td><td>{fmt(batch.gradient)}</td></tr></tbody></table>}
    </>}>
    <Scene lesson="training-objective" size={[mid * 2, 500]} input={[...input, +game.won]} onRest={game.rest} label={label}>
      {([grip, zero, reading, mixed, tick, plus, lower, ...rest], moving) => {
        if (rest.length !== (mode ? 3 : 1)) return null;
        const seal = rest[rest.length - 1], count = Math.floor((mid - 38) / (zero.v * tick.v) + 1e-6);
        const shown = moving ? grip.v : draw.prediction;
        const pins = open ? (mode ? [plus.x, rest[0].x] : [plus.x]) : [];
        return <g textAnchor="middle" className="is-strong">
          <text x={reading.x} y={reading.y + 5} className="is-light">Model sees {fmt(reading.v)}{mode ? " every time" : ""}</text>
          <g className="ls-halo">
            <text x={mixed.x} y={mixed.y + 2} style={{ fontSize: phone ? 13 : 18 }}>{open ? `Clean part ${fmt(picture)}  +  noise part (${fmt(mixed.v)})` : cutting ? (mode === 2 ? "3 × (+1) and 1 × (−1)" : "1 × (+1) and 1 × (−1)") : "Clean part + noise part hidden"}</text>
            {open && (mode ? <><text x={mid} y="98">Upper · raw −1 · area {fmt(rest[1].v)}</text>
              <text x={mid} y="474">Lower · raw +1 · {mode === 2 && "3 × "}area {fmt(lower.v)}</text></>
              : <><text x={safe(plus.x)} y="112">Raw {fmt(plus.v)}</text>
                <line x1={plus.x} x2={plus.x} y1="119" y2={plus.y - 11} stroke="#1f5d49" strokeWidth="1.5" />
                <text x={mid} y="474">Gap {fmt(Math.abs(shown - draw.noise))} · area {fmt(lower.v)}</text></>)}
          </g>
          {Array.from({ length: 2 * count + 1 }, (_, j) => (j - count) * tick.v).map(n => {
            const x = zero.x + n * zero.v;
            return Math.abs(x - grip.x) > 38 && pins.every(p => Math.abs(x - p) > 19) && <text key={n} x={x} y={zero.y + 10} className="is-light" style={{ fontSize: phone ? 13 : 16 }}>{fmt(n)}</text>;
          })}
          <text x={safe(grip.x)} y={open ? 451 : grip.y + 45} className="ls-halo">Guess {fmt(shown)}</text>
          {!locked && <Handle x={grip.x} y={grip.y} axis="x" hit={26} label="Guess for the noise" now={draw.prediction} min={Math.min(-cap, draw.prediction)} max={Math.max(cap, draw.prediction)} text={fmt(draw.prediction)}
            onDrag={to => guess((to.x - zero.x) / zero.v)} onStep={d => guess(draw.prediction + d * .1)}>
            <text y="8" className="is-light">↔</text>
          </Handle>}
          {!open && <Press x={seal.x} y={seal.y} label={cutting ? "Cut the silk" : "Break the seal"} onPress={() => set({ hide: 0 })}>
            <circle className="ls-hit" r="26" /><text y="5" className="is-light">?</text>
          </Press>}
        </g>;
      }}
    </Scene>
    <div className="ls-below"><div className="ls-row">
      {(game.won || game.lost) && <button type="button" onClick={game.leave}>Look around</button>}
      {[-1, 1].map(d => <button type="button" key={d} disabled={locked} onClick={() => guess(draw.prediction + d * .1)}>{d < 0 ? "−0.1" : "+0.1"}</button>)}
      {(free || (cutting && !open)) && <button type="button" className="is-main" onClick={() => set({ hide: 1 - hide })}>{cutting ? "Cut once" : open ? "Close the envelope" : "Open the envelope"}</button>}
      {free && <button type="button" onClick={next}>Next one</button>}
    </div><Says><p>{!open ? `Guess ${fmt(draw.prediction)}. Each gap to the raw noise costs its square in silk.`
      : mode ? `Slopes ${mode === 2 ? "3 × " : ""}${fmt(batch.rows[0].gradient)} and ${fmt(batch.rows.at(-1)!.gradient)}. Average slope ${fmt(batch.gradient)}, average area ${fmt(batch.loss)}.${w ? " Outlines show a guess of zero." : ""}`
      : `Raw noise ${fmt(draw.noise)} contributed ${fmt(portion)} to the reading. The gap to ${fmt(draw.noise)} costs ${fmt(draw.loss)} in silk.`}</p></Says></div>
    {free && <More label="Let the model learn">
      <button type="button" onClick={() => set({ [key]: w - .1 * batch.gradient })}>Learn one step from all {batch.rows.length}</button>
      <Range label="Number in the rule" value={w} min={-20} max={20} step={.001} onChange={w => set({ [key]: w })} format={fmt} />
      <Choices label="Amount of noise" options={["A little", "Half", "A lot"]} value={time} onChange={time => set({ time })} />
      <Choices label="Turns" options={["8 random ones", "Same reading, opposite noise", "Same reading, three to one"]} value={mode} onChange={mode => set({ mode, index: 0 })} />
    </More>}
  </Lesson>;
}
