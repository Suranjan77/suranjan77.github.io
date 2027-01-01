"use client";

import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import type { spec } from "./Explorer";
import { useMemo } from "react";
import { Choices, Handle, Lesson, More, Says, useNarrow } from "@/viz/kit/Lesson";
import { GROUP_IDS, GROUP_LABELS } from "./model";
import { hopper, hunts } from "./tide";

type State = Record<keyof typeof spec, number>;
type Props = { state: State; set: (patch: Partial<State>) => void; reset: () => void };
const pct = (x: number) => x > .9995 && x < 1 ? ">99.9%" : x > 0 && x < .0005 ? "<0.1%" : +(100 * x).toFixed(1) + "%";
const tips = [
  { title: "A small catch", prompt: "Follow the gold chute from the top down to the red grains.", observe: "About half the inlet feeds these gates. The catch can differ from half of 60." },
  { title: "A full load", prompt: "Compare the gold opening with the share of 500 grains caught.", observe: "The shares are close. A bigger sample usually gives a steadier share." },
  { title: "Tall adults", prompt: "The gates are still 16 cm apart. Follow them back uphill.", observe: "Only a narrow inlet feeds the tall end. Fewer grains reach these gates." },
  { title: "The shorter side", prompt: "Compare this inlet with the one feeding 180 to 196 cm.", observe: "More of the inlet feeds this equally wide range." },
  { title: "Women only", prompt: "Follow the channels for women down to the same gates.", observe: "More channels lead left. The gates catch about a third of the women." },
  { title: "Nearly everyone", prompt: "Compare the gold opening with the whole inlet.", observe: "Some heights lie beyond this ruler, even with both gates wide open." },
];

