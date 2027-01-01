"use client";

import { Choices, Handle, Lesson, More, Press, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { Scene } from "@/viz/kit/scene/Scene";
import { useGame } from "@/viz/kit/scene/Game";
import { fitBinaryRows, fitLine } from "./model";
import { mail, opening, picture, success, type State } from "./tide";

const n = (v: number, digits = 2) => v.toFixed(digits).replace("-", "−");
function percent(p: number, gate: number) {
  if (p < .005) return "<1%";
  if (p > .995) return ">99%";
  const k = Math.round(100 * p);
  const close = k === Math.round(100 * gate) && p !== gate;
  return (close ? p < gate ? "<" : ">" : "") + k + "%";
}
const tips = [
  { title: "Beyond the pegs", prompt: "Look at the raw scores. Release the rail to let the springs pull.", observe: "The rail can reach below 0 or above 1. Each spring costs the square of the miss." },
  { title: "At the gate", prompt: "Find the gold-edged spam letter at 50%. Raise the gate one notch.", observe: "The letter was blocked exactly at the gate. Its penalty stays near 0.69 either way." },
  { title: "A confident mistake", prompt: "Compare the marked spam letter with its faded position.", observe: "The chance fell from 50% to about 2%. The penalty rose to 4.02." },
  { title: "A new fit", prompt: "Pin the old positions in More, then fit the curve.", observe: "The extra spam letter changes the fit. The letters move but the gate stays put." },
  { title: "A wordy friend", prompt: "Lower the gate past the last real letter.", observe: "It gets blocked. The penalty stays near 3.05 because only the gate moved." },
];

export default function Tidefall({ sent, post, state, set, reset }: { sent: boolean; post: (on: boolean) => void; state: State; set: (patch: Partial<State>) => void; reset: () => void }) {
  const narrow = useNarrow();
  const { rows, chosen, results, now, pinned, before, chance, slipped, blocked, odd, total } = mail(state);
  const errors = slipped + " spam through, " + blocked + " real blocked";
  const game = useGame("regression", replay => [
    { name: "Sort", start: () => set(opening(0, replay)), won: success(0, state, sent),
      goal: "Slide the gold gate. Keep every white letter below it and every orange spam letter on or above it.",
      why: <>At {Math.round(100 * state.gate)}% both real letters reach the inbox. Both spam letters stop. The chances stayed fixed.</> },
    { name: "Rescue", start: () => set(opening(1, replay)), won: success(1, state, sent),
      goal: "Save the last white letter and bring its penalty below 1. Try the gate, then lower the scores.",
      why: <>The gate controls delivery. Changing the score brought the chance to {percent(now.p, state.gate)} and the penalty to {n(now.log)}.</> },
    { name: "One post", start: () => set(opening(2, replay)), won: success(2, state, sent),
      goal: "Send once. Block every spam letter and sacrifice just one real letter. Letters exactly on the gate stop.",
      lost: sent && <>{errors}. The middle pair share {percent(results[2].p, state.gate)}. Keep the gate above the second letter but no higher than the pair.</>,
      why: <>The gate at {Math.round(100 * state.gate)}% caught both middle letters. Their identical clues mean they always go together.</> },
  ]);
  const free = game.at === null, locked = game.won || game.lost || (!free && sent);
  const shift = (gate: number) => set({ gate });
  const misread = chance ? now.log : now.squared;
  const gateText = Math.round(100 * state.gate) + "%", label = "Letter " + (chosen + 1) + (rows[chosen][1] ? " · spam" : " · real");
  const mid = narrow ? 180 : 500, small = narrow ? 13 : 18;
  function fit() {
    if (!chance) return set({ ...fitLine(rows), fit: 1, iterations: 0 });
    const result = fitBinaryRows(rows);
    set({ slope: result.slope, intercept: result.intercept, fit: result.converged ? 2 : 3, iterations: result.iterations });
  }

  return <Lesson reset={reset} tips={tips} game={game}
    ask={chance ? "Slide the gold gate. Letters on or above it stop. Those below reach the inbox. Can you save the white letters and catch the orange spam?" : "The springs pull the rail towards the real outcomes. Release it to minimise the squared misses."}
    working={<>
      <p>Each message has a clue x, from few suspicious words to many. The score is z = wx + b, here z = {n(state.slope)}x {state.intercept < 0 ? "−" : "+"} {n(Math.abs(state.intercept))}. The curve turns it into a chance p = 1 / (1 + e⁻ᶻ). A message is blocked when p is at least {n(state.gate)}.</p>
      <p>The penalty of a message is −log of the chance the model gave to the truth. It is small when the model leaned the right way and large when it was sure and wrong. The gate is not in that formula. The straight line has its own penalty, (z − y)², where y is 1 for spam.</p>
      <table><thead><tr><th>Message</th><th>Score z</th><th>Chance of spam</th><th>Penalty</th><th>Line&apos;s penalty</th></tr></thead><tbody>{rows.map(([x, y], i) => <tr key={i}><td>{i + 1}: clue {x}, {y ? "spam" : "real"}</td><td>{n(results[i].z)}</td><td>{n(results[i].p, 3)}</td><td>{n(results[i].log)}</td><td>{n(results[i].squared)}</td></tr>)}</tbody></table>
      <p>All {chance ? "penalties" : "line penalties"} add up to {n(total)}. {state.fit === 1 && "The rail settled at the least-squares fit. "}{state.fit > 1 && `${state.fit === 2 ? "The fit settled" : "The fit stopped"} after ${state.iterations} small steps. It also pays 0.05(w² + b²), which keeps w and b from growing without end. `}{state.data === 3 && "Here one cut separates all the messages, so the unpenalised fit can approach zero loss without a best finite slope."}</p>
      <p>In the post house each letter has its own chute. The height of its seal gives the chance. The straight rail uses a different scale. Each spring pulls vertically from the raw score towards a peg at 0 for real or 1 for spam. Horizontal arms link each spring to its clue on the rail. The red stops show −2.5 and 3.5. Arrows mean the score goes further. The number under each letter gives its full score rounded to one decimal place. At the best fit the pulls and their turning effects sum to zero.</p>
    </>}>

    <Scene lesson="regression" size={[mid * 2, 472]} onRest={game.rest} input={picture(state, narrow, sent, game.won, game.at === 2)}
      label={chance ? `Gate at ${gateText}, ${errors}. ${label}, chance ${percent(now.p, state.gate)}, penalty ${n(now.log)}.` : `Straight rail. ${odd} scores outside zero to one. Total squared error ${n(total)}.`}>
      {([gate, origin, ...marks], moving) => <g textAnchor="middle">
        {chance ? <>
          <text x={gate.x} y={gate.y - 36} className="ls-halo is-strong">{gateText}</text>
          {game.won && <text x={gate.x} y={gate.y+7} className="is-strong">✓</text>}
          {!locked && <Handle x={gate.x} y={gate.y} label="Gate" text={gateText + ", " + errors} now={state.gate} min={.01} max={.99} hit={narrow ? 24 : 30} axis="y"
            onDrag={to => shift((356 - to.y) / 256)} onStep={(_, dy) => shift(state.gate + dy * .01)}>
            <text y="8" style={{ fill: "white", fontSize: 25 }}>↕</text>
          </Handle>}
        </> : <>
          <text x={mid} y="46" className="ls-halo is-strong">Raw scores · {odd} outside 0 to 1</text>
          {[1, 0].map(k => <text key={k} x={gate.x} y={origin.y - k * origin.v + 5} className="ls-halo">{k}</text>)}
        </>}
        {rows.slice(0, marks.length / 2).map(([, spam], i) => {
          const p = marks[i*2], slot = marks[i*2+1];
          const value = chance ? percent(moving ? p.v : results[i].p, state.gate) : String(+(moving ? p.v : results[i].z).toFixed(1));
          const name = "Letter " + (i + 1) + (spam ? ", spam" : ", real") + ", " + value;
          const target = <><rect x={narrow ? -22 : -40} width={narrow ? 44 : 80} y="-24" height="48" fill="transparent" />
            <text y={chance ? sent ? 5 : narrow ? -19 : -34 : 37} className="ls-halo is-strong" style={{ fontSize: small, fill: i === chosen ? "#9a321f" : "#252a23" }}>{value}</text></>;
          const y = chance ? p.y : 409;
          return <g key={i}>
            {chance && !sent && game.at !== 2 && <text x={p.x} y={slot.y + 5} className="ls-halo is-strong" style={{ fontSize: small, fill: slot.v ? "#9a321f" : "#1f5d49" }}>{slot.v ? "Stop" : "In"}</text>}
            {free && !sent ? <Press x={p.x} y={y} label={name} pressed={i === chosen} onPress={() => set({ row: i })}>{target}</Press> : <g transform={`translate(${p.x} ${y})`}>{target}</g>}
          </g>;
        })}
      </g>}
    </Scene>
    <div className="ls-below">
      <div className="ls-row">
        {(game.won || game.lost) && <button type="button" onClick={game.leave}>Look around</button>}
        {chance && <>
          <button type="button" disabled={locked || state.gate <= .01} onClick={() => shift(state.gate - .01)}>Gate −</button>
          <button type="button" disabled={locked || state.gate >= .99} onClick={() => shift(state.gate + .01)}>Gate +</button>
          {(free || game.at === 2) && <button type="button" disabled={locked} className="is-main" onClick={() => post(!sent)}>{sent ? "Recall" : "Send mail"}</button>}
        </>}
        {game.at === 1 && <button type="button" className="is-main" disabled={locked || state.intercept <= -5} onClick={() => set({ intercept: state.intercept - .5 })}>Lower scores</button>}
        {free && <button type="button" onClick={fit}>{chance ? "Fit the curve" : "Release rail"}</button>}
      </div>
      <Says><p>{game.at === 2 && !sent ? "Choose the gate before posting. The white letters are real." : <>{chance ? errors + ". " : "Total squared error " + n(total) + ". "}{label} · {chance ? percent(now.p, state.gate) : n(now.z)} · {chance ? "log" : "squared"} penalty <strong>{n(misread)}</strong>{before && " (was " + n(chance ? before.log : before.squared) + ")"}.</>}</p></Says>
    </div>
    {free && <More>
      <Choices label="Shape" options={["Straight line", "S-shaped curve"]} value={state.mode} onChange={mode => set({ mode, fit: 0 })} />
      <Choices label="Messages" options={["Mixed middle", "One sneaky spam", "One wordy friend", "Easy to split"]} value={state.data} onChange={data => set({ data, row: [3, 6, 4, 2][data], fit: 0 })} />
      <Range label="Raise or lower the score" value={state.intercept} min={-5} max={5} step={.1} format={v => n(v, 1)} onChange={intercept => set({ intercept, fit: 0 })} />
      <button type="button" aria-pressed={Boolean(pinned)} onClick={() => set({ pinned: 1 - state.pinned, pinnedSlope: state.slope, pinnedIntercept: state.intercept })}>Pin the old positions</button>

      <Range label="Tilt the scoring rule" value={state.slope} min={-4} max={4} step={.1} format={v => n(v, 2)} onChange={slope => set({ slope, fit: 0 })} />
      <label>Inspect letter <select value={chosen} onChange={e => set({ row: +e.target.value })}>{rows.map(([x, y], i) => <option key={i} value={i}>{i+1} · clue {x} · {y ? "spam" : "real"}</option>)}</select></label>
    </More>}
  </Lesson>;
}
