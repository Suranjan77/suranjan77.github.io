"use client";

import { Figure, Lesson, More, Press, Says, useNarrow } from "@/viz/kit/Lesson";
import { useView } from "@/viz/kit/useView";
import { encode, train, type Candidate } from "./experiment";
import styles from "./strip.module.css";

const initial = { corpus: "low low lower", sample: "lower slowly", passes: 0, inspect: 0, at: 0 };
const examples = [initial, { ...initial, passes: 1 }, { ...initial, passes: 3 }, { ...initial, corpus: "1024 1024 104", sample: "1042", passes: 2 }];
const limit = (text: string) => Array.from(text.replace(/[\r\n]/g, "")).slice(0, 36).join("");
/** `at` is the seam that was pressed. It is 0 until one is. */
function read(params: URLSearchParams) {
  const preset = examples[Number(params.get("step")) - 1] ?? initial;
  const corpus = limit(params.get("corpus") ?? preset.corpus);
  const integer = (key: string, fallback: number) => {
    const value = Number(params.get(key) ?? fallback);
    return Number.isInteger(value) && value >= 0 && value < 36 ? value : fallback;
  };
  return { corpus, sample: limit(params.get("sample") ?? preset.sample),
    passes: Math.min(integer("passes", preset.passes), Math.max(0, Array.from(corpus).length - 1)),
    inspect: integer("inspect", 0), at: integer("at", 0) };
}
const visible = (s: string) => s.replaceAll(" ", "␣");
const pairName = (c: Candidate) => c.pair.map(visible).join(" + ");
const times = (n: number) => n === 1 ? "once" : n === 2 ? "twice" : `${n} times`;

