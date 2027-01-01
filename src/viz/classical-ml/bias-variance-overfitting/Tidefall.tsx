"use client";

import { Handle, Lesson, More, Press, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import type { settings } from "./Explorer";
import { predictionError } from "./model";
import { challenge, clock, safe, warmth } from "./tide";

type State = Record<keyof typeof settings, number>;
const tips = [
  { title: "Read the water", prompt: "Slide the gold clock, then open the valve.", observe: "Each pin holds one forecast. Water settles at their average. The green dashes mark the true temperature." },
  { title: "Let the curves bend", prompt: "Change the bends from 9 to 3 and back.", observe: "At 9 the curves fit their own readings better. The pins scatter as each follows different bumps." },
  { title: "Two forecasts", prompt: "Open the valve between 1° and 3°.", observe: "The water meets the dashes at 2°. Each pin is still a degree away." },
  { title: "Almost midnight", prompt: "Look for arrows at the ends of the tubes.", observe: "The bends send some predictions beyond the windows. Their full values still count." },
  { title: "Close together, far off", prompt: "Open the valve. Compare the gold line with the green dashes.", observe: "The pins cluster round the same wrong answer. Straight lines miss the warm part of the day." },
];
const num = (n: number) => n.toFixed(2).replace("-", "−");
const temp = (n: number) => num(n) + "°";

export default function Tidefall({ state, set, reset, said, real, old, train, fresh }: {
  state: State; set: (patch: Partial<State>) => void; reset: () => void;
  said: number[]; real: number; old: number[]; train: number; fresh: number;
}) {
  const narrow = useNarrow(), { degree, x, sample } = state, pair = !!state.caseId, open = !state.curves;
  const convert = pair ? (y: number) => y : warmth;
  const a = said.map(convert), target = convert(real), selected = pair ? 0 : sample;
  const { mean, variance, biasSquared, noiseVariance, expectedError } = predictionError(a, target, pair ? 0 : 1.75 ** 2);
  const bias = mean - target, comparison = !pair && state.reference !== degree;
  const game = useGame("bias-variance-overfitting", replay => ["Mix", "Steady", "Watch"].map((name, i) => {
    const start = challenge(i, replay), time = clock(start.x);
    const won = !pair && x === start.x && state.seed === 0 && safe(i, a, target, open);
    return { name, start: () => set({ ...start, x: i === 2 ? .15 : start.x, caseId: 0, seed: 0, reference: start.degree, sample: 0, curves: i === 1 ? 0 : 1 }),
      goal: [<>Light the roof flower. Turn the red valve to share the water at {time}.</>,
        <>The pins agree but miss the truth. Change the bends to bring the water within 1° of the dashes with variance at most 1°².</>,
        <>Practise at 13:48. Pick the bends, then release at {time}. Keep the miss within 1° and variance at most 1°² to light the flower.</>][i],
      won, lost: i === 2 && open && !won && <>With {degree} bends the miss was {temp(Math.abs(bias))} and variance {num(variance)}°². {variance > 1 ? "Try fewer bends to calm the scatter." : "Allow more bends to follow the day."}</>,
      why: i === 0 ? <>Equal tubes share the water evenly. It settles at the average of all twelve forecasts, {temp(mean)}.</> :
        <>{degree} bends kept the average within {temp(Math.abs(bias))} of the truth. The pins stayed close too, with variance {num(variance)}°².</> };
  }));
  const fixed = game.at !== null, sealed = fixed && (game.won || game.lost || (game.at === 2 && open));
  const valve = () => set({ curves: +open, x: game.at === 2 ? challenge(2, game.replay).x : x });
  const outside = !pair && a.some(v => Math.abs(v - 15) > 153 / 19);
  const read = `Mean ${temp(mean)}, truth ${temp(target)}, variance ${num(variance)}°².`;
  return <Lesson game={game} reset={reset} tips={tips}
    ask={pair ? "Open the valve. Can the water reach the true mark even if both pins miss?" : "Twelve friends forecast the temperature from different readings. Open the red valve to pool their forecasts, then change the bends."}
    working={<>
      <p>Equal tubes hold equal volumes per degree. Sharing the water leaves its total unchanged, so all tubes reach the mean. Each pin stays at its original forecast. {pair ? "Here the scale is enlarged for two forecasts." : "The windows show about 7° to 23°. Arrows mean the level continues beyond the window."}</p>
      <p>Bias is the gold mean minus the dashed truth, {temp(mean)} − {temp(target)} = {temp(bias)}. Its square is {num(biasSquared)}°².</p>
      <p>The gold corner completes a square when the highlighted gap fits in the window. For pin {selected + 1}, ({num(a[selected])} − {num(mean)})² ≈ {num((a[selected]-mean)**2)}°². Average all {a.length} squared gaps to get variance. Every pin counts, including those outside the window.</p>
      <p>Expected squared error against a fresh reading ≈ bias² + variance + noise = {num(biasSquared)} + {num(variance)} + {num(noiseVariance)} ≈ {num(expectedError)}°².</p>
      {!pair && <p>Each friend fits a polynomial of degree {degree} to 15 readings by least squares. The true temperature is 15 + 5 sin(2.8x + 0.5) degrees, with x from −1 to 1 over the day. Reading noise has standard deviation 1.75°. Across the day the mean squared error is {num(train*25)}°² on training readings and {num(fresh*25)}°² on fresh ones. Extra bends can lower training error while raising fresh error. That is overfitting.</p>}
      <p>{a.map((v,i) => `Pin ${i+1} at ${temp(v)}`).join(", ")}.</p>
    </>}>
    <Scene lesson="bias-variance-overfitting" onRest={game.rest} size={narrow ? [360,500] : [1000,500]}
      input={[+narrow,x,target,+open,+game.won,selected,+comparison,a.length,...a,...old.map(convert)]}
      label={`${a.length} water tubes, valve ${open ? "open" : "closed"}. ${read}`}>
      {([avg, truth, time, , ...water]) => {
        const tap = water[a.length], width = narrow ? 360 : 1000;
        return <g textAnchor="middle" className="is-strong" style={{fontSize: narrow ? 14 : 19}}>
          <text x={narrow ? 70 : 82} y={truth.y - 11} className="ls-halo" style={{fill:"#1f5d49"}}>True {temp(truth.v)}</text>
          <text x={width-(narrow ? 73 : 85)} y={avg.y + 23} className="ls-halo" style={{fill:"#7a4a00"}}>Mean {temp(avg.v)}{!pair && (avg.v > 23.06 ? " ↑" : avg.v < 7.06 ? " ↓" : "")}</text>
          {!sealed && game.at !== 1 && <Press x={tap.x} y={tap.y} label="Turn red valve" pressed={open} onPress={valve}><circle r="26" fill="transparent" /></Press>}
          {!pair && <>
            <text x={width/2} y="492" className="is-light">{clock(x)}{comparison && ` · white rings at ${state.reference} bends`}</text>
            {!fixed && <Handle x={time.x} y={time.y} axis="x" label="Time of the cut" now={x} min={-1} max={1} text={clock(x)}
              onStep={dx => set({ x: x + dx*.01 })} onDrag={to => set({ x: (to.x-width/2)/(avg.x-width/2) })}>
              <text y="5">↔</text>
            </Handle>}
          </>}
        </g>;
      }}
    </Scene>
    <div className="ls-below">
      <div className="ls-row">
        {!sealed && game.at !== 1 && <button type="button" className="is-main" onClick={valve}>{game.at === 2 ? "Release" : open ? "Refill tubes" : "Open valve"}</button>}
        {!pair && !sealed && game.at !== 0 && <Range label="Bends" min={0} max={12} step={1} value={degree} onChange={degree => set({degree})} />}
      </div>
      <Says><p>{outside ? "Arrows mark forecasts beyond the glass. " : ""}Gold to dashes gives bias <strong>{temp(bias)}</strong>. The pins’ squared gaps from gold average <strong>{num(variance)}°²</strong> (variance). {pair && "The two misses cancel."}</p></Says>
    </div>
    {!fixed && <More>{pair ? <button type="button" onClick={() => set({caseId:0})}>Back to the twelve friends</button> : <>
      <Range label="Time" value={x} min={-1} max={1} step={.01} onChange={x => set({x})} format={clock} />
      <label>Highlight friend <select value={sample} onChange={e => set({sample:Number(e.target.value)})}>{a.map((v,i) => <option key={i} value={i}>{i+1} · {temp(v)}</option>)}</select></label>
      <button type="button" onClick={() => set({reference:degree})}>Compare with these bends</button>
      <button type="button" onClick={() => set({seed:(state.seed+1)%100})}>Take new readings</button>
      <button type="button" onClick={() => set({caseId:1,sample:0,curves:1})}>Try just two answers</button>
    </>}</More>}
  </Lesson>;
}
