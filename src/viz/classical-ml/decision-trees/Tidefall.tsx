"use client";

import { Choices, Handle, Lesson, More, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { Scene } from "@/viz/kit/scene/Scene";
import { useGame } from "@/viz/kit/scene/Game";
import { dayNames, warmthOf, windOf } from "../shared/days";
import { splitCandidates } from "./model";
import { cleared, every, keys, noCuts, orchard, percent, target, trays, type State } from "./tide";

const measure = (axis: number, v: number) => axis ? +windOf(v).toFixed(2) + " km/h" : +warmthOf(v).toFixed(2) + "°";

const tips = [
  { title: "Move the sluice", prompt: "Slide the brass gate between the hanging days. Lift it to join the pools.", observe: "More days make a wider pool. Its depth depends on how mixed those days are." },
  { title: "One dry pool", prompt: "One kite hangs alone. Lift the gate and compare the water with the dashed line.", observe: "The other three days are more mixed than before. The level only falls from 37.5% to 33.3%." },
  { title: "Two questions", prompt: "Keep the first cut even though the water is level. Look at the next pair.", observe: "Both sides started evenly mixed. Sorting one pair by wind leaves two dry pools." },
];

export default function Tidefall({ open, lift, state, set, reset }: { open: boolean; lift: (on: boolean) => void; state: State; set: (patch: Partial<State>) => void; reset: () => void }) {
  const narrow = useNarrow();
  const { days, focus, feature, choices, index, trying, split, threshold, kept, mix, leaf, wrong, route, best } = orchard(state);
  const { order, left, unit, height, nearest } = trays(days, focus.ids, feature, narrow);
  const before = mix(focus.ids), after = before - (split?.gain ?? 0);
  const cut = split?.left.length ?? order.length, question = threshold === undefined ? "No cut" : (feature ? "Wind" : "Warmth") + " ≤ " + measure(feature, threshold);
  const game = useGame("decision-trees", replay => ["Lotus", "Twins", "One lift"].map((name, i) => {
    const { limit, start } = target(i, replay);
    return { name, start: () => set(start), won: cleared(i, replay, state, open),
      goal: i === 1 ? "Dry both pools for one pair. Keep the first cut, even if it gains nothing, then lift the gate for the pair."
        : (i ? "One lift only. " : "Slide the gate, then lift it. ") + "Bring the joined water below the lotus at " + percent(limit) + ".",
      why: i === 1 ? "The first cut left two 50% pools. The next question separated a kite from a parasol, so both pools emptied."
        : cut + " on one side and " + (order.length - cut) + " on the other brought the level to " + percent(after) + ", below " + percent(limit) + ".",
      lost: i === 2 && open && <>The water reached {percent(after)}. You need less than {percent(limit)}. Look for a long run of one kind.</> };
  }));
  const playing = game.at !== null, limit = playing ? target(game.at!, game.replay).limit : -1;
  const locked = game.won || game.lost || (game.at === 2 && open);
  const keep = () => set({ [keys[focus.id - 1]]: feature * 16 + index + 1, node: focus.id * 2 + (split!.leftImpurity >= split!.rightImpurity ? 0 : 1), candidate: 0, axis: 1 - feature });
  const choose = (candidate: number) => set({ candidate: Math.min(choices.length - 1, Math.max(0, candidate)) });
  const mid = narrow ? 180 : 500, size = narrow ? 15 : 21;
  const path = route.flatMap(n => n.split ? [(n.split.feature ? "wind " : "warmth ") + (route.includes(n.split.left) ? "≤ " : "> ") + measure(n.split.feature, n.split.threshold)] : []);
  return <Lesson tips={tips} game={game} reset={reset}
    ask="Kites and beach parasols mark past days. Slide the brass gate to separate them. Can you lower the water below the dashed line?"
    working={<>
      <p>Each day takes one space, ordered by {feature ? "wind" : "warmth"}. The numbers identify the days. The dashed line shows their original mix. Pick twice with replacement. The chance of different kinds is the Gini impurity, 2 × kite share × beach share. An even split gives 50%, a single kind gives zero.</p>
      {split && <p>{question} sends {cut} days left, including any on the boundary. The water has the same depth front to back. Joining the pools preserves volume, so the level is ({cut} × {percent(split.leftImpurity)} + {order.length - cut} × {percent(split.rightImpurity)}) ÷ {order.length} ≈ {percent(after)}. The gain is {+(100 * split.gain).toFixed(2)} percentage points.</p>}
      <p>Each question tries the gaps between distinct values. Equal gains favour warmth, then the lowest cut. Each final group predicts its commoner kind, favouring kite on a tie. This tree misses {wrong} of its {days.length} training days.</p>
      <p>New day at {measure(0, state.qx)} and {measure(1, state.qy)}. {path.join(" → ")} → {dayNames[leaf.prediction]}.</p>
      <p>{order.map(i => "Day " + (i + 1) + " · " + measure(feature, feature ? days[i].y : days[i].x) + " · " + dayNames[days[i].c]).join(" / ")}</p>
    </>}>
    <Scene lesson="decision-trees" size={narrow ? [360, 434] : [1000, 474]} onRest={game.rest}
      input={[+narrow, left, unit, height(1), +open, cut, limit, +game.won, ...order.map(i => days[i].c)]}
      label={question + ". " + cut + " of " + order.length + " days on the left. Mix falls from " + percent(before) + " to " + percent(after) + ". New day predicts " + dayNames[leaf.prediction] + "."}>
      {([knob, line, a, b, base, ...tags], moving) => <g textAnchor="middle">
        {tags.slice(0, order.length).map((tag, i) => <text className="ls-halo is-strong" key={i} x={tag.x} y={tag.y} style={{ fontSize: size }}>{order[i] + 1}</text>)}
        <path d={`M${a.x} ${line.y}H${b.x}`} stroke="#342923" strokeWidth="2.5" strokeDasharray="8 5" />
        {trying && !locked && <Handle x={knob.x} y={knob.y} axis="x" hit={29} label="Cut" text={question} now={index} min={0} max={choices.length - 1}
          onDrag={p => choose(nearest(p.x))} onStep={dx => choose(index + dx)}>
          <text y="8" className="is-light is-strong" style={{ fontSize: 27, fill: "white" }}>↔</text>
        </Handle>}
        <text x={knob.x < mid ? mid * 1.55 : mid * .45} y={knob.y + 5} className="ls-halo is-strong" style={{ fontSize: size }}>{question}</text>
        <g className="ls-halo">
          {split && [a, b].map((m, i) => <text key={i} x={mid * (i ? 1.5 : .5)} y={base.y + 36} className="is-strong" style={{ fontSize: size }}>{i ? "Right" : "Left"} · {i ? order.length - cut : cut}/{order.length} · {percent(m.v)}</text>)}
          <text x={mid} y={base.y + 65} style={{ fontSize: size }}>Before {percent(before)}{open && !moving && " · Joined " + percent(after)}</text>
        </g>
      </g>}
    </Scene>
    <div className="ls-below">
      <div className="ls-row">
        {(game.won || game.lost) && <button type="button" onClick={game.leave}>Look around</button>}
        {split && <button type="button" className="is-main" disabled={locked} onClick={() => lift(!open)}>{open ? "Lower gate" : "Lift gate"}</button>}
        {trying && choices.length > 1 && <><button type="button" disabled={locked || !index} onClick={() => choose(index - 1)}>Cut left</button><button type="button" disabled={locked || index === choices.length - 1} onClick={() => choose(index + 1)}>Cut right</button></>}
        {trying && (!playing || game.at === 1 && focus.id === 1) && <button type="button" onClick={keep}>Keep this cut</button>}
      </div>
      <Says><p>{split ? open ? <>Width gives each day equal weight. The level {split.gain < 1e-9 ? "stays at" : "falls to"} <strong>{percent(after)}</strong>.</> : <>Each day adds width. Mixed groups fill deeper pools. {focus.id !== 1 && "Here we have " + order.length + " of " + days.length + " days."}</>
        : <>This group {before ? "has reached its last question" : "is all one kind"}. Choose another in More.</>} {!playing && "New day → " + dayNames[leaf.prediction] + "."}</p></Says>
    </div>
    {!playing && <More>
      <Choices label="Past days" options={["Twelve", "Four", "Four, crosswise"]} value={state.data} onChange={data => set({ ...noCuts, data, node: 1, axis: 0, candidate: data ? 0 : 5 })} />
      {trying && <button type="button" onClick={() => set({ axis: 1 - feature, candidate: 0 })}>Cut by {feature ? "warmth" : "wind"} instead</button>}
      {best && <button type="button" onClick={() => set({ axis: best.feature, candidate: splitCandidates(days, focus.ids, best.feature).indexOf(best.threshold) })}>Show the best cut</button>}
      {kept.split && every(kept).map(n => <button type="button" key={n.id} aria-pressed={focus.id === n.id} onClick={() => set({ node: n.id, candidate: 0 })}>Group {n.id} · days {n.ids.map(i => i + 1).join(", ")}</button>)}
      {focus.split && <button type="button" onClick={() => set({ ...Object.fromEntries(every(focus).filter(n => n.id < 8).map(n => [keys[n.id - 1], 0])), candidate: 0 })}>Remove this cut and its branches</button>}
      <button type="button" onClick={() => set({ ...noCuts, node: 1, candidate: 0 })}>Start the tree again</button>
      {(["qx", "qy"] as const).map((k, i) => <Range key={k} label={i ? "New day wind" : "New day warmth"} min={-2.8} max={2.8} step={.1} value={state[k]} format={v => measure(i, v)} onChange={v => set({ [k]: v })} />)}
      <p>{path.join(" → ")} → {dayNames[leaf.prediction]}</p>
    </More>}
  </Lesson>;
}