export default function Explorer() {
  const [s, change] = useView(read, "fragment");
  const narrow = useNarrow();
  const { tokens, rules, options } = train(s.corpus, s.passes);
  const winner = options[0];
  const choice = options[s.inspect] ?? winner;
  const letters = Array.from(s.corpus);
  const result = encode(s.sample, rules);

  const perRow = narrow ? 9 : Math.max(14, Math.min(18, letters.length));
  const tile = narrow ? 39 : 1000 / perRow, left = narrow ? 5 : (1000 - tile * Math.min(perRow, letters.length)) / 2;
  const high = narrow ? 44 : 62, head = narrow ? 10 : 14, gap = head + high + (narrow ? 24 : 30);
  // Lines break after a space where they can, so a word stays whole.
  const lines: { from: number; to: number }[] = [];
  while ((lines.at(-1)?.to ?? 0) < letters.length) {
    const from = lines.at(-1)?.to ?? 0, end = Math.min(letters.length, from + perRow);
    const space = end < letters.length ? letters.slice(from, end).lastIndexOf(" ") + 1 : 0;
    lines.push({ from, to: space ? from + space : end });
  }
  // A seam is the number of letters before it. The end of a line keeps its seam.
  const place = (seam: number) => {
    const row = Math.max(0, lines.findIndex(line => seam <= line.to));
    return { x: left + (seam - (lines[row]?.from ?? 0)) * tile, y: head + row * gap };
  };
  const ends: number[] = [];
  tokens.reduce((sum, token) => { ends.push(sum + Array.from(token).length); return ends.at(-1)!; }, 0);
  const inset = narrow ? 3 : 5;
  const cells = letters.map((_, i) => {
    const end = place(i + 1);
    return { x: end.x - tile, y: end.y, opens: i === 0 || ends.includes(i), closes: ends.includes(i + 1) };
  });

  const pressed = choice?.seams.includes(s.at) ? s.at : 0;
  const stuck = pressed > 0 && !choice!.consumed.includes(pressed);
  const blocked = choice ? choice.seams.length - choice.consumed.length : 0;
  const glue = () => change({ passes: s.passes + 1, inspect: 0, at: 0 });

  return <Lesson reset={() => change(initial)}
    ask="Which two neighbours sit side by side most often in this text? Press a gap to count that pair, then glue the commonest one."
    working={<>
      <p>Start with single characters, spaces included. Count every pair of neighbours, even when it shares a letter with the pair before. Glue the commonest pair from left to right and skip a letter that is already used. Then count again. Equal counts go to the pair that comes first.</p>
      <table><thead><tr><th>Pair</th><th>Seen</th><th>Can be glued in one go</th></tr></thead><tbody>{options.slice(0, 12).map((item, i) =>
        <tr key={i}><td>{pairName(item)}</td><td>{item.seams.length}</td><td>{item.consumed.length}</td></tr>)}</tbody></table>
      <p>Other text is cut with the same list of rules, in the same order. Nothing is counted again. Here one letter is one symbol (a Unicode code point). Many real models start from bytes, so one character can take several pieces.</p>
    </>}>
    <Figure size={[narrow ? 360 : 1000, head + (Math.max(1, lines.length) - 1) * gap + high + 28]}
      label={`${letters.length} letters in ${tokens.length} pieces: ${tokens.map(visible).join(", ")}. ${choice ? `${pairName(choice)} is chosen.` : ""}`}>
      <g data-tf={800} data-values={[tile, high, inset, letters.length, ...cells.flatMap(c => [c.x, c.y, c.opens ? 1 : 0, c.closes ? 1 : 0])].join(" ")} />
      <g data-paper="">{cells.map(({ x, y, opens, closes }, i) => {
        const x0 = x + (opens ? inset : 0), x1 = x + tile - (closes ? inset : 0);
        return <g key={i}>
          <rect x={x0} y={y} width={x1 - x0} height={high} fill={opens && closes ? "#fff9eb" : "#e6c98d"} />
          <path d={`M${x0} ${y}H${x1}M${x0} ${y + high}H${x1}${opens ? `M${x0} ${y}v${high}` : ""}${closes ? `M${x1} ${y}v${high}` : ""}`} stroke="#5c4b3c" strokeWidth="2" strokeLinecap="square" />
        </g>;
      })}</g>
      {letters.map((letter, i) => <text key={i} x={cells[i].x + tile / 2} y={cells[i].y + high * .66} textAnchor="middle" style={{ fontSize: narrow ? 23 : 33 }} className={letter === " " ? "is-quiet" : undefined}>{visible(letter)}</text>)}
      {options.flatMap((item, which) => item.seams.map(seam => {
        const { x, y } = place(seam), on = item === choice, usable = item.consumed.includes(seam);
        return <Press key={seam} x={x} y={y} pressed={on} label={`Gap after letter ${seam}: ${pairName(item)}, seen ${times(item.seams.length)}`}
          onPress={() => change({ inspect: which, at: seam })}>
          <rect x={-tile * .42} y="-6" width={tile * .84} height={high + 32} fill="transparent" />
          <g data-tf={801} data-values={[on ? usable ? 1 : 2 : 0, high, narrow ? 3 : 4].join(" ")} />
          <g data-paper="">
            {on ? usable ? <path d={`M0 ${high + 2}c-13 13 -10 23 0 23s13 -10 0 -23Z`} fill="#e0a12c" stroke="#5f3f0b" strokeWidth="2" />
              : <path d={`M-8 ${high + 6}l16 16m0 -16l-16 16`} stroke="#a3361f" strokeWidth="4" strokeLinecap="round" />
              : <circle cy={high + 13} r={narrow ? 3 : 4} fill="#a08a72" />}
            {on && <path d={`M0 -3V${high + 1}`} stroke={usable ? "#c98a17" : "#a3361f"} strokeWidth={usable ? 6 : 3} strokeDasharray={usable ? undefined : "5 5"} />}
          </g>
        </Press>;
      }))}
    </Figure>
    {choice && <div className={styles.tally} role="group" aria-label="Pairs, commonest first"><span>Commonest first</span>
      {options.slice(0, narrow ? 4 : 6).map((item, i) => <button type="button" key={i} aria-pressed={item === choice} onClick={() => change({ inspect: i, at: 0 })}
        aria-label={`${pairName(item)}, seen ${times(item.seams.length)}`}>
        {pairName(item)} <span className={styles.dots}>{item.seams.slice(0, 9).map(seam => <i key={seam} />)}</span></button>)}
    </div>}
    <div className="ls-below"><div className={styles.do}>
      <button type="button" className={styles.main} disabled={!winner} onClick={glue}>Glue {winner ? pairName(winner) : "a pair"}</button>
      <button type="button" disabled={!rules.length} onClick={() => change({ passes: s.passes - 1, inspect: 0, at: 0 })}>Undo</button>
      <button type="button" onClick={() => change({ corpus: "aaaa", passes: 0, inspect: 0, at: 0 })}>Try aaaa</button>
    </div>
    <Says><p>{!choice ? <>Nothing is left to glue: the whole text is {tokens.length ? "one piece" : "empty"}.</>
      : blocked ? <><strong>{pairName(choice)}</strong> is counted {times(choice.seams.length)}, but only {choice.consumed.length} can be glued now. At the red cross, that {visible(choice.pair[0])} already belongs to the pair before it.</>
      : choice === winner ? <><strong>{pairName(choice)}</strong> sit together {times(choice.seams.length)}. {options[1]?.seams.length === choice.seams.length ? "No pair beats that, and it comes first, so it is" : "That is the most, so it is"} glued next. {rules.length ? `The ${letters.length} letters are now ${tokens.length} pieces.` : `Each of the ${letters.length} letters is still its own piece.`}</>
      : <><strong>{pairName(choice)}</strong> sit together {times(choice.seams.length)}. {pairName(winner)} sit together {times(winner.seams.length)}, so {pairName(winner)} is glued first.</>}</p></Says></div>
    <More label="Use the glue rules on other text">
      <div className={styles.texts} style={{ gridColumn: "1 / -1" }}>
        <div><label>Text the rules are learnt from<input value={s.corpus} onChange={e => change({ corpus: limit(e.target.value), passes: 0, inspect: 0, at: 0 })} /></label>
          <ol className={styles.rules} aria-label="Rules learnt so far">{rules.length ? rules.map((rule, i) => <li key={i}><b>{i + 1}.</b> {pairName(rule)}</li>) : <li>No rules yet. Glue a pair first.</li>}</ol></div>
        <div><label>New text, cut with those rules<input value={s.sample} onChange={e => change({ sample: limit(e.target.value) })} /></label>
          <ul className={styles.pieces} aria-label="Pieces of the new text">{result.length ? result.map((t, i) => <li key={i}>{visible(t)}</li>) : <li>Empty</li>}</ul></div>
      </div>
      <small>Up to 36 letters each. A copied link includes both texts.</small>
    </More>
  </Lesson>;
}
