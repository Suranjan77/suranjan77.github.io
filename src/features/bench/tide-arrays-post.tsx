"use client";

import { useState, type ReactNode } from "react";
import { Lesson, Press, Says, useNarrow } from "@/viz/kit/Lesson";
import { Scene } from "@/viz/kit/scene/Scene";
import { useGame } from "@/viz/kit/scene/Game";
import { advanceGrowth, freshGrowth, letters, nextMove } from "./array-blocks";
import { series } from "./arrays";
import { postInput, postRun, type PostState } from "./tide-arrays";
import "./tide-counting.css";

type Props = PostState & {
  ask: ReactNode; says: ReactNode; controls?: ReactNode; reset: () => void; pick?: (i: number, lower: boolean) => void;
};

export function Post(hand: Props) {
  const phone = useNarrow();
  const [slot, look] = useState(0), [row, move] = useState(freshGrowth);
  const [wrong, miss] = useState<number|null>(null), [beads, pay] = useState(1), [sent, send] = useState(false);
  const game = useGame("arrays", replay => {
    const job = postRun(replay);
    return [
      { name:"Fetch", goal:<>Sam’s watch stored one step count per acorn. Send the squirrel to minute {job.minute}. Minute 1 starts at index 0.</>,
        start:() => look(0), won:job.found(slot),
        why:<>Minute {slot+1} is {slot} places from the start. Index {slot} holds {series[slot]} steps.</> },
      { name:"Move", goal:"Save every letter. Touch a place in the longer row for each copy, then switch rows.",
        start:() => { move(job.start); miss(null); }, won:job.moved(row),
        why:<>All {row.size} letters kept their indices. The longer row has {row.capacity-row.size} places free.</> },
      { name:"Pack", goal:<>Pack just enough beads to store through {job.goal}. Each copy costs one bead. Double a full row before adding the next letter.</>,
        start:() => { pay(1); send(false); }, won:job.paid(sent,beads),
        why:<>You paid for {job.cost} copies. {job.cost === 6 ? "Two letters moved for c and four for e." : "Only the full row needed moving."} Adding into a free place costs no beads.</>,
        lost:sent && beads !== job.cost && <>You packed {beads}. The squirrel made {job.cost} copies, {beads < job.cost ? "borrowing "+(job.cost-beads) : "leaving "+(beads-job.cost)}. Gold beads paid for copies, red ones were borrowed.</> },
    ];
  });
  const job = postRun(game.replay), round = game.at;
  const state: PostState = round === null ? hand : round === 0 ? {mode:0,selected:slot}
    : {mode:1,selected:round === 1 ? -1 : 0,growth:round === 1 ? row : sent ? job.after : job.before,preview:round === 1 && wrong === -1};
  const {mode,selected = 0,growth,copy,edited} = state;
  const aim = nextMove(row), index = row.copied ?? 0;
  const input = postInput(phone,state,game.won,round === 2 ? beads : -1,round === 2 ? job.before.copies : 0);
  const pick = (i: number, lower: boolean) => {
    if (round === null) hand.pick?.(i,lower);
    else if (round === 0) look(i);
    else if (aim.kind === "copy") {
      if (i !== index) miss(i);
      else { move(advanceGrowth(row)); miss(null); }
    }
  };
  const report = round === null ? hand.says : round === 0 ? <>Index {slot} holds {series[slot]} steps for minute {slot+1}.</>
    : round === 1 ? aim.kind === "copy" ? <>{wrong === -1 ? "Switching now would lose "+letters.slice(index,row.size).join(", ")+". " : wrong !== null ? "Index "+wrong+" would change the order. " : ""}Copy {aim.letter} from index {index}. Keep its number even though the row starts further left.</>
    : job.moved(row) ? "The new row is in use." : "Every copy is in place. You can switch now."
    : sent ? "Each copy turns a blue bead gold. A borrowed bead is red." : <>{beads} packed. Starting with {job.before.size} of {job.before.capacity} places full. New letters travel free.</>;
  const description = mode === 0 ? "Index "+selected+" holds "+series[selected]+" steps, minute "+(selected+1)
    : growth ? growth.size+" letters in "+growth.capacity+" places. "+(growth.copied === null ? "" : growth.copied+" in the new row. ")+(growth.copies-(round === 2 ? job.before.copies : 0))+" copies"
    : (copy ? "Separate rows" : "One shared row")+". a starts with "+(edited && !copy ? 9 : 4)+", b starts with "+(edited ? 9 : 4);
  return <div className="nb-page tc-library">
    <Lesson game={game} ask={hand.ask} reset={hand.reset} working={<>
      <p>{description}.</p>
      {mode === 0 ? <p>The first acorn holds the first minute’s count at index 0. For minute {selected+1}, go {selected+1} − 1 = {selected} places from the start.</p>
        : mode === 1 ? <p>An append stores one new letter. When a row is full, make one twice as long. Copy each old entry to its own index before switching. In a Python list the entries are references. The objects they point to stay where they are.</p>
        : <p>Both names start with the values [4, 7]. Assignment shares a list. A shallow copy gives b its own row of references. Replacing one entry in that row leaves a unchanged.</p>}
    </>}>
      <Scene key={String(round)+mode} lesson="arrays" size={phone ? [360,500] : [1000,500]} input={input} label={description} onRest={game.rest}>
        {m => <>
          {Array.from({length:16},(_,j) => {
            const at = m[2*j], tag = m[2*j+1], i = j%8, lower = j>=8;
            if (at.v < 0) return null;
            const lifting = lower && mode === 1 && Math.abs(at.x-m[i*2].x)<26 && Math.abs(at.y-m[i*2].y)<28;
            const value = lifting ? "" : at.v > 100 ? letters[i] : at.v || "";
            const wide = mode === 1 ? phone ? 44 : 113 : phone ? 78 : 194;
            const h = mode === 1 ? phone ? 76 : 120 : phone ? 118 : 174;
            const words = <>
              {value !== "" && <text x={at.x-tag.x} y={at.y-tag.y+(mode === 1 ? phone ? 8 : 14 : phone ? 13 : 21)} textAnchor="middle" className="is-strong" style={{fontSize:mode === 1 ? phone ? 17 : 26 : phone ? 21 : 34}}>{value}</text>}
              <text textAnchor="middle" y={phone ? 5 : 7} className="is-strong" style={{fontSize:phone ? 15 : 20}}>{mode === 0 && !phone && "Index "}{i}</text>
            </>;
            const active = !game.won && (round === 0 || (round === 1 && lower && aim.kind === "copy") ||
              (round === null && !!hand.pick && (mode === 0 || (growth?.copied != null) === lower && i === (growth?.copied ?? growth?.size) && i < letters.length)));
            return active ? <Press key={j} x={tag.x} y={tag.y} label={(lower ? "New row, " : "")+"Index "+i+", "+(value || "empty")} onPress={() => pick(i,lower)}>
              <rect x={-wide/2} y={14-h} width={wide} height={h} fill="transparent" />{words}
            </Press> : <g key={j} transform={`translate(${tag.x} ${tag.y})`} pointerEvents="none">{words}</g>;
          })}
          {m.slice(33,35).map((at,j) => <text key={j} x={at.x} y={at.y+(phone ? 5 : 7)} textAnchor="middle" className="is-strong" style={{fontSize:phone ? 14 : 20,fill:"#fff5d9"}}>
            {mode === 2 ? (j ? "b" : "a")+" · row "+(at.v+1) : (mode === 0 ? j ? "Index " : "Minute " : j ? "Copies " : "Appends ")+at.v}</text>)}
        </>}
      </Scene>
      <div className="ls-below">
        <div className="ls-row">
          {round === null && hand.controls}
          {round === 1 && !job.moved(row) && <button type="button" className="is-main" onClick={() => aim.kind === "switch" ? move(advanceGrowth(row)) : miss(-1)}>Use new row</button>}
          {round === 2 && !sent && <>
            <button type="button" disabled={!beads} onClick={() => pay(beads-1)}>Remove bead</button>
            <button type="button" disabled={beads>=8} onClick={() => pay(beads+1)}>Pack bead</button>
            <button type="button" className="is-main" onClick={() => send(true)}>Send squirrel</button>
          </>}
          {(game.won || game.lost) && <button type="button" onClick={game.leave}>Look around</button>}
        </div>
        <Says><p>{report}</p></Says>
      </div>
    </Lesson>
  </div>;
}
