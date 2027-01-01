"use client";

import { useEffect, useState } from "react";
import { Lesson, Press, Says, useNarrow } from "@/viz/kit/Lesson";
import { Scene } from "@/viz/kit/scene/Scene";
import { useGame } from "@/viz/kit/scene/Game";
import { deal, pairsOf, pairsState, remaining, remark, twinsAfter, type Deck, type Pair, type Put } from "./model";
import { filed, packInput, shifts } from "./tide-counting";
import { Sizes } from "./parts";
import "./tide-counting.css";

type Hand = {
  deck: Deck; sizes: number[]; size: (n: number) => void; rest: () => void; reset: () => void;
  code: () => void; reference: number;
} & ({ mode: "pairs"; tries: Pair[]; held: number | null; pick: (card: number) => void }
  | { mode: "trays"; puts: Put[]; save: (next: Put[]) => void });

const times = (n: number) => n + (n === 1 ? " comparison" : " comparisons");

export function Library({ hand }: { hand: Hand }) {
  const phone = useNarrow();
  const [plays, play] = useState<Pair[]>([]);
  const [chosen, choose] = useState<number | null>(null);
  const [sorted, sort] = useState<Put[]>([]);
  const [bell, raise] = useState(3);
  const [batch, setBatch] = useState(false);
  const [run, drop] = useState(false);
  const game = useGame("counting-work", replay => {
    const job = shifts(replay), tray = filed(job.deck,sorted);
    const height = job.n-1, difference = pairsOf(job.n)-job.rows*bell;
    return [
      { name: "Twins", start: () => { play(job.pairs); choose(null); }, won: pairsState(4,plays).found,
        goal: "The owl has checked five pairs. A green seal means a card has met every other card. Find the twins.",
        why: <>Four cards make six pairs. The twins met on your last check. The owl dropped {plays.length} bricks{plays.length > 6 && " including repeats"}.</> },
      { name: "Trays", start: () => sort([]), won: tray.won,
        goal: "Find the twins with fewer than 28 bricks. File each of the owl’s eight cards by its last digit.",
        why: <>The twins met in tray {sorted.at(-1)?.tray}. You used {times(tray.comparisons)}. Cards in separate trays never met.</> },
      { name: "Bell", start: () => { raise(3); drop(false); }, won: run && job.rings(bell),
        goal: <>Double the pack from {job.rows} to {job.n}. Set the bell so the last row just touches it. Each row holds {job.rows} bricks.</>,
        why: <>{job.n} cards make {pairsOf(job.n)} pairs, exactly {height} rows. Each of the {job.rows} new cards met every old one too.</>,
        lost: run && !job.rings(bell) && <>{pairsOf(job.n)} bricks {difference > 0 ? "pushed the bell up" : "fell short by"} {Math.abs(height-bell)} {Math.abs(height-bell) === 1 ? "row" : "rows"}. You allowed for {bell*job.rows}.</> },
    ];
  });
  const job = shifts(game.replay), round = game.at, free = round === null;
  const sorting = free ? hand.mode === "trays" : round === 1;
  const n = free ? hand.deck.numbers.length : [4,8,job.n][round];
  const tries = free && hand.mode === "pairs" ? hand.tries : round === 0 ? plays : round === 2 && run ? remaining(n,[]) : [];
  const held = free && hand.mode === "pairs" ? hand.held : round === 0 ? chosen : null;
  const puts = free && hand.mode === "trays" ? hand.puts : round === 1 ? sorted : [];
  const pair = pairsState(n,tries);
  const deck = free ? hand.deck : sorting ? job.deck : deal(n,pair.found ? twinsAfter(n,tries) : null);
  const numbers = deck.numbers, tray = filed(deck,puts), wrong = puts[tray.wrong];
  const done = sorting ? tray.finished : pair.found;
  const comparisons = sorting ? tray.comparisons : tries.length;
  const last = puts.at(-1), next = numbers[puts.length];
  const save = free && hand.mode === "trays" ? hand.save : sort;
  const reference = free ? hand.reference : sorting || n === 4 ? pairsOf(n) : pairsOf(n/2);
  const sizes = hand.sizes, bigger = sizes[sizes.indexOf(n)+1];
  const old = sorting || n === 4 ? "All pairs" : n/2+" cards";
  const input = packInput(phone,deck,tries,held,sorting ? puts : null,reference,round === 2 ? bell : 0,game.won || (free && (sorting ? !!tray.found : done)));
  const put = (digit: number) => { if (sorting && !done) save([...puts,{ card: puts.length, tray: digit }]); };
  useEffect(() => {
    if (!sorting || done) return;
    function digit(e: KeyboardEvent) {
      if (/^\d$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat &&
        !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) put(+e.key);
    }
    window.addEventListener("keydown",digit);
    return () => window.removeEventListener("keydown",digit);
  });
  function pick(i: number) {
    if (free && hand.mode === "pairs") hand.pick(i);
    else if (chosen === null || chosen === i) choose(chosen === i ? null : i);
    else play([...plays,[chosen,i]]);
  }
  const report = sorting ? wrong ? <>{numbers[wrong.card]} went into tray {wrong.tray}. It ends in {numbers[wrong.card]%10}. {tray.found ? "The twins met despite the mistake." : done ? "The twins never met." : "The twins may miss each other."}</>
    : tray.found ? <>Both copies of {numbers[tray.found[0]]} met in tray {last?.tray}. {times(comparisons)} instead of up to {pairsOf(n)}.</>
    : last ? <>Tray {last.tray} needed {times(tray.last)}. {puts.length} of {n} filed. Next comes {next}.</>
    : <>{next} ends in {next%10}. Press tray {next%10} or type its number. An empty tray costs no comparisons.</>
    : round === 2 ? <>The bell {run ? "was" : "is"} set for {bell} rows of {job.rows}, or {bell*job.rows} bricks.</>
    : done ? <>Cards {pair.twins?.join(" and ")} match. {n} × {n-1} ÷ 2 = {pairsOf(n)} pairs.{pair.again > 0 ? " Repeats cost extra." : n > 4 && ` Twice the cards, ${(pairsOf(n)/pairsOf(n/2)).toFixed(1)} times as many pairs.`}</>
    : held !== null && !tries.at(-1)?.includes(held) ? <>Holding {held}. Green seals show cards it has already met.</>
    : round === 0 && tries.length === 5 ? "Touch the two cards that still need a check." : tries.length ? remark(n,tries) : <>Try 0 and 1. Each check drops one brick. The twins are the last pair you try.</>;
  return <div className="nb-page tc-library">
    <Lesson game={game} reset={() => { setBatch(false); hand.reset(); }} ask={sorting ? "File each card by its last digit. Only cards in the same tray need comparing." : "Touch two cards to check for a match. Can you find the twins without repeating a pair?"}
      working={<>
        <p>One brick means one comparison. Sorting itself takes work and space too. Here we count only tests for equality.</p>
        <p>Each of {n} cards has {n-1} partners. This counts every pair twice, so there are {n} × {n-1} ÷ 2 = {pairsOf(n)} pairs. The pale stack shows {reference} {reference === 1 ? "comparison" : "comparisons"} for {old.toLowerCase()}.</p>
        {!sorting && <p>Doubling makes a second set of pairs and every new card meets every old card. {n <= 8 ? `${pairsOf(n)} + ${pairsOf(n)} + ${n*n} = ${pairsOf(n*2)} pairs for ${n*2} cards.` : `${pairsOf(n/2)} + ${pairsOf(n/2)} + ${n*n/4} = ${pairsOf(n)} pairs.`}</p>}
        {sorting ? <ol start={0}>{tray.trays.map((ids,j) => <li key={j}>Tray {j} holds {ids.length ? ids.map(i => numbers[i]).join(", ") : "no cards"}.</li>)}</ol>
          : <p>{tries.length ? "Pairs checked in order. "+tries.map(([a,b]) => a+" and "+b).join(", ") : "No checks yet."}</p>}
      </>}>
      <Scene key={String(sorting)+n+round} lesson="counting-work" size={phone ? [360,512] : [1000,500]} input={input} onRest={() => { if (batch) setBatch(false); game.rest(); }}
        label={`${n} cards. ${times(comparisons)}. ${old} took ${reference}. ${sorting ? tray.found ? "Twins found" : done ? "Twins missed" : "Next card "+next : pair.found ? "Twins "+pair.twins?.join(" and ") : pair.tried.size+" distinct pairs checked"}.`}>
        {(m,moving) => {
          const sign = (i: number, title: string) => <text x={m[i].x} y={m[i].y+(phone ? 4 : 6)} textAnchor="middle" className="is-strong" style={{fill:"#fff5d9",fontSize:phone ? 14 : 20}}>
            {title} · {m[i].v}</text>;
          return <>
            {sign(0,old)}{sign(2,"Bricks")}
            {sorting && m.slice(4,14).map((at,j) => {
              const text = <text textAnchor="middle" y={6} className="is-strong" style={{fontSize:phone ? 17 : 21}}>{j}</text>;
              return done ? <g key={j} transform={`translate(${at.x} ${at.y})`}>{text}</g>
                : <Press key={j} x={at.x} y={at.y} label={`Tray ${j}, ${at.v} inside. File ${next}`} onPress={() => put(j)}>
                  <rect x={phone ? -32 : -84} y="-116" width={phone ? 64 : 168} height="128" fill="transparent" />{text}
                </Press>;
            })}
            {numbers.map((value,i) => {
              const at = m[(sorting ? 14 : 4)+i];
              if (sorting) return at.v === 0 ? null :
                <text key={i} x={at.x} y={at.y+6} textAnchor="middle" className="is-strong" pointerEvents="none"
                  style={{ fontSize:phone ? at.v === 2 ? 21 : 16 : 26 }}>{String(value).slice(0,-1)}<tspan style={{textDecoration:"underline",fill:"#9a321f"}}>{value%10}</tspan></text>;
              const checked = input[10+i*3];
              const text = <text y={phone ? 6 : 9} textAnchor="middle" className="is-strong"
                style={{fontSize:phone ? 18 : n <= 8 ? 34 : 25,fill:at.v>.5 ? "#252a23" : "#fff9e5"}}>{at.v>.5 ? value : i}</text>;
              if (done || round === 2) return <g key={i} transform={`translate(${at.x} ${at.y})`}>{text}</g>;
              const label = held === null ? "Card "+i : held === i ? "Put card "+i+" back" : `Compare card ${held} with card ${i}`;
              const width = phone ? 77 : n === 4 ? 179 : 100, height = phone ? n > 8 ? 51 : 92 : n === 4 ? 178 : 99;
              return <Press key={i} x={at.x} y={at.y} label={label+(checked === 2 ? ", complete" : checked === 1 ? ", checked" : "")} pressed={held === i} onPress={() => pick(i)}>
                <rect x={-width/2} y={-height/2} width={width} height={height} fill="transparent" />{text}
              </Press>;
            })}
            {round === 2 && !run && !moving && <Press x={m[3].x} y={m[3].y} label="Raise the bell one row" onPress={() => raise(Math.min(17,bell+1))}>
              <rect x="-25" y="-33" width="50" height="50" fill="transparent" />
            </Press>}
          </>;
        }}
      </Scene>
      <div className="ls-below">
        <div className="ls-row">
          {free && <Sizes sizes={sizes} n={n} onChange={n => { setBatch(false); hand.size(n); }} />}
          {free && !done && <button type="button" className="is-main" onClick={() => { setBatch(true); hand.rest(); }}>{sorting ? "Sort the rest for me" : comparisons ? "Compare the rest for me" : "Compare them all for me"}</button>}
          {sorting && !batch && wrong && <button type="button" onClick={() => save(puts.slice(0,tray.wrong))}>Go back to the wrong tray</button>}
          {sorting && !done && last && <button type="button" onClick={() => save(puts.slice(0,-1))}>Undo</button>}
          {free && !batch && done && (!sorting || tray.found) && <button type="button" className="is-main" onClick={() => bigger ? hand.size(bigger) : hand.code()}>{bigger ? "Double to "+bigger+" cards" : "Write this in Python"}</button>}
          {round === 2 && !run && <>
            <button type="button" disabled={bell === 1} onClick={() => raise(bell-1)}>Lower bell</button>
            <button type="button" disabled={bell === 17} onClick={() => raise(bell+1)}>Raise bell</button>
            <button type="button" className="is-main" onClick={() => drop(true)}>Run the search</button>
          </>}
          {(game.won || game.lost) && <button type="button" onClick={game.leave}>Look around</button>}
        </div>
        <Says><p>{free && batch ? sorting ? "Filing the remaining cards by their last digit." : "Each pair rises together and drops a brick." : report}</p></Says>
      </div>
    </Lesson>
  </div>;
}
