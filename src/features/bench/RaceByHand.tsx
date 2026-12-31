"use client";

import { useState } from "react";
import { Figure, Press, useNarrow } from "@/viz/kit/Lesson";
import { NameIt, Says, Sizes } from "./parts";
import type { ThreadChange, ThreadWork } from "./ThreadSession";
import { DOORS, fewestRounds, orders, race, raceOver, raceRemark, treeOf, type Add } from "./threads";

const small = orders(2).map((o) => ({ order: o, board: race(o, 1).board }));

/** Two doors count into one board, and the reader decides who moves. */
export function RaceByHand({ work, change, go }: { work: ThreadWork; change: ThreadChange; go: (part: string) => void }) {
  const [times, setTimes] = useState(1);
  const [order, setOrder] = useState<number[]>([]);
  const now = race(order, times);
  const over = raceOver(now, times);
  const last = order.at(-1);
  const all = 2 * times, came = now.racers[0].done + now.racers[1].done, missing = came - now.board;
  const boards = work.boards[times] ?? [];
  const low = boards.length ? Math.min(...boards) : all;
  const start = (t = times) => { setTimes(t); setOrder([]); };

  function move(who: number) {
    const next = race([...order, who], times);
    if (next.order.length === order.length) return;
    setOrder(next.order);
    if (raceOver(next, times)) change((w) => ({ boards: { ...w.boards, [times]: [...(w.boards[times] ?? []), next.board] } }));
  }
  // What each step did, for the record under the picture.
  const steps = order.map((who, i) => {
    const after = race(order.slice(0, i + 1), times), hand = after.racers[who].hand;
    const lost = hand === null && after.board <= race(order.slice(0, i), times).board;
    return { who, read: hand !== null, value: hand ?? after.board, lost };
  });

  return <>
    <header className="bn-job">
      <h2>Two doors, one board</h2>
      <p>A helper at each door counts people in. For every person they <strong>read</strong> the board, add one in their head, then <strong>write</strong> the new number. You decide who acts next.</p>
    </header>
    <div className="bn-bar"><div className="bn-sizes" role="group" aria-label="How many people">{[1, 3].map((t) => <button key={t} type="button" aria-pressed={t === times} onClick={() => start(t)}>{t === 1 ? "1 person per door" : "3 people per door"}</button>)}</div></div>
    <div className="bn-race">
      {now.racers.map((r, t) => <section key={t} className="bn-door" data-who={t} data-on={t === last || undefined} aria-label={DOORS[t]}>
        <h3>{DOORS[t]}</h3>
        <svg viewBox="0 0 184 76" data-tf-only="" aria-hidden="true"><g data-tf={720} data-values={[times, r.done, +(r.hand !== null), t].join(" ")} /></svg>
        <p className="bn-people" aria-label={`${r.done} of ${times} people let in`}>{Array.from({ length: times }, (_, i) => <i key={i} data-done={i < r.done || undefined} />)}</p>
        <p className="bn-mind">{r.hand !== null ? <>Has read <b>{r.hand}</b></> : r.done === times ? "Everybody is in" : r.done ? "Next person waiting" : "Person waiting"}</p>
        <button type="button" className="bk-btn is-small is-main" disabled={r.done === times} onClick={() => move(t)} aria-label={`${DOORS[t]}: ${r.done === times ? "finished" : r.hand === null ? "read the board" : `write ${r.hand + 1}`}`}>
          {r.done === times ? "Finished" : r.hand === null ? "Read the board" : `Write ${r.hand + 1}`}</button>
      </section>)}
      <div className="bn-total" data-lost={missing > 0 || undefined}>
        <span>The board says</span><strong>{now.board}</strong>
        <small>{came} {came === 1 ? "person has" : "people have"} come in</small>
      </div>
    </div>
    <ol className="bn-lanes" aria-label="What happened, in order" style={{ gridTemplateColumns: `auto repeat(${4 * times}, minmax(0, 1fr))` }}>
      {DOORS.map((name, t) => <li key={name} aria-hidden="true" className="bn-lane-name" style={{ gridRow: t + 1 }}>{name}</li>)}
      {Array.from({ length: 4 * times }, (_, i) => {
        const s = steps[i];
        return s ? <li key={i} style={{ gridRow: s.who + 1, gridColumn: i + 2 }} data-who={s.who} data-kind={s.read ? "read" : "write"} data-lost={s.lost || undefined}><span className="sr-only">{DOORS[s.who]} </span><small>{s.read ? "read" : "wrote"}</small><b>{s.value}</b></li>
          : <li key={i} aria-hidden="true" className="bn-lane-gap" style={{ gridRow: "1 / 3", gridColumn: i + 2 }} />;
      })}
    </ol>
    <div className="ls-below">
      <div className="ls-row">
        {over && <button type="button" className="bk-btn is-small is-main" onClick={() => missing && times === 3 ? go("count-code") : start(missing ? 3 : times)}>{missing ? times === 1 ? "Now 3 people per door" : "Fix it in Python" : "Try another order"}</button>}
        {over && missing > 0 && <button type="button" className="bk-btn is-small" onClick={() => start()}>Try another order</button>}
        {order.length > 0 && !over && <><button type="button" className="bk-btn is-small" onClick={() => setOrder((o) => o.slice(0, -1))}>Undo</button>
          <button type="button" className="bk-btn is-small" onClick={() => start()}>Start again</button></>}
      </div>
      <Says>{!over ? raceRemark(order, times)
        : missing ? <><strong>{missing} {missing === 1 ? "person is" : "people are"} missing from the count.</strong> {all} came in, and the board says {now.board}. One door wrote a number it had worked out from an old reading.
          {times === 3 && (low > 2 ? ` Your lowest board so far is ${low}. Can you get it lower?` : " Two is the lowest it can go.")}</>
          : <><strong>All {all} people were counted.</strong> Each door wrote before the other one read. Now try to let both doors read before either writes.</>}</Says>
    </div>
    {boards.length > 0 && <NameIt title="Every order for one person per door">
      <ol className="bn-six">{small.map(({ order: o, board }) => <li key={o.join("")}>
        <span aria-label={o.map((t) => DOORS[t]).join(", ")}>{o.map((t, i) => <i key={i} data-t={t}>{t ? "B" : "A"}</i>)}</span> <b data-low={board < 2 || undefined}>{board}</b></li>)}</ol>
      <p>Each letter is one step of that door, and the number is the final board. Only the two orders in which one door finishes before the other starts give 2.</p>
    </NameIt>}
    <NameIt title="What this is called">
      <dl className="bn-terms">
        <dt>Shared memory</dt><dd>Memory that several threads can read and write: here the board. On a GPU, the threads of one block share a small, fast memory.</dd>
        <dt>Lost update</dt><dd>Both read the same old number, and the second write covers the first. One count is gone.</dd>
        <dt>Data race</dt><dd>Two threads use the same place, at least one of them writes, and nothing decides who is first. The answer depends on luck.</dd>
        <dt>Why tests miss it</dt><dd>A later run can use a different order. One correct total tells you about that run only.</dd>
      </dl>
    </NameIt>
  </>;
}

