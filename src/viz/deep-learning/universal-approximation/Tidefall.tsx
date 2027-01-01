"use client";

import { useState } from "react";
import { Choices, Handle, Lesson, More, Press, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { Scene } from "@/viz/kit/scene/Scene";
import { useGame } from "@/viz/kit/scene/Game";
import { survey, valley, type State } from "./tide";

const cm = (x: number) => String(Number((x * 10).toFixed(2))).replace("-", "−") + " cm";
const tips = [
  { title: "Three leaves", prompt: "Follow the steel rule from one rim to the other.", observe: "The pins touch the dark edge of the grass. Each straight leaf bridges a hollow." },
  { title: "One extra turn", prompt: "Slide the blue ring past the gold joint.", observe: "The amber cloth starts at that joint. It gets wider even past the next pin." },
  { title: "Both ways", prompt: "In More to change, switch between folding and tilting.", observe: "When all the joints tilt the whole rule, even the left end moves." },
  { title: "Shorter leaves", prompt: "Change the number of equal spans.", observe: "Short spans hug the valley more closely. Watch the black gauge shrink." },
  { title: "One gap or the largest?", prompt: "Drag the blue ring along the rule.", observe: "The ring measures here. The black gauge shows the largest gap found in 121 checks." },
];
type Props = { state: State; set: (patch: Partial<State>) => void; reset: () => void; move: (i: number, x: number) => void;
  add: (x: number) => void; roomFor: (x: number) => boolean; put: (xs: number[], i: number) => void };

export default function Tidefall({ state, set, reset, move, add, roomFor, put }: Props) {
  const narrow = useNarrow(), { jump, linear, error, probe, offset } = state;
  const [released, release] = useState(false), [turn, aim] = useState(0);
  const { inner, hinge, t, changed, wire, gap, worst, bent } = survey(state);
  const game = useGame("universal-approximation", replay => {
    const rounds = valley(state, replay, released);
    const drop = 1.5 - rounds[2].target;
    const goals = ["Press the plus below the purple socket to fold the rule onto it.",
      rounds[1].target ? "One pin is fixed. Slide the gold pin into the socket to make three equal spans." : "Slide the gold pin into the socket so the two hollows match.",
      <>Lower the right tip by {cm(drop)} into the socket in one fold. The tip is 20 cm beyond the dial.</>];
    const why = [<>The new pin fixes the rule to the grass at {cm(rounds[0].target)}. Both new leaves meet there.</>,
      <>At {cm(inner[hinge] ?? 0)} the spans are all {inner.length === 2 ? 20 : 30} cm. Making the longest span shorter closes the deepest gap.</>,
      <>You added {jump} to the slope. Over 20 cm that moves the tip by {cm(wire(3) - 1.5)}.</>];
    return rounds.map(({ start, won }, i) => ({
      name: ["Fold", "Two slopes", "One shot"][i], goal: goals[i], why: why[i], won,
      start: () => { set(start); release(false); aim(0); },
      lost: i === 2 && released && <>The tip moved {cm(wire(3) - 1.5)}. It needed {cm(-drop)}. Multiply the extra slope by 20 cm.</>,
    }));
  });
  const mode = game.at === null ? 0 : game.at + 1, target = valley(state, game.replay, released)[mode - 1]?.target ?? 0;
  const free = !mode, read = free && (changed || !!error), locked = game.won || game.lost;
  const place = (x: number) => move(hinge, mode === 2 ? Math.round(x * 4) / 4 : x);
  const label = "Largest sampled gap " + cm(Math.abs(gap)) + " at " + cm(worst);
  return <Lesson game={game} reset={reset} tips={tips}
    ask={changed ? "Slide the blue ring along the steel rule to measure the amber cloth." : inner.length === 5 ? "Drag a pin to trade a shorter span for a longer one." : "A straight rule bridges the hollows. Press a plus to fit another joint to the dark edge of the grass."}
    working={<>
      <p>Here 1 unit is 10 cm. The valley follows x²/4 − ¾. Each new pin refits the straight spans. A span from a to b has slope (a + b)/4.</p>
      <p>One hidden unit adds c × max(0, x − t) to a straight line. This one-sided fold is called ReLU. The joint at t changes the slope by c. The steel leaves slide to keep the horizontal spans fixed. The view fits large changes in height. The vertical scale shows 10 cm.</p>
      {inner.length > 0 && <p>{bent.weights.map((c, i) => "Joint " + (i + 1) + " at " + cm(bent.kinks[i]) + " adds " + Number(c.toFixed(4)) + " to the slope. ").join("")}</p>}
      <p>Shorter spans can fit any continuous profile on a closed interval as closely as needed. Finding those weights by training is a separate problem. The gauge checks 121 places and can miss a peak between them. {label}.</p>
    </>}>
    <Scene lesson="universal-approximation" size={narrow ? [360, 439] : [1000, 484]} onRest={game.rest}
      input={[+narrow, Math.max(0, hinge), offset, jump, linear, error, probe, inner.length, -3, ...inner, 3, mode, target, +game.won, turn, +released]}
      label={label + ". The tip is at " + cm(wire(3))}>
      {([head, foot, base, ring, low, scale, ...pins], moving) => {
        const x = (px: number) => (px - base.x) / base.v;
        const at = Math.max(75, Math.min(base.x * 2 - 75, head.x));
        return <>
          <path stroke="#253941" strokeWidth="1.3" fill="none" d={`M${head.x} ${Math.min(head.y, foot.y)} L${at} 48`} />
          <text x={at} y="40" textAnchor="middle" className="is-strong ls-halo">{moving ? "Measuring" : free ? "Gap " + cm(Math.abs(gap)) : "Largest gap"}</text>
          {!linear && !locked && mode !== 3 && mode !== 1 && pins.slice(0, inner.length).map((p, i) => (free || i === hinge) && Math.abs(p.v) <= 3 && <Handle key={i} x={p.x} y={p.y} axis="x" label={"Joint " + (i + 1)} now={p.v} min={-3} max={3} text={cm(p.v)}
            onDrag={q => mode === 2 ? place(x(q.x)) : move(i, x(q.x))} onStep={dx => mode === 2 ? place(inner[i] + dx * .25) : move(i, inner[i] + dx * .1)}
            onPress={free ? () => set({ hinge: i, jump: i === hinge && !changed ? 1 : 0, offset: 0 }) : undefined} />)}
          {mode <= 1 && !changed && !locked && pins.slice(inner.length, inner.length * 2 + 1).map((p, i) => roomFor(p.v) && (!mode || Math.abs(target - p.v) < .01) && <Press key={i} x={p.x} y={p.y} label={"Add joint at " + cm(p.v)} onPress={() => add(p.v)}><circle r="24" fill="transparent" /></Press>)}
          {read && <Handle x={ring.x} y={ring.y} axis="x" label="Measuring ring" text={cm(probe)} now={probe} min={-3} max={3} onDrag={q => set({ probe: x(q.x) })} onStep={dx => set({ probe: probe + dx * .25 })} />}
          {changed && <g className="ls-halo">
            <path d={`M12 113h10m-5 0v${scale.v}m-5 0h10`} stroke="#253941" strokeWidth="2" />
            <text x={26} y={119 + scale.v / 2} className="is-strong ls-halo">10 cm</text>
          </g>}
          <text x={base.x} y={base.y - 15} textAnchor="middle" className="is-strong ls-halo">{read ? ["Change ", "Local gap ", "Joint adds "][error] + cm(ring.v - low.v) + " at " + cm(probe) : mode === 3 ? "Tip moved " + cm(wire(3) - 1.5) : "60 cm across"}</text>
        </>;
      }}
    </Scene>
    <div className="ls-below">
      <div className="ls-row">
        {mode === 3 ? <><button aria-label="Decrease slope" disabled={released || turn <= -1} onClick={() => aim(Math.max(-1, turn - .25))}>−¼</button><b>{turn}</b><button aria-label="Increase slope" disabled={released || turn >= 0} onClick={() => aim(Math.min(0, turn + .25))}>+¼</button>
          <button className="is-main" disabled={released} onClick={() => { release(true); set({ jump: turn }); }}>Release fold</button></>
          : mode === 2 ? <>{[-1, 1].map(d => <button key={d} disabled={locked} onClick={() => place(inner[hinge] + d * .25)}>{d < 0 ? "Slide left" : "Slide right"}</button>)}</>
          : <><button className="is-main" disabled={locked || (!changed && !roomFor(mode ? target : worst))} onClick={() => changed ? put(inner, hinge) : add(mode ? target : worst)}>{changed ? "Refit" : mode ? "Fold to socket" : "Fold at largest gap"}</button>
            {free && hinge >= 0 && <button onClick={() => set({ jump: jump ? 0 : 1 })}>{jump ? "Undo turn" : "Turn gold joint +1"}</button>}</>}
      </div>
      <Says><p>{mode === 3 ? "Choose the extra slope. A slope of −1 lowers the tip by 20 cm." : changed ? linear ? "Every slope now acts on both sides. The rule is straight." : <>The cloth spans the difference from {error === 1 ? "the grass" : error === 2 ? "the rule without this joint" : "the first fit"}. The fold starts at {cm(t)}.</> : mode === 2 ? "Shortening one span lengthens its neighbour. Watch the black gauge switch sides." : mode ? "Each joint pins two spans to the ground." : label + ". " + (hinge < 0 ? "Each joint pins two spans to the ground." : "Press the gold joint to change only the slope to its right.")}</p></Says>
    </div>
    {free && <More>
      <Choices label="Equal spans" options={["1","2","3","4","5","6"]} value={state.own ? -1 : state.pieces - 1} onChange={i => set({ own: 0, pieces: i + 1, hinge: 0, offset: 0, jump: 0, linear: 0 })} />
      {hinge >= 0 && <>
        <Choices label="Select a joint and refit" options={inner.map((_, i) => String(i + 1))} value={hinge} onChange={i => put(inner, i)} />
        <Range label="Extra slope" min={-6} max={4} step={.25} value={jump} onChange={jump => set({ jump })} />
        <Range label="Shift just this fold" min={-1} max={1} step={.25} value={offset} format={cm} onChange={offset => set({ offset })} />
        <Range label="Move pin and refit" min={-2.8} max={2.8} step={.01} value={inner[hinge]} format={cm} onChange={place} />
        <Choices label="Each joint" options={["Fold", "Tilt both ways"]} value={linear} onChange={linear => set({ linear })} />
        <button onClick={() => put(inner.filter((_, i) => i !== hinge), hinge - 1)}>Remove selected joint</button>
      </>}
      <Choices label="Measure" options={["Change", "Gap to grass", "Joint alone"]} value={error} onChange={error => set({ error })} />
      {read && <Range label="Measuring ring" min={-3} max={3} step={.25} value={probe} format={cm} onChange={probe => set({ probe })} />}
    </More>}
  </Lesson>;
}
