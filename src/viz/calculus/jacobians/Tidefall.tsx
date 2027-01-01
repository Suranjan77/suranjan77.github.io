"use client";

import { useState } from "react";
import { Choices, Handle, Lesson, More, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import { order, print, type State } from "./tide";

const say = (v: number) => String(+v.toFixed(6)).replace("-", "−");
const widths = ["1", "½", "¼", "⅛", "1/16", "1/32"];
const tips = [
  { title: "A wide stamp", prompt: "Find the white stitch above the brass corner.", observe: "The frame follows the slope at the pin. The cloth bends beyond it by 64 threads, or 0.25." },
  { title: "Half as wide", prompt: "Compare the pointer with its old mark.", observe: "The view doubled in size. The ruler stayed put. The gap fell from 64 threads to 16." },
  { title: "A tiny patch", prompt: "Look along the brass edge.", observe: "Even under eightfold magnification the edge almost follows the seam. Only one thread separates the corners." },
  { title: "At the crease", prompt: "Move the pin up from the fold, then back.", observe: "On the crease the two halves print over each other. The frame closes flat because the vertical slope is zero." },
  { title: "Two directions", prompt: "Compare the arrows with the frame.", observe: "One follows a step right, the other a step up. Together they set the sides of the whole frame." },
];

export default function Tidefall({ state, set, reset }: { state: State; set: (p: Partial<State>) => void; reset: () => void }) {
  const narrow = useNarrow(), { x, y, fold, column, power } = state;
  const [held, hold] = useState(false), [cut, choose] = useState(0), [pressed, press] = useState(false);
  const { radius, error, threads, jacobian, area, actual, predicted, anchor } = print(state);
  const gap = say(threads) + (threads === 1 ? " thread" : " threads");
  const act = (p: Partial<State>, drag = false) => { hold(drag); set(p); };
  const game = useGame("jacobians", replay => [0, 1, 2].map(i => {
    const { start, target, fits } = order(i, replay);
    return {
      name: ["Trim", "Crease", "One cut"][i],
      start: () => { choose(0); press(false); act(start); },
      goal: [`Trim the stamp until the pointer reaches the green arrow at ${target} threads.`,
        "Slide the pin up or down until the brass frame closes flat. Can the cloth still take a print?",
        `Cut one stamp to leave a gap of ${target} ${target === 1 ? "thread" : "threads"}. Choose its width, then press once.`][i],
      won: fits(state) && (i !== 2 || pressed),
      lost: i === 2 && pressed && !fits(state) && `Width ${widths[power]} left ${gap}. Each halving divides the gap by four.`,
      why: i === 1 ? `At y = ${say(y)}, the vertical slope is zero. The frame has no area, yet the cloth rises by ${gap}.` :
        `Width ${widths[power]} leaves ${gap}. The bend adds the square of the half-width, so each halving quarters the gap.`,
    };
  }));
  const waiting = game.at === 2 && pressed && !game.won && !game.lost;
  const locked = game.won || game.lost || waiting, cutting = game.at === 2 && !pressed;
  const target = game.at === null ? 0 : order(game.at, game.replay).target;
  const pair = (v: readonly number[]) => v.map((n, i) => say(anchor[i] + n)).join(", ");
  const mid = narrow ? 135 : 441, tall = narrow ? 408 : 500;
  return <Lesson game={game} tips={tips} reset={reset}
    ask="The brass frame follows the slope at the pin. Halve the stamp. How fast does the white stitch close in on the brass corner?"
    working={<>
      <p>The loom sends (x, y) to {fold ? "(x, y²)" : "(x, y + x²)"}. At ({say(x)}, {say(y)}) its Jacobian has rows [1, 0] and [{say(jacobian[2])}, {say(jacobian[3])}]. Its columns carry one step right and one up into the two sides of the frame.</p>
      <p>The top right corner starts {say(radius)} right and up from the pin. Brass predicts ({pair(predicted)}). The stitch reaches ({pair(actual)}). The difference is {say(radius)}² = {say(error)} to six decimal places. A thread is 1/256 of a unit on the original sheet.</p>
      <p>The absolute determinant, {say(area)}, gives the local area factor. A density model can use this factor to account for stretching where the map has a smooth inverse. At a crease the two layers overlap.</p>
    </>}>
    <Scene lesson="jacobians" size={[narrow ? 360 : 1000, tall]} onRest={game.rest}
      input={[+narrow, x, y, power, fold, column, +game.won, +held, target / 256, +cutting, cutting ? cut : 0]}
      label={`A stamp of width ${widths[power]}. The white corner is ${gap} above the brass corner. Local area factor ${say(area)}.`}>
      {([c, brass, stitch, zero, pointer, , right, up], moving) => <>
        <g className="is-strong ls-halo" textAnchor="middle">
          <text x={mid} y={narrow ? 45 : 51}>{cutting ? `Cut width ${widths[cut]}` : `Width ${widths[power]} · view ×${2 ** power}`}</text>
          <text x={zero.x + 14} y={zero.y + (narrow ? 31 : 40)} style={{ fontSize: narrow ? 14 : 20 }}>{moving ? say(+((pointer.v * 256).toFixed(4))) : say(threads)}</text>
          <text x={zero.x + 14} y={zero.y + (narrow ? 51 : 64)} style={{ fontSize: narrow ? 13 : 17 }}>{threads === 1 ? "thread" : "threads"}</text>
          {[0, 16, 32, 48, 64].map(n => <text key={n} x={zero.x + (narrow ? 31 : 38)} y={zero.y - n * zero.v / 256 + 5} opacity={target > 0 && Math.abs(n - target) < 6 ? 0 : 1} style={{ fontSize: narrow ? 13 : 16 }}>{n}</text>)}
          {!narrow && !column && !cutting && <text x={stitch.x + 20} y={(brass.y + stitch.y) / 2 + 5} textAnchor="start" style={{ fontSize: 17 }}>{moving ? "" : gap}</text>}
          {!!column && <><text x={right.x + 7} y={right.y + 22}>right</text><text x={up.x - 30} y={up.y + (up.v < 0 ? 18 : -17)}>{up.v === 0 ? "up = 0" : "up"}</text></>}
        </g>
        {!locked && <Handle x={c.x} y={c.y} label="Stamp pin" text={`x ${say(x)}, y ${say(y)}`} hit={28}
          onDrag={to => act({ x: (to.x - mid) / (narrow ? 70 : 174), y: (tall * .546 - to.y) / 40 }, true)}
          onStep={(dx, dy) => act({ x: x + dx * .05, y: y + dy * .05 })} />}
      </>}
    </Scene>
    <div className="ls-below">
      <div className="ls-row">
        {waiting ? <button type="button" disabled>Pressing…</button> : locked ? <button type="button" onClick={game.leave}>Look around</button> : cutting ? <>
          <button type="button" onClick={() => choose(cut + 1)} disabled={cut >= 5}>Halve</button>
          <button type="button" onClick={() => choose(cut - 1)} disabled={!cut}>Double</button>
          <button type="button" className="is-main" onClick={() => { press(true); act({ power: cut }); }}>Press width {widths[cut]}</button>
        </> : game.at === 1 ? <>
          <button type="button" onClick={() => act({ y: y - .1 })}>Down</button>
          <button type="button" onClick={() => act({ y: y + .1 })}>Up</button>
        </> : <>
          <button type="button" className="is-main" disabled={power >= 5} onClick={() => act({ power: power + 1 })}>Halve the stamp</button>
          <button type="button" disabled={!power} onClick={() => act({ power: power - 1 })}>Double it</button>
        </>}
      </div>
      <Says><p>{cutting ? <>The brass square is your cut. The last stamp was a full unit wide and left 64 threads. Each halving quarters the gap.</> : fold ? <>At y = {say(y)}, the vertical slope is {say(2 * y)}. {y === 0 ? "The frame lies flat. Both halves of the print rise from the crease." : "Slide towards y = 0 to close the frame."} </> :
        <>The white stitch sits <strong>{gap}</strong> above its brass pin. {power ? "The view follows the stamp. The ruler keeps its scale." : "The red cloth bends away from the straight frame."} </>}
        {power > 0 && <>Twice this width leaves {say(4 * threads)} {threads === .25 ? "thread" : "threads"}.</>}</p></Says>
    </div>
    {!locked && <More>
      {game.at === null && <Choices label="Bend the cloth" options={["Curved upwards", "Folded over"]} value={fold} onChange={f => act({ fold: f, x: f ? 0 : .5, y: f ? .5 : 0 })} />}
      <Range label="Pin across" value={x} min={-.6} max={.6} step={.05} onChange={x => act({ x })} />
      <Range label="Pin up" value={y} min={-.6} max={.6} step={.05} onChange={y => act({ y })} />
      <button type="button" aria-pressed={!!column} onClick={() => act({ column: 1 - column })}>Show where right and up go</button>
    </More>}
  </Lesson>;
}
