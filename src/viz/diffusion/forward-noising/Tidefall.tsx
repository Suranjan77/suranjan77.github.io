"use client";

import { useMemo, useState } from "react";
import { Choices, Handle, Lesson, More, pointIn, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import type { spec } from "./Explorer";
import styles from "./portrait.module.css";
import { alphaAt, fixtureIndex, forwardChain, noiseField, pixelTerms, portrait, side } from "./pixels";
import { bed, catchPlan, caught, planStart } from "./tide";

type State = Record<keyof typeof spec, number>;
const fmt = (n: number) => (Number(n.toFixed(Math.abs(n)>=100?0:2)) || 0).toString().replace("-", "−");
const tips = [
  { title: "The sand portrait", prompt: "Look at the right pupil inside the ring. Move Time forward.", observe: "At the start the picture moves the bead a whole unit right. Noise has no pull yet." },
  { title: "Follow the bead", prompt: "Move Time back and forth. Follow the two strokes under the sand.", observe: "The second stroke starts where the first ends. The same noise gets a longer stroke as time passes." },
  { title: "Back to zero", prompt: "At half time, compare the two strokes for the right pupil.", observe: "The second stroke undoes the first. The bead sits at zero even though both strokes are long." },
  { title: "A slower start", prompt: "At a quarter of the way, switch back to Even under More to change.", observe: "The curved plan kept more ink at this time. Only the multipliers changed." },
  { title: "New sand", prompt: "Press Try different noise under More to change.", observe: "Time stays still. A fresh draw can change both the length and the direction of the noise stroke." },
];

export default function Tidefall({ state, set, reset }: { state: State; set: (patch: Partial<State>) => void; reset: () => void }) {
  const narrow = useNarrow(), { t, r, c, seed, fixture, schedule, chainMode, clean, pin, pinSeed, pinFixture, pinSchedule, pinMode, pinT } = state;
  const i = r * side + c;
  const { from, draw, alpha, input } = useMemo(() => bed(t, seed, fixture, schedule, chainMode), [t, seed, fixture, schedule, chainMode]);
  const terms = pixelTerms(from[i], draw[i], alpha);
  const kept = pinMode ? forwardChain(pin, pinSeed, pinT, pinSchedule) : pixelTerms(portrait[pin], noiseField(pinSeed, !!pinFixture)[pin], alphaAt(pinT, pinSchedule));
  const [aim, aimAt] = useState(0), [sent, send] = useState(false);
  const game = useGame("forward-noising", replay => {
    const { target, time, seed } = catchPlan(replay);
    function start(t: number) {
      send(false); aimAt(0);
      set({ t, r: 8, c: 10, seed, schedule: 0, chainMode: 0, fixture: 1, clean: 0 });
    }
    return [
      { name: "Catch", start: () => start(0), won: caught(terms.value, target),
        goal: <>Move Time until the pupil’s bead fits between the gold rims at {fmt(target)}.</>,
        why: <>The picture pushed {fmt(terms.signal)} to the right and noise pulled {fmt(-terms.noise)} back, leaving {fmt(terms.value)}.</> },
      { name: "Cancel", start: () => start(planStart(replay)), won: terms.value === 0,
        goal: "Bring the bead exactly to zero without removing either stroke. The pupil has ink +1 and noise −1.",
        why: <>Both multipliers are √½. The two strokes of {fmt(terms.signal)} go opposite ways.</> },
      { name: "One shake", start: () => start(0), won: sent && caught(terms.value, aim),
        lost: sent && <>The bead reached {fmt(terms.value)}. Your cup was at {fmt(aim)}. Subtract the noise length {fmt(terms.b)} from {fmt(terms.a)}.</>,
        goal: <>Place the cup for one shake to time {fmt(time)}. Ink pushes right by √{fmt(1-time)}, noise left by √{fmt(time)}.</>,
        why: <>{fmt(terms.a)} right and {fmt(terms.b)} left put the bead at {fmt(terms.value)}, inside your cup at {fmt(aim)}.</> },
    ];
  });
  const playing = game.at !== null, last = game.at === 2, plan = catchPlan(game.replay);
  const cup = last ? aim : game.at === 0 ? plan.target : 0;
  const move = (x: number) => aimAt(Math.max(-1, Math.min(1, Math.round(x * 20) / 20)));
  const current = forwardChain(i, seed, t, schedule);
  const strength = alphaAt(chainMode ? current.time : t, schedule);
  const fixed = fixture && !chainMode && i === fixtureIndex;
  const row = chainMode ? "Previous" : "Picture";
  const caption = clean ? "Clean sand" : chainMode ? "Step " + current.step + " of 20" : fixed ? "Pupil with noise −1" : "Noise draw " + seed;
  return <Lesson className={styles.shrine} game={game} tips={tips} reset={reset} ask="Move Time to shake the sand portrait. Tap a patch to see how the picture and noise move its bead."
    working={<>
      <p>Each of the 256 patches is a pixel. Its grains show the value as a colour from pale sand (−1) to dark ink (+1). Only the colour stops at those limits. The bead keeps the full value. The ruler fits the draw and the saved pixel. In a round, the whole bead has to clear the rim.</p>
      <p>{chainMode ? "Each of 20 steps takes the previous pixel and adds fresh noise. Here A is the ratio of consecutive cumulative strengths." : "Time changes the strength A while keeping each noise draw fixed. The even plan uses A = 1 − time. The curved plan uses cos²(π × time / 2)."} Here A = {fmt(alpha)}. The two multipliers √A and √(1 − A) have squares that add to 1.</p>
      <p>Row {r+1}, column {c+1} gives {fmt(terms.a)} × {fmt(from[i])} + {fmt(terms.b)} × ({fmt(draw[i])}) ≈ {fmt(terms.value)}. {fixed ? "We set this pupil’s noise to −1 to show exact cancellation." : "Noise comes from list " + seed + "."} A model learns to estimate noise from pictures like these.</p>
      <p>For unit variance the cumulative signal to noise ratio is Aₜ / (1 − Aₜ). Here it is {strength === 1 ? "infinite because there is no noise" : fmt(strength/(1-strength))}.</p>
    </>}>
    <Scene lesson="forward-noising" size={narrow ? [360, 482] : [1000, 510]} onRest={game.rest}
      input={[+narrow,t,alpha,i,clean,kept.value,...input,cup,game.at===null?0:game.at+1,+game.won]}
      label={`${caption}. Row ${r+1}, column ${c+1}. ${row} ${fmt(terms.signal)} and noise ${fmt(terms.noise)} put the bead at ${fmt(terms.value)}.`}>
      {([zero, signal, bead, tile, bowl, noise, corner, front, scale]) => {
        const pick = (x: number,y: number) => set({ c: Math.floor((x-corner.x)/corner.v), r: Math.floor((y-corner.y)/(corner.v*front.v)) });
        const right = signal.x+bead.x < zero.x*2;
        const ticks = Math.floor((zero.x-(narrow?24:60))/zero.v);
        return <g textAnchor="middle">
          {!playing && <>
            <rect x={corner.x} y={corner.y} width={16*corner.v} height={front.y-corner.y} fill="transparent" className="ls-pick" onPointerDown={e => { const p = pointIn(e.currentTarget.ownerSVGElement!,e); if (p) pick(p.x,p.y); }} />
            <Handle x={tile.x} y={tile.y} hit={26} label="Chosen pixel" text={`Row ${r+1}, column ${c+1}`} now={i} min={0} max={255} onStep={(dx,dy) => set({c:c+dx,r:r-dy})} onDrag={to => pick(to.x,to.y)} />
          </>}
          <text x={zero.x} y={zero.y-19} className="ls-halo is-strong">{caption}</text>
          {[signal,noise].map((p,j) => {
            const after = j ? right : signal.v < 0;
            return <text key={j} x={zero.x+(after?1:-1)*(narrow?151:415)} textAnchor={after?"end":"start"} y={p.y+10} className="ls-halo is-strong" style={{fill:j ? "#9a321f" : "#1f5d49"}}>{j ? "Noise" : row} {fmt(p.v)}</text>;
          })}
          {Array.from({length:2*ticks+1},(_,i)=>i-ticks).filter(v => !game.won || Math.abs(zero.x+v*zero.v-bead.x)>33).map(v => <text key={v} x={zero.x+v*zero.v} y={scale.y+19} className="ls-halo">{fmt(v)}</text>)}
          <text x={playing ? bowl.x+(cup>0?-1:1)*(narrow?82:108) : zero.x} y={scale.y+59} className="is-strong ls-halo">{playing ? "Cup " + fmt(cup) : "Bead " + fmt(bead.v)}</text>
          {last && !sent && <Handle x={bowl.x} y={bowl.y} axis="x" hit={26} label="Move the cup" text={fmt(aim)} now={aim} min={-1} max={1} onDrag={to => move((to.x-zero.x)/zero.v)} onStep={dx => move(aim+dx*.05)} />}
        </g>;
      }}
    </Scene>
    <div className="ls-below">
      {game.won || game.lost ? <button type="button" onClick={game.leave}>Look around</button> : last ? <div className="ls-row">{!sent && <Range label="Cup" min={-1} max={1} step={.05} value={aim} onChange={move} format={fmt} />}<button type="button" disabled={sent} className="is-main" onClick={() => { send(true); set({t:plan.time}); }}>Shake once</button></div>
        : <div style={{minWidth:narrow ? 0 : 285}}><Range label="Time" min={0} max={1} step={.01} value={t} onChange={t => set({t})} format={fmt} /></div>}
      <Says><p>{row} {fmt(from[i])} × {fmt(terms.a)}, plus noise {fmt(draw[i])} × {fmt(terms.b)}, gives <strong>{fmt(terms.value)}</strong>. {terms.value === 0 ? "The strokes cancel." : Math.abs(terms.value)>1 ? "Only the colour stops at ±1." : clean ? "The sand shows the original." : chainMode ? "Each step draws new noise." : "Time keeps the same noise."}</p></Says>
    </div>
    {!playing && <More>
      <div className={styles.coordinates}><Range label="Pixel row" min={1} max={side} step={1} value={r+1} onChange={n=>set({r:n-1})}/>
      <Range label="Pixel column" min={1} max={side} step={1} value={c+1} onChange={n=>set({c:n-1})}/></div>
      <button type="button" onClick={() => set({seed:(seed+1)%1000,fixture:0})}>Try different noise</button>
      <button type="button" aria-pressed={!!clean} onClick={() => set({clean:1-clean})}>Show the clean picture</button>
      <Choices label="How the picture fades" options={["Even","Curved"]} value={schedule} onChange={schedule => set({schedule})} />
      <Choices label="Noise" options={["One fixed draw","20 fresh steps"]} value={chainMode} onChange={chainMode => set({chainMode})} />
      <button type="button" onClick={() => set({pin:i,pinSeed:seed,pinT:t,pinMode:chainMode,pinSchedule:schedule,pinFixture:fixture})}>Keep this pixel to compare</button>
      <p>Faint ring at {fmt(kept.value)} from row {Math.floor(pin/side)+1}, column {pin%side+1}, time {fmt(pinT)}, list {pinSeed}. {fmt(kept.signal)} + ({fmt(kept.noise)}) ≈ {fmt(kept.value)}.</p>
    </More>}
  </Lesson>;
}
