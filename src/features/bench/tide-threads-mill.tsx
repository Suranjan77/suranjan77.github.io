"use client";

import { useState, type ReactNode } from "react";
import { Lesson, Press, Says, useNarrow } from "@/viz/kit/Lesson";
import { Scene, type Mark } from "@/viz/kit/scene/Scene";
import { useGame } from "@/viz/kit/scene/Game";
import { DOORS, fewestRounds, race, raceOver, raceRemark, treeOf, type Add } from "./threads";
import { gateInput, liftInput, shift } from "./tide-threads";
import "./tide-counting.css";

type Hand = { controls:ReactNode; report:ReactNode; reset:()=>void; pick:(i:number)=>void } &
  ({kind:"race";times:number;order:number[]} | {kind:"lift";numbers:number[];adds:Add[];held:number|null});

function label(p:Mark,words:ReactNode,size:number,dy=0,light=false) {
  return <text x={p.x} y={p.y+dy+size*0.33} className="is-strong" textAnchor="middle" style={{fontSize:size,fill:light?"#fff7df":"#29251c"}}>{words}</text>;
}

function Gate({m,times,phone,can,pick}:{m:readonly Mark[];times:number;phone:boolean;can:boolean;pick:(i:number)=>void}) {
  const font = phone ? 14 : 22;
  const crossing = [3,6+times].some(i=>Math.abs(m[i].x-m[0].x)<(phone ? 80 : 142) && Math.abs(m[i].y-m[0].y)<(phone ? 66 : 86));
  return <>
    {!crossing && label(m[0],"Board",font,phone ? -22 : -29,true)}
    {!crossing && label(m[0],m[0].v,phone ? 37 : 57,phone ? 10 : 14,true)}
    {!crossing && label(m[1],m[1].v+" in",font)}
    {DOORS.map((door,i) => {
      const start = 2+i*(3+times);
      const [gate,card,paw,writing] = [m[start],m[start+1],m[start+2],m[start+2].v>0];
      const done = gate.v===times && !writing;
      const note = paw.v<0 ? "Read "+card.v : writing ? "Write "+card.v : done ? "Finished" : card.v<0 ? "Read" : card.v+" + 1";
      const w = phone ? 98 : 159, h = phone ? 117 : 177;
      return <g key={i}>
        {label(gate,door,font,0,true)}
        {label(card,note,phone ? 15 : 24,0,card.v<0)}
        {can && !done && <Press x={paw.x} y={paw.y} label={door+": "+(card.v<0 || writing ? "read the board" : "write "+(card.v+1))} onPress={() => pick(i)}>
          <rect x={-w/2} y={20-h} width={w} height={h} fill="transparent"/>
        </Press>}
      </g>;
    })}
  </>;
}

function Sacks({m,n,phone,held,pick}:{m:readonly Mark[];n:number;phone:boolean;held:number|null;pick:(i:number)=>void}) {
  const k = phone ? n>4 ? .47 : .87 : n>8 ? .63 : n>4 ? 1.14 : 1.58;
  const number = Math.max(16,25*k), hit = Math.max(44,83*k);
  const count = (m.length-2)/3;
  return <>
    {label(m[0],"Rounds "+m[0].v,phone ? 16 : 25,0,true)}
    {Array.from({length:count},(_,j) => {
      const [p,base,slot] = m.slice(1+j*3,4+j*3);
      const overlap = m.some((q,x) => x!==1+3*j && x%3===1 && x<m.length-1 && Math.abs(q.x-p.x)<number*1.4 && Math.abs(q.y-p.y)<number);
      return <g key={slot.v}>
        {!overlap && label(p,p.v,number)}
        {count>1 && <Press x={p.x} y={p.y} pressed={held===slot.v} label={"Join "+p.v+" tickets, "+base.v+" lifts, sack "+(slot.v+1)} onPress={() => pick(slot.v)}>
          <rect x={-hit/2} y={-hit*.6} width={hit} height={hit*1.2} fill="transparent" />
        </Press>}
      </g>;
    })}
  </>;
}

