"use client";

import { Handle, Lesson, More, Press, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import { tokensForBudget } from "./experiment";
import { first, input, safe, score, vessels } from "./tide";
import type { spec } from "./Explorer";

type State = Record<keyof typeof spec, number>;
const sentence = ["The", "cat", "barked", "(end)"];
/** What else the model thought possible. The rest of the chance is shared equally between these. */
const others = [["dog", "car", "sky"], ["sat", "slept", "ran"], ["at", "again", "loudly"]];
const keys = ["b", "c", "end"] as const;
const f = (x: number) => x.toFixed(2);
const percent = (p: number) => `${Math.round(p * 100)}%`;
const quoted = (word: string) => word === "(end)" ? "the end" : `“${word}”`;
const tips = [
  { title: "One word ahead", prompt: "The model has read “The”. Open the next shutter, then the last one.", observe: "It gave “barked” only 5%. That surprise pours in the most oil. The end also costs oil." },
  { title: "Half the chance", prompt: "Look at the white starting line for cat. Open the valve.", observe: "Going from 50% to 25% adds 0.69 nats of oil. Sharing over three wicks adds 0.23 each. The two blanks have no pipe." },
];

export default function Tidefall({ s, set, reset, valve, open }: { valve: boolean; open: (value: boolean) => void; s: State; set: (patch: Partial<State>) => void; reset: () => void }) {
  const narrow = useNarrow(), chances = [s.b, s.c, s.end], cells = s.pad ? 6 : 4;
  const probabilities = [...chances, 0, 0], live = score(chances, !!s.masked), base = score(first, !!s.masked);
  const shared = valve && s.seen === 3 && !s.masked;
  const selected = Math.min(s.selected, Math.max(0, s.seen-1)), chance = chances[selected], word = sentence[selected+1];
  const uncover = () => { open(false); set({ seen: s.seen+1, selected: s.seen }); };
  const game = useGame("next-token-training", replay => vessels(replay).map(({ start, limit }, i) => {
    const [b, c, end] = start, won = safe(chances, s.seen, shared, !!s.masked, limit);
    const rare = start.indexOf(Math.min(...start));
    return {
      name: ["Light", "Lower", "One pour"][i],
      start: () => { open(false); set({ b, c, end, selected: 0, seen: i ? 3 : 1, pad: +(i === 1), masked: 0 }); },
      goal: [
        "Light all three wicks. Open the shutters in order, then turn the valve to share the oil.",
        "Keep the shared oil at or below 1 nat, marked in gold. Raise the chance of a surprising word, then open the valve.",
        "Stay below the gold points at 1.2 nats. Choose one word to gain 20 percentage points, then pour.",
      ][i],
      won,
      lost: i === 2 && shared && !won && `The oil reached ${f(live.mean!)} nats, above ${limit}. Adding 20 points to 5% multiplies the chance by 5. Adding them to 40% only multiplies it by 1.5.`,
      why: i === 2 ? `Raising ${quoted(sentence[rare+1])} from 5% to 25% removed ln 5 ≈ 1.61 nats. The level fell to ${f(live.mean ?? 0)}.`
        : `${f(live.sum)} nats shared across three predictions gives ${f(live.mean ?? 0)} each.${i ? " Blanks have no wick and take no share." : " A smaller chance poured in more oil."}`,
    };
  }));
  const last = game.at === 2, limit = game.at === null ? 0 : vessels(game.replay)[game.at].limit;
  const change = (i: number, value: number) => { if (game.won) game.leave(); open(false); set({ selected: i, [keys[i]]: value }); };
  const pour = () => {
    if (game.won) game.leave();
    if (last) set({ [keys[selected]]: chance+.2 });
    open(!shared);
  };
  const result = live.mean === null ? "No words count. There is no mean." : shared ? `${f(live.sum)} ÷ 3 = ${f(live.mean)} nats per word.`
    : s.seen ? `After “${sentence.slice(0, selected+1).join(" ")}” the chance of ${quoted(word)} was ${percent(chance)}. Cost ${f(live.terms[selected]!)} nats.` : "The model reads “The” first.";
  return <Lesson game={game} tips={tips} reset={() => { open(false); reset(); }}
    ask="The model reads “The” and guesses the next word. Open the shutters. A bigger surprise pours in more oil."
    working={<>
      <p>The cost of one word is −ln p, where p is the chance the model gave to the word that really came. A chance of 100% costs 0. Halving any chance adds ln 2 ≈ 0.69.</p>
      <table><thead><tr><th>The model reads</th><th>Next word</th><th>Chance</th><th>Cost</th></tr></thead><tbody>{live.terms.slice(0, cells - 1).map((term, i) => <tr key={i}>
        <td>{i < 3 ? sentence.slice(0, i + 1).join(" ") : "(blank)"}</td><td>{sentence[i + 1] ?? "(blank)"}</td><td>{i < 3 ? probabilities[i].toFixed(2) : "none"}</td><td>{term === null ? "not counted" : term.toFixed(3)}</td></tr>)}</tbody></table>
      {live.mean === null ? <p>No word counts, so there is no average.</p> : <p>The average is {live.sum.toFixed(3)} ÷ {live.count} = {live.mean.toFixed(3)} nats per word, {(live.mean - base.mean!).toFixed(3).replace("-", "−")} from the opening. Its perplexity is e to that power, {live.perplexity!.toFixed(2)}, about as unsure as a free choice between that many words.</p>}
      <p>While training, the model always gets the real words so far, including any that surprised it. Blanks only fill up space and are not counted. The end of the text is a real target.</p>
      <p>For {quoted(word)} the other three choices ({others[selected].join(", ")}) each get one third of the remaining chance, about {((1-chance)*100/3).toFixed(2)}%. These probabilities are examples. Oil height measures cost in nats. The white lines mark the original individual costs. Each long tick is one nat.</p>
    </>}>

    <Scene lesson="next-token-training" size={narrow ? [360, 427] : [1000, 490]} onRest={game.rest}
      input={input(narrow, chances, s.seen, selected, !!s.masked, !!s.pad, shared, limit, game.won)}
      label={result+" "+chances.slice(0,s.seen).map((p,i) => sentence[i+1]+" "+percent(p)+", "+(s.masked ? "skipped" : f(live.terms[i]!)+" nats")).join(". ")}>
      {marks => <g textAnchor="middle">
        {keys.map((key, i) => {
          const [cap, shutter, surface, bottom] = marks.slice(i*4, i*4+4);
          const seen = i < s.seen, active = i === selected && seen, next = i === s.seen, can = (next || seen) && !(last && shared);
          const title = seen ? sentence[i+1] : next ? "Open" : "?";
          const text = <text className="is-strong" dy=".33em" style={{ fontSize: narrow ? 16 : 26, fill: seen ? "#252a23" : "#fff6df" }}>{title}</text>;
          return <g key={key}>
            {can ? <Press label={seen ? "Select "+title : "Uncover next word"} x={cap.x} y={cap.y} pressed={seen ? active : undefined} onPress={seen ? () => set({selected: i}) : uncover}>
              <rect x={narrow ? -42 : -104} y="-24" width={narrow ? 84 : 208} height="48" fill="transparent" />{text}
            </Press> : <g transform={`translate(${cap.x} ${cap.y})`}>{text}</g>}
            {seen && <text x={cap.x} y={shutter.y+5} className="is-strong ls-halo" style={{ opacity: shutter.v > .9 ? 1 : 0 }}>{percent(chances[i])}</text>}
            {seen && <text x={bottom.x+(i===1 ? (narrow ? 28 : 54) : 0)} y={bottom.y+(narrow ? 26 : 35)} className="is-strong ls-halo">{s.masked ? "skip" : f(surface.v)}</text>}
            {seen && !shared && !s.masked && !last && <Handle x={surface.x} y={surface.y} axis="y" hit={narrow ? 22 : 30} label={"Chance of "+title} now={Math.round(chances[i]*100)} text={percent(chances[i])} min={1} max={100}
              onDrag={p => change(i,Math.exp((p.y-bottom.y)/bottom.v))} onStep={(_,dy) => change(i,chances[i]+dy*.01)}>
              <text className="is-strong ls-halo" dy=".05em">↕</text>
            </Handle>}
          </g>;
        })}
        {s.seen===3 && !s.masked && !(last && shared) && <Press label={shared ? "Close valve" : "Open valve"} x={marks[12].x} y={marks[12].y} onPress={pour}>
          <circle r="26" fill="transparent" />
        </Press>}
        {s.pad && marks.slice(13).map((m,i) => <text key={i} x={m.x} y={m.y+5} className="is-strong" style={{fontSize:narrow?13:16}}>blank</text>)}
      </g>}
    </Scene>
    <div className="ls-below">
      <div className="ls-row">
        {s.seen < 3 ? <button type="button" className="is-main" onClick={uncover}>Open next shutter</button>
          : <button type="button" className="is-main" disabled={!!s.masked || (last && shared)} onClick={pour}>{last && shared ? "Poured" : shared ? "Separate" : last ? "Boost " + word + " and pour" : "Share the oil"}</button>}
        {!last && !!s.seen && !s.masked && <><button type="button" disabled={chance<=.01} onClick={() => change(selected,chance/2)}>{chance > .01 && Math.round(chance*100)%2 ? `Half ≈ ${percent(Math.round(chance*50)/100)}` : "Halve"}</button>
          <button type="button" disabled={chance>=1} onClick={() => change(selected,chance*2)}>{chance > .5 ? "To 100%" : "Double"}</button></>}
      </div>
      <Says><p>{result} {game.at === null && !s.masked && !shared && !!s.seen && "Drag a wick down to raise its chance."}
        {game.at === 1 && shared && live.mean !== null && live.mean > 1 && " Separate the oil and raise a chance to bring the level down."}</p></Says>
    </div>
    <More>
      <div style={{ maxHeight:"52vh", overflow:"auto", display:"grid", gap:8 }}>
        {game.at !== null && <button type="button" onClick={game.leave}>Explore all the controls</button>}
        {s.seen>0 && !last && <Range label={"Chance of "+word} value={chance} min={.01} max={1} step={.01} format={percent} onChange={n => change(selected,n)} />}
        <button type="button" aria-pressed={!!s.pad} onClick={() => set({ pad: 1-s.pad })}>Add blanks after the end</button>
        <button type="button" aria-pressed={!!s.masked} onClick={() => { game.leave(); open(false); set({ masked: 1-s.masked }); }}>Count no words</button>
        <div><Range label="Size of the model, billions of numbers" value={s.size} min={1} max={10} step={.5} onChange={size => set({ size })} />
        <p>With one fixed computing budget (120 billion billion steps), a model this big can read about {f(tokensForBudget(s.size))} billion words or pieces. Twice the size leaves half the reading.</p></div>
      </div>
    </More>
  </Lesson>;
}
