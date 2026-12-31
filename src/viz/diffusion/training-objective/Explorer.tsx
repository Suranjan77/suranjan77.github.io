"use client";

import { Choices, Figure, Handle, Lesson, More, Range, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { batchLoss, makeBatch } from "./batch";
import styles from "./envelope.module.css";

const rule = [0, -20, 20, .001] as const;
const spec = { time: [1, 0, 2, 1], seed: [11, 0, 999, 1], mode: [0, 0, 2, 1], index: [0, 0, 7, 1], hide: [1, 0, 1, 1], low: rule, medium: rule, high: rule } as const;
const presets = [{ mode: 1, hide: 0 }, { hide: 0 }];
const levels = [.8, .5, .2];
const keys = ["low", "medium", "high"] as const;
const fmt = (n: number) => (Math.abs(n) < .005 ? "0" : Number(n.toFixed(2)).toString()).replace("-", "−");

export default function Explorer() {
  const narrow = useNarrow();
  const { state, set, reset } = useExperiment(spec, presets);
  const { time, seed, mode, index, hide } = state;
  const alpha = levels[time], key = keys[time], w = state[key];
  const batch = batchLoss(makeBatch(alpha, seed, mode), w);
  const i = Math.min(index, batch.rows.length - 1), draw = batch.rows[i];
  const picture = Math.sqrt(alpha) * draw.clean, noise = Math.sqrt(1 - alpha) * draw.noise;
  const open = !hide, gap = Math.abs(draw.residual);

  const g = narrow ? { mid: 180, u: 56, rule: 150, card: 80, cy: 50, xs: [44, 180, 316], square: 26 } : { mid: 500, u: 150, rule: 200, card: 132, cy: 74, xs: [200, 500, 800], square: 62 };
  const X = (v: number) => g.mid + Math.max(-3.1, Math.min(3.1, v)) * g.u;
  const guess = (at: number) => {
    const next = Math.max(-3, Math.min(3, at));
    // One rule for every reading: guess = w × what the model sees.
    set({ [key]: next / draw.noisy });
  };
  const box = Math.min(narrow ? 78 : 118, gap * g.square), middle = Math.max(box / 2 + 4, Math.min((narrow ? 356 : 996) - box / 2, (X(draw.prediction) + X(draw.noise)) / 2));
  const card = (x: number, title: string, text: string, dark = false) => <g transform={`translate(${x} ${g.cy})`}>
    <g data-tf={533} data-values={[g.card, narrow ? 56 : 88, Number(dark), Number(x === g.xs[2])].join(" ")} />
    <rect data-paper="" x={-g.card / 2} y={narrow ? -26 : -42} width={g.card} height={narrow ? 56 : 88} rx="4" fill={dark ? "#d2bf9e" : "#fff9eb"} stroke="#5c4b3c" strokeWidth="2.5" />
    <text textAnchor="middle" y={narrow ? 12 : 18} className="is-strong" style={{ fontSize: narrow ? 25 : 42 }}>{text}</text>
    <text textAnchor="middle" y={narrow ? -36 : -54}>{title}</text>
  </g>;
  const next = () => set(mode || i < batch.rows.length - 1 ? { index: (i + 1) % batch.rows.length, hide: 1 } : { index: 0, seed: (seed + 1) % 1000, hide: 1 });

  return <Lesson reset={reset} ask="Some noise was added to a hidden number, and the model sees only the sum. Drag the marker to guess the noise, then open the envelope."
    working={<>
      <p>What the model sees is {fmt(Math.sqrt(alpha))} × clean + {fmt(Math.sqrt(1 - alpha))} × noise = {fmt(draw.noisy)}. The clean number is −1 or 1{mode ? " in random draws. Here it was chosen so that the reading is always 1" : ""}. {open && `This time: ${fmt(picture)} + ${fmt(noise)}.`}</p>
      <p>This tiny model has one rule: guess = w × what it sees. At this noise level w = {fmt(w)}. The mark is (guess − real noise)². {open && `Here (${fmt(draw.prediction)} − ${fmt(draw.noise)})² = ${fmt(draw.loss)}.`} The slope tells it which way to turn w: 2 × (guess − real noise) × what it sees.</p>
      {open ? <table><thead><tr><th>Turn</th><th>Sees</th><th>Real noise</th><th>Guess</th><th>Mark</th><th>Slope</th></tr></thead><tbody>{batch.rows.map((row, j) => <tr key={j} style={{ background: j === i ? "#f4dfba" : undefined }}>
        <td>{j + 1}</td><td>{fmt(row.noisy)}</td><td>{fmt(row.noise)}</td><td>{fmt(row.prediction)}</td><td>{fmt(row.loss)}</td><td>{fmt(row.gradient)}</td></tr>)}
        <tr><th>Average</th><td /><td /><td /><td><strong>{fmt(batch.loss)}</strong></td><td><strong>{fmt(batch.gradient)}</strong></td></tr></tbody></table> : <p>Open the envelope to see the answers.</p>}
      <p>One learning step moves w by −0.1 × the average slope. Slopes with opposite signs can cancel, even while every mark is bad.</p>
    </>}>
    <Figure size={narrow ? [360, 280] : [1000, 372]} label={`The model sees ${fmt(draw.noisy)} and guesses noise ${fmt(draw.prediction)}. ${open ? `The real noise was ${fmt(draw.noise)}, a gap of ${fmt(gap)} and a mark of ${fmt(draw.loss)}.` : "The envelope is closed."}`}>
      <g data-tf={590} data-values={[90, 0, 0, narrow ? 360 : 1000, narrow ? 280 : 372, .18].join(" ")} />
      {card(g.xs[0], open ? `${fmt(Math.sqrt(alpha))} × clean` : narrow ? "clean" : "clean number", open ? fmt(picture) : "?", !open)}
      <text x={(g.xs[0] + g.xs[1]) / 2} y={g.cy + 12} textAnchor="middle" className="is-strong" style={{ fontSize: narrow ? 24 : 42 }}>+</text>
      <text x={(g.xs[1] + g.xs[2]) / 2} y={g.cy + 12} textAnchor="middle" className="is-strong" style={{ fontSize: narrow ? 24 : 42 }}>=</text>
      {card(g.xs[2], "model sees", fmt(draw.noisy))}
      <g transform={`translate(${g.xs[1]} ${g.cy})`}>
        <text textAnchor="middle" y={narrow ? -36 : -54}>{open ? `${fmt(Math.sqrt(1 - alpha))} × noise` : "noise"}</text>
        <g data-tf={530} data-values={[g.card, narrow ? 56 : 88, Number(open)].join(" ")} />
        {open ? <><g data-paper=""><rect x={narrow ? -34 : -58} y={narrow ? -26 : -42} width={narrow ? 68 : 116} height={narrow ? 46 : 76} fill="#fffaf0" stroke="#28584e" strokeWidth="3" />
          <path d={narrow ? "M-40 14h80v16h-80Z" : "M-66 22h132v24h-132Z"} fill="#e6c98d" stroke="#5c4b3c" strokeWidth="2.5" /></g>
          <text textAnchor="middle" y={narrow ? 6 : 10} className="is-strong" style={{ fontSize: narrow ? 23 : 38, fill: "#28584e" }}>{fmt(noise)}</text></>
          : <g data-paper=""><path d={narrow ? "M-40 -26h80v56h-80Z" : "M-66 -42h132v88h-132Z"} fill="#e6c98d" stroke="#5c4b3c" strokeWidth="2.5" />
            <path d={narrow ? "M-40 -26L0 6L40 -26" : "M-66 -42L0 12L66 -42"} fill="none" stroke="#5c4b3c" strokeWidth="2.5" />
            <circle cy={narrow ? 5 : 10} r={narrow ? 6 : 10} fill="#a44a34" /></g>}
      </g>

      <g data-tf={534} data-values={[X(-3), X(3), g.rule, g.u, narrow ? 1 : 0].join(" ")} />
      <path data-paper="" d={`M${X(-3)} ${g.rule}H${X(3)}${[-3, -2, -1, 0, 1, 2, 3].map(n => `M${X(n)} ${g.rule - 9}v18`).join("")}`} stroke="#5c4b3c" strokeWidth="3" />
      {[-3, -2, -1, 0, 1, 2, 3].map(n => <text key={n} x={X(n)} y={g.rule + (narrow ? 25 : 32)} textAnchor="middle" className="is-quiet">{fmt(n)}</text>)}
      <g data-tf={532} data-values={[X(draw.prediction), X(draw.noise), g.rule, middle, g.rule + (narrow ? 38 : 46), box, narrow ? 7 : 10, Number(open)].join(" ")} />
      {open && <g data-paper=""><path d={`M${X(draw.prediction)} ${g.rule}H${X(draw.noise)}`} stroke="#c23f1f" strokeWidth={narrow ? 7 : 10} />
        <rect x={middle - box / 2} y={g.rule + (narrow ? 38 : 46)} width={box} height={box} fill="#efb79a" stroke="#c23f1f" strokeWidth="3" /></g>}
      {open && <g>
        <text x={middle + (middle > g.mid ? -1 : 1) * (box / 2 + 14)} y={g.rule + (narrow ? 58 : 76)} textAnchor={middle > g.mid ? "end" : "start"}>gap {fmt(gap)}, squared:</text>
        <text x={middle + (middle > g.mid ? -1 : 1) * (box / 2 + 14)} y={g.rule + (narrow ? 82 : 112)} textAnchor={middle > g.mid ? "end" : "start"} className="is-strong" style={{ fontSize: narrow ? 21 : 32, fill: "#a4361b" }}>{fmt(draw.loss)}</text>
        <path d={`M${X(draw.noise)} ${g.rule}v${narrow ? -24 : -34}`} stroke="#28584e" strokeWidth="4" /><path d={`M${X(draw.noise)} ${g.rule - 11}l11 11 -11 11 -11 -11Z`} fill="#28584e" />
        <text x={X(draw.noise)} y={g.rule - (narrow ? 30 : 42)} textAnchor={X(draw.noise) < g.mid - 2.4 * g.u ? "start" : X(draw.noise) > g.mid + 2.4 * g.u ? "end" : "middle"} className="is-strong" style={{ fill: "#28584e" }}>real noise {fmt(draw.noise)}</text>
      </g>}
      <Handle x={X(draw.prediction)} y={g.rule} axis="x" label="Guess for the noise" text={fmt(draw.prediction)} now={Number(draw.prediction.toFixed(2))} min={-3} max={3}
        onDrag={to => guess((to.x - g.mid) / g.u)} onStep={by => guess(draw.prediction + by * .1)}>
        <g data-tf={535} data-values={[narrow ? 12 : 17].join(" ")} />
        <circle data-paper="" r={narrow ? 12 : 17} fill="#fff9eb" stroke="#a4361b" strokeWidth={narrow ? 5 : 7} />
        {!open && <text y={narrow ? -21 : -30} textAnchor="middle" className="is-strong" style={{ fill: "#a4361b" }}>guess {fmt(draw.prediction)}</text>}
      </Handle>
    </Figure>
    <div className="ls-below"><div className={styles.do}>
      <button type="button" className={styles.main} onClick={() => set({ hide: 1 - hide })}>{open ? "Close the envelope" : "Open the envelope"}</button>
      <button type="button" onClick={next}>Next one</button>
    </div>
    <Says><p>{hide ? <>The model only sees <strong>{fmt(draw.noisy)}</strong>. It must say how much noise went in, and it is marked on that.</>
      : <>The guess was {fmt(draw.prediction)} and the real noise was {fmt(draw.noise)}. The gap squared is the mark, <strong>{fmt(draw.loss)}</strong>. Lower is better. {mode ? "But the same reading can hide opposite noise, so no guess is right every time." : ""}</>}</p></Says></div>
    <More label="Let the model learn">
      <div className={styles.wide}><button type="button" onClick={() => set({ [key]: w - .1 * batch.gradient })}>Learn one step from all {batch.rows.length}</button>
        <p>The model uses one rule: guess = {fmt(w)} × what it sees. Average mark over {batch.rows.length} turns: <strong>{fmt(batch.loss)}</strong>.</p></div>
      <Range label="Number in the rule" value={Math.max(-2, Math.min(2, w))} min={-2} max={2} step={.01} onChange={w => set({ [key]: w })} format={fmt} />
      <Choices label="Amount of noise" options={["A little", "Half", "A lot"]} value={time} onChange={time => set({ time })} />
      <Choices label="Turns" options={["8 random ones", "Same reading, opposite noise", "Same reading, three to one"]} value={mode} onChange={mode => set({ mode, index: 0 })} />
    </More>
  </Lesson>;
}
