"use client";

import { useState } from "react";
import { Choices, Handle, Lesson, More, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import type { spec } from "./Explorer";
import { twoPointPosterior } from "./posterior";
import { balanced, trial } from "./tide";

type State = Record<keyof typeof spec, number>;
const fmt = (v: number) => String(Number(v.toFixed(Math.abs(v)>=100?1:2)) || 0).replace("-", "−");
const share = (p: number) => p < .01 ? "<1%" : p > .99 ? ">99%" : Math.round(p*100)+"%";
const tips = [
  {title:"A heavier right tower",prompt:"Move the gold ball a little right. Watch the sand in the two towers.",observe:"The right tower gains sand. The support has to follow it to keep the beam level."},
  {title:"Between the towers",prompt:"Look above the support when the ball is at zero.",observe:"The two equal loads balance over empty space. Only −1 and +1 could have been the clean point."},
  {title:"The dip becomes a crest",prompt:"Keep the ball at zero and turn the noise down from 2 to 0.6.",observe:"The hilltop splits in two. At the centre the slope stays zero, so the support stays put."},
  {title:"Beyond the towers",prompt:"Compare the ball far to the right with the support.",observe:"Even here the left tower has a tiny chance. The support cannot move past the right tower."},
  {title:"Look at the slope",prompt:"Switch the ridge from log density to density under More to change.",observe:"The ridge changes shape. Both towers keep their loads and the support stays put."},
];

export default function Tidefall({state,set,reset}: {state: State; set: (patch: Partial<State>) => void; reset: () => void}) {
  const narrow = useNarrow(), { y, sigma, log } = state, p = twoPointPosterior(y,sigma);
  const [aim, put] = useState(0), [sent, drop] = useState(false);
  const game = useGame("score-and-denoising", replay => {
    const plan = trial(replay);
    const start = (y: number, sigma: number) => { put(0); drop(false); set({y,sigma,log:0}); };
    return [
      { name:"Dock", start:() => start(0,.6), won:balanced(p.mean,plan.goal),
        goal:<>Drag the ball until the white line on the support fits the gold notch at {fmt(plan.goal)}.</>,
        why:<>The right load minus the left gives {fmt(p.mean)}. This is where the two turning forces cancel.</> },
      { name:"Bridge", start:() => start(.4,.6), won:y===0 && sigma>=plan.wind,
        goal:<>Balance over the empty middle and raise the ridge there into a hilltop with noise of at least {fmt(plan.wind)}.</>,
        why:<>At noise {fmt(sigma)}, zero is a hilltop. Both towers still carry half the load. Zero is a good average but cannot be a clean point.</> },
      { name:"Let go", start:() => start(plan.y,plan.sigma), won:sent && balanced(aim,p.mean),
        lost:sent && <>The {aim<p.mean ? "right" : "left"} end fell. Your support was at {fmt(aim)}. The loads balance at {fmt(p.right)} − {fmt(p.left)} ≈ {fmt(p.mean)}.</>,
        goal:"Move the notch to catch the balance point, then release the beam. Subtract the left load from the right.",
        why:<>You placed it at {fmt(aim)}. It settled at {fmt(p.mean)}, the average of −1 and +1 weighted by their chances.</> },
    ];
  });
  const last = game.at===2, free = game.at===null, manual = last && !(sent && balanced(aim,p.mean));
  const move = (x: number) => put(Math.max(-1,Math.min(1,Math.round(x*100)/100)));
  const control = last ? aim : y, change = (x: number) => last ? move(x) : set({y:x});
  const range = last ? 1 : 3, goal = trial(game.replay).goal;
  const label = last ? "Place the support" : "Where the ball landed";
  const show = !last || sent;
  return <Lesson game={game} tips={tips} reset={reset} ask="The gold ball came from −1 or +1. Drag it and watch the two towers trade sand. Where does the beam balance?"
    working={<>
      <p>Both starting points are equally likely. The ball lands at y = x + σε, with standard normal noise ε. A tower’s share of the sand is the chance that its starting point gave this landing.</p>
      <p>For y = {fmt(y)} and σ = {fmt(sigma)}, the log weights are {fmt(p.logLeft)} and {fmt(p.logRight)}. Subtract their maximum, exponentiate and divide by the sum to keep even small chances.</p>
      <p>Equal turning forces give left × (1 + mean) = right × (1 − mean). The mean is {fmt(p.right)} − {fmt(p.left)} ≈ {fmt(p.mean)}. This best guess minimises average squared error. It can fall between both possible sources.</p>
      <p>The pale ring marks the previous balance point. The score is the slope of the log density of landings. Here (mean − y) / σ² ≈ {fmt(p.score)}. Move by σ² × score ≈ {fmt(p.mean-y)} to reach the support. The ridge shows {log ? "log density" : "density"} along the same horizontal scale.</p>
    </>}>
    <Scene lesson="score-and-denoising" size={narrow ? [360,448] : [1000,475]} onRest={game.rest}
      input={[+narrow,y,sigma,log,manual ? sent ? 2 : 1 : 0,aim,+game.won,game.at===1?0:goal,game.at===null?0:game.at+1]}
      label={`Ball at ${fmt(y)}. Left tower ${share(p.left)}, right tower ${share(p.right)}. ${show ? "Balance at "+fmt(p.mean) : "Support at "+fmt(aim)}.`}>
      {([left,right,ball,pivot,rule,mean,notch],moving) => <g textAnchor="middle">
        {[left,right].map((tower,i) => <g key={i} className="ls-halo">
          <text x={tower.x} y={tower.y-26} className="is-strong">{i ? "+1" : "−1"}</text>
          <text x={tower.x} y={tower.y-5} className="is-strong" style={{fontSize:narrow?15:23,fill:i?"#1f5d49":"#9a321f"}}>{share(moving ? tower.v : i ? p.right : p.left)}</text>
        </g>)}
        <text x={pivot.x} y={pivot.y+5} className="ls-halo is-strong">{manual ? "Support" : "Mean"} {fmt(pivot.v)}</text>
        {[-3,-2,-1,0,1,2,3].map(v => <text key={v} x={rule.x+v*rule.v} y={rule.y+33} className="ls-halo">{fmt(v)}</text>)}
        {game.at===0 && <text x={notch.x} y={rule.y+56} className="is-strong ls-halo">Dock {fmt(goal)}</text>}
        {show && <text x={mean.x} y={rule.y+79} className="is-strong ls-halo">Move {fmt(mean.v-ball.v)} · score {fmt(notch.v)}</text>}
        {!game.won && (!last || !sent) && <Handle x={last?pivot.x:ball.x} y={last?pivot.y:ball.y} axis="x" label={label} now={control} min={-range} max={range} text={fmt(control)} hit={narrow?25:31}
          onDrag={to=>change((to.x-rule.x)/rule.v)} onStep={dx=>change(control+dx*.01)}>
          {!last && <text y="5" className="is-strong" style={{fontSize:narrow?14:17}}>↔</text>}
        </Handle>}
      </g>}
    </Scene>
    <div className="ls-below">
      {game.won || game.lost ? <button type="button" onClick={game.leave}>Look around</button> : <div className="ls-row">
        {(!last || !sent) && <Range label={last?"Support":"Ball"} min={-range} max={range} step={.01} value={control} format={fmt} onChange={change}/>}
        {(free || game.at===1) && <Range label="Noise" min={.25} max={2} step={.05} value={sigma} format={fmt} onChange={sigma=>set({sigma})}/>}
        {last && <button type="button" className="is-main" disabled={sent} onClick={()=>drop(true)}>Release beam</button>}
      </div>}
      <Says><p>{!show ? <>Left carries {fmt(p.left)}, right carries {fmt(p.right)}. The ball landed at {fmt(y)}.</> : <>Ball {fmt(y)}. The loads balance at <strong>{fmt(p.mean)}</strong>. {y===0 ? sigma>1 ? "The ridge peaks above an impossible starting point." : "Neither tower stands here." : Math.abs(y)>1 ? "Even a distant ball cannot pull the average beyond a tower." : "More sand pulls the support nearer that tower."}</>}</p></Says>
    </div>
    {free && <More><button type="button" onClick={()=>set({y:0})}>Put the ball halfway</button>
      <Choices label="Height of the ridge" options={["Density","Log density"]} value={log} onChange={log=>set({log})}/></More>}
  </Lesson>;
}
