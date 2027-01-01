"use client";

import { Choices, Handle, Lesson, More, Says, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import type { spec } from "./Explorer";
import { derivative, secant } from "./experiment";
import { pass } from "./tide";

type State = Record<keyof typeof spec, number>;
const say = (n: number | null) => n === null ? "unreadable" : String(+n.toFixed(4)).replace("-", "−");
const tips = [
  { title: "Wide wheels", prompt: "Read the two needles under the road at x = 0.5.", observe: "The left deck reads 0.5 and the right reads 1.5. Each samples a different stretch of road." },
  { title: "Close together", prompt: "Compare the needles now the wheels have come closer.", observe: "The slopes 0.995 and 1.005 approach 1, the slope at the axle." },
  { title: "Sharp pass", prompt: "Bring the wheels in at the V.", observe: "The needles stay apart at −1 and 1. The road has no single slope here." },
  { title: "Out of digits", prompt: "Look for the needles, then widen the wheels.", observe: "The computer has rounded away the gap. The gold line still gives the exact slope." },
  { title: "Clear of the bend", prompt: "Read both decks on the right bank.", observe: "Both wheels sit on one straight stretch. Both read 1." },
];

export default function Tidefall({ state, set, reset }: { state: State; set: (patch: Partial<State>) => void; reset: () => void }) {
  const narrow = useNarrow(), { x, corner, precision, tangent } = state;
  const h = .5 * 10 ** -precision, exact = derivative(x, !!corner);
  const slopes = [-h, h].map(d => secant(x, d, !!corner)), pair = slopes.map(say).join(" and ");
  const lost = slopes.includes(null), noisy = precision > 10 && x !== 0;
  const game = useGame("derivatives", replay => ["First light", "The V", "One shot"].map((name, i) => {
    const { start, target, catches } = pass(i, replay);
    const sent = i !== 2 || precision === 2;
    return { name, start: () => set(start), won: sent && catches(x, precision, corner),
      goal: i === 0 ? <>Bring the wheels in. Fit both needle tips inside the gold ring to light the pass.</>
        : i === 1 ? <>Light the lamp on the V. Can both tips fit inside the gold ring at the corner?</>
        : <>Park on the bend so both tips land inside the gold ring. You get one pull.</>,
      lost: i === 2 && sent && <>At x = {say(x)} you got {pair}. Aim for twice x to equal {say(target)}.</>,
      why: i === 1 ? <>At x = {say(x)} both decks lie on one bank with slope {say(target)}. At the corner they always disagree.</>
        : <>At x = {say(x)}, the needles read {pair}. They close in on 2x = {say(2 * x)}.</> };
  }));
  const locked = game.won || game.lost || (game.at === 2 && precision === 2);
  const move = (next: number) => { if (!locked) set({ x: next }); };
  const free = game.at === null;
  const ring = free ? null : pass(game.at!, game.replay);
  return <Lesson game={game} tips={tips} reset={reset}
    ask="Bring the wheels towards the gold axle. Do the two decks settle on the same slope?"
    working={<>
      <p>The wheels touch the road at x − h and x + h, where h = {h}. The right deck reads (f(x + h) − f(x)) / h. The left uses −h. Their slopes are {pair}.</p>
      <p>Each needle stands at a right angle to its deck. The hanging weight marks vertical. The dial accounts for the road’s shorter vertical scale.</p>
      <p>On x² the readings simplify to 2x − h and 2x + h. On |x| at zero they stay at −1 and 1. Averaging would hide the corner. {exact === null ? "There is no derivative here." : `The derivative here is ${say(exact)}.`}</p>
      <p>Small steps help check a calculated gradient. With about 16 digits, subtracting nearly equal heights can spoil a reading before the computer loses the whole step.</p>
    </>}>
    <Scene lesson="derivatives" size={narrow ? [360, 430] : [1000, 500]} onRest={game.rest}
      input={[+narrow, x, h, corner, tangent, ring?.target ?? 99, +game.won, ring?.tolerance ?? 0]}
      label={`Road at x = ${say(x)}. Left and right slopes are ${pair}. ${ring ? `Gold ring at ${say(ring.target)}.` : ""} ${tangent ? "Exact slope " + (exact === null ? "undefined" : say(exact)) : ""}`}>
      {([pin, base, ...marks], moving) => <>
        {marks.slice(0, 5).map(t => <text key={t.v} x={t.x} y={t.y + 5} textAnchor="middle" className="is-number" style={{ fontSize: narrow ? 15 : 16 }}>{say(t.v)}</text>)}
        {marks.slice(5, 7).map((m, i) => <text key={i} textAnchor="middle" className="is-strong ls-halo" x={pin.x + (i ? 1 : -1) * (narrow ? 54 : 98)} y={pin.y - (narrow ? 86 : 96)}
          style={{ fill: i ? "#9a321f" : "#1f5d49", fontSize: narrow ? 15 : 22 }}>{i ? "Right " : "Left "}{m.v === 99 ? "?" : say(moving ? +m.v.toFixed(2) : slopes[i])}</text>)}
        {ring && <text textAnchor="middle" className="is-strong ls-halo" x={pin.x + (pin.v > 0 ? -1 : 1) * (narrow ? 68 : 83)} y={pin.y - 48}
          style={{ fill: "#7a4a00", fontSize: narrow ? 15 : 19 }}>Aim {say(ring.target)}</text>}
        <Handle x={pin.x} y={pin.y} hit={29} axis="x" label="Gold axle" min={-2} max={2} now={x} text={`x = ${say(x)}`}
          onStep={dx => move(x + .1 * dx)} onDrag={to => move((to.x - base.x) / base.v)}>
          <text style={{ fontSize: narrow ? 15 : 19 }} textAnchor="middle" y={free ? -37 : narrow ? -106 : -122} className="is-strong ls-halo">↔ x = {say(moving ? pin.v : x)}</text>
        </Handle>
      </>}
    </Scene>
    <div className="ls-below">
      <div className="ls-row">
        {(game.won || game.lost) && <button type="button" onClick={game.leave}>Look around</button>}
        <button type="button" className="is-main" disabled={locked || precision === (free ? 18 : 2)} onClick={() => set({ precision: game.at === 2 ? 2 : precision + 1 })}>{game.at === 2 ? "Pull once" : "Bring wheels in ×10"}</button>
        <button type="button" disabled={locked || x <= -2} onClick={() => move(x - .1)}>Left</button>
        <button type="button" disabled={locked || x >= 2} onClick={() => move(x + .1)}>Right</button>
      </div>
      <Says><p>{lost ? "Step lost to rounding. Widen the wheels to recover the needles."
        : noisy ? "Rounding can distort these readings. Widen the wheels to check them."
        : corner && !x ? "One deck slopes down, the other up. No single slope fits the corner."
        : corner && Math.abs(x) < h ? "One deck crosses the corner. Move further along the bank."
        : <>Each wheel is {+h.toPrecision(2)} across from the axle. {corner ? "Both decks follow one straight bank." : precision ? "The needles draw together as the gap shrinks." : "Each deck samples a different stretch."}</>}
        {!!tangent && (exact === null ? " No exact slope here." : ` Gold line at ${say(exact)}.`)}</p></Says>
    </div>
    <More>
      <button type="button" disabled={!precision || locked || game.at === 2} onClick={() => set({ precision: precision - 1 })}>Widen wheels ×10</button>
      {free && <Choices label="Road" options={["Smooth bend", "Sharp corner"]} value={corner} onChange={v => set({ corner: v, x: v ? 0 : .5, precision: 0 })} />}
      <button type="button" aria-pressed={!!tangent} onClick={() => set({ tangent: 1 - tangent })}>Show the exact slope</button>
    </More>
  </Lesson>;
}