export function Mill({hand}:{hand:Hand}) {
  const phone=useNarrow();
  const [played,play]=useState<number[]>([]), [pairs,add]=useState<Add[]>([]), [chosen,choose]=useState<number|null>(null);
  const [delay,setDelay]=useState(0), [sent,send]=useState(false);
  const game = useGame("shared-memory",replay => {
    const job=shift(replay), now=race(played,1), result=race(job.delayed(delay),3);
    const tree=treeOf(job.tickets,pairs), first=DOORS[job.first], other=DOORS[job.other];
    return [
      {name:"Admit",start:()=>play([job.first]),won:job.safe(played),
        goal:<>{first} has read 0. Count both visitors. Let the first helper write before the other reads.</>,
        why:<>The second helper read 1 and wrote {now.board}. Both visitors count.</>,
        lost:raceOver(now,1) && now.board<2 && <>Both helpers read 0 and wrote 1. Two visitors came in. Only one was counted.</>},
      {name:"Hoist",start:()=>{add([]);choose(null);},won:job.stacked(pairs),
        goal:<>Bring all {job.tickets.length} ticket bags together in {job.limit} rounds. Each pair needs one lift above its higher bag.</>,
        why:<>{tree.sums.at(-1)?.value} tickets, {pairs.length} additions in {tree.rounds} rounds. Independent pairs shared a lift.</>,
        lost:tree.finished && tree.rounds>job.limit && <>The last bag reached level {tree.rounds}. Pair bags at the same height to finish in {job.limit}.</>},
      {name:"Delay",start:()=>{setDelay(0);send(false);},won:job.reproduced(sent,delay),
        goal:<>Recreate a faulty count of {job.target} for six visitors. {first} holds 0. How many should {other} admit before {first} writes 1?</>,
        why:<>{first} wrote 1 over {delay}. That erased {delay} arrivals. The rest took turns, leaving {result.board}.</>,
        lost:sent && result.board!==job.target && <>{first} wrote 1 over {delay}. You lost {delay} of six, leaving {result.board}. The faulty board showed {job.target}.</>},
    ];
  });
  const job=shift(game.replay), round=game.at, free=round===null;
  const lift=free ? hand.kind==="lift" : round===1;
  const n=free && hand.kind==="race" ? hand.times : round===2 ? 3 : 1;
  const order=free && hand.kind==="race" ? hand.order : round===2 ? sent ? job.delayed(delay) : [job.first] : played;
  const now=race(order,n), over=raceOver(now,n);
  const numbers=free && hand.kind==="lift" ? hand.numbers : job.tickets;
  const adds=free && hand.kind==="lift" ? hand.adds : pairs;
  const held=free && hand.kind==="lift" ? hand.held : chosen;
  const {sums,rounds,left,finished}=treeOf(numbers,adds);
  const newest=sums.at(-1)!;
  const success=game.won || (free && (lift ? finished && rounds===fewestRounds(numbers.length) : over && now.board===2*n));
  const input=lift ? liftInput(phone,numbers,adds,held,success) : gateInput(phone,n,order,success,round===2 && !sent ? delay : -1,job.other);
  function pick(i:number) {
    if(game.won || game.lost || sent && round===2) return;
    if(lift && (!left.includes(i) || finished)) return;
    if(free) hand.pick(i);
    else if(round===0) play(race([...played,i],1).order);
    else if(round===1) {
      if(chosen===null || chosen===i) choose(chosen===i ? null : i);
      else {add([...pairs,[chosen,i]]);choose(null);}
    }
  }
  const title=lift ? numbers.length+" ticket bags, "+adds.length+" additions in "+rounds+" rounds. "+(finished ? newest.value+" tickets" : "Remaining totals "+left.map(i=>sums[i].value).join(", "))
    : now.racers.reduce((n,r)=>n+r.done,0)+" visitors in. Board reads "+now.board+". "+now.racers.map((r,i)=>DOORS[i]+(r.hand===null ? " admitted "+r.done : " holds "+r.hand)).join(". ");
  const report=free ? hand.report : round===0 ? raceRemark(order,n)
    : round===2 ? sent ? "After the delayed write the helpers take turns. Compare the board with the visitors in front."
    : <>{DOORS[job.other]} will admit {delay} before {DOORS[job.first]} writes. Gold marks who goes first.</>
    : held!==null ? "Choose a partner for "+sums[held].value+"."
    : newest.from ? <>{sums[newest.from[0]].value} + {sums[newest.from[1]].value} = {newest.value} at level {newest.round}. {finished ? "All tickets are together." : "Each crate is one lift."}</>
    : "Touch two bags. The new bag waits for both of them.";
  return <div className="nb-page tc-library">
    <Lesson game={game} reset={hand.reset} ask={lift ? "Touch two bags to add their ticket counts. Pairs that need no earlier sum can ride the same lift."
      : "Touch a helper to read the board, then again to write one more. Can you let two people in but count only one?"}
      working={<>
        <p>{title}.</p>
        {lift ? <><p>Each crate is one round. The new height is the larger input height plus one. With enough helpers, {numbers.length} bags need at least {fewestRounds(numbers.length)} rounds.</p>
          <ol>{sums.map((s,j)=>s.from && <li key={j}>Round {s.round}. {sums[s.from[0]].value} + {sums[s.from[1]].value} = {s.value}</li>)}</ol></>
          : <><p>Reading takes a private copy. Writing replaces the shared number with the copy plus one, even if somebody else has changed the board.</p>
            <ol>{order.map((_,j)=><li key={j}>{raceRemark(order.slice(0,j+1),n)}</li>)}</ol></>}
      </>}>
      <Scene key={String(round)+lift+(lift?numbers.length:n)} lesson="shared-memory" size={phone?[360,500]:[1000,500]} input={input} label={title} onRest={game.rest}>
        {m=>lift ? <Sacks m={m} n={numbers.length} phone={phone} held={held} pick={pick}/> : <Gate m={m} times={n} phone={phone} can={round!==2 && !over} pick={pick}/>}
      </Scene>
      <div className="ls-below">
        <div className="ls-row">
          {!lift && round!==2 && !over && now.racers.map((r,i)=><button type="button" key={i} disabled={r.done===n} className="is-main" onClick={()=>pick(i)}>
            {i?"B":"A"} · {r.done===n ? "Done" : r.hand===null ? "Read" : "Write "+(r.hand+1)}</button>)}
          {free && hand.controls}
          {round===1 && adds.length>0 && !finished && <button type="button" onClick={()=>{add(pairs.slice(0,-1));choose(null);}}>Undo</button>}
          {round===2 && !sent && <>
            <button type="button" disabled={delay===0} onClick={()=>setDelay(delay-1)}>One fewer</button>
            <button type="button" disabled={delay===3} onClick={()=>setDelay(delay+1)}>One more</button>
            <button type="button" className="is-main" onClick={()=>send(true)}>Open gates</button>
          </>}
          {(game.won || game.lost) && <button type="button" onClick={game.leave}>Look around</button>}
        </div>
        <Says><p>{report}</p></Says>
      </div>
    </Lesson>
  </div>;
}
