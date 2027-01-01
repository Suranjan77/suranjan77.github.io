"use client";

import { useState } from "react";
import { Lesson, More, Press, Says, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import { encode, train, type Candidate } from "./experiment";
import { input, jobs } from "./tide";
import styles from "./strip.module.css";

type State = { corpus: string; sample: string; passes: number; inspect: number; at: number };
const limit = (text: string) => Array.from(text.replace(/[\r\n]/g, "")).slice(0, 36).join("");
const visible = (s: string) => s.replaceAll(" ", "␣");
const pairName = (c: Candidate) => c.pair.map(visible).join(" + ");
const tips = [
  { title: "Start from characters", prompt: "Press the stud between l and o.", observe: "Three clasps come down together. The first pair wins a tie." },
  { title: "One socket per letter", prompt: "The l and o blocks are joined. Try aaaa and press the middle stud.", observe: "Three clasps match. The middle one needs a socket taken by the first." },
  { title: "Use the rules again", prompt: "Open Other text and change the new text.", observe: "The press uses the three rules in order, even if other pairs are more common here." },
  { title: "Digits have seams too", prompt: "Open Other text and compare 1042 with the two rules.", observe: "10 fits the first clasp. The next rule joins 10 to 2, so 1042 stays in three pieces." },
];

export default function Tidefall({ s, change, reset }: { s: State; change: (patch: Partial<State>) => void; reset: () => void }) {
  const narrow = useNarrow(), letters = Array.from(s.corpus);
  const { tokens, rules, options } = train(s.corpus, s.passes), result = encode(s.sample, rules);
  const winner = options[0], choice = options[s.inspect] ?? winner;
  const [stock, load] = useState(1);
  const fresh = { passes: 0, inspect: 0, at: 0 };
  const game = useGame("tokenisation-bpe", replay => jobs(replay).map(({ corpus, target }, i) => {
    const needed = corpus.length - target, run = s.corpus === corpus && s.passes === 1;
    const jam = choice?.seams.includes(s.at) && !choice.consumed.includes(s.at);
    return {
      name: ["Bind", "Jam", "Supply"][i],
      start: () => { load(1); change({ corpus, ...fresh }); },
      goal: [
        `Bind the repeated pair in one stroke to leave ${target} pieces.`,
        "Free the press. Tap a stud where a clasp would hit a socket already taken on its left.",
        "Set out one spare for each clasp that will close. A socket can take only one leg. Then fire the press.",
      ][i],
      won: i === 1 ? s.corpus === corpus && !s.passes && !!jam : run && tokens.length === target && (i === 0 || stock === needed),
      lost: i === 2 && run && stock !== needed && `You set out ${stock}. Of ${rules[0].seams.length} matches, only ${needed} fit from left to right.`,
      why: i === 1 ? `Stud ${s.at} shares its left block with stud ${s.at - 1}. Only ${needed} of the ${choice?.seams.length} clasps fit.`
        : `${needed} clasps each joined two blocks. That took ${corpus.length} pieces down to ${target}.`,
    };
  }));
  const supply = game.at === 2, blind = supply && !s.passes;
  const high = narrow ? Math.max(360, 88 + 130 * Math.ceil(letters.length / 7)) : 500;
  const describe = choice ? `${pairName(choice)} occurs ${choice.seams.length === 1 ? "once" : choice.seams.length + " times"}.${blind ? "" : ` ${choice.consumed.length} can close.`}` : "";
  const pick = (at: number) => {
    if (game.won || game.lost) game.leave();
    change({ at, inspect: options.findIndex(o => o.seams.includes(at)) });
  };
  const last = rules.at(-1);
  return <Lesson game={game} reset={reset} tips={tips}
    ask="Press a stud to try a clasp on every matching pair. Bind the commonest pair to make longer tokens."
    working={<>
      <p>Each block starts as one Unicode code point. ␣ is a space. Ties go to the first pair seen. Count all matches, then bind from the left, skipping any token already used in this pass.</p>
      <table><thead><tr><th>Pair</th><th>Seen</th><th>Fit</th></tr></thead><tbody>{options.map((o, i) =>
        <tr key={i}><td style={{ overflowWrap: "anywhere" }}>{pairName(o)}</td><td>{o.seams.length}</td><td>{o.consumed.length}</td></tr>)}</tbody></table>
      <p>The press learns one rule per stroke. Other text uses these rules in order without counting again. Many real tokenisers start with bytes, so even one character can take several pieces.</p>
    </>}>
    <Scene lesson="tokenisation-bpe" size={[narrow ? 360 : 1000, high]} onRest={game.rest}
      input={input(narrow, s.corpus, s.passes, s.inspect, game.won, blind || (game.at === 1 && !s.at), supply ? stock : 0, s.at)}
      label={`${tokens.length} tokens. ${tokens.map(visible).join(", ")}. ${describe}`}>
      {marks => <g textAnchor="middle">
        {letters.map((letter, i) => {
          const p = marks[2*i], stud = marks[2*i+1], item = options.find(o => o.seams.includes(i+1));
          if (!p || !stud) return null;
          return <g key={i}>
            <text x={p.x} y={p.y} dy=".34em" className="is-strong" style={{ fontSize: narrow ? 23 : 32 }}>{visible(letter)}</text>
            {item && <Press x={stud.x} y={stud.y} label={`Stud ${i+1}, ${pairName(item)}, ${item.seams.length} matches`} pressed={s.at === i+1} onPress={() => pick(i+1)}>
              <rect width={narrow ? 44 : 55} height={narrow ? 77 : 108} x={narrow ? -22 : -27.5} y={narrow ? -55 : -86} fill="transparent" />
              {s.at === i+1 && <circle r="15" stroke="white" strokeWidth="3" fill="none" />}
              {marks[2*i+2]?.y > p.y && <text y={24} className="ls-halo">↵</text>}
            </Press>}
          </g>;
        })}
        {!letters.length && <text x={narrow ? 180 : 500} y={195} className="ls-halo">Add letters in Other text</text>}
      </g>}
    </Scene>
    <div className="ls-below">
      <div className="ls-row">
        {blind && <><button type="button" aria-label="Remove a spare clasp" disabled={stock === 1} onClick={() => load(stock-1)}>−</button><strong>{stock} {stock === 1 ? "spare" : "spares"}</strong><button type="button" aria-label="Add a spare clasp" disabled={stock === 5} onClick={() => load(stock+1)}>+</button></>}
        {game.at !== 1 && <button type="button" className="is-main" disabled={!winner || (game.at !== null && !!s.passes)}
          onClick={() => change({ ...fresh, passes: s.passes+1 })}>{supply ? "Fire press" : winner && pairName(winner).length <= 14 ? "Bind " + pairName(winner) : "Bind commonest"}</button>}
        {game.at === null && <><button type="button" disabled={!last} onClick={() => change({ ...fresh, passes: rules.length-1 })}>Undo</button>
          <button type="button" onClick={() => change({ ...fresh, corpus: "aaaa" })}>Try aaaa</button></>}
      </div>
      <Says><p style={{ overflowWrap: "anywhere" }}>{last && !s.at ? `${last.consumed.length} of ${last.seams.length} clasps closed. ${tokens.length} pieces remain. ` : null}
        {game.at === 1 && !s.at ? "Trace each pair from the left. Which block gets claimed twice?" : choice ? <>{describe} {!blind && choice.consumed.length < choice.seams.length ? "A crossed clasp shares a block with its left neighbour." : choice !== winner ? `${pairName(winner)} comes first.` : ""}</> : letters.length ? "All joined." : "The press is empty."}</p></Says>
    </div>
    <More label="Other text">
      {game.at !== null && <button type="button" onClick={game.leave}>Explore all the controls</button>}
      <div className={styles.texts} style={{ gridColumn: "1 / -1", maxHeight: "38vh", overflow: "auto", overflowWrap: "anywhere" }}>
        <div><label>Text the rules are learnt from<input value={s.corpus} onChange={e => { game.leave(); change({ corpus: limit(e.target.value), passes: 0, inspect: 0, at: 0 }); }} /></label>
          <ol className={styles.rules} aria-label="Rules learnt so far">{rules.length ? rules.map((rule, i) => <li key={i}><b>{i + 1}.</b> {pairName(rule)}</li>) : <li>No rules yet. Bind a pair first.</li>}</ol></div>
        <div><label>New text, cut with those rules<input value={s.sample} onChange={e => change({ sample: limit(e.target.value) })} /></label>
          <ul className={styles.pieces} aria-label="Pieces of the new text">{result.length ? result.map((t, i) => <li key={i}>{visible(t)}</li>) : <li>Empty</li>}</ul></div>
      </div>
      <div className="ls-row" style={{ maxHeight: 120, overflow: "auto", overflowWrap: "anywhere" }}>{options.slice(0, 6).map((o, i) => <button type="button" key={i} aria-pressed={choice === o} onClick={() => pick(o.seams[0])}>{pairName(o)} × {o.seams.length}</button>)}</div>
      <small>Up to 36 letters each. A copied link includes both texts.</small>
    </More>
  </Lesson>;
}
