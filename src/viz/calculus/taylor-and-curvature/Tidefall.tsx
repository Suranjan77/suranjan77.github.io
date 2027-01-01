"use client";

import { useState } from "react";
import { Choices, Handle, Lesson, More, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Scene, type Mark } from "@/viz/kit/scene/Scene";
import { predictLoss } from "./experiment";
import { rescue, route, type State } from "./tide";

const say = (v: number) => String(+v.toFixed(6)).replace("-", "−");
const signed = (v: number) => (v > 1e-9 ? "+" : "") + say(v);
const tips = [
  { title: "A level arm", prompt: "Fit the bend to the rescue arm.", observe: "The flag is at the bottom of a dip. The straight arm stays level, 0.875 below the tram. The bend lifts it by 0.75." },
  { title: "Back up the track", prompt: "Compare the tram half a step to the left.", observe: "The bend still lifts the arm by 0.75. This time the rail is only 0.625 higher, so the arm overshoots." },
  { title: "No bend here", prompt: "Switch arms at the middle flag.", observe: "At x = 0 the bend adds zero. Both arms miss by 1." },
  { title: "A steady bend", prompt: "Slide the tram along the bowl.", observe: "The bend stays the same everywhere. The curved arm meets the tram exactly." },
  { title: "Twice as far", prompt: "Compare the short grey mark with the new gap.", observe: "Going from half a step to one makes the gap eight times as big, from 0.125 to 1." },
];

function tags(flag: Mark, ring: Mark, small: boolean) {
  const tram = ring.y - (small ? 42 : 61);
  const top = flag.y - 14;
  return { tram, flag: Math.max(18, Math.abs(top - tram) < 27 && Math.abs(flag.x - ring.x) < 100 ? tram - 30 : top) };
}

function Readings({ marks, small }: { marks: readonly Mark[]; small: boolean }) {
  const [, , line, curve, road] = marks;
  const room = small ? 156 : 220;
  const side = road.x > (small ? 360 : 1000) - room ? -1 : road.x < room ? 1 : road.x < marks[6].x ? -1 : 1;
  const rows: { point: Mark; label: string }[] = [];
  for (const [i, pt] of [line, curve, road].entries()) {
    const name = ["Slope", "Bend", "Track"][i];
    const same = rows.find(r => Math.abs(r.point.v - pt.v) < 1e-8);
    if (same) same.label += " + " + name.toLowerCase();
    else rows.push({ point: pt, label: name });
  }
  rows.sort((a, b) => a.point.y - b.point.y);
  const labels = tags(marks[0], marks[1], small);
  let last = 28;
  return <g className="ls-halo is-strong" textAnchor={side === 1 ? "start" : "end"} style={{ fontSize: small ? 13 : 17 }}>
    {rows.map(({ point, label }, i) => {
      let y = Math.max(last, point.y + 5);
      for (const line of [labels.tram, labels.flag].sort((a, b) => a - b)) {
        if (Math.abs(y - line) < 25) y = line + 25;
      }
      y = Math.min(465 - 25 * (rows.length - 1 - i), y);
      last = y + 25;
      const towardsFlag = side * (marks[6].x - road.x);
      const distance = towardsFlag > 0 && towardsFlag < (small ? 75 : 190) ? towardsFlag + (small ? 14 : 35) : 0;
      const dx = side * Math.max(small ? 29 : 54, Math.min(distance, (side > 0 ? (small ? 360 : 1000) - road.x : road.x) - (small ? 126 : 184)));
      const name = rows.length === 1 ? "All" : label === "Slope + bend" ? "Both arms" : label.replace(" + track", " = rail");
      const value = say(point.v);
      const reading = value.length > 6 && Math.abs(point.v) >= .001 ? "≈" + say(+point.v.toFixed(3)) : value;
      return <g key={label}>
        <path d={`M${point.x + 7 * side} ${Math.max(6, Math.min(467, point.y))}l${dx - 12 * side} ${y - 5 - Math.max(6, Math.min(467, point.y))}`} stroke="#293745" strokeWidth="1.4" fill="none" />
        <text x={point.x + dx} y={y}>{point.y < 0 ? "↑ " : point.y > 495 ? "↓ " : ""}{name} {reading}</text>
      </g>;
    })}
  </g>;
}

