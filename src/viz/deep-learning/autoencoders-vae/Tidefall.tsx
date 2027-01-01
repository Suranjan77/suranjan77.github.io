"use client";

import { useState } from "react";
import { Handle, Lesson, More, Range, Says, pointIn, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import { gaussianPair, glyphNames } from "./posterior";
import { task, weave, type State } from "./tide";

const tips = [
  { title: "Stretch the threads", prompt: "Find the red pin one width right and one height down.", observe: "The gold thread runs 0.5 across. The red thread drops 2. The pin chooses which design to weave." },
  { title: "Weave the centre", prompt: "Compare the original and the new silk.", observe: "The pin sits at the centre. Its cloth is softer than the original, even with no displacement." },
  { title: "Widen the cloud", prompt: "Look at the longer gold thread.", observe: "The width doubled to 1, so the pin moved twice as far across. The drop is still 2." },
  { title: "A pin at zero", prompt: "Open More to change. Stretch either thread.", observe: "The grain cloud stretches. Zero widths from the centre still means the centre." },
  { title: "A different design", prompt: "Compare the ring with the silk at the pin.", observe: "The new design moves the cloud’s centre in the model. The same offsets now weave a different pattern." },
];
const n = (x: number) => String(+x.toFixed(3)).replace("-", "−");
const pair = (v: readonly number[]) => "(" + v.map(n).join(", ") + ")";

export default function Tidefall({ state, set, reset }: { state: State; set: (next: Partial<State>) => void; reset: () => void }) {
  const small = useNarrow(), [released, release] = useState(false);
  const { glyph, sx, sy, seed, kept, sample, ex, ey } = state;
  const game = useGame("autoencoders-vae", replay => [0,1,2].map(i => {
    const { start, target, win } = task(i,replay);
    const offset = [sx*ex,sy*ey];
    return {
      name: ["Thread", "Stretch", "Cast"][i],
      start: () => { release(false); set(start); },
      goal: [`Guide the red pin through the gold eye, ${target[0] ? target[0]>0 ? "one unit right" : "one unit left" : "one unit up"} from the centre.`,
        `Stretch the cloud to thread the gold eye ${target[0]} across and half a unit up. The pin stays one width and one height out.`,
        `One cast. The pin travels one width right and two heights down. Land it ${target[0]} right and ${-target[1]} down.`][i],
      won: win(state, released),
      lost: i === 2 && released && !win(state,true) && `You landed ${n(offset[0])} right and ${n(-offset[1])} down. The drop is twice the height, so use ${-target[1]/2} for a drop of ${-target[1]}.`,
      why: `${n(ex)} × ${n(sx)} across and ${n(ey)} × ${n(sy)} up moved the pin by ${pair(offset)}. That picks the new pattern.`,
    };
  }));
  const free = game.at === null, held = game.at === 2 && !released;
  const locked = game.won || game.lost || game.at === 2 && released;
  const { mu, draw, mse, input } = weave(held ? { ...state, sample: 0 } : state);
  const target = free ? [0,0] as const : task(game.at!,game.replay).target;
  const dx = sample ? ex : 0, dy = sample ? ey : 0;
  const move = (x: number,y: number) => set({ ex:x, ey:y, sample:1 });
  const scales = <>
    <Range label="Width" value={sx} min={.25} max={2} step={.05} onChange={sx => set({ sx })} />
    <Range label="Height" value={sy} min={.25} max={2} step={.05} onChange={sy => set({ sy })} />
  </>;
  const arrows = <div className="nb-row">{["Left","Right","Up","Down"].map((label,i) => <button key={i} onClick={() => move(dx+[-.5,.5,0,0][i],dy+[0,0,.5,-.5][i])}>{label}</button>)}</div>;
  return <Lesson tips={tips} reset={reset} game={game}
    ask="The loom stores a drawing as a cloud of codes. Drag the red pin through the grains to weave a new version."
    working={<>
      <p>This hand-built variational autoencoder (VAE) represents each drawing by two coordinates and two spreads. Each grain is a possible draw from a Gaussian cloud. White dots mark one standard deviation. The cloud has no hard edge.</p>
      <p>The loom stays centred on μ = {pair(mu)}. Multiply the noise ε = {pair(held ? [0,0] : [dx,dy])} by the spreads σ = {pair([sx,sy])} one axis at a time. Add the displacement {pair(draw.offset)} to μ to get the decoder input z = {pair(draw.z)}. Each side of the gold frame spans two standard deviations. The view zooms out for distant pins.</p>
      <p>The decoder blends strokes and rings. Each thread carries one pixel’s ink density. The mean squared pixel error is {mse.toFixed(4)} for this draw. Training averages reconstruction cost over many draws.</p>
      <p>The KL divergence to a standard normal is ½Σ(μ² + σ² − 1 − log σ²) = {n(draw.kl)}. Moving the sample alone leaves it unchanged. Even a KL of zero gives no guarantee that the cloth matches the original.</p>
    </>}>
    <Scene lesson="autoencoders-vae" size={small ? [360,518] : [1000,480]} input={input(small,target,game.won)} onRest={game.rest}
      label={`${glyphNames[glyph]}. Pin at ${pair(draw.z)}, offset ${pair(draw.offset)}, pixel error ${n(mse)}.`}>
      {marks => {
        const [pin,centre,corner] = marks.slice(-4);
        const go = (p: {x:number;y:number}) => move((p.x-centre.x)/(sx*pin.v),(centre.y-p.y)/(sy*pin.v));
        return <>
          {marks.slice(0,-4).map(p => <text key={p.v} className="ls-halo is-strong" x={p.x} y={p.y} textAnchor="middle">{["Original","Centre","At pin","Kept"][p.v]}</text>)}
          <text x={centre.x} y={small ? 24 : 30} textAnchor="middle" className="is-strong ls-halo">Centre {pair(mu)} · KL {n(draw.kl)}</text>
          {(free || game.at===0) && !locked && <>
            <rect x={centre.x-centre.v} y={centre.y-corner.v} width={centre.v*2} height={corner.v*2} fill="transparent" style={{cursor:"crosshair"}}
              onClick={e => { const p = pointIn(e.currentTarget.ownerSVGElement!,e); if (p) go(p); }} />
            <Handle x={pin.x} y={pin.y} label="Sample pin" text={`Noise ${pair([dx,dy])}, code ${pair(draw.z)}`} now={dx} min={-4} max={4}
              onDrag={go} onStep={(x,y) => move(dx+x*.1,dy+y*.1)} />
          </>}
        </>;
      }}
    </Scene>
    <div className="ls-below">
      <div className="nb-row">
        {(game.won || game.lost) && <button onClick={game.leave}>Look around</button>}
        {free ? <>
          <button onClick={() => { const next = (seed+1)%1000, [ex,ey] = gaussianPair(next); set({ ex,ey,seed:next,sample:1 }); }}>Draw by chance</button>
          <button onClick={() => move(0,0)}>Centre pin</button>
        </> : !locked && (game.at === 0 ? arrows : <>{scales}{held && <button onClick={() => release(true)}>Cast pin</button>}</>)}
      </div>
      <Says>{held ? "The pin waits at the centre. The white dots show one width and one height." :
        <>Offset {pair(draw.offset)}. The pin weaves at <strong>{pair(draw.z)}</strong>. {Math.hypot(dx,dy)>2.5 ? "Few grains reach this far." : "Moving the pin leaves the cloud’s KL unchanged."}</>}</Says>
    </div>
    {free && <More>
      {arrows}
      <label>Drawing <select value={glyph} onChange={e => set({glyph:Number(e.target.value),priorMean:0})}>{glyphNames.map((g,i) => <option key={g} value={i}>{g}</option>)}</select></label>
      {scales}
      <Range label="Noise across" value={dx} min={-4} max={4} step={.001} onChange={x => move(x,dy)} />
      <Range label="Noise up" value={dy} min={-4} max={4} step={.001} onChange={y => move(dx,y)} />
      <button aria-pressed={!sample} onClick={() => set({sample:1-sample})}>Decode centre</button>
      <button onClick={() => set(kept ? {kept:0} : {kept:1,pinX:dx,pinY:dy})}>{kept ? "Remove kept noise" : "Keep this noise to compare"}</button>
      <button onClick={() => set({priorMean:1,sx:1,sy:1})}>Use standard normal cloud</button>
    </More>}
  </Lesson>;
}
