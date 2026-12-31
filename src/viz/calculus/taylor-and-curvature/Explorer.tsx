"use client";

import { useId } from "react";
import { Choices, Figure, Handle, Lesson, More, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { lossAt, predictLoss } from "./experiment";

const spec = { x: [1, -2, 2, 0.05], h: [0.5, -2, 2, 0.05], quadratic: [0, 0, 1, 1], plan: [0, 0, 1, 1], pin: [0, -2, 2, 0.05], hasPin: [0, 0, 1, 1] } as const;
const presets = [{}, { h: -0.5 }, { x: 0, h: 1 }, { quadratic: 1, plan: 1 }, { h: 1, plan: 1, pin: 0.5, hasPin: 1 }];
const say = (n: number) => String(Number(n.toFixed(2))).replace("-", "−");
const colors = ["#8a5a14", "#25594e"];

export default function Explorer() {
  const clip = useId();
  const earth = useId();
  const narrow = useNarrow();
  const { state, set, reset } = useExperiment(spec, presets);
  const { x, plan } = state;
  const quadratic = !!state.quadratic;
  const h = Math.max(-2 - x, Math.min(2 - x, state.h));
  const at = predictLoss(x, h, quadratic);
  const guesses = [at.linear, at.second];
  const misses = guesses.map(guess => Math.abs(at.actual - guess));
  const pinned = state.hasPin ? predictLoss(x, state.pin, quadratic) : null;

  const W = narrow ? 360 : 1000, H = narrow ? 372 : 396;
  const u = narrow ? 81 : 226, v = narrow ? 44 : 56;
  const px = (n: number) => W / 2 + n * u, py = (n: number) => (quadratic ? H - 62 : H / 2 + 22) - n * v;
  const line = (f: (n: number) => number) => Array.from({ length: 101 }, (_, i) => -2.2 + i * .044).map(n => `${px(n).toFixed(1)},${Math.max(-900, Math.min(1400, py(f(n)))).toFixed(1)}`).join(" ");
  const road = Array.from({ length: 61 }, (_, i) => -2.2 + i * 4.4 / 60).flatMap(n => [px(n), py(lossAt(n, quadratic))]);
  const guess = guesses[plan], miss = misses[plan];
  const cart = { x: px(x + h), y: Math.max(86, Math.min(H - 6, py(guess))) };
  const slope = quadratic ? 2 * x : 3 * x * x - 3, bend = quadratic ? 2 : 6 * x;
  const tilt = Math.max(-50, Math.min(50, -Math.atan((slope + (plan ? bend * h : 0)) * v / u) * 180 / Math.PI));
  const wheel = narrow ? 5 : 8;
  const start = py(at.start);
  // The number goes under the gap, or over the car where there is no room below.
  const below = Math.max(cart.y, py(at.actual)) + (narrow ? 20 : 30), note = below < H - 6 ? below : Math.max(16, cart.y - wheel * 6);

  return (
    <Lesson reset={reset} ask="A car leaves the flag knowing only the slope of the road there. Drag the car along and see when its planned path leaves the road."
      working={<>
        <p>Write h for the distance from the flag. The first plan is f(x) + h f′(x) = {say(at.linear)}. The second adds h² f″(x) / 2 = {say(at.curvature)}, giving {say(at.second)}. The road is at {say(at.actual)}.</p>
        <p>{quadratic ? "This road is x², whose bend never changes. Nothing is left out, so the second plan is exact everywhere." : "This road is x³ − 3x. The second plan leaves out exactly h³, so doubling the distance makes its miss eight times larger."}</p>
        {pinned && <p>At the marked place, h = {say(state.pin)}, the misses are {say(Math.abs(pinned.actual - pinned.linear))} and {say(Math.abs(pinned.actual - pinned.second))}.</p>}
      </>}>
      <Figure size={[W, H]} label={`A road with two planned paths from x = ${say(x)}. At distance ${say(h)} the slope-only plan misses by ${say(misses[0])}, the slope-and-bend plan by ${say(misses[1])}.`}>
        <g data-tf={133} data-values={[89, 0, 0, W, H].join(" ")} />
        <defs>
          <clipPath id={clip}><rect width={W} height={H} /></clipPath>
          <clipPath id={earth}><polygon points={`${Array.from({ length: road.length / 2 }, (_, i) => `${road[i * 2]},${road[i * 2 + 1] + (narrow ? 9 : 14)}`).join(" ")} ${W + 5},${H + 20} -5,${H + 20}`} /></clipPath>
        </defs>
        <g clipPath={`url(#${clip})`}>
          <g data-tf={109} data-values={[H, narrow ? 6 : 9, ...road].join(" ")} />
          <g data-paper=""><polygon points={`${line(n => lossAt(n, quadratic))} ${W + 200},${H + 1500} -200,${H + 1500}`} fill="#d9c49a" fillOpacity=".55" />
          <polyline points={line(n => lossAt(n, quadratic))} fill="none" stroke="#382e27" strokeWidth={narrow ? 6 : 9} strokeLinejoin="round" /></g>
          <g clipPath={`url(#${earth})`}>
            <g data-tf={127} data-values={[0, 0, W, H, 66, .73].join(" ")} />
          </g>
          {[0, 1].map(i => <polyline key={i} points={line(n => { const p = predictLoss(x, n - x, quadratic); return i ? p.second : p.linear; })} fill="none"
            stroke={colors[i]} strokeWidth={plan === i ? 4 : 2} strokeOpacity={plan === i ? 1 : .5} strokeDasharray={i ? "14 7" : "3 7"} />)}
          {pinned && <path d={`M${px(x + state.pin)} ${py(pinned.actual)}V${py(plan ? pinned.second : pinned.linear)}`} stroke="#8d7964" strokeWidth="5" />}
        </g>
        {miss > .005 && <g>
          <path d={`M${cart.x} ${Math.min(H, py(at.actual))}V${cart.y}`} stroke="#a3432f" strokeWidth={narrow ? 4 : 6} />
          <text x={Math.min(W - (narrow ? 52 : 78), cart.x)} y={note} textAnchor="middle" className="is-strong ls-halo" style={{ fill: "#722c1f" }}>misses by {say(miss)}</text>
        </g>}
        <Handle x={px(x)} y={start} axis="x" label="Flag, where the plan starts" text={`x = ${say(x)}`} now={x} min={-2} max={2}
          onDrag={to => set({ x: (to.x - W / 2) / u, hasPin: 0 })} onStep={dx => set({ x: x + dx * .05, hasPin: 0 })}>
          <path d={`M0 0V${narrow ? -34 : -48}h${narrow ? 20 : 28}l-6 8 6 8H0`} fill="#f0b64b" stroke="#382e27" strokeWidth="2" /><circle r="5" fill="#382e27" />
        </Handle>
        <g data-tf={110} data-values={[cart.x, cart.y, tilt, wheel, plan, h, x, px(x), start, slope, bend, u, v, H, quadratic ? 1 : 0].join(" ")} />
        <g data-paper="" transform={`translate(${cart.x} ${cart.y})`} aria-hidden="true"><g transform={`rotate(${tilt})`}>
          <path d={`M${-wheel * 3} ${-wheel}v${-wheel * 1.4}h${wheel * 1.1}l${wheel * .9} ${-wheel * 1.5}h${wheel * 2.1}l${wheel * .9} ${wheel * 1.5}h${wheel}v${wheel * 1.4}Z`} fill={colors[plan]} stroke="#232127" strokeWidth="2" strokeLinejoin="round" />
          <path d={`M${-wheel * 1.3} ${-wheel * 2.4}l${wheel * .5} ${-wheel * .9}h${wheel * 1.4}l${wheel * .5} ${wheel * .9}Z`} fill="#fffaf0" />
          {[-1, 1].map(side => <circle key={side} cx={side * wheel * 1.6} cy={-wheel} r={wheel} fill="#fffaf0" stroke="#232127" strokeWidth="2.5" />)}
        </g></g>
        <Handle x={cart.x} y={cart.y - wheel * 1.6} axis="x" label="Car" text={`${say(h)} from the flag. The plan misses the road by ${say(miss)}.`} now={h} min={-2} max={2} hit={narrow ? 28 : 38}
          onDrag={to => set({ h: Math.max(-2 - x, Math.min(2 - x, (to.x - W / 2) / u - x)) })} onStep={dx => set({ h: h + dx * .05 })} />
      </Figure>
      <div className="ls-below">
        <Choices label="What the car knows at the flag" options={["Slope only", "Slope and bend"]} value={plan} onChange={next => set({ plan: next })} />
        <Says>
          {Math.abs(h) < .03 ? <p>At the flag both plans are right. Drag the car away from it.</p>
            : <p>{say(Math.abs(h))} from the flag, the slope alone misses by <strong>{say(misses[0])}</strong> and slope with bend misses by <strong>{say(misses[1])}</strong>. {misses[1] < .005 && misses[0] >= .005 ? quadratic ? "This road bends the same amount everywhere, so knowing the bend is enough." : "This close, knowing the bend is as good as seeing the road." : misses[1] > misses[0] + .005 ? "Knowing more did not help this far out. A plan is only good near where it was made." : misses[1] > .3 ? "Even the better plan fails in the end. It only knows the road at the flag." : "Knowing the bend keeps the car on the road for longer."}</p>}
        </Says>
      </div>
      <More>
        <Choices label="Road" options={["Hills (x³ − 3x)", "Bowl (x²)"]} value={state.quadratic} onChange={next => set({ quadratic: next, hasPin: 0 })} />
        <button type="button" onClick={() => set(state.hasPin ? { hasPin: 0 } : { hasPin: 1, pin: h })}>{state.hasPin ? "Remove the mark" : "Mark this miss"}</button>
        <button type="button" disabled={!h} onClick={() => set({ x: x + h, h: 0, hasPin: 0 })}>Plant the flag here</button>
      </More>
    </Lesson>
  );
}
