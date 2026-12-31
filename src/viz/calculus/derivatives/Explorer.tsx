"use client";

import { useId } from "react";
import { Choices, Figure, Handle, Lesson, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { derivative, profile, secant } from "./experiment";
import styles from "./lens.module.css";

const spec = { x: [0.5, -2, 2, 0.1], precision: [0, 0, 18, 1], corner: [0, 0, 1, 1], tangent: [0, 0, 1, 1] } as const;
const presets = [{}, { precision: 2 }, { corner: 1, x: 0 }, { precision: 17, tangent: 1 }, { corner: 1, x: 1, precision: 2 }];
const colors = ["#355e5a", "#9f3e2b"];
const short = (n: number) => String(Number(n.toFixed(Math.abs(n) < 100 ? 3 : 0))).replace("-", "−");

export default function Explorer() {
  const lens = useId();
  const narrow = useNarrow();
  const { state, set, reset } = useExperiment(spec, presets);
  const corner = !!state.corner;
  const h = 0.5 * 10 ** -state.precision;
  const slopes = [secant(state.x, -h, corner), secant(state.x, h, corner)] as const;
  const exact = derivative(state.x, corner);
  const lost = slopes.includes(null);
  const agree = !lost && Math.abs(slopes[0]! - slopes[1]!) < .02;

  // The whole curve, small.
  const map = narrow ? { x: 180, y: 132, u: 62, v: 27 } : { x: 205, y: 344, u: 78, v: 68 };
  const mx = (x: number) => map.x + x * map.u, my = (y: number) => map.y - y * map.v;
  const curve = Array.from({ length: 121 }, (_, i) => -2.15 + i * 4.3 / 120).map(x => [mx(x), my(profile(x, corner))]);

  // The lens. One step h always covers the same distance on the glass, so zooming shows what the curve does close up.
  const r = narrow ? 158 : 206, cx = narrow ? 180 : 740, cy = narrow ? 336 : 214;
  const steep = Math.max(...slopes.map(slope => Math.abs(slope ?? 0)));
  const reach = r * .82 / Math.hypot(1, steep);
  const glass = (steps: number, rise: number) => [cx + steps * reach, cy - rise * reach] as const;
  // Rise measured in steps of h. The algebraic form stays exact when h is tiny.
  const rise = (steps: number) => corner
    ? (Math.abs(state.x) < 1e-9 ? Math.abs(steps) : Math.max(-1e6, (Math.abs(state.x / h + steps) - Math.abs(state.x / h))))
    : 2 * state.x * steps + steps * steps * h;
  const close = Array.from({ length: 121 }, (_, i) => -4 + i / 15).map(s => glass(s, rise(s)).map(n => n.toFixed(1)).join(",")).join(" ");
  const span = narrow ? 120 : 160;

  return (
    <Lesson reset={reset} ask="How steep is the curve at one point? Zoom in on the point and compare the green line on its left with the red line on its right."
      working={<>
        <p>The red line from x to x + h climbs (f(x + h) − f(x)) / h for each 1 across. Here h = {h}. The green line uses −h. The slopes are {slopes.map(slope => slope === null ? "unavailable" : short(slope)).join(" and ")}.</p>
        <p>For x² the slope works out as 2x + h, so it closes in on 2x as h shrinks. For |x| at x = 0 the two sides give −1 and 1 for every h. Averaging them would give 0 and hide the disagreement.</p>
        <p>A computer stores about 16 digits. When h is too small, x + h is stored as x and nothing can be measured.</p>
        {exact !== null && <p>The rule for this curve gives exactly {short(exact)} at x = {short(state.x)}.</p>}
      </>}>
      <Figure size={narrow ? [360, 500] : [1000, 426]} label={`Curve with a magnified view of the point x = ${short(state.x)}.`}>
        <defs><clipPath id={lens}><circle cx={cx} cy={cy} r={r} /></clipPath></defs>
        <g data-tf={100} data-values={[narrow ? 5 : 8, ...curve.flat()].join(" ")} />
        <polyline data-paper="" points={curve.map(p => p.join(",")).join(" ")} fill="none" stroke="#382e27" strokeWidth="3" />
        <path d={`M${mx(-2.3)} ${my(0)}H${mx(2.3)}`} stroke="#a3998b" />
        <path d={narrow ? `M${mx(state.x) - 11} ${my(profile(state.x, corner)) + 8}L${cx - r * .78} ${cy - r * .62}M${mx(state.x) + 11} ${my(profile(state.x, corner)) + 8}L${cx + r * .78} ${cy - r * .62}`
          : `M${mx(state.x) + 4} ${my(profile(state.x, corner)) - 13}L${cx - r * .66} ${cy - r * .75}M${mx(state.x) + 4} ${my(profile(state.x, corner)) + 13}L${cx - r * .66} ${cy + r * .75}`} stroke="#a08a72" strokeWidth="1.5" strokeDasharray="5 5" />
        <Handle x={mx(state.x)} y={my(profile(state.x, corner))} axis="x" label="Point on the curve" text={`x = ${short(state.x)}`} now={state.x} min={-2} max={2}
          onDrag={to => set({ x: (to.x - map.x) / map.u })} onStep={dx => set({ x: state.x + dx * .1 })}>
          <circle r={narrow ? 11 : 13} fill="#fff9eb" stroke="#382e27" strokeWidth="2.5" /><circle r="3.5" fill="#382e27" />
        </Handle>

        <g data-tf={101} data-values={[cx, cy, r, narrow ? 5 : 8].join(" ")} />
        <circle data-paper="" cx={cx} cy={cy} r={r} fill="#fffaf0" stroke="#382e27" strokeWidth={narrow ? 5 : 8} />
        <g clipPath={`url(#${lens})`}>
          <polyline points={close} fill="none" stroke="#382e27" strokeWidth={narrow ? 9 : 13} strokeOpacity=".22" strokeLinejoin="round" />
          {state.tangent === 1 && exact !== null && <path d={`M${glass(-4, -4 * exact)}L${glass(4, 4 * exact)}`} stroke="#786d62" strokeWidth="2.5" strokeDasharray="3 6" />}
          {!lost && [-1, 1].map((step, i) => {
            const [ex, ey] = glass(step, slopes[i]! * step);
            return <g key={step} stroke={colors[i]}>
              <g data-tf={102} data-values={[cx, cy, ex, ey, narrow ? 5 : 7, i].join(" ")} />
              <g data-paper=""><path d={`M${cx} ${cy}L${ex} ${ey}`} strokeWidth={narrow ? 6 : 8} strokeLinecap="round" />
              <circle cx={ex} cy={ey} r={narrow ? 5 : 7} fill="#fffaf0" strokeWidth="3" /></g>
            </g>;
          })}
        </g>
        <circle cx={cx} cy={cy} r={narrow ? 9 : 12} fill="#fff9eb" stroke="#382e27" strokeWidth="2.5" /><circle cx={cx} cy={cy} r="3.5" fill="#382e27" />
        {!lost && [0, 1].map(i => <text key={i} x={cx + (i ? 1 : -1) * span * .52} y={cy + r - (narrow ? 55 : 70)} textAnchor="middle" className="is-strong ls-halo" style={{ fill: colors[i] }}>
          {i ? "right" : "left"} {short(slopes[i]!)}</text>)}
        <text x={cx} y={cy + r - (narrow ? 33 : 45)} textAnchor="middle" className="is-quiet ls-halo">{state.precision ? `zoomed in × 10${state.precision > 1 ? [..."" + state.precision].map(d => "⁰¹²³⁴⁵⁶⁷⁸⁹"[+d]).join("") : ""}` : "slope on each side"}</text>
      </Figure>
      <div className="ls-below">
        <div className={styles.zoom}>
          <button type="button" className="is-main" disabled={state.precision === 18} onClick={() => set({ precision: state.precision + 1 })}>Zoom in × 10</button>
          <button type="button" disabled={!state.precision} onClick={() => set({ precision: state.precision - 1 })}>Zoom out</button>
        </div>
      <Says>
        {lost ? <p>Too close to measure. The computer runs out of digits, so both ends of a line land on the same number. Zoom out a little.</p>
          : agree ? <p>Both sides say <strong>{short(Math.round((slopes[0]! + slopes[1]!) * 50) / 100)}</strong>: that much up for each 1 across. Close up the curve looks straight, and this shared slope is the derivative here.</p>
          : corner && Math.abs(state.x) < h ? <p>The left line goes down towards the point and the right one goes up from it. {state.precision ? "Zooming in has not brought them together. A sharp corner has no single slope." : "Zoom in and see whether they ever agree."}</p>
          : <p>The left line has slope {short(slopes[0]!)} and the right one {short(slopes[1]!)}. They disagree because each reaches a long way along the bend. Zoom in.</p>}
      </Says>
      </div>
      <div className={styles.tools}>
        <Choices label="Curve" options={["Smooth bend", "Sharp corner"]} value={state.corner} onChange={next => set({ corner: next, x: next ? 0 : .5, precision: 0 })} />
        <button type="button" aria-pressed={!!state.tangent} onClick={() => set({ tangent: 1 - state.tangent })}>Show the exact slope</button>
      </div>
    </Lesson>
  );
}
