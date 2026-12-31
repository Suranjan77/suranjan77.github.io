"use client";

import { useId, useMemo } from "react";
import { Arrow } from "@/viz/kit/Arrow";
import { Choices, Figure, Handle, Lesson, More, Says, useNarrow } from "@/viz/kit/Lesson";
import { useView } from "@/viz/kit/useView";
import { SLICE_HALF_SPAN, buildContours, defaultInputs, evaluate, normalizeAngle, readInputs, sampleProfile, type GradientInputs, type SurfaceId } from "./experiment";

const read = (params: URLSearchParams) => {
  const { showGradient, ...rest } = readInputs(params.toString());
  return { ...rest, grad: showGradient ? 1 : 0 };
};
const say = (n: number) => String(Number(n.toFixed(2))).replace("-", "−").replace(/^−0$/, "0");

export default function Explorer() {
  const narrow = useNarrow();
  const earth = useId();
  const [view, set] = useView(read);
  const { x, y, angle, surface } = view;
  const inputs: GradientInputs = { surface, x, y, angle, showGradient: view.grad === 1 };
  const ev = evaluate(inputs), slope = ev.directionalSlope, flat = ev.gradNorm < 1e-6;
  const off = ev.steepestAngle === null ? 0 : Math.abs(((angle - ev.steepestAngle + 540) % 360) - 180);
  const steepest = !flat && off < 1.5, level = !flat && Math.abs(slope) < .005, down = slope < 0;
  const lines = useMemo(() => buildContours(surface, 0).background, [surface]);

  const m = narrow ? { w: 360, h: 506, x: 180, y: 150, u: 46, half: 146 } : { w: 1000, h: 420, x: 214, y: 210, u: 62, half: 200 };
  const at = (p: readonly [number, number]): [number, number] => [m.x + p[0] * m.u, m.y - p[1] * m.u];
  const start = at([x, y]), reach = SLICE_HALF_SPAN * m.u, tip: [number, number] = [start[0] + ev.ux * reach * 1.15, start[1] - ev.uy * reach * 1.15];
  const angleTo = (to: { x: number; y: number }) => {
    const raw = normalizeAngle(Math.atan2(start[1] - to.y, to.x - start[0]) * 180 / Math.PI);
    const near = [ev.steepestAngle, ev.levelAngle, ev.steepestAngle === null ? null : normalizeAngle(ev.steepestAngle + 180), ev.levelAngle === null ? null : normalizeAngle(ev.levelAngle + 180)].find(a => a !== null && Math.abs(((raw - a + 540) % 360) - 180) < 2.5);
    set({ angle: near ?? Math.round(raw) });
  };

  // The side view: the same walk, seen from the side, with one scale for both directions.
  const v = narrow ? { x: 180, y: 408, u: 124, k: 13, w: 340, l: 10, t: 312, h: 188 } : { x: 730, y: 220, u: 182, k: 21, w: 520, l: 470, t: 10, h: 400 };
  const sx = (t: number) => v.x + t * v.u, sy = (z: number) => v.y - (z - ev.height) * v.k;
  const profile = sampleProfile(inputs, 61);
  const hill = profile.map(p => `${sx(p.t).toFixed(1)},${sy(p.z).toFixed(1)}`).join(" ");

  return (
    <Lesson reset={() => { const { showGradient, ...rest } = defaultInputs; set({ ...rest, grad: showGradient ? 1 : 0 }); }} ask="The map shows a hill from above. You stand at the black dot. Turn the red arrow to choose which way to walk, and see the same walk from the side."
      working={<>
        <p>The height is {surface === "bowl" ? "x² + 2y²" : "x² − y²"}. You stand at ({say(x)}, {say(y)}), {say(ev.height)} high. Going right alone, the ground rises {say(ev.fx)} for each step. Going up the map alone, it rises {say(ev.fy)}. These two numbers are the partial derivatives, and together ({say(ev.fx)}, {say(ev.fy)}) is the gradient.</p>
        <p>This walk goes {say(ev.ux)} right and {say(ev.uy)} up the map for each step. So it rises {say(ev.fx)} × {say(ev.ux)} + {say(ev.fy)} × {say(ev.uy)} = {say(slope)}.</p>
        <p>The steepest possible walk rises {say(ev.gradNorm)} for each step, the length of the gradient. It crosses the contour line at a right angle. The slope holds only at the dot: the ground bends as you walk on.{flat && " Here both numbers are 0. That alone does not say whether this is the bottom of a bowl or the middle of a saddle."}</p>
      </>}>
      <Figure size={[m.w, m.h]} label={`Contour map with a walk at ${say(angle)} degrees from (${say(x)}, ${say(y)}), and the same walk from the side. The ground changes by ${say(slope)} for each step.`}>
        <defs>
          <clipPath id="hill-map"><rect x={m.x - m.half} y={m.y - (narrow ? 142 : m.half)} width={m.half * 2} height={narrow ? 284 : m.half * 2} rx="6" /></clipPath>
          <clipPath id={earth}><polygon points={`${sx(-SLICE_HALF_SPAN)},${v.t + v.h + 90} ${profile.map(p => `${sx(p.t)},${sy(p.z) + (narrow ? 9 : 15)}`).join(" ")} ${sx(SLICE_HALF_SPAN)},${v.t + v.h + 90}`} /></clipPath>
          <clipPath id="hill-side"><rect x={v.l} y={v.t} width={v.w} height={v.h} rx="6" /></clipPath>
        </defs>
        <g clipPath="url(#hill-map)">
          <g data-tf={103} data-values={[m.x, m.y, m.u, m.half, surface === "bowl" ? 0 : 1].join(" ")} />
          <rect data-paper="" x="0" y="0" width={m.x + m.half} height={m.y + m.half} fill="#e2e2c4" />
          {lines.map((line, i) => <polyline key={i} points={line.points.map(p => at(p).map(n => n.toFixed(1)).join()).join(" ")} fill="none" stroke="#7d6a4e" strokeWidth={1.4} opacity=".8" />)}
          {view.grad === 1 && !flat && <Arrow from={start} to={[start[0] + ev.fx / ev.gradNorm * reach, start[1] - ev.fy / ev.gradNorm * reach]} color="#25594e" width={narrow ? 6 : 9} />}
          <path d={`M${start[0] - ev.ux * reach} ${start[1] + ev.uy * reach}L${start}`} stroke="#b6472f" strokeWidth="3" strokeDasharray="4 7" />
          <Arrow from={start} to={tip} color="#b6472f" width={narrow ? 5 : 8} />
        </g>
        <rect x={m.x - m.half} y={m.y - (narrow ? 142 : m.half)} width={m.half * 2} height={narrow ? 284 : m.half * 2} rx="6" fill="none" stroke="#7d6a4e" strokeWidth="2.5" />
        <text x={m.x - m.half + 12} y={m.y - (narrow ? 142 : m.half) + (narrow ? 20 : 27)} className="is-strong ls-halo">from above</text>
        <Handle x={start[0]} y={start[1]} label="Where you stand" text={`(${say(x)}, ${say(y)}) on the map`}
          onDrag={to => set({ x: Math.max(-1.8, Math.min(1.8, Math.round((to.x - m.x) / m.u * 10) / 10)), y: Math.max(-1.8, Math.min(1.8, Math.round((m.y - to.y) / m.u * 10) / 10)) })}
          onStep={(dx, dy) => set({ x: Math.max(-1.8, Math.min(1.8, Math.round((x + dx * .1) * 10) / 10)), y: Math.max(-1.8, Math.min(1.8, Math.round((y + dy * .1) * 10) / 10)) })}>
          <circle r={narrow ? 7 : 10} fill="#382e27" stroke="#fffaf0" strokeWidth="2.5" />
        </Handle>
        <Handle x={tip[0]} y={tip[1]} label="Walking direction" text={`${say(angle)} degrees`} now={Math.round(angle)} min={0} max={360} axis="x" onDrag={angleTo} onStep={dx => set({ angle: normalizeAngle(angle - dx * 5) })}>
          <circle r={narrow ? 9 : 13} fill="#fffaf0" stroke="#b6472f" strokeWidth="4" />
        </Handle>

        <g clipPath="url(#hill-side)">
          <g data-tf={104} data-values={[v.l, v.t, v.w, v.h, v.x, v.y, v.u, v.k, slope, ev.secondDerivative / 2, SLICE_HALF_SPAN, narrow ? 4 : 6].join(" ")} />
          <g data-paper="">
            <rect x={v.l} y={v.t} width={v.w} height={v.h} fill="#eef0e6" />
            <polygon points={`${sx(-SLICE_HALF_SPAN)},${v.t + v.h + 90} ${hill} ${sx(SLICE_HALF_SPAN)},${v.t + v.h + 90}`} fill="#c9b691" />
            <polyline points={hill} fill="none" stroke="#5b4a34" strokeWidth={narrow ? 3 : 5} />
          </g>
          <g clipPath={`url(#${earth})`}>
            <g data-tf={127} data-values={[v.l, v.t, v.w, v.h, 66, .62].join(" ")} />
          </g>
          <path d={`M${sx(-1)} ${v.y + slope * v.k}L${sx(1)} ${v.y - slope * v.k}`} stroke="#b6472f" strokeWidth={narrow ? 3 : 4} strokeDasharray="10 7" />
          <g data-tf={105} data-values={[v.x, v.y, narrow ? 18 : 26, slope * v.k / v.u].join(" ")} />
          <circle data-paper="" cx={v.x} cy={v.y} r={narrow ? 7 : 10} fill="#382e27" stroke="#fffaf0" strokeWidth="2.5" />
        </g>
        <rect x={v.l} y={v.t} width={v.w} height={v.h} rx="6" fill="none" stroke="#7d6a4e" strokeWidth="2.5" />
        <text x={v.l + 12} y={v.t + (narrow ? 20 : 27)} className="is-strong ls-halo">the same walk from the side</text>
        <text x={sx(SLICE_HALF_SPAN) - 12} y={v.t + v.h - (narrow ? 12 : 18)} textAnchor="end" className="is-strong ls-halo" style={{ fill: "#7d2f1c" }}>{level || Math.abs(slope) < .005 ? "level" : `${slope > 0 ? "up" : "down"} ${say(Math.abs(slope))} for each step`}</text>
      </Figure>
      <div className="ls-below">
        <button type="button" className="is-main" disabled={flat || steepest} onClick={() => ev.steepestAngle !== null && set({ angle: ev.steepestAngle, grad: 1 })}>Face the steepest way up</button>
        <Says>
          {flat ? <p>Here the ground is level <strong>whichever way you turn</strong>. The gradient is zero.{surface === "saddle" && " It is not the bottom, though: walk on and some ways go up and others down."}</p>
            : steepest ? <p>This is the steepest way up: <strong>{say(ev.gradNorm)} for each step</strong>. It cuts straight across the contour lines. This direction and this steepness are the <strong>gradient</strong>.</p>
            : level ? <p>You walk <strong>along</strong> a contour line, so you go neither up nor down. This is always at a right angle to the steepest way.</p>
            : off > 178.5 ? <p>Exactly opposite the steepest way up is the steepest way <strong>down</strong>, {say(slope)} for each step. Training a model takes steps in this direction.</p>
            : <p>Walk this way and the ground goes {down ? "down" : "up"} <strong>{say(Math.abs(slope))}</strong> for each step. Turn the arrow to find the steepest way up{view.grad === 1 && ", shown in green"}.</p>}
        </Says>
      </div>
      <More>
        <Choices label="The ground" options={["A bowl", "A saddle"]} value={surface === "saddle" ? 1 : 0} onChange={i => set({ surface: (i ? "saddle" : "bowl") as SurfaceId })} />
        <button type="button" aria-pressed={view.grad === 1} onClick={() => set({ grad: 1 - view.grad })}>Show the steepest way in green</button>
        <button type="button" onClick={() => set({ x: 0, y: 0 })}>Stand in the middle</button>
      </More>
    </Lesson>
  );
}