export default function Tidefall({ state, set, reset }: Props) {
  const narrow = useNarrow(), { group, picks, lo, hi } = state;
  const { feed, grains, catchAt } = useMemo(() => hopper(group, picks), [group, picks]);
  const { count, share } = catchAt(lo, hi);
  const game = useGame("distributions-and-sampling", replay => hunts(replay).map(({ start, min, max, wins }, i) => ({
    name: ["Catch", "Narrow", "One pour"][i], start: () => set(start),
    goal: [`Pour down the sluice. Catch at least ${min} between the red gates.`, `Slide the gates as a pair. Catch at least ${min} of 500 through a 10 cm gap.`, `Line up the 12 cm gap. Catch ${min} to ${max} grains in one pour of 500.`][i],
    won: wins(count), lost: i === 2 && picks > 0 && !wins(count) && `Caught ${count}. Aim for an inlet near ${pct((min + 10) / 500)} to catch around ${min + 10}.`,
    why: `The gates took ${pct(share)} of the inlet. That predicts about ${Math.round(share * picks)} grains. You caught ${count}.`,
  })));
  const pair = game.at === 1 || game.at === 2, single = game.at === 2;
  const locked = game.won || game.lost || (single && picks > 0);
  const move = (key: "lo" | "hi", cm: number) => {
    if (locked) return;
    if (!pair) return set({ [key]: cm });
    const dx = Math.max(140 - lo, Math.min(200 - hi, Math.round(cm) - state[key]));
    set({ lo: lo + dx, hi: hi + dx });
  };
  const report = picks ? `Caught ${count} of ${picks} (${pct(count / picks)})` : "Ready to pour";
  return <Lesson game={game} tips={tips} reset={reset} ask="One grain is one adult. Drag the red gates to choose heights, then pour 20 more. How many will you catch?"
    working={<>
      <p>Each random place across the inlet leads to a height. The share below x is F(x). Running this backwards gives the height at a random place, F⁻¹(u).</p>
      <p>From {Math.min(lo, hi)} cm up to but excluding {Math.max(lo, hi)} cm, the difference in F is {pct(share)}. This width is the area under the density curve over that range. A single height has zero area.</p>
      <p>Each channel ends in a 1 cm bin. Counts use exact heights, including any outside the ruler in the total. The normal curves use <a href="https://www.cdc.gov/nchs/data/series/sr_03/sr03-050.pdf">US adult survey data, Table 7</a>. Women average 161.2 cm and men 175.1 cm. Everyone mixes them equally.</p>
    </>}>
    <Scene lesson="distributions-and-sampling" size={narrow ? [360, 500] : [1000, 500]} onRest={game.rest} input={[+narrow, lo, hi, ...feed, ...grains, +game.won]}
      label={`Gates at ${lo} and ${hi} cm. Expected share ${pct(share)}. ${report}.`}>
      {([a, b, ruler, start, end, tray], moving) => <>
        <text style={{ fontSize: narrow ? 15 : undefined }} x={tray.x} y={start.y - 54} textAnchor="middle" className="is-strong">Gold inlet · {pct(share)}</text>
        <path d={`M${start.x} ${start.y + 9}v12H${end.x}v-12`} fill="none" stroke="#fff9df" strokeWidth="2" />
        {[140, 150, 160, 170, 180, 190, 200].map(cm => <text style={{ fontSize: narrow ? 15 : undefined }} key={cm} x={ruler.x + ruler.v * (cm - 140)} y={ruler.y + 3} textAnchor="middle" className="is-strong">{cm}{cm === 200 && " cm"}</text>)}
        <text style={{ fontSize: narrow ? 15 : undefined }} x={tray.x} y={tray.y + 7} textAnchor="middle" className="is-strong">{moving && !game.won ? "Pouring…" : report}</text>
        {(["lo", "hi"] as const).map((key, i) => {
          const m = i ? b : a;
          const word = <text textAnchor="middle" y={narrow ? 5 : 7} className="is-strong" style={{ fontSize: narrow ? 15 : undefined, fill: "#fffaf0" }}>{!locked && "↔ "}{m.v}</text>;
          return locked ? <g key={key} transform={`translate(${m.x} ${m.y})`}>{word}</g> :
            <Handle key={key} x={m.x} y={m.y} hit={27} axis="x" label={i ? "Second gate" : "First gate"} now={state[key]} text={state[key] + " cm"} min={140} max={200}
              onStep={dx => move(key, state[key] + dx)} onDrag={p => move(key, 140 + (p.x - ruler.x) / ruler.v)}>{word}</Handle>;
        })}
      </>}
    </Scene>
    <div className="ls-below"><div className="ls-row">
      {(game.won || game.lost) && <button type="button" onClick={game.leave}>Explore freely</button>}
      {game.at !== 1 && !game.won && !game.lost && <button type="button" className="is-main" disabled={locked || picks >= 500} onClick={() => set({ picks: single ? 500 : picks + 20 })}>{single ? "Pour 500" : "Pick 20 more"}</button>}
      {pair && !game.won && !game.lost && [-1, 1].map(dx => <button type="button" key={dx} disabled={locked || (dx < 0 ? lo <= 140 : hi >= 200)} onClick={() => move("lo", lo + dx)}>Shift {dx < 0 ? "left" : "right"}</button>)}
    </div>
      <Says><p>{hi === lo ? "The gates meet. No inlet feeds them." : <>The gold width predicts <strong>{pct(share)}</strong>{picks > 0 && `, about ${Math.round(picks * share)} of ${picks}`}. {pair ? "Follow the red rails uphill." : report + "."}</>}</p></Says>
    </div>
    {(game.at === null || (game.at === 0 && !locked)) && <More>
      {game.at === null && <><Choices label="Who is being picked" options={GROUP_IDS.map(id => GROUP_LABELS[id])} value={group} onChange={group => set({ group })} />
      <div className="ls-row"><button type="button" onClick={() => set({ picks: 500 })}>Pick 500 in all</button><button type="button" onClick={() => set({ picks: 0 })}>Send everyone away</button></div></>}
      {(["lo", "hi"] as const).map((key, i) => <div className="ls-row" key={key}>{i ? "Second" : "First"} gate
        {[-1, 1].map(dx => <button key={dx} type="button" aria-label={`${i ? "Second" : "First"} gate ${dx < 0 ? "down" : "up"} one centimetre`} disabled={state[key] === (dx < 0 ? 140 : 200)} onClick={() => move(key, state[key] + dx)}>{dx < 0 ? "−" : "+"}1 cm</button>)}
      </div>)}
    </More>}
  </Lesson>;
}
