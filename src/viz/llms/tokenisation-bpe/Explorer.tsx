"use client";

import { Notebook } from "@/viz/kit/Notebook";
import { useView } from "@/viz/kit/useView";
import { encode, train, type Candidate } from "./experiment";
import "./seams.css";

const initial = { corpus: "low low lower", sample: "lower slowly", passes: 0, inspect: 0 };
const examples = [initial, { ...initial, passes: 1 }, { ...initial, passes: 3 }, { ...initial, corpus: "1024 1024 104", sample: "1042", passes: 2 }];
const limit = (text: string) => Array.from(text.replace(/[\r\n]/g, "")).slice(0, 36).join("");
function read(params: URLSearchParams) {
  const preset = examples[Number(params.get("step")) - 1] ?? initial;
  const corpus = limit(params.get("corpus") ?? preset.corpus);
  const integer = (key: string, fallback: number) => {
    const value = Number(params.get(key) ?? fallback);
    return Number.isInteger(value) && value >= 0 && value < 36 ? value : fallback;
  };
  return { corpus, sample: limit(params.get("sample") ?? preset.sample),
    passes: Math.min(integer("passes", preset.passes), Math.max(0, Array.from(corpus).length - 1)), inspect: integer("inspect", 0) };
}
const visible = (s: string) => s.replaceAll(" ", "␣");
const pairName = (c: Candidate) => c.pair.map(visible).join(" + ");

function Strip({ tokens, choice }: { tokens: string[]; choice?: Candidate }) {
  const ends = new Set<number>();
  let count = 0;
  for (const t of tokens) { count += Array.from(t).length; ends.add(count); }
  if (!count) return <p>Empty text</p>;
  return <div className="bpe-strip" role="img" aria-label={tokens.map(visible).join(" · ")}>
    {Array.from(tokens.join("")).map((symbol, i) => {
      const seam = i + 1;
      const hit = choice?.seams.includes(seam);
      const used = choice?.consumed.includes(seam);
      return <span key={i} data-end={ends.has(seam)} aria-hidden="true">
        {visible(symbol)}
        {hit && <b className="bpe-count">⌒</b>}
        {hit && <b className="bpe-join">{used ? "∪" : "×"}</b>}
        <small>{seam}</small>
      </span>;
    })}
  </div>;
}

export default function Explorer() {
  const [s, change] = useView(read, "fragment");
  const { tokens, rules, options } = train(s.corpus, s.passes);
  const choice = options[s.inspect] ?? options[0];
  const winner = options[0];
  const result = encode(s.sample, rules);
  return <Notebook question="Which character pairs can merge in the same pass?" reset={() => change(initial)}
    controls={<>
      {winner && <fieldset><legend>Inspect adjacent pairs · most frequent first</legend>
        <div className="nb-row bpe-options">{options.map((item, i) => <button key={i} aria-pressed={choice === item} onClick={() => change({inspect:i})}>{pairName(item)} · {item.seams.length}</button>)}</div>
      </fieldset>}
      <p>Inspect any pair. Training always merges the first pair in the list. Ties go to the earliest occurrence.</p>
      <label className="nb-stack">Apply these rules to new text
        <input value={s.sample} onChange={e => change({ sample: limit(e.target.value) })}/>
      </label>
      <div className="nb-row" aria-label="Encoded tokens">{result.map((t,i) => <span className="bpe-piece" key={i}>{visible(t)}</span>)}{!result.length && "Empty text"}</div>
    </>}
    reading={choice ? <p>{pairName(choice)} occurs at {choice.seams.length} seams. A left-to-right pass can join {choice.consumed.length} of them, after positions {choice.consumed.join(", ")}.</p> : <p>No adjacent tokens remain. Undo a merge or edit the text.</p>}
    working={<>
      <p>Start with Unicode code points, including spaces. Count each adjacent ordered pair, even if it shares a symbol with the previous pair. Replace the winning pair from left to right, skipping symbols already consumed. Recount after each pass.</p>
      <p>The second line uses only the rules learned above, in rank order. This character example keeps the original spelling without Unicode normalisation. Byte-level tokenisers start with bytes, so a single character can span several tokens.</p>
    </>}>
    <div className="nb-stack">
      <label className="nb-stack">Training text · {tokens.length} tokens
        <input value={s.corpus} onChange={e => change({ corpus: limit(e.target.value), passes: 0, inspect: 0 })} />
      </label>
      <small>Up to 36 code points per line. Copied links include both texts.</small>
      <Strip tokens={tokens} choice={choice}/>
      <div className="nb-row">
        <button disabled={!winner} onClick={() => change({ passes: s.passes + 1, inspect: 0 })}>Merge {winner ? pairName(winner) : "pair"}</button>
        <button disabled={!rules.length} onClick={() => change({ passes: s.passes - 1, inspect: 0 })}>Undo merge</button>
        <button onClick={() => change({ corpus: "aaaa", passes: 0, inspect: 0 })}>Try aaaa</button>
      </div>
      <div className="nb-row"><span>⌒ counted</span><span>∪ can join</span><span>× shared symbol</span><span>␣ space</span></div>
      <p><strong>Learned rules</strong> · {rules.length ? rules.map((rule,i) => (i+1) + ". " + pairName(rule)).join(" → ") : "None yet"}</p>
    </div>
  </Notebook>;
}
