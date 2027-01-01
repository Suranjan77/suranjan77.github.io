"use client";

import { Lesson, Press, Says, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import type { spec } from "./Explorer";
import { deliveries, mail } from "./tide";
import { rendezvous } from "./model";

const names = ["A", "B"];
const tips = [
  { title: "Two senders", prompt: "Let them try. Watch where the letters stop.", observe: "Both shutters are closed. Neither machine can finish sending, so neither reaches its second instruction." },
  { title: "One open shutter", prompt: "Find A’s red seal at B. Send the second letter.", observe: "B took the first letter. Now A has opened its shutter for the reply." },
];

type State = Record<keyof typeof spec, number>;

export default function Tidefall({ state, set, reset }: { state: State; set: (patch: Partial<State>) => void; reset: () => void }) {
  const narrow = useNarrow(), { a,b,turn } = state;
  const { plans, sender, arrived, stuck } = mail(a,b,turn);
  const game = useGame("messages", replay => deliveries(replay).map(({ sender:first, need, ...start }, i) => ({
    name: ["First post", "Empty rail", "Express"][i],
    start: () => set({ ...start,turn:0 }),
    goal: [`Get ${names[first]}’s letter through first. Tap the plan on the other house to open its shutter.`,
      `Both shutters are open, but nobody sends. Deliver both letters, starting with ${names[first]}’s.`,
      `Set both plans before dispatch. Deliver both letters in one run, with ${names[1-first]} sending the reply.`][i],
    won: sender===first && arrived>=need,
    lost: i===2 && !!turn && (stuck || sender!==first) && (stuck ?
      `0 of 2 arrived. Both tried to ${plans[0][0]} first. Reverse one plan.` :
      `2 of 2 arrived, but ${names[first]} sent the reply. Put send first at ${names[first]} and receive first at ${names[1-first]}.`),
    why: `${names[first]} sent into ${names[1-first]}’s open shutter. ${arrived===1 ? "Both can now move to line 2." : "They exchanged roles for the reply."}`,
  })));
  const final = game.at===2, locked = final && !!turn;
  const act = (patch: Partial<State>) => {
    if (locked) return;
    if (game.won) game.leave();
    set(patch);
  };
  const flip = (i: number) => act(i ? { b:1-b,turn:0 } : { a:1-a,turn:0 });
  return <Lesson game={game} tips={tips} reset={reset}
    ask="Two post houses share one rail. Let them try, then tap a plan to reverse its order."
    working={<>
      <table><thead><tr><th>A first</th><th>B first</th><th>Result</th></tr></thead><tbody>
        {([["send","send"],["send","receive"],["receive","send"],["receive","receive"]] as const).map(pair =>
          <tr key={pair.join()}><td>{pair[0]}</td><td>{pair[1]}</td><td>{rendezvous(pair).size ? "Both can finish" : "Both wait"}</td></tr>)}
      </tbody></table>
      <p>A send and a receive finish together. Neither house can store a letter on the rail and move on. If both wait for each other, the plans cannot advance. This is deadlock. A buffer in a real system can hide it until a larger message arrives.</p>
    </>}>
    <Scene lesson="messages" input={[+narrow,a,b,turn,+game.won]} onRest={game.rest} size={narrow ? [360,476] : [1000,480]}
      label={`A will ${plans[0].join(", then ")}. B will ${plans[1].join(", then ")}. ${arrived} of two delivered. ${stuck ? "Both waiting." : ""}`}>
      {(m,moving) => <g textAnchor="middle">
        {plans.map((plan,i) => {
          const plate=m[3*i], roof=m[3*i+1], r=narrow ? 46 : 108;
          return <g key={i}>
            <text x={roof.x} y={roof.y+4} className="is-strong ls-halo">{names[i]} · {roof.v===2 ? "done" : roof.v ? "receive" : "send"}</text>
            <Press x={plate.x} y={plate.y} label={`Plan of machine ${names[i]}: ${plan.join(", then ")}. Reverse order`} onPress={() => flip(i)}>
              <rect className="ls-hit" x={-r} y="-42" width={r*2} height="102" />
              {plan.map((act,k) => <text key={act} y={-14+k*28} className={Math.floor(m[6].v)===k ? "is-strong" : undefined}>{k+1}. {act}</text>)}
            </Press>
          </g>;
        })}
        <text x={m[6].x} y={m[6].y} className="is-strong ls-halo">{stuck && !moving ? "Both waiting" : `${Math.floor(m[6].v)} of 2 in`}</text>
      </g>}
    </Scene>
    <div className="ls-below">
      <button className="is-main" type="button" disabled={locked} onClick={() => act({ turn:final ? 2 : stuck || turn===2 ? 0 : turn+1 })}>{final ? "Dispatch both" : stuck ? "Try again" : turn===2 ? "Again" : turn ? "Second letter" : "Let them try"}</button>
      <Says><p>{stuck ? a ? "Both wait at open shutters. Nobody sends. Reverse one plan." : "The letters meet. Neither house will receive until it finishes sending. Reverse one plan." :
        arrived===2 ? "Both letters arrived. Each send met a receive." : arrived===1 ? `${names[sender!]} sent first. Both plans have moved to line 2.` :
        "A red seal belongs to A, a blue one to B. A letter can leave only when the other house receives."}</p></Says>
    </div>
  </Lesson>;
}