const NUMBERS = [5, 2, 8, 3, 1, 9, 4, 6, 7, 3, 2, 5, 8, 1, 6, 4];
const SIZES = [4, 8, 16];
const sum = (adds: number) => `${adds} ${adds === 1 ? "addition" : "additions"}`;

/** Pair up whatever is ready first, until one number is left. */
function finish(numbers: readonly number[], adds: readonly Add[]): Add[] {
  const all = [...adds];
  for (;;) {
    const { sums, left } = treeOf(numbers, all);
    if (left.length < 2) return all;
    const ready = [...left].sort((a, b) => sums[a].round - sums[b].round || sums[a].x - sums[b].x);
    all.push([ready[0], ready[1]]);
  }
}

/** Many numbers become one. A sum hangs one row below the later of its two numbers, so rows are rounds. */
export function SumByHand({ work, change, go }: { work: ThreadWork; change: ThreadChange; go: (part: string) => void }) {
  const narrow = useNarrow();
  const [n, setN] = useState(4);
  const [held, setHeld] = useState<number | null>(null);
  const numbers = NUMBERS.slice(0, n), adds = work.trees[n] ?? [];
  const { sums, left, finished, rounds } = treeOf(numbers, adds);
  const best = fewestRounds(n), next = SIZES[SIZES.indexOf(n) + 1];
  const known = SIZES.flatMap((size) => {
    const tree = treeOf(NUMBERS.slice(0, size), work.trees[size] ?? []);
    return tree.finished ? [{ size, rounds: tree.rounds }] : [];
  });
  const save = (trees: Add[]) => { change((w) => ({ trees: { ...w.trees, [n]: trees } })); setHeld(null); };
  function pick(i: number) {
    if (held === null || held === i) setHeld(held === i ? null : i);
    else save([...adds, [held, i]]);
  }

  const W = narrow ? 360 : 1000, side = narrow ? 0 : 96, col = (W - side) / n;
  const r = Math.min(narrow ? 19 : 29, col * .46), rows = Math.max(best, rounds + (finished ? 0 : 1));
  const gap = narrow ? rows > 5 ? 50 : 66 : rows > 5 ? 66 : 84;
  const x = (at: number) => side + col * (at + .5), y = (round: number) => r + 8 + round * gap;
  const newest = sums.at(-1)!;

  return <>
    <header className="bn-job">
      <h2>Add these numbers with many helpers</h2>
      <p>Each number is a ticket count from one door. Press two numbers to add them. Sums on the same row can be worked out <strong>at the same time</strong>, because no helper waits for another one’s result.</p>
    </header>
    <div className="bn-bar"><Sizes n={n} sizes={SIZES} unit="numbers" onChange={(to) => { setN(to); setHeld(null); }} />
      <span className="bn-count">Rounds <b>{rounds}</b></span></div>
    <Figure size={[W, y(rows) + r + 8]} className="bn-tree" label={`${n} numbers. ${sum(adds.length)} made, in ${rounds} rounds.`}>
        <g data-tf={724} data-values={[W, y(rows) + r + 8, side, col, r, n].join(" ")} />
      {Array.from({ length: rows + 1 }, (_, i) => <g key={i} data-tf={723} data-values={[side, y(i), W, r, +(i <= rounds)].join(" ")} />)}
      {Array.from({ length: rows }, (_, i) => <g key={i} aria-hidden="true" data-off={i >= rounds || undefined} className="bn-row">
        <path d={`M${side} ${y(i + 1)}H${W}`} />{!narrow && <text x="0" y={y(i + 1) + 6} className="is-quiet">Round {i + 1}</text>}</g>)}
      {sums.map((s, i) => s.from && <g key={i}>
        <g data-tf={725} data-values={[x(s.x), y(s.round) - r, r, ...s.from.flatMap(p => [x(sums[p].x), y(sums[p].round) + r])].join(" ")} />
        <path data-paper="" className="bn-branch" d={s.from.map((p) => `M${x(sums[p].x)} ${y(sums[p].round) + r}L${x(s.x)} ${y(s.round) - r}`).join("")} /></g>)}
      <g data-tf={722} data-values={[r, adds.length, x(newest.x), y(newest.round), ...(newest.from ?? [0, 0]).flatMap(i => [x(sums[i].x), y(sums[i].round)])].join(" ")} />
      {sums.map((s, i) => {
        const done = finished && !s.used;
        const face = <>
          {!s.used && !finished && <rect x={-col / 2} y={-Math.max(r, 22)} width={col} height={Math.max(r, 22) * 2} fill="transparent" />}
          <g data-tf={721} data-values={[r, +s.used, +(held === i), +done].join(" ")} />
          <circle data-paper="" r={r} /><text textAnchor="middle" dominantBaseline="central" style={{ fontSize: Math.min(r * .95, 27) }}>{s.value}</text></>;
        return <g key={i} className="bn-sum" data-used={s.used || undefined} data-held={held === i || undefined} data-done={done || undefined}>
          {s.used || finished ? <g transform={`translate(${x(s.x)} ${y(s.round)})`}>{face}</g>
            : <Press x={x(s.x)} y={y(s.round)} pressed={held === i} label={held !== null && held !== i ? `Add ${sums[held].value} and ${s.value}` : `${s.value}${s.round ? `, from round ${s.round}` : ""}`} onPress={() => pick(i)}>{face}</Press>}
        </g>;
      })}
    </Figure>
    <div className="ls-below">
      <div className="ls-row">
        {!finished ? <button type="button" className="bk-btn is-small is-main" onClick={() => save(finish(numbers, adds))}>{adds.length ? "Add the rest for me" : "Add them all for me"}</button>
          : rounds > best ? <button type="button" className="bk-btn is-small is-main" onClick={() => save([])}>Try with fewer rounds</button>
            : next ? <button type="button" className="bk-btn is-small is-main" onClick={() => { setN(next); setHeld(null); }}>Now try {next} numbers</button>
              : <button type="button" className="bk-btn is-small is-main" onClick={() => go("sum-code")}>Write this in Python</button>}
        {adds.length > 0 && !finished && <button type="button" className="bk-btn is-small" onClick={() => save(adds.slice(0, -1))}>Undo</button>}
        {adds.length > 0 && !(finished && rounds > best) && <button type="button" className="bk-btn is-small" onClick={() => save([])}>Start again</button>}
      </div>
      <Says>{finished ? <><strong>{newest.value}, after {rounds} rounds.</strong> {rounds === best ? `One helper alone needs ${n - 1} rounds for the same ${n - 1} additions.` : `It can be done in ${best}. Pair the numbers that are ready at the same time, instead of adding to one long total.`}</>
        : held !== null ? `Now press a number to add to ${sums[held].value}.`
          : newest.from ? `${sums[newest.from[0]].value} + ${sums[newest.from[1]].value} = ${newest.value}, in round ${newest.round}. ${newest.round > 1 ? `It had to wait for round ${newest.round - 1}.` : left.filter((i) => !sums[i].round).length > 1 ? "Another pair can be added in the same round." : "Now add the sums."}`
            : "Press 5 and then 2 to start."}</Says>
    </div>
    {known.length > 0 && <div className="bn-grows">
      <h3>Twice the numbers, one more round</h3>
      <ul>{SIZES.map((size) => {
        const mine = known.find((k) => k.size === size);
        return <li key={size} data-known={!!mine || undefined}><span>{size} numbers</span><i style={{ width: `${mine ? mine.rounds * 6 : 0}%` }} /><b>{mine ? <>{mine.rounds} <small>rounds, {size - 1} alone</small></> : "?"}</b></li>;
      })}</ul>
    </div>}
    <NameIt title="What this is called">
      <dl className="bn-terms">
        <dt>Parallel reduction</dt><dd>When every number has a partner, each round halves the number of totals left. With enough workers, 256 numbers take 8 rounds.</dd>
        <dt>Barrier</dt><dd>Everybody waits at the end of a round until everybody has finished. In CUDA it is <code>__syncthreads()</code>. Without it, somebody adds a number that is not ready.</dd>
        <dt>Same work, fewer rounds</dt><dd>The number of additions stays the same. This picture counts rounds, not elapsed time.</dd>
      </dl>
    </NameIt>
  </>;
}
