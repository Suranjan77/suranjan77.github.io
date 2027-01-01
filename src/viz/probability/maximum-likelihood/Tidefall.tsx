"use client";

import { Choices, Handle, Lesson, More, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import { load, runs, type Fit } from "./tide";

const say = (n: number) => String(+n.toFixed(2)).replace("-", "−");
const tips = [
  { title: "Five minutes late", prompt: "Find the red bus. Pull the blue grip away from the peak.", observe: "There was barely any height over the late bus. It alone put over 13 units on the road." },
  { title: "A wider roof", prompt: "Compare the packed loads with the four little posts above them.", observe: "The first three loads grew, but the last one shrank by much more. The whole train is shorter." },
  { title: "The shortest train", prompt: "Follow the dotted seam of the best roof. Try moving the peak.", observe: "The best centre is the average delay. The width is the standard deviation, using all four buses." },
  { title: "The same minute", prompt: "All three buses arrived one minute late. Pull the blue grip in.", observe: "All three loads shrink together. The control stops at 0.4 minutes, but a narrower roof would still help." },
];

export default function Tidefall({ state, set, reset }: { state: Fit; set: (next: Partial<Fit>) => void; reset: () => void }) {
  const narrow = useNarrow(), { mu, width, data, showOptimum } = state;
  const { total, rows, delta, optimum } = load(state);
  const cost = say(-total);
  const game = useGame("maximum-likelihood", replay => runs(replay).map(({ start, limit, won }, i) => ({
    name: ["Clear", "Short haul", "Last bus"][i], start: () => set(start), won: won(state),
    goal: [
      <>Fit all four loads before the {limit} mark to open the pass. Pull the blue grip out towards the late bus.</>,
      <>The late bus is gone. Fit the three loads into {limit} units of road. Should the roof still be wide?</>,
      <>A fourth bus is due five minutes late. Set the roof now, then call it in. All four loads must fit in {limit} units.</>,
    ][i],
    why: <>The loads took {cost} of {limit} units. {i === 1 ? "With no distant arrival, a narrower roof helps the middle buses." : `The late bus now costs ${say(-rows.at(-1)!.current)} instead of 13.42. Its saving pays for the others.`}</>,
    lost: i === 2 && data === 1 && <>{cost} units on a {limit} unit road. The late bus took {say(-rows[3].current)}. {mu < 1 ? "Move the peak nearer the late bus." : width < 2 ? "Try a wider roof." : "Try centring the roof at the average delay of 1.25."}</>,
  })));
  const locked = game.won || game.lost || (game.at === 2 && data === 1);
  const limit = game.at === null ? 0 : runs(game.replay)[game.at].limit;
  const move = (next: Partial<Fit>) => { if (!locked) set(next); };
  const free = game.at === null;
  const change = (data: number) => set({ data, showOptimum: 0 });
  return <Lesson reset={reset} tips={tips} game={game}
    ask="Each bus leaves a load behind the snowplough. A lower roof gives that bus a longer load. Widen the roof to shorten the train."
    working={<>
      <p>The front seam gives the normal density at each delay in minutes. Multiply those heights for independent arrivals to get likelihood. Taking natural logs turns that product into a sum. Each load is the negative log of one height, in nats. A shorter train means a higher score.</p>
      <table><thead><tr><th>Minutes late</th><th>Density</th><th>Log density</th><th>Change from centre 0, width 1</th></tr></thead><tbody>
        {rows.map((r,i) => <tr key={i}><td>{say(r.x)}</td><td>{Math.exp(r.current).toPrecision(3)}</td><td>{say(r.current)}</td><td>{say(r.delta)}</td></tr>)}
        <tr><th>Score</th><td/><td>{say(total)}</td><td>{say(delta)}</td></tr></tbody></table>
      <p>The posts show where each load ended with centre 0 and width 1 for these same buses. The central view shows about {narrow ? 21 : 22} units. The numbers include everything beyond it.</p>
      <p>{optimum.sigma ? `The best centre is the mean, ${say(optimum.mu)}. The best width is the square root of the average squared distance from it, about ${say(optimum.sigma)} minutes.` : "Identical arrivals have no best positive width. Below the control range, density can exceed one and the log score can grow without bound."} With fixed width, fitting this model is the same as minimising squared error in regression.</p>
    </>}>
    <Scene lesson="maximum-likelihood" size={narrow ? [360, 488] : [1000, 488]} onRest={game.rest}
      input={[+narrow,mu,width,data,showOptimum,limit,+game.won,optimum.mu,optimum.sigma]}
      label={`Roof centred at ${say(mu)} minutes, width ${say(width)}. Loads ${rows.map(r => say(-r.current)).join(", ")}, total ${cost}. Log likelihood ${say(total)}.`}>
      {([peak, edge, base, ...marks]) => <g textAnchor="middle" className="ls-halo is-strong" style={{ fontSize: narrow ? 14 : 19 }}>
        {Array.from({length:8}, (_,i) => <text key={i} x={base.x+(i-2)*base.v} y={base.y+78}>{say(i-2)}</text>)}
        {rows.map((_,i) => <text key={i} x={marks[2*i].x} y={base.y+102+(data===2 ? 18*i : 0)} style={{ fontSize: narrow ? 13 : 17 }}>{say(-marks[2*i].v)}</text>)}
        {locked && <text x={narrow ? 180 : 500} y={38}>Centre {say(mu)} · Width {say(width)}</text>}
        <text x={narrow ? 180 : 500} y={482}>Road used {cost}{limit ? " / "+limit : ""} · Score {say(total)}</text>
        {!locked && <>
          <Handle x={peak.x} y={peak.y} label="Centre of the roof" axis="x" now={mu} text={say(mu)+" minutes"} min={-2} max={5}
            onDrag={p => move({ mu: (p.x-base.x)/base.v })} onStep={dx => move({ mu: mu+dx*.05 })}>
            <text y={5} className="is-light" style={{ stroke: "none" }}>↔</text>
            <text x={Math.sign(1.5-mu || 1)*(narrow ? 24 : 29)} y={5} textAnchor={mu>1.5 ? "end" : "start"}>Centre {say(peak.v)}</text>
          </Handle>
          <Handle x={edge.x} y={edge.y} label="Width of the roof" axis="x" now={width} text={say(width)+" minutes"} min={.4} max={3.5}
            onDrag={p => move({ width: Math.abs((p.x-base.x)/base.v-mu) })} onStep={dx => move({ width: width+dx*.05 })}>
            <text y={5} className="is-light" style={{ stroke: "none" }}>↔</text>
            <text x={edge.x > (narrow ? 180 : 500) ? -22 : 22} y={5} textAnchor={edge.x > (narrow ? 180 : 500) ? "end" : "start"}>Width {say(edge.v)}</text>
          </Handle>
        </>}
      </g>}
    </Scene>
    <div className="ls-below"><div className="ls-row">
      {locked ? <button type="button" onClick={game.leave}>Look around</button> : <>
        <button type="button" className="is-main" disabled={width===3.5} onClick={() => move({ width: width+.25 })}>Widen</button>
        <button type="button" disabled={width===.4} onClick={() => move({ width: width-.25 })}>Narrow</button>
        {game.at===2 && <button type="button" onClick={() => change(1)}>Call the bus</button>}
        {free && data!==2 && <button type="button" onClick={() => change(1-data)}>{data ? "Remove late bus" : "Add late bus"}</button>}
      </>}
    </div><Says><p>{data===2 ? "All three buses came at +1 minute. Centre there and narrow the roof. There is no best positive width." :
      <>Minutes late above, each load below. {Math.abs(delta)<1e-9 ? "The posts mark the starting loads." : `The train is ${say(Math.abs(delta))} units ${delta>0 ? "shorter" : "longer"} than at centre 0 and width 1.`} {-total>(narrow ? 21 : 22) && "It extends beyond the central view."}</>}</p></Says></div>
    <More>
      {!locked && <>
        <Range label="Centre in minutes" value={mu} min={-2} max={5} step={.05} onChange={mu => move({mu})}/>
        <Range label="Width in minutes" value={width} min={.4} max={3.5} step={.01} onChange={width => move({width})}/>
      </>}
      {free && <Choices label="Buses" options={["Three buses", "One came 5 min late", "All at 1 min late"]} value={data} onChange={next => set({data:next,mu:next===2 ? 1 : 0,width:1,showOptimum:0})}/>}
      {optimum.sigma>0 && game.at!==2 && <button type="button" aria-pressed={!!showOptimum} onClick={() => set({showOptimum:1-showOptimum})}>Show the best roof</button>}
    </More>
  </Lesson>;
}
