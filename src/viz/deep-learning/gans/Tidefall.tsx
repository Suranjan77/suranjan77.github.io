"use client";

import { Lesson, More, Press, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import { judge } from "./players";
import { bin, mm, order, press, sizes, train, type State } from "./tide";

const tips = [
  { title: "One size missing", prompt: "Check a few stamps at the slot, then open the drawers.", observe: "All 18 fit the small size. The large drawer is empty. A level gold rail gives the forger no direction to move." },
  { title: "Both sizes", prompt: "Open the drawers with the new pair of dies.", observe: "Now nine fit each size. The same flat rail still gives every width a 50% chance of being real." },
];
const n = (v: number) => String(+v.toFixed(3)).replace("-","−");
const pct = (v: number) => (100*v).toFixed(1)+"%";
const width = (u: number) => mm(u).toFixed(1)+" mm";

export default function Tidefall({ state, set, reset }: { state: State; set: (next: Partial<State>) => void; reset: () => void }) {
  const small = useNarrow(), {a,b,seen,optimal} = state;
  const {run,score,graph,counts,flat,coeff,input} = press(state);
  const done = seen===18, current = run.fake[Math.max(0,seen-1)];
  const tally = `${counts[0]} small, ${counts[2]} large, ${counts[1]} odd`;
  const game = useGame("gans", replay => [0,1,2].map(i => {
    const {start,win,u} = order(i,replay);
    const size = sizes[bin(u)];
    return {
      name: ["Order","Detect","Both"][i], start: () => set(start), won: win(state),
      goal: [`Pack 18 ${size} stamps. The first die makes nine at ${width(u)}. Fit the second die and open the drawers.`,
        `All 18 copies fit the ${size} drawer. Get the checker to rate ${width(u)} below 40% and ${width(-u)} above 60%.`,
        `One run to match the originals, nine small and nine large. Die A makes ${size} stamps. Set die B, then dispatch.`][i],
      lost: i===2 && done && !win(state) && `You packed ${tally}. Die B centred on ${width(b)}. Aim near ${width(-u)} to cover the other size.`,
      why: [`Both dies filled the ${size} drawer with 18. Every stamp fits, yet a whole size is missing.`,
        `The checker now gives ${width(u)} a score of ${pct(score(u))} and ${width(-u)} a score of ${pct(score(-u))}. No stamp moved.`,
        `At ${width(a)} and ${width(b)} the dies cover both sizes, nine each. A flat checker still gives every stamp 50%.`][i],
    };
  }));
  const free = game.at===null, locked = game.won || game.lost || (game.at===2 && done);
  const print = (next: Partial<State>) => set({...next,seen:0});
  const die = (first: boolean) => <Range label={first ? "Die A" : "Die B"} min={-3} max={3} step={.1} value={first?a:b} format={width}
    onChange={v => print(first ? {a:v} : {b:v})} />;
  const check = () => { if (free && !done) set({seen:seen+1}); };
  const learn = (checker: boolean) => set(train(state,checker));
  const pair = `A ${pct(score(a))} · B ${pct(score(b))}`;
  const message = done ? `${tally}. ${counts[1]===18 ? "Neither size fits." : !counts[0] || !counts[2] ? "One real size is missing." : "Both real sizes appear."}`
    : seen ? `${seen} of 18 checked. ${width(current)} ${bin(current)===1 ? "fits neither drawer" : "fits the "+sizes[bin(current)]+" drawer"}. Checker score ${pct(score(current))}.`
    : "One copy in the slot. Small stamps span 17 to 23 mm, large ones 37 to 43 mm.";
  return <Lesson game={game} tips={tips} reset={reset}
    ask="Tap the stamp in the slot to check its width. Then open the drawers. Can every copy fit while a whole size is missing?"
    working={game.at===2 && !done ? <p>The first nine stamps come from die A and the next nine from B. Each can differ from its die by up to 1.5 mm. Compare that spread with the width limits before dispatch.</p> : <>
      <p>A generative adversarial network (GAN) trains a forger against a checker. Two dies centred at {width(a)} and {width(b)} make nine copies each with the same fixed offsets. The real collection has nine near 20 mm and nine near 40 mm. The drawers test width only.</p>
      <table><thead><tr><th>Collection</th><th>Small</th><th>Odd</th><th>Large</th></tr></thead><tbody>
        <tr><td>Real</td><td>9</td><td>0</td><td>9</td></tr>
        <tr><td>Copies</td>{counts.map((c,i) => <td key={i}>{c}</td>)}</tr></tbody></table>
      <p>For width 30 + 5x mm, the gold rail gives D(x) = sigmoid(d₀ + d₁x/3 + d₂(x/3)²). The coefficients are {coeff.map(n).join(", ")}. The ring marks die A and the white centre marks B. Their local slopes are {n(judge(a,coeff).slope)} and {n(judge(b,coeff).slope)}.</p>
      <p>The checker’s binary cross-entropy is {n(run.dLoss)}. The forger’s loss is −mean log D(copy) = {n(run.gLoss)}. Each training turn takes ten steps of size 1 with the other player fixed. A flat rail supplies no location gradient, even if a size is missing. This failure to cover a whole group is called mode collapse.</p>
      <p>The optional mint bars show the ideal score, real density divided by total density, for equal prior chances. Gaps have no density from either player.</p>
    </>}>
    <Scene lesson="gans" size={small ? [360,520] : [1000,494]} input={input(small,game.won)} onRest={game.rest}
      label={`Real stamps, nine of each size. ${message} ${graph ? pair : ""}`}>
      {(marks,moving) => {
        const [, ,slot,rail] = marks, bins = marks.slice(-3);
        const finished = done && !moving;
        const copy = marks[5+2*Math.max(0,seen-1)];
        return <g className="ls-halo is-strong" textAnchor="middle">
          <text x={rail.x} y={graph ? 19 : rail.y-29}>{graph ? "Checker · "+pair : "Stamp house"}</text>
          {graph && <>
            {[20,30,40].map((v,i) => <text key={v} x={rail.x+(i-1)*rail.v*2/3} y={rail.y+17}>{v} mm</text>)}
            <text x={small?358:990} textAnchor="end" y={rail.y-69}>100%</text>
            <text x={small?358:990} textAnchor="end" y={rail.y+13}>0%</text>
          </>}
          {[0,2].map(i => <text key={i} x={bins[i].x} y={slot.y-(small ? 43 : 47)}>9 real {sizes[i]}</text>)}
          <text x={slot.x} y={slot.y+(done ? 5 : small ? 25 : 40)}>{done ? moving ? "Sorting" : "18 / 18" : seen ? seen+" / 18" : free ? "Check" : "Die A"}</text>
          {free && !done && <Press label="Check stamp in slot" x={slot.x} y={slot.y} onPress={check}>
            <circle r={small ? 40 : 60} fill="transparent" />
          </Press>}
          {!done && seen>0 && <text x={copy.x} y={slot.y-(small ? 15 : 20)}>{width(current)}</text>}
          {bins.map((p,i) => <g key={i}>
            <text x={p.x} y={p.y}>{finished ? p.v+" " : ""}{sizes[i]}</text>
            {finished && !p.v && <text x={p.x} y={p.y+(small ? 79 : 103)}>{i===1 ? "None" : "Empty"}</text>}
          </g>)}
        </g>;
      }}
    </Scene>
    <div className="ls-below">
      <div className="nb-row">
        {(game.won || game.lost) && <button onClick={game.leave}>Look around</button>}
        {free && !done && <button onClick={check}>Check next</button>}
        {!locked && game.at===1 && <><button onClick={() => learn(true)}>Train checker</button><button onClick={() => set({...train(state,false),seen:18,player:1})}>Train forger</button></>}
        {!locked && (game.at===0 || game.at===2) && die(false)}
        {!done && <button onClick={() => set({seen:18})}>{game.at===2 ? "Dispatch" : "Open drawers"}</button>}
        {free && done && <>
          <button onClick={() => print(counts[0]===9 && counts[2]===9 ? {a:-2,b:-2} : {a:-2,b:2})}>{counts[0]===9 && counts[2]===9 ? "Print one size" : "Print both sizes"}</button>
          <button onClick={() => print({})}>Reprint</button>
        </>}
      </div>
      <Says>{game.at===1 ? <>20 mm scores {pct(score(-2))}, 40 mm scores {pct(score(2))}. {state.player && flat ? "A flat rail gives the forger no slope. The dies stayed put." : "The forger stays fixed."}</> : message}</Says>
    </div>
    {free && <More>
      {die(true)}{die(false)}
      <div className="nb-row"><button onClick={() => learn(true)}>Train checker</button><button onClick={() => learn(false)}>Train forger</button></div>
      <label><input type="checkbox" checked={graph} disabled={!flat} onChange={e => set({curve:+e.target.checked,optimal:0})} /> Show checker rail</label>
      <label><input type="checkbox" checked={!!optimal} onChange={e => set({optimal:+e.target.checked})} /> Show ideal checker</label>
      <p>{flat ? "A flat rail gives the forger no hint which way to move." : "Training the checker changes the rail. Training the forger changes the dies while the rail stays fixed."}</p>
    </More>}
  </Lesson>;
}
