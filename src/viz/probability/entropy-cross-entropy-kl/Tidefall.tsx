"use client";

import { useState } from "react";
import { Choices, Handle, Lesson, More, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import { cargo, names, voyages, type Plan } from "./tide";

const say = (n: number) => !Number.isFinite(n) ? "∞" : Math.abs(n)<1e-12 ? "0" : String(+n.toPrecision(3)).replace("-","−");
const bits = (n: number) => say(n)+(say(n)==="1" ? " bit" : " bits");
const share = (q: number) => say(100*q)+"%";
const tips = [
  { title: "Expecting snow", prompt: "Count the suns. Give them more of the gold belt by sliding the grips right.", observe: "Sun came four times in eight days. Giving it little space in the forecast makes four long codes." },
  { title: "Too much sun", prompt: "Press Fold savings to lay the green saving over the red cloth.", observe: "Sunny days cost less than one bit each, but rain costs two. The red left over costs about 0.21 bits a day." },
  { title: "Equal shares", prompt: "Both codes cost one bit. Count how many times the airship had to carry each.", observe: "Six sunny days and two rainy ones could have cost just 0.81 bits a day on average." },
  { title: "Never rain", prompt: "The forecast has no room for rain. Slide the grip left.", observe: "With zero chance there is no code for rain. Even a tiny share makes the cost finite again." },
];

export default function Tidefall({ state, set, reset }: { state: Plan; set: (next: Partial<Plan>) => void; reset: () => void }) {
  const narrow = useNarrow(), { data, right } = state;
  const [sent, send] = useState(false), [folded, fold] = useState(false);
  const { p, q, saved, cuts, terms, total, kl, heights, reference, entropy } = cargo(state);
  const missing = names.filter((_,i) => q[i]===0).join(" and ").toLowerCase();
  const game = useGame("entropy-cross-entropy-kl", replay => voyages(replay).map(({start, allowance, won}, i) => ({
    name: ["Lift", "Rescue", "Post"][i],
    start: () => { fold(false); send(false); set(start); },
    won: won(state,sent),
    goal: [
      <>Lift the mailbag. Move the forecast grip until the extra cloth costs at most {allowance} bits a day.</>,
      <>A missing code has grounded the mail. Give both kinds of weather room and trim the extra to {allowance} bits a day.</>,
      <>Count the eight days on the rail. Divide the belt, then send the mail with at most {allowance} extra bits a day.</>,
    ][i],
    why: <>Your forecast cost {bits(total)} a day against a minimum of {say(entropy)}. {kl<1e-12 ? "The shares match the eight days exactly." : `Just ${say(kl)} extra bits a day went aboard.`}</>,
    lost: i===2 && sent && (missing ? <>No code for {missing}. Give every symbol on the rail some of the belt.</> :
      <>The bag carried {say(kl)} extra bits a day. Sun came {p[0]*8} times in eight days and you gave it {share(q[0])}.</>),
  })));
  const waiting = game.at===2 && !sent;
  const locked = game.lost || game.won || (game.at===2 && sent);
  const move = (i: number, n: number) => {
    fold(false);
    if (p.length===2) set({left:n});
    else if (!i) set({left:Math.min(n,right)});
    else set({left:cuts[0],right:Math.max(n,cuts[0])});
  };
  const plan = q.map((chance,i) => names[i]+" "+share(chance)).join(" · ");
  const match = () => { fold(false); set({left:300*p[0],right:300*(p[0]+p[1])}); };
  const result = missing ? `No code for ${missing}. Give it a share to fly.` :
    kl<1e-12 ? `The plan matches. The least possible cost is ${bits(entropy)} a day.` :
    `Per day, red adds ${bits(kl+saved)} and green saves ${say(saved)}. You pay ${bits(total)}, about ${say(kl)} extra.`;
  return <Lesson game={game} tips={tips} reset={() => { fold(false); reset(); }}
    ask="The airship carries eight weather reports. Drag the belt grips to give common weather shorter codes and lighten the mailbag."
    working={<>
      <p>Each symbol on the rail stands for a day. Width counts days, length is the ideal code cost −log₂ q bits for forecast share q. A quarter needs two bits. Fractional lengths describe averages over long messages.</p>
      <table><thead><tr><th>Weather</th><th>Actual</th><th>Plan</th><th>Matched bits</th><th>Plan bits</th><th>Extra per day</th></tr></thead>
        <tbody>{p.map((mass,i) => <tr key={i}><th scope="row">{names[i]}</th><td>{share(mass)}</td><td>{share(q[i])}</td><td>{say(reference[i])}</td><td>{say(heights[i])}</td><td>{say(terms[i])}</td></tr>)}</tbody>
      </table>
      <p>The dark hem is your cost. The white seam marks a matching plan. Red hangs beyond that seam. Green shows cloth saved. Folding moves the same green area over the red. The uncovered red is the extra cost.</p>
      <p>The minimum average is the entropy, {bits(entropy)} per day. Your cross-entropy is {say(total)}. Subtract the minimum to get KL divergence, {bits(kl)} a day or {say(kl*8)} for all eight. It cannot be negative. For language models the same calculation prices words or tokens. Multiply by ln 2 for nats.</p>
      <p>Zero forecast share for observed weather means infinite cost. Arrows mark an unfinished strip. There is no finite length for it.</p>
    </>}>
    <Scene lesson="entropy-cross-entropy-kl" size={narrow ? [360, 510] : [1000,510]}
      input={[+narrow,data,cuts[0],right,+game.won,+(folded && !waiting),+!waiting]} onRest={game.rest}
      label={`${plan}. ${p.map((n,i)=>n*8+" days of "+names[i]+(waiting ? "" : ", "+say(heights[i])+" bits each")).join(". ")}. ${waiting ? "Mail ready to send." : result}`}>
      {marks => {
        if (marks.length!==5+p.length*2) return null;
        const rail = marks[0], grips = marks.slice(-3,-1);
        return <g className="ls-halo is-strong" textAnchor="middle" style={{fontSize:narrow ? 14 : 19}}>
          <text x={rail.x+rail.v/2} y={rail.y-44}>{plan}</text>
          {p.map((mass,i) => {
            const end = marks[2+2*i], ref = marks[3+2*i];
            const y = Math.max(end.y,ref.y)+20;
            const overBag = y>rail.y+119 || y>470;
            return <g key={i} transform={`translate(${end.x} ${overBag ? rail.y+92 : y})`}>
              <text>{mass*8} × {names[i].toLowerCase()}</text>
              {!waiting && <text y={narrow ? 18 : 23}>{end.v<0 ? "∞ bits" : bits(end.v)}</text>}
            </g>;
          })}
          {!locked && cuts.map((cut,i) => <Handle key={i} x={grips[i].x} y={grips[i].y} axis="x"
            label={names[i]+" and "+names[i+1]+" forecast divider"} text={plan} now={cut} min={i ? cuts[0] : 0} max={!i && cuts.length===2 ? right : 300}
            onDrag={to => move(i,Math.round((to.x-rail.x)*300/rail.v))} onStep={dx => move(i,cut+dx)}>
            <text y={5} className="is-light" style={{stroke:"none"}}>↔</text>
          </Handle>)}
        </g>;
      }}
    </Scene>
    <div className="ls-below"><div className="ls-row">
      {locked ? <button type="button" onClick={() => { game.leave(); fold(false); }}>Look around</button> :
        waiting ? <button type="button" className="is-main" onClick={() => send(true)}>Send mail</button> :
        <button type="button" className="is-main" disabled={!!missing || saved<1e-12} aria-pressed={folded} onClick={() => fold(!folded)}>{folded ? "Unfold savings" : "Fold savings"}</button>}
    </div><Says><p>{waiting ? "The rail shows the days you must send. The belt shows your forecast." : result}</p></Says></div>
    <More>
      {!locked && cuts.map((cut,i) => <Range key={i} label={names[i]+" / "+names[i+1]+" divider"} value={cut} min={i ? cuts[0] : 0} max={!i && cuts.length===2 ? right : 300} step={1} onChange={v => move(i,v)} format={v => share(v/300)}/>)}
      {game.at===null && <>
        <Choices label="The weather that came" options={["Sun, rain and snow","Half sun, half rain","Mostly sun"]} value={data}
          onChange={data => {fold(false);set({ data,left:[38,225,150][data],right:data ? 300 : 94 });}}/>
        <button type="button" onClick={match}>Make the plan match</button>
      </>}
    </More>
  </Lesson>;
}
