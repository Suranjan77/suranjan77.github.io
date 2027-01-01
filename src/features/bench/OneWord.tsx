"use client";

import { useState } from "react";
import { useTidefall } from "@/viz/kit/Tide";
import { GrowthMeasures } from "./tide-counting-measures";
import { Pack, Sheet } from "./tide-counting-sheet";
import { BIGGER, bigger, Growth, PythonStatus } from "./CodeDesk";
import { deal, judge, pairsOf, steps, type Reply } from "./model";
import { NameIt, number, Replay } from "./parts";
import { oneLine } from "./programs";
import type { Change, Work } from "./store";
import { usePython } from "./usePython";

type Store = "list" | "set";
const deck = deal(8, null, 48);

/** Both stores use the same membership test. */
export default function OneWord({ work, change, go }: { work: Work; change: Change; go: (part: string) => void }) {
  const python = usePython();
  const [store, setStore] = useState<Store>("list");
  const [run, setRun] = useState<{ id: number; reply: Reply } | null>(null);
  const [rows, setRows] = useState<Record<Store, { n: number; steps: number }[]> | null>(null);
  const lastList = rows?.list.at(-1);
  const lastSet = rows?.set.at(-1);
  const [failed, setFailed] = useState(false);
  const busy = python.state === "running" || python.state === "loading";
  const tide = useTidefall();

  async function watch(next: Store) {
    setStore(next); setRun(null); setFailed(false);
    const replies = await python.run({ desk: "cards" as const, code: oneLine(next), numbers: deck.numbers, closed: false, keep: 400 });
    if (!replies || replies[0].error) { setFailed(true); return; }
    setRun({ id: Date.now(), reply: replies[0] });
  }
  async function compare() {
    setFailed(false);
    const asks = (["list", "set"] as const).flatMap((s) => BIGGER.map((n) => ({ desk: "cards" as const, code: oneLine(s), numbers: bigger(n), closed: false, keep: 0 })));
    const replies = await python.run(...asks);
    if (!replies || replies.some(reply => reply.error)) { setFailed(true); return; }
    const table = (from: number) => BIGGER.map((n, i) => ({ n, steps: steps(replies[from + i].counts) }));
    setRows({ list: table(0), set: table(BIGGER.length) });
  }

  return <>
    <header className="bn-job">
      <h2>One word changes, and most of the work goes away</h2>
      <p>Both programs run <code>card in seen</code> on eight different cards. A list checks earlier cards in turn. A set uses a number called a hash to locate likely matches. Run each to compare the checks.</p>
    </header>
    <div className="bn-columns is-code">
      <div>
        <div className="bn-pair">{(["list", "set"] as const).map((s) => <figure key={s} data-on={(run && store === s) || undefined}>
          <pre className="bn-code">{oneLine(s).trimEnd().split("\n").map((l, i) => <span key={i} data-other={i === 1 || i === 5 || undefined}>{l}{"\n"}</span>)}</pre>
          <button type="button" className="bk-btn is-small" disabled={busy} onClick={() => watch(s)}>Trace the {s}</button>
        </figure>)}</div>
        <PythonStatus state={python.state} start={python.start} />
        {failed && <p role="alert">The run stopped before the comparison finished. Try the same test again.</p>}
        <p className="bn-instruction">For larger piles, count one step for each card comparison or hash calculation. The set calculates a hash twice per card, once to check and once to add.</p>
        <fieldset className="bn-guess" disabled={!!rows}>
          <legend>Predict the work for 800 different cards. The set takes 1,600 steps. How many will the list take?</legend>
          {([["same", "about the same"], ["less", `about ${number(Math.round(pairsOf(800) / 1600))} times as many`]] as const).map(([v, text]) =>
            <label key={v}><input type="radio" name="word" checked={work.word === v} onChange={() => change({ word: v })} /> {text}</label>)}
        </fieldset>
        {lastList && lastSet ? <div className="bn-verdict" role="status">
          <h3>{work.word === "less" ? "Your prediction fits" : "The list checks more cards"}</h3>
          <p>{number(lastList.steps)} list steps ÷ {number(lastSet.steps)} set steps ≈ {Math.round(lastList.steps / lastSet.steps)}. Each new list lookup scans all earlier cards. The set keeps doing two hash calculations per card here.</p>
          <p>The tables compare each size with the one above. The list grows about fourfold each time the pile doubles.</p>
          <button type="button" className="bk-link" onClick={() => { setRows(null); change({ word: "" }); }}>Try another prediction</button>
        </div> : <button type="button" className="bk-btn is-small" disabled={busy || !work.word} onClick={compare}>Run both</button>}
      </div>
      <div className="bn-result">
        {tide && !run && !rows && <div className="tc-trace"><Pack deck={deck} lit={[]} /><Sheet n={deck.numbers.length} compared={[]} /></div>}
        {run ? <Replay key={run.id} deck={deck} moves={run.reply.moves} verdict={{ ...judge(deck, { ...run.reply, answer: { kind: "none" } }), title: store === "list" ? "Past every card" : "Straight there", text: [store === "list"
          ? `The list makes 0 + 1 + … + 7 = 28 comparisons. Each new card is different, so the search must reach the end of the list each time.`
          : `The set calculated ${run.reply.counts.hash} hashes for eight cards. It needed no card comparisons here. Cards with the same hash can still need a comparison.`] }} />
          : <p className="bn-empty">Start with the list. Watch how many cards line 4 checks as the list fills.</p>}
        {rows && (tide ? <GrowthMeasures rows={rows.list} set={rows.set} /> : <div className="bn-both"><div><h3>List</h3><Growth rows={rows.list} /></div><div><h3>Set</h3><Growth rows={rows.set} /></div></div>)}
      </div>
    </div>
    <NameIt title="Why the same lookup can do different work">
      <dl className="bn-terms">
        <dt>Hidden loop</dt><dd>A loop inside something you call. On a list, <code>in</code> may check every card already stored. With no twins, the checks add up to 0 + 1 + … + (n − 1), which grows as O(n²).</dd>
        <dt>Abstract data type</dt><dd>What the store promises, and not how it does it. Here: “add a card” and “have I seen this card?”</dd>
        <dt>Interface</dt><dd>Both support <code>in</code>. To store a card, a list uses <code>append</code> and a set uses <code>add</code>.</dd>
      </dl>
      <table className="bn-names">
        <caption>One promise, three ways to keep it</caption>
        <thead><tr><th scope="col">Store</th><th scope="col">All n cards</th><th scope="col">Extra space</th></tr></thead>
        <tbody>
          <tr><th scope="row">list</th><td>O(n²)</td><td>O(n)</td></tr>
          <tr><th scope="row">ten trays</th><td>O(n²), about a tenth as many checks if evenly spread</td><td>O(n)</td></tr>
          <tr><th scope="row">set</th><td>O(n) on average</td><td>O(n), more for each card</td></tr>
        </tbody>
      </table>
    </NameIt>
    <div className="bn-controls"><button type="button" className="bk-btn is-small" onClick={() => go("choose")}>Apply this to a busy checkout</button></div>
  </>;
}
