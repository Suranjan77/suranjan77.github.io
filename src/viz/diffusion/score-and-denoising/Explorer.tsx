"use client";

import { useId } from "react";
import { Arrow } from "@/viz/kit/Arrow";
import { Choices, Figure, Handle, Lesson, More, Range, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { twoPointPosterior } from "./posterior";
import styles from "./homes.module.css";

const spec = { y: [.15, -3, 3, .01], sigma: [.6, .25, 2, .05], log: [0, 0, 1, 1] } as const;
const presets = [{ y: .3 }, { y: 0 }, { y: 0, sigma: 2 }, { y: 2.5 }, { log: 1 }];
const fmt = (n: number) => (Math.abs(n) < .005 ? "0" : Number(n.toFixed(2)).toString()).replace("-", "−");
const percent = (p: number) => p > 0 && p < .000001 ? "<0.0001%" : p < .01 ? `${Number((p * 100).toFixed(4))}%` : p > .99 && p < 1 ? ">99%" : `${Math.round(p * 100)}%`;
const houses = [["left", -1, "#a44a34"], ["right", 1, "#25594e"]] as const;

export default function Explorer() {
  const clip = useId();
  const narrow = useNarrow();
  const { state, set, reset } = useExperiment(spec, presets);
  const { y, sigma, log } = state;
  const p = twoPointPosterior(y, sigma);
  const height = (at: number) => { const l = twoPointPosterior(at, sigma).logDensity; return log ? l : Math.exp(l); };
  const grid = Array.from({ length: 121 }, (_, i) => -3 + i * .05), values = grid.map(height);
  const low = Math.min(...values), high = Math.max(...values);

  // The ground is as high as the place is common: many blown-about balls land on the hills.
  const g = narrow ? { x: 180, u: 57, top: 124, rise: 74, end: 262, r: 13, house: .62 } : { x: 500, u: 160, top: 184, rise: 116, end: 368, r: 21, house: 1 };
  const X = (at: number) => g.x + at * g.u, Y = (at: number) => g.top + g.rise * (high - height(at)) / (high - low);
  const ball = { x: X(y), y: Y(y) }, guess = { x: X(p.mean), y: Y(p.mean) };
  const moved = Math.abs(guess.x - ball.x) > g.r * 1.9;
  const lonely = Math.abs(p.mean) < .8;
  const likely = p.right >= p.left ? "right" : "left";

  return <Lesson reset={reset} ask="The wind has blown a ball away from one of two houses. Drag the ball, and see where a model guesses it started."
    working={<>
      <p>The houses are at −1 and 1. The ball is at {fmt(y)}. The wind moves it by a random amount, usually less than {fmt(sigma)} (its spread, σ). Each house is as likely as the wind from there to here: left {percent(p.left)}, right {percent(p.right)}.</p>
      <p>The best guess is the average of the houses, weighted by those chances: {fmt(p.right)} × 1 + {fmt(p.left)} × (−1) = <strong>{fmt(p.mean)}</strong>. It has the smallest squared error on average. It need not be a place the ball can start from.</p>
      <p>The hills give the same answer. The slope of the log of the hill height is called the score. Here it is {fmt(p.score)}. Move by σ² × score = {fmt(sigma ** 2)} × {fmt(p.score)} = {fmt(p.mean - y)}, and {fmt(y)} becomes {fmt(p.mean)}.</p>
      <p>Log of chance × wind: left {p.logLeft.toFixed(3).replace("-", "−")}, right {p.logRight.toFixed(3).replace("-", "−")}. Working with logs keeps even a tiny chance from being lost.</p>
    </>}>
    <Figure size={narrow ? [360, g.end + 4] : [1000, g.end + 6]} label={`Ball at ${fmt(y)}. Left house ${percent(p.left)}, right house ${percent(p.right)}. Best guess ${fmt(p.mean)}.`}>
      <defs><clipPath id={clip}><rect x={X(-3)} y="0" width={6 * g.u} height={g.end} /></clipPath></defs>
      {houses.map(([name, at, colour], i) => {
        const chance = i ? p.right : p.left, x = X(at), foot = Y(at) + 6, k = g.house, over = Math.abs(x - ball.x) < 57 * k;
        return <g key={name}>
          <g data-tf={500} data-values={[ball.x, ball.y - g.r, x, foot - 40 * k, 1 + chance * (narrow ? 13 : 24), Number(over)].join(" ")} />
          {!over && <path data-paper="" d={`M${ball.x} ${ball.y - g.r}L${x} ${foot - 40 * k}`} stroke="#e0a12c" strokeOpacity=".75" strokeWidth={1 + chance * (narrow ? 13 : 24)} strokeLinecap="round" />}
          <g data-tf={501} data-values={[x, foot, k, parseInt(colour.slice(1), 16), chance].join(" ")} />
          <g data-paper="" transform={`translate(${x} ${foot}) scale(${k})`}>
            <path d="M-46 0V-66H46V0Z" fill="#fff4dc" stroke="#382e27" strokeWidth="4" />
            <path d="M-60 -62L0 -112L60 -62Z" fill={colour} stroke="#382e27" strokeWidth="4" strokeLinejoin="round" />
            <rect x="-34" y="-50" width="26" height="26" fill="#f6b83c" fillOpacity={.08 + chance * .92} stroke="#382e27" strokeWidth="3" />
            <path d="M8 0V-46H34V0" fill={colour} stroke="#382e27" strokeWidth="3" />
          </g>
          <text x={x} y={foot - 122 * k} textAnchor="middle" className="is-strong" style={{ fontSize: narrow ? 19 : 30, fill: colour }}>{percent(chance)}</text>
          <text x={x} y={foot - 122 * k - (narrow ? 20 : 34)} textAnchor="middle">{name} house</text>
        </g>;
      })}
      <g clipPath={`url(#${clip})`}>
        <g data-tf={502} data-values={[g.end, ...grid.flatMap((at, i) => [X(at), g.top + g.rise * (high - values[i]) / (high - low)])].join(" ")} />
        <path data-paper="" d={`M${X(-3)} ${g.end}${grid.map((at, i) => `L${X(at).toFixed(1)} ${(g.top + g.rise * (high - values[i]) / (high - low)).toFixed(1)}`).join("")}V${g.end}Z`} fill="#cdd3a6" stroke="#5c6b3f" strokeWidth={narrow ? 3 : 5} strokeLinejoin="round" />
      </g>
      {!log && !narrow && <text x={X(-2.95)} y={g.end - 14} className="is-quiet">higher ground = the ball lands there more often</text>}
      {moved && <Arrow from={[ball.x, ball.y + (narrow ? 9 : 14)]} to={[guess.x - Math.sign(guess.x - ball.x) * 8, ball.y + (narrow ? 9 : 14)]} color="#913e28" width={narrow ? 4 : 6} />}
      <Handle x={ball.x} y={ball.y - g.r} axis="x" hit={narrow ? 26 : 34} label="Where the ball landed" now={y} min={-3} max={3} text={`${fmt(y)}. Best guess ${fmt(p.mean)}.`}
        onDrag={to => set({ y: (to.x - g.x) / g.u })} onStep={by => set({ y: y + by * .05 })}>
        <g data-tf={504} data-values={[g.r, ball.x, ball.y - g.r].join(" ")} />
        <circle data-paper="" r={g.r} fill="#f0b64b" stroke="#382e27" strokeWidth={narrow ? 3 : 4} />
      </Handle>
      <g pointerEvents="none" transform={`translate(${guess.x} ${guess.y})`}>
        <path d={`M0 0V${narrow ? 40 : 58}`} stroke="#382e27" strokeWidth={narrow ? 3 : 4} />
        <circle r={narrow ? 5 : 7} fill="#fff9eb" stroke="#382e27" strokeWidth="3" />
        <rect x={narrow ? -41 : -58} y={narrow ? 27 : 38} width={narrow ? 82 : 116} height={narrow ? 21 : 32} rx="3" fill="#fff9eb" stroke="#382e27" strokeWidth="2.5" />
        <text y={narrow ? 42 : 60} textAnchor="middle" className="is-strong" style={{ fontSize: narrow ? 14 : 20 }}>best guess</text>
      </g>
    </Figure>
    <div className="ls-below">
      <div className={styles.wind}><Range label="Strength of the wind" value={sigma} min={.25} max={2} step={.05} onChange={sigma => set({ sigma })} format={fmt} /></div>
      <Says><p>{Math.abs(y) < .005 ? "The ball could have come from either house. " : <>The ball probably came from the {likely} house ({percent(Math.max(p.left, p.right))}). </>}
        {lonely ? <>The best guess is the average of both, <strong>out in the open, where there is no house</strong>.</> : <>So the best guess lands <strong>next to that house</strong>.</>} A model that removes noise learns this guess.</p></Says>
    </div>
    <More>
      <button type="button" onClick={() => set({ y: 0 })}>Put the ball halfway</button>
      <Choices label="Height of the ground" options={["How often the ball lands there", "The log of that"]} value={log} onChange={log => set({ log })} />
    </More>
  </Lesson>;
}
