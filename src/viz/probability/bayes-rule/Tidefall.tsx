"use client";

import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import { useState } from "react";
import { Lesson, More, Press, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { counts, formatPercent } from "./experiment";
import { initial, trials, type View } from "./tide";

const num = (n: number) => String(+n.toFixed(6));
const pct = (p: number | null) => p !== null && p < 1 && p >= .99995 ? ">99.99%" : formatPercent(p);
const tips = [
  { title: "All positives", prompt: "Compare the two pans below the sieve.", observe: "The nine true positives weigh less than 49.5 false alarms. Most positives come from well people." },
  { title: "All who are ill", prompt: "Look at what shares the balance with the same nine.", observe: "One missed case joins the nine. Finding 90% of ill people answers a different question." },
  { title: "Five in a hundred", prompt: "See how nearly level the balance is at 5% ill.", observe: "The pans carry 45 true positives and 47.5 false alarms." },
  { title: "A finer sieve", prompt: "Look at the well pan when just 1% of well people test positive.", observe: "Only 9.9 false alarms remain, still a little more than nine." },
  { title: "A common illness", prompt: "Which pan sinks when 20% are ill?", observe: "Now 180 true positives outweigh 40 false alarms." },
  { title: "Sieve twice", prompt: "Look at the second test of the first positives.", observe: "With independent tests, 8.1 true positives and 2.475 false alarms remain on average." },
];

export default function Tidefall({ view, set }: { view: View; set: (patch: Partial<View>) => void }) {
  const narrow = useNarrow(), [released, drop] = useState(false);
  const t = counts(view), pos = view.frame === "positives", repeat = view.round === 2;
  const hit = num(t.truePositive), other = num(pos ? t.falsePositive : t.falseNegative);
  const total = num(pos ? t.positive : t.affected), share = pos ? t.posterior : t.affectedRatio;
  const game = useGame("bayes-rule", replay => trials(replay).map(({ start, min, max, wins }, i) => ({
    name: ["Sort", "Refine", "Weigh"][i], start: () => { drop(false); set(start); },
    goal: ["Let all the positives fall through. Make the false alarms tip the balance.", `Sieve twice. Get at least ${min}% of the weight into the true positives pan.`, `Choose the mix. Land ${min} to ${max}% of the weight in the true positives pan in one drop.`][i],
    won: wins(view, released),
    lost: i === 2 && released && !wins(view, true) && `${hit} of ${total} gives ${pct(share)}. Try ${(share ?? 0) * 100 < min ? "more" : "fewer"} ill people in the mix.`,
    why: `${hit} true positives and ${other} false alarms give ${pct(share)}. ${i === 1 ? "Few well people test positive twice." : "The size of each starting group matters."}`,
  })));
  const free = game.at === null, closed = game.at === 2 && !released, frozen = game.won || game.lost;
  const result = share === null ? "Empty group · fraction undefined" : `${hit} ÷ ${total} ≈ ${pct(share)}`;
  const slider = <Range label="Ill at the start" min={0} max={100} value={view.prevalence} format={n => n + "%"} step={.5} onChange={prevalence => set({ prevalence })} />;
  const switchGroup = () => set({ frame: pos ? "affected" : "positives" });
  const again = <button type="button" className="is-main" disabled={frozen || (!repeat && !t.positive)} onClick={() => set({ round: repeat ? 1 : 2, frame: "positives" })}>{repeat ? "Back to one test" : "Sieve positives again"}</button>;
  return <Lesson game={game} tips={tips} reset={() => set(initial)} ask={pos ? "The sieve keeps positive results. Tap it to keep everyone who is ill. What changes beside the true positives?" : "The pans hold everyone who is ill. Tap the sieve to weigh everyone who tests positive."}
    working={<>
      <p>These are expected counts per 1,000 tests. A fraction of a bead represents an average over many groups. Its volume scales with the fraction. Both pans use the same scale. The scale adjusts to fit the larger group.</p>
      <table><thead><tr><th>Test {view.round}</th><th>Positive</th><th>Negative</th><th>Total</th></tr></thead><tbody>
        <tr><th>Ill</th><td>{hit}</td><td>{num(t.falseNegative)}</td><td>{num(t.affected)}</td></tr>
        <tr><th>Well</th><td>{num(t.falsePositive)}</td><td>{num(t.trueNegative)}</td><td>{num(t.unaffected)}</td></tr>
      </tbody></table>
      <p>True positives weigh {num(t.affected)} × {view.sensitivity}% = {hit}. False alarms weigh {num(t.unaffected)} × {view.falsePositiveRate}% = {num(t.falsePositive)}. The chance of illness after a positive is {pct(t.posterior)}. The chance of a positive among ill people is {pct(t.affectedRatio)}.</p>
      <p>The balance tips by the difference between the two shares. A repeat uses only the first positives and assumes independent results given illness or health.</p>
    </>}>
    <Scene lesson="bayes-rule" onRest={game.rest} size={narrow ? [360, 490] : [1000, 510]}
      input={[+narrow, t.truePositive, t.falsePositive, t.falseNegative, t.trueNegative, +pos, +closed, +game.won]}
      label={closed ? `Sieve closed, ${num(t.affected)} ill and ${num(t.unaffected)} well.` : `${hit} true positives and ${other} ${pos ? "false alarms" : other === "1" ? "missed case" : "missed cases"}. ${result}.`}>
      {([left, right, pivot, sieve], moving) => <>
        <text style={{ fontSize: narrow ? 15 : undefined }} x={sieve.x} y={24} className="is-strong" textAnchor="middle">{narrow ? `Test ${view.round}` : repeat ? "Second sieve" : "First sieve"} · {num(t.affected)} ill + {num(t.unaffected)} well</text>
        {(free || (game.at === 0 && !frozen) || closed) && <Press x={sieve.x} y={sieve.y}
          label={closed ? "Release both groups" : pos ? "Sieve by illness" : "Sieve by test result"} onPress={closed ? () => drop(true) : switchGroup}>
          <rect x={narrow ? -141 : -349} y="-85" width={narrow ? 282 : 698} height="163" fill="transparent" />
        </Press>}
        <text style={{ fontSize: narrow ? 15 : undefined }} x={pivot.x} y={243} textAnchor="middle" className="is-strong">{closed ? `${view.sensitivity}% of ill · ${view.falsePositiveRate}% of well pass` : pos ? "All positive results" : "All who are ill"}</text>
        {[left, right].map((p, i) => <text key={i} x={p.x} y={narrow ? 433 : 452} textAnchor="middle" className="is-strong" style={{ fontSize: narrow ? 15 : undefined, fill: i ? "#1f5d49" : "#9a321f" }}>
          {!closed && !moving && (i ? other : hit) + " "}{i ? pos ? narrow ? "false +" : "false alarms" : "missed" : narrow ? "true +" : "true positives"}</text>)}
        <text x={pivot.x} y={narrow ? 471 : 489} textAnchor="middle" className="is-strong" style={{ fontSize: narrow ? result.length > 29 ? 15 : 17 : 24 }}>{closed ? "Sieve closed" : moving && !game.won ? "Weighing…" : result}</text>
      </>}
    </Scene>
    <div className="ls-below">
      <div className="ls-row" style={{ minWidth: narrow ? 0 : 510 }}>
        {frozen && <button type="button" onClick={game.leave}>Explore freely</button>}
        {(free || (game.at === 0 && !frozen)) && <button type="button" className="is-main" disabled={frozen} onClick={switchGroup}>{pos ? "Keep all ill cases" : "Keep all positives"}</button>}
        {game.at === 1 && !frozen && <>{again}<Range label="False alarms among well" min={0.5} max={10} step={.5} value={view.falsePositiveRate} format={n => n + "%"} onChange={falsePositiveRate => set({ falsePositiveRate })} /></>}
        {closed && <button type="button" className="is-main" onClick={() => drop(true)}>Open sieve</button>}
        {(closed || free) && slider}
      </div>
      <Says><p>{closed ? `The sieve starts with ${num(t.affected)} ill and ${num(t.unaffected)} well.` : share === null ? "Nobody is in the pans. There is no fraction to measure." : <>{pos ? "Ill among positives" : "Positive among ill"} · <strong>{pct(share)}</strong>. {repeat ? "The tests are independent for each group." : "Bead weights are averages."}</>}</p></Says>
    </div>
    {free && <More>
      <Range label="Ill people the test finds" value={view.sensitivity} min={0} max={100} step={1} format={n => n + "%"} onChange={sensitivity => set({ sensitivity })} />
      <Range label="Healthy people it gets wrong" value={view.falsePositiveRate} min={0} max={100} step={.5} format={n => n + "%"} onChange={falsePositiveRate => set({ falsePositiveRate })} />
      {again}
    </More>}
  </Lesson>;
}
