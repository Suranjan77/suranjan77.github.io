"use client";

import { useState } from "react";
import { Arrow } from "@/viz/kit/Arrow";
import { Handle, Lesson, More, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import type { spec } from "./Explorer";
import { planks } from "./tide";

type State = Record<keyof typeof spec, number>;
const say = (n: number) => String(Number(n.toFixed(3)) || 0).replace("-", "−");
const signed = (n: number) => (Number(n.toFixed(3)) > 0 ? "+" : "") + say(n);
const times = (n: number) => Math.abs(n) === 1 ? "just" : `${say(Math.abs(n))} times`;
const red = "#9a321f", green = "#1f5d49";

const tips = [
  { title: "Two moves that cancel", prompt: "One cord runs over both pulleys to the gold weight. Push x up and watch the weight.", observe: "The red clip goes down exactly as far as the green one goes up. The cord moves, but the gold weight stays where it was." },
  { title: "They no longer cancel", prompt: "The red clip is now only 1 mark left of its pivot, because x is −0.5. Look at the gold weight.", observe: "The red clip gives less than the green clip takes, so the gold weight has gone up." },
  { title: "From the total back", prompt: "Now the gold weight is pulled up with a force of 1. The cord passes the pull to both clips. Look at what x feels.", observe: "Through each plank, x feels the pull times the clip’s mark: −3 from one and +3 from the other. These are the same two rates." },
  { title: "Push the other way", prompt: "This time x was pushed down. Look at both clips and at the weight.", observe: "Every move has changed direction, and the two still cancel." },
  { title: "Forget a route", prompt: "The green clip has let go of its pulley. Look at the gold weight.", observe: "Only the red move arrives, so the total is wrong. Every route from x has to be counted." },
];

/** Where the lantern hangs in a round, for a first play and for the replays. */
const lift = [.8, .4, 1, .6], drop = [-.6, -.3, -.75, -.15];
const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;

export default function Tidefall({ state, set, reset }: { state: State; set: (patch: Partial<State>) => void; reset: () => void }) {
  const narrow = useNarrow(), at = state.at, back = !!state.reverse, { x, h } = state;
  const [held, hold] = useState(false);
  const { marks: rates, hooked, moves, total, bend, felt, rate } = planks(x, h, state.cover);
  const act = (patch: Partial<State>) => { hold(false); set(patch); };
  const drag = (patch: Partial<State>) => { hold(true); set(patch); };
  const pushed = !back && at ? h : 0, rise = narrow ? 32 : 62, unit = narrow ? 31 : 48;
  const plain = { reverse: 0, cover: 0 }, fair = !back && at > 0 && !state.cover;
  const game = useGame("chain-rule-computational-graphs", replay => {
    const up = lift[replay % 4], down = drop[replay % 4];
    return [
      { name: "Reach", start: () => act({ ...plain, x: -1.5, h: .2, at: 2 }), won: fair && near(h, .2) && near(total, up),
        goal: <>x is pushed up by 0.2, yet the gold weight has not moved. Slide the red clip until the weight stands level with the lantern.</>,
        why: <>The weight rises by 0.2 × (2x + 3). At mark {say(rates[0])} the red clip adds {signed(moves[0])} to the green clip’s +0.6.</> },
      { name: "Hold still", start: () => act({ ...plain, x: -.3, h: .1, at: 2 }), won: fair && near(Math.abs(h), .3) && near(total, 0),
        goal: <>Find the one place for the red clip where the gold weight ignores x. Prove it with a full push of 0.3, up or down.</>,
        why: <>At mark −3 the red clip undoes everything the green clip does at +3. The two routes cancel, whatever the push.</> },
      { name: "One push", start: () => act({ ...plain, x: 0, h: .3, at: 0 }), won: fair && near(h, .3) && near(total, down),
        lost: fair && !(near(h, .3) && near(total, down)) && <>A push of {signed(h)} sent the weight to {signed(total)}. It moves by the push × (red mark + 3).</>,
        goal: <>You get one push: up by 0.3. Place the red clip first, so that the push sends the weight <strong>down</strong> to {signed(down)}.</>,
        why: <>You worked back from the answer: {signed(down)} ÷ 0.3 = {say(down / .3)}, and the green clip already gives 3, so the red clip had to give {say(down / .3 - 3)}.</> },
    ];
  });
  const target = game.at === 0 ? lift[game.replay % 4] : game.at === 2 ? drop[game.replay % 4] : 0;
  const size = narrow ? [360, 616] as const : [1000, 540] as const, small = narrow ? 12.5 : 16;

  return <Lesson reset={() => { hold(false); reset(); }} tips={tips} game={game}
    ask={back ? <>Pull the gold weight up with a force of 1. The cord passes the pull to both clips. What does x feel?</>
      : <>The gold weight shows x² + 3x. Push x up or down: each plank moves its clip, and one cord adds the two moves. When does the weight stay still?</>}
    working={<>
      <p>A plank turns on its pivot, so a clip at mark 3 moves three times as far as the push at mark 1. A clip on the left of the pivot moves the other way. The mark is the rate: 3 for “times 3”, and 2x for “square it”.</p>
      <p>The cord goes up over each pulley and down again. A pulley that rises by 1 takes in 2 of cord, so the weight rises by 2. Its ruler is therefore drawn twice as large.</p>
      <p>Here the rates are 2x = {say(2 * x)} and 3, so the total has the rate 2x + 3 = {say(rate)}. A push of {say(h)} moves the clips by {say(moves[0])} and {say(moves[1])}.</p>
      <p>A plank is straight, but the square bends. Its real move is h² = {say(h * h)} more than the plank says, so the total really changes by {say(rate * h + h * h)}.</p>
      <p>Backwards, the same planks work as levers: a pull of 1 on a clip is felt at x as 1 × its mark. A neural network finds the effect of every weight this way, in one pass.</p>
    </>}>
    <Scene lesson="chain-rule" size={size} input={[+narrow, pushed, 2 * x, state.cover, +held, +(game.at !== null), target, +game.won]} onRest={game.rest}
      label={back ? `A pull of 1 on the gold weight is felt at x as ${say(rates[0])} through one plank and 3 through the other.`
        : at ? `x was pushed by ${say(h)}. The red clip moved ${say(moves[0])} and the green clip moved ${say(moves[1])}. The gold weight moved ${say(total)}.` : "Two level planks, both held at mark 1 by one bar called x. One cord joins their clips to a gold weight."}>
      {([knob, a, b, gold, redPivot, greenPivot, zero, floor], moving) => <>
        {[redPivot, greenPivot].map((pivot, i) => {
          const high = i ? floor.v : floor.y, wide = narrow ? 156 : 226;
          return <g key={i} transform={`translate(${narrow ? i ? 172 : pivot.x : i ? 604 : 266} ${high + (narrow ? 24 : 27)})`} textAnchor="middle" opacity={hooked[i] ? 1 : .8}>
            <rect x={-wide / 2} y="-12" width={wide} height={narrow ? 22 : 26} rx="4" fill="#fff4d9" />
            <text y={narrow ? 4 : 7} style={{ fill: i ? green : red, fontSize: narrow ? 13 : 17 }}><tspan className="is-strong">{i ? "times 3" : "square it"}</tspan>{hooked[i] ? i ? ": mark 3" : `: mark 2x = ${say(rates[0])}` : ": let go"}</text>
          </g>;
        })}
        {[-1.5, -1, -0.5, 0, 0.5, 1, 1.5].map(n => <text key={n} x={zero.x + (narrow ? 5 : 15)} y={zero.y - n * zero.v + 5} textAnchor="middle" className="is-number" style={{ fontSize: narrow ? 11.5 : 15 }} opacity={Math.abs(gold.v - n) * zero.v < (narrow ? 19 : 26) ? 0 : 1}>{say(n)}</text>)}

        {!back && at > 0 && [a, b].map((clip, i) => <text key={i} x={clip.x} y={clip.y - (narrow ? 26 : 34)} textAnchor="middle" className="is-strong is-number ls-halo" style={{ fill: i ? green : red, fontSize: narrow ? 14 : 19 }}>{signed(moving ? clip.v : moves[i])}</text>)}
        {!back && <g transform={`translate(${gold.x} ${gold.y})`}>
          <text x={narrow ? -19 : -40} y={(narrow ? 5 : 8) - (gold.v < -1.3 ? narrow ? 18 : 26 : 0)} textAnchor="end" className="is-strong is-number ls-halo" style={{ fontSize: narrow ? 16 : 25, fill: "#7a4a00" }}>{at ? signed(moving ? gold.v : total) : "0"}</text>
        </g>}

        {back && [a, b].map((clip, i) => hooked[i] && <g key={i}><Arrow from={[clip.x, clip.y - 26]} to={[clip.x, clip.y - (narrow ? 58 : 74)]} color={i ? green : red} width={5} /><text x={clip.x + 12} y={clip.y - (narrow ? 44 : 54)} className="is-strong ls-halo">1</text></g>)}
        {back && <g><Arrow from={[gold.x, gold.y - 26]} to={[gold.x, gold.y - (narrow ? 58 : 74)]} color="#8a5a00" width={5} /><text x={gold.x - (narrow ? 30 : 42)} y={gold.y - (narrow ? 40 : 50)} textAnchor="end" className="is-strong ls-halo">1</text></g>}
        {back && [redPivot, greenPivot].map((pivot, i) => { const long = rates[i] * (narrow ? 13 : 20), px = pivot.x + unit; return hooked[i] && Math.abs(long) > 1 && <g key={i}>
          <Arrow from={[px, pivot.y]} to={[px, pivot.y - long]} color={i ? green : red} width={6} /><text x={px + 12} y={pivot.y - long / 2 + 6} className="is-strong is-number ls-halo" style={{ fill: i ? green : red }}>{signed(rates[i])}</text></g>; })}

        {back ? <g transform={`translate(${knob.x} ${knob.y})`}><rect x={narrow ? -50 : -66} y="-18" width={narrow ? 100 : 132} height="36" rx="18" fill="#2f3a3c" /><text y="6" textAnchor="middle" className="is-strong is-light is-number">x feels {signed(felt)}</text></g>
          : <Handle x={knob.x} y={knob.y} axis="y" hit={narrow ? 26 : 34} label="Push on x" text={at ? `pushed by ${say(h)}` : "level"} now={at ? h : 0} min={-.3} max={.3}
            onDrag={to => drag({ h: ((narrow ? 34 : 52) - to.y) / rise, at: Math.max(1, at) })} onStep={(_, dy) => act({ h: (at ? h : 0) + dy * .01, at: Math.max(1, at) })}>
            <rect x={narrow ? -44 : -60} y="-19" width={narrow ? 88 : 120} height="38" rx="19" fill="#2f3a3c" stroke="#fff4d9" strokeWidth="2" />
            <text y="6" textAnchor="middle" className="is-strong is-light is-number">{at ? `x ${signed(h)}` : "↕ push x"}</text>
          </Handle>}
        <Handle x={a.x} y={a.y} axis="x" hit={narrow ? 23 : 28} label="Red clip, which sets x" text={`x = ${say(x)}, so the clip is at mark ${say(2 * x)}`} now={x} min={-3} max={1}
          onDrag={to => drag({ x: (to.x - redPivot.x) / unit / 2 })} onStep={dx => act({ x: x + dx * .05 })}>
          <text y={narrow ? 34 : 42} textAnchor="middle" className="is-strong ls-halo" style={{ fill: red, fontSize: small }}>↔ x = {say(x)}</text>
        </Handle>
      </>}
    </Scene>
    <div className="ls-below">
      <div className="ls-row"><button type="button" className="is-main" disabled={!h} onClick={() => act({ at: at ? 0 : 2 })}>{
        back ? at ? "Let go" : "Pull the total" : at ? "Level again" : `Push x ${h < 0 ? "down" : "up"} by ${say(Math.abs(h))}`}</button></div>
      <Says>{back ? state.cover ? <p>With one clip let go, x feels only {signed(felt)}. Both planks count.</p>
          : <p>The red clip is at mark {say(rates[0])}, so x feels {signed(rates[0])}. The green clip is at mark 3, so x feels +3. Together that is <strong>{signed(felt)}</strong>: how strongly the total depends on x. This is the chain rule: multiply along a route, then add the routes.</p>
        : at === 0 ? <p>Both planks are level. The bar holds each of them at mark 1. Push it, or drag it up and down.</p>
        : state.cover ? <p>With one clip let go, only {signed(total)} arrives. The total really depends on both.</p>
        : <p>{rates[0] === 0 ? "The red clip sits on its pivot, so it did not move." : <>The red clip moved {times(rates[0])} as far as x{rates[0] < 0 ? ", the other way" : ""}.</>} The green clip moved 3 times as far. {Math.abs(total) < 1e-9 ? <>The two moves <strong>cancel</strong>, so the gold weight stands still. Now drag the red clip along its plank.</> : <>Together: <strong>{signed(total)}</strong>. Where must the red clip be for the weight to stay still?</>}{Math.abs(bend) > .00005 && ` (The square also bends a little, which adds ${say(bend)} that a straight plank cannot show.)`}</p>}</Says>
    </div>
    <More>
      <Range label="Size of the push" value={h} min={-0.3} max={0.3} step={0.01} onChange={next => act({ h: next })} format={say} />
      <button type="button" aria-pressed={back} onClick={() => act({ reverse: 1 - state.reverse, at: 0 })}>Go back from the total</button>
      <button type="button" aria-pressed={state.cover === 1} onClick={() => act({ cover: state.cover === 1 ? 0 : 1 })}>Let go of “square it”</button>
      <button type="button" aria-pressed={state.cover === 2} onClick={() => act({ cover: state.cover === 2 ? 0 : 2 })}>Let go of “times 3”</button>
    </More>
  </Lesson>;
}