export default function Tidefall({ state, set, reset }: { state: State; set: (p: Partial<State>) => void; reset: () => void }) {
  const small = useNarrow(), { x, plan, quadratic, pin, hasPin } = state;
  const [held, hold] = useState(false), [sent, send] = useState(false);
  const act = (p: Partial<State>, drag = false) => { hold(drag); set(p); };
  const { h, gap, actual, linear, second, curvature, residual } = route(state);
  const old = hasPin ? predictLoss(x, pin, !!quadratic) : null;
  const game = useGame("taylor-and-curvature", replay => [0, 1, 2].map(i => {
    const { start, fits, rope } = rescue(i, replay);
    return {
      name: ["Rescue", "Reach", "Catch"][i],
      goal: ["Bring the arm within 0.15 of the tram ring. Try fitting the bend at the flag.",
        "Reach the ring exactly, at least one step from the flag. Try a straight arm on the far side.",
        `A rope hangs ${rope} below the tram. Position the tram, then launch the curved arm once to catch the loop.`][i],
      start: () => { send(false); act(start); },
      won: fits(state) && (i !== 2 || sent),
      lost: i === 2 && sent && !fits(state) && `At h = ${say(h)} the signed gap was ${signed(gap)}. The rope needs +${rope}. Try a step whose cube matches it.`,
      why: [`The bend adds ${signed(curvature)} to the straight arm. Only ${say(Math.abs(gap))} separates its tip from the ring.`,
        `The bend (${signed(curvature)}) and the last term (${signed(residual)}) cancel at h = ${say(h)}. The straight arm reaches exactly.`,
        `The cubic leaves a gap of ${say(h)}³ = ${say(gap)}, exactly the length of the rope.`][i],
    };
  }));
  const locked = game.won || game.lost, free = game.at === null, aiming = game.at === 2 && !sent;
  const movable = free || game.at === 1 || aiming, rope = rescue(2, game.replay).rope;
  const max = Math.min(2, 2 - x), min = Math.max(-2, -2 - x);
  const move = (v: number, drag = false) => { if (movable && !locked) act({ h: Math.max(min, Math.min(max, v)) }, drag); };
  const place = (v: number, drag = false) => act({ x: v, hasPin: 0 }, drag);
  const mid = small ? 180 : 500;
  const result = Math.abs(gap) < 1e-9 ? "The tip meets the tram." : `The tip is ${say(Math.abs(gap))} ${gap > 0 ? "below" : "above"} the tram.`;
  return <Lesson game={game} tips={tips} reset={reset}
    ask="The rescue arm follows the slope at the flag. Fit the bend, then slide the red tram. How far can the arm follow the track?"
    working={<>
      <p>At the flag x = {say(x)}. A step h = {say(h)} along the horizontal gives f(x) + h f′(x) = {say(linear)}. The bend adds h² f″(x)/2 = {signed(curvature)}, giving {say(second)}. The track reaches {say(actual)}.</p>
      <p>{quadratic ? "For x² the second derivative is always 2, so the curved arm follows the track exactly." : "For x³ − 3x, the curved arm leaves out h³. Doubling h multiplies the signed gap by eight. A training step based on local slope and curvature can also go too far."} The two small bars show the tip heights. An arrow beside a reading means that tip lies beyond the view.</p>
      {old && <p>At h = {say(pin)} the straight arm missed by {say(Math.abs(old.actual - old.linear))}, the curved one by {say(Math.abs(old.residual))}.</p>}
    </>}>
    <Scene lesson="taylor-and-curvature" size={[mid * 2, 495]} onRest={game.rest}
      input={[+small, x, h, quadratic, plan, hasPin, pin, +held, +game.won, +!aiming, game.at === 2 ? rope : 0]}
      label={`Flag at ${say(x)}. Tram ${signed(h)} away on the track at ${say(actual)}. ${aiming ? "The arm is folded." : result}`}>
      {(marks, moving) => {
        const [flag, ring, , , , , foot] = marks;
        const labels = tags(flag, ring, small);
        return <>
          {!aiming && !moving && <Readings marks={marks} small={small} />}
          <g className="ls-halo is-strong is-number" textAnchor="middle" style={{ fontSize: small ? 14 : 19 }}>
            <text x={Math.min(mid * 2 - 46, Math.max(46, flag.x))} y={labels.flag}>{free && "↔ "}x {say(flag.v)}</text>
            <text x={Math.min(mid * 2 - 46, Math.max(46, ring.x))} y={labels.tram}>{movable && !locked && "↔ "}h {signed(ring.v)}</text>
          </g>
          {free && <Handle label="Flag" x={flag.x} y={flag.y} axis="x" now={x} text={say(x)} min={-2} max={2}
            onDrag={p => place((p.x - mid) / foot.v, true)} onStep={dx => place(x + dx * .05)} />}
          {movable && !locked && <Handle label="Tram" x={ring.x} y={ring.y - (small ? 14 : 20)} axis="x" now={h} text={signed(h)} min={min} max={max} hit={small ? 24 : 32}
            onDrag={p => move((p.x - mid) / foot.v - x, true)} onStep={dx => move(h + dx * .05)} />}
        </>;
      }}
    </Scene>
    <div className="ls-below">
      <div className="ls-row">
        {locked ? <button type="button" onClick={game.leave}>Look around</button> : game.at === 2 ? <>
          <button type="button" disabled={sent || h <= min} onClick={() => move(h - .5)}>−½</button>
          <button type="button" disabled={sent || h >= max} onClick={() => move(h + .5)}>+½</button>
          <button type="button" className="is-main" disabled={sent} onClick={() => send(true)}>Launch arm</button>
        </> : <>
          <button type="button" className="is-main" onClick={() => act({ plan: 1 - plan })}>{plan ? "Straighten arm" : "Fit the bend"}</button>
          {movable && <><button type="button" aria-label="Tram left" disabled={h <= min} onClick={() => move(h - .1)}>←</button>
          <button type="button" aria-label="Tram right" disabled={h >= max} onClick={() => move(h + .1)}>→</button></>}
        </>}
      </div>
      <Says><p>{aiming ? <>Step {signed(h)}. The curved arm leaves out h³. A positive gap puts the tram above the tip.</> :
        <><strong>{result}</strong> {quadratic ? "The bend is constant, so the curved arm follows the whole bowl." : <>
          Bend {signed(curvature)}, remainder {signed(residual)}. {Math.abs(residual) > Math.abs(actual - linear) + 1e-9 ? "The straight arm is closer here." : !curvature ? "Both arms end together." : ""}</>}
          {old && <> Marked gap {signed(old.actual - (plan ? old.second : old.linear))}.</>}</>}</p></Says>
    </div>
    {free && <More>
      <Range label="Flag" value={x} min={-2} max={2} step={.05} onChange={v => place(v)} format={say} />
      <Range label="Move the tram" value={h} min={min} max={max} step={.05} onChange={v => move(v)} format={signed} />
      <Choices label="Track" options={["Hills (x³ − 3x)", "Bowl (x²)"]} value={quadratic} onChange={q => act({ quadratic: q, hasPin: 0 })} />
      <button type="button" onClick={() => act(hasPin ? { hasPin: 0 } : { hasPin: 1, pin: h })}>{hasPin ? "Remove the mark" : "Mark this miss"}</button>
      <button type="button" disabled={!h} onClick={() => act({ x: x + h, h: 0, hasPin: 0 })}>Plant the flag here</button>
    </More>}
  </Lesson>;
}
