"use client";

import { Figure, Handle, Lesson, More, Range, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { branchTrace } from "./experiment";

const spec = { x: [-1.5, -3, 1, 0.05], h: [0.1, -0.3, 0.3, 0.01], reverse: [0, 0, 1, 1], cover: [0, 0, 2, 1], at: [0, 0, 2, 1] } as const;
const presets = [{}, { x: -0.5, at: 2 }, { reverse: 1, at: 2 }, { h: -0.2, at: 2 }, { cover: 2, at: 2 }];
const say = (n: number) => String(Number(n.toFixed(3))).replace("-", "−");
const signed = (n: number) => (Number(n.toFixed(3)) > 0 ? "+" : "") + say(n);
const colors = ["#9f3e2b", "#25594e"];

export default function Explorer() {
  const narrow = useNarrow();
  const { state, set, reset } = useExperiment(spec, presets);
  const { x, h, at } = state;
  const back = !!state.reverse;
  const trace = branchTrace(x, h);
  const loads = back ? trace.path : trace.firstOrder;
  const kept = loads.map((load, i) => state.cover === i + 1 ? 0 : load);
  const total = kept[0] + kept[1];
  const real = trace.derivative * h + trace.remainder;

  // One input, two machines, one total. Left to right on a desktop, top to bottom on a phone.
  const box = narrow
    ? { start: [180, 56], machines: [[92, 206], [268, 206]], end: [180, 356], w: 132, h: 46 }
    : { start: [150, 162], machines: [[495, 76], [495, 290]], end: [850, 186], w: 190, h: 62 };
  // Each route has a card with the number on its way. The card stands on the box it has reached.
  const card = narrow ? { w: 62, h: 25 } : { w: 82, h: 33 };
  const ends = back ? [box.end, box.start] : [box.start, box.end];
  const stand = (i: number) => {
    const place = at === 1 ? box.machines[i] : ends[at ? 1 : 0], side = at === 1 ? 0 : narrow ? 35 : 47;
    return `translate(${place[0] + (i ? side : -side)}px, ${place[1] - box.h / 2 - card.h / 2 - (narrow ? 5 : 7)}px)`;
  };
  const pipe = (i: number, first: boolean) => {
    const [mx, my] = box.machines[i], [ax, ay] = first ? box.start : box.end;
    return narrow
      ? [ax + (i ? 26 : -26), ay + (first ? 23 : -23), ax + (i ? 26 : -26), (ay + my) / 2, mx, (ay + my) / 2, mx, my + (first ? -23 : 23)]
      : [ax + (first ? 95 : -95), ay + (i ? 12 : -12), (ax + mx) / 2, ay + (i ? 12 : -12), (ax + mx) / 2, my, mx + (first ? -95 : 95), my];
  };
  const step = narrow ? 52 : 58, ruler = narrow ? { x: 180 + step, y: 416 } : { x: 184, y: 302 };
  const liveStation = at === 2 ? (back ? 0 : 3) : (back ? 3 : 0);
  const next = back ? ["Send them back", "On to x", "Again"] : ["Send the nudge", "On to the total", "Again"];

  return (
    <Lesson reset={reset} ask={<>One number x goes into two machines and their answers are added. Nudge x by {say(h)} and see what reaches the total.</>}
      working={<>
        <p>The total is x² + 3x. Near x, the first machine passes on 2x = {say(2 * x)} times any small change, and the second passes on 3 times. The rate for the total is 2x + 3 = {say(trace.derivative)}.</p>
        <p>With a nudge of {say(h)} the straight-line estimates are {say(trace.firstOrder[0])} and {say(trace.firstOrder[1])}. The square also bends, which adds h² = {say(trace.remainder)}, so the real change is {say(real)}.</p>
        <p>Going backwards, each machine multiplies the rate it is given by its own rate. An input used twice gets a contribution from each use, and they are added. That is how a neural network finds the effect of every weight in one pass.</p>
      </>}>
      <Figure size={narrow ? [360, 446] : [1000, 344]} label={`Two routes from x to the total. Route one carries ${say(loads[0])}, route two carries ${say(loads[1])}. Together ${say(loads[0] + loads[1])}.`}>
        {[0, 1].map(i => <g key={i} fill="none" stroke={colors[i]} strokeLinecap="round" opacity={state.cover === i + 1 ? .25 : 1}>
          {[true, false].map(first => {
            const points = pipe(i, first);
            return <g key={String(first)}>
              <g data-tf={106} data-values={[...points, narrow ? 11 : 15, i, at, first ? 1 : 0, back ? 1 : 0, state.cover === i + 1 ? 0 : 1, loads[i]].join(" ")} />
              <path data-paper="" d={`M${points[0]} ${points[1]}C${points.slice(2).join(" ")}`} strokeWidth={narrow ? 11 : 15} strokeOpacity=".28" />
            </g>;
          })}
        </g>)}
        {[box.start, ...box.machines, box.end].map(([cx, cy], i) => <g key={i} transform={`translate(${cx} ${cy})`} opacity={i === state.cover && i ? .35 : 1}>
          <g data-tf={107} data-values={[box.w, box.h, i, (at === 1 ? i === 1 || i === 2 : i === liveStation) ? 1 : 0].join(" ")} />
          <rect data-paper="" x={-box.w / 2} y={-box.h / 2} width={box.w} height={box.h} rx="6" fill={i === 1 ? "#f0d5c8" : i === 2 ? "#d3e1d7" : "#fffaf0"} stroke={i === 1 ? colors[0] : i === 2 ? colors[1] : "#382e27"} strokeWidth="2" />
          <text textAnchor="middle" y={narrow ? -3 : -4} className="is-strong">{[`x = ${say(x)}`, "square it", "times 3", "total"][i]}</text>
          <text textAnchor="middle" y={narrow ? 15 : 21} className="is-quiet">{[at === 2 && back ? `rate ${say(total)}` : `nudge ${signed(h)}`, `passes on × ${say(2 * x)}`, "passes on × 3", at === 2 && !back ? `changes by ${signed(total)}` : `${say(trace.values[3])}`][i]}</text>
        </g>)}
        {[0, 1].map(i => state.cover !== i + 1 && <g key={i} className="ls-glide" style={{ transform: stand(i) }}>
          <rect x={-card.w / 2} y={-card.h / 2} width={card.w} height={card.h} rx={card.h / 2} fill={colors[i]} />
          <text y={narrow ? 5 : 7} textAnchor="middle" className="is-strong" style={{ fill: "#fffaf0" }}>{at ? signed(loads[i]) : back ? "1" : signed(h)}</text>
        </g>)}

        <g transform={`translate(0 ${ruler.y})`}>
          <path d={`M${ruler.x - 3 * step} 0H${ruler.x + step}`} stroke="#382e27" strokeWidth="2" />
          {[-3, -2, -1, 0, 1].map(n => <g key={n} transform={`translate(${ruler.x + n * step} 0)`}><path d="M0 -5V5" stroke="#382e27" /><text y={narrow ? 24 : 30} textAnchor="middle" className="is-quiet">{say(n)}</text></g>)}
        </g>
        <Handle x={ruler.x + x * step} y={ruler.y} axis="x" label="Value of x" text={`x = ${say(x)}`} now={x} min={-3} max={1}
          onDrag={to => set({ x: (to.x - ruler.x) / step, at: 0 })} onStep={dx => set({ x: x + dx * .05, at: 0 })}>
          <circle r={narrow ? 10 : 12} fill="#fff9eb" stroke="#913e28" strokeWidth="4" />
        </Handle>
      </Figure>
      <div className="ls-below">
        <div className="ls-row"><button type="button" className="is-main" onClick={() => set({ at: (at + 1) % 3 })}>{next[at]}</button></div>
        <Says>
          {at === 0 ? <p>{back ? "Now ask the question from the other end: how much does the total care about x? Both routes start with a rate of 1. Send them back." : `The same nudge, ${signed(h)}, is about to go down both routes. Send it.`}</p>
            : at === 1 ? <p>“Square it” passes on {say(2 * x)} times what it gets, and “times 3” passes on 3 times. So the two numbers are now {signed(loads[0])} and {signed(loads[1])}.</p>
            : state.cover ? <p>With one route shut, only {signed(total)} arrives. The full answer needs both routes.</p>
            : back ? <p>{signed(loads[0])} and {signed(loads[1])} add up to <strong>{say(total)}</strong>. {Math.abs(total) < 1e-9 ? "At this x, a small nudge makes almost no difference to the total." : `Near this x, the total moves ${say(total)} for each 1 that x moves.`} This is the chain rule: multiply along a route, add the routes.</p>
            : Math.abs(total) < 1e-9 ? <p>{signed(loads[0])} and {signed(loads[1])} <strong>cancel</strong>. Both routes were busy, yet the total hardly moves (really {signed(real)}). Drag x along the line and send the nudge again.</p>
            : <p>{signed(loads[0])} and {signed(loads[1])} add up to <strong>{signed(total)}</strong>. The total really changes by {signed(real)}. The small difference comes from the bend in the square.</p>}
        </Says>
      </div>
      <More>
        <Range label="Size of the nudge" value={h} min={-0.3} max={0.3} step={0.01} onChange={next => set({ h: next, at: 0 })} format={say} />
        <button type="button" aria-pressed={back} onClick={() => set({ reverse: 1 - state.reverse, at: 0 })}>Trace backwards from the total</button>
        <button type="button" aria-pressed={state.cover === 1} onClick={() => set({ cover: state.cover === 1 ? 0 : 1 })}>Shut the square route</button>
        <button type="button" aria-pressed={state.cover === 2} onClick={() => set({ cover: state.cover === 2 ? 0 : 2 })}>Shut the times 3 route</button>
      </More>
    </Lesson>
  );
}
