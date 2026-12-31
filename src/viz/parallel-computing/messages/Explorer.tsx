"use client";

import { Figure, Lesson, Press, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { rendezvous, type MessageAction } from "./model";

// 0: this machine sends first. 1: it receives first.
const spec = { a: [0, 0, 1, 1], b: [0, 0, 1, 1], turn: [0, 0, 2, 1] } as const;
const presets = [{}, { b: 1, turn: 1 }];
const names = ["A", "B"], tones = ["#c0532f", "#2c6f86"];
const plan = (first: number): MessageAction[] => first ? ["receive", "send"] : ["send", "receive"];

export default function Explorer() {
  const narrow = useNarrow();
  const { state, set, reset } = useExperiment(spec, presets);
  const plans = [plan(state.a), plan(state.b)];
  const works = rendezvous([plans[0][0], plans[1][0]]).size === 1;
  const stuck = !works && state.turn > 0, turn = works ? state.turn : 0;
  const s = narrow ? { w: 360, h: 322, x: [92, 268], y: 158, size: 84, letter: 30, card: 152, line: 42, top: 184 } : { w: 1000, h: 432, x: [270, 730], y: 236, size: 142, letter: 56, card: 280, line: 52, top: 268 };
  const doing = (m: number) => turn < 2 ? plans[m][turn] : null;
  const starter = plans[0][0] === "send" ? 0 : 1;
  const arrived = (m: number) => works && (state.turn === 2 || (state.turn === 1 && starter === m));
  // A letter lies beside its machine, is held out to the other one, or has arrived there.
  const letter = (m: number) => {
    const side = m ? -1 : 1;
    if (arrived(m)) return [s.x[1 - m] + side * s.size * .72, s.y - s.letter * .42];
    if (doing(m) === "send") return [s.x[m] + side * s.size * .66, s.y - s.size * .5];
    return [s.x[m] - side * s.size * .72, s.y - s.letter * .42];
  };
  const swap = (m: number) => set({ [m ? "b" : "a"]: 1 - (m ? state.b : state.a), turn: 0 });
  const both = plans[0][0];

  return (
    <Lesson reset={reset} ask="Two machines want to swap a letter. Press a plan to turn its order round, then let them try. Find an order in which both letters arrive."
      working={<>
        <table><thead><tr><th>A does first</th><th>B does first</th><th>Result</th></tr></thead><tbody>
          {([["send", "send"], ["send", "receive"], ["receive", "send"], ["receive", "receive"]] as const).map(pair => <tr key={pair.join()} aria-current={pair[0] === plans[0][0] && pair[1] === plans[1][0] || undefined}>
            <td>{pair[0]}</td><td>{pair[1]}</td><td>{rendezvous(pair).size === 1 ? "both letters arrive" : "both wait for ever"}</td></tr>)}</tbody></table>
        <p>A letter moves only when one machine sends while the other receives. Neither machine starts its second line before its first line is done. If A waits for B and B waits for A, nothing can change any more. That is a deadlock.</p>
      </>}>
      <Figure size={[s.w, s.h]} label={`Machine A will ${plans[0].join(", then ")}. Machine B will ${plans[1].join(", then ")}. ${stuck ? "Both are waiting for each other." : `${works ? state.turn : 0} of 2 letters have arrived.`}`}>
        <path d={`M0 ${s.y}H${s.w}`} stroke="#a4937f" strokeWidth="2.5" />
        {[0, 1].map(m => <g key={m}>
          <text x={s.x[m]} y={s.y - s.size * 1.16} textAnchor="middle" className="is-strong">machine {names[m]}</text>
          <g transform={`translate(${s.x[m]} ${s.y}) scale(${s.size / 142})`}>
            <g data-tf={650} data-values={[+stuck, +(doing(m) === "send"), turn].join(" ")} />
            <g data-paper=""><path d="M-16 -28L-22 0H22L16 -28Z" fill="#8d7f72" stroke="#382e27" strokeWidth="4" strokeLinejoin="round" />
            <rect x="-70" y="-130" width="140" height="104" rx="8" fill="#5a6b73" stroke="#382e27" strokeWidth="4" /><rect x="-58" y="-118" width="116" height="80" rx="3" fill={stuck ? "#f2c9b6" : "#fffaf0"} stroke="#382e27" strokeWidth="2" />
            </g><text textAnchor="middle" y="-71" className="is-strong" style={{ fontSize: narrow ? 23 : 24, fill: stuck ? "#a3432f" : undefined }}>{stuck ? "waiting" : doing(m) ?? "done"}</text>
          </g>
          <Press x={s.x[m]} y={s.top} label={`Plan of machine ${names[m]}: ${plans[m].join(", then ")}. Turn the order round`} onPress={() => swap(m)}>
            <rect x={-s.card / 2} width={s.card} height={2 * s.line + 8} rx="5" fill="#fffaf0" stroke="#382e27" strokeWidth="2.5" />
            {plans[m].map((action, i) => <g key={i}>
              {turn === i && <rect x={-s.card / 2 + 4} y={4 + i * s.line} width={s.card - 8} height={s.line} rx="3" fill="#f6dfae" />}
              <text x={-s.card / 2 + (narrow ? 12 : 22)} y={4 + i * s.line + s.line / 2 + 6} className={turn === i ? "is-strong" : undefined}>{i + 1}. {action === "send" ? "send" : "receive"}{narrow ? "" : " a letter"}{turn > i ? " ✓" : ""}</text>
            </g>)}
            <path transform={`translate(${s.card / 2 - (narrow ? 20 : 34)} ${s.line + 4}) scale(${narrow ? .8 : 1.1})`} d="M-6 -10V10M-6 -10l-5 6M-6 -10l5 6M6 10V-10M6 10l-5 -6M6 10l5 -6" fill="none" stroke="#205446" strokeWidth="2.5" strokeLinecap="round" />
          </Press>
        </g>)}
        {[0, 1].map(m => { const [x, y] = letter(m), w = s.letter, h = w * .68; return <g key={m}><g data-tf={651} data-values={[x, y, w, h, m, +arrived(m)].join(" ")} /><g data-paper="" className="ls-glide" style={{ transform: `translate(${x}px, ${y}px)` }}>
          <rect x={-w / 2} y={-h / 2} width={w} height={h} rx="2" fill="#fffaf0" stroke="#382e27" strokeWidth="2.5" />
          <path d={`M${-w / 2} ${-h / 2}L0 ${h * .12}L${w / 2} ${-h / 2}`} fill="none" stroke={tones[m]} strokeWidth={narrow ? 2.5 : 4} />
        </g></g>; })}
      </Figure>
      <div className="ls-below">
        <button type="button" className="is-main" onClick={() => set({ turn: stuck || state.turn === 2 ? 0 : state.turn + 1 })}>{stuck ? "Stop and try again" : state.turn === 0 ? "Let them try" : state.turn === 1 ? "Second letter" : "Again"}</button>
        <Says>
          {stuck ? <p><strong>Nothing will ever happen.</strong> {both === "send" ? "Both hold their letter out until the other one takes it, and neither is receiving." : "Both wait for a letter, and nobody sends one."}</p>
            : works && state.turn === 2 ? <p><strong>Both letters arrived.</strong> Each time, one machine was sending while the other was ready to receive.</p>
            : works && state.turn === 1 ? <p>The first letter went through, because {names[1 - starter]} was ready to receive. Now they change roles.</p>
            : <p>A wants to {plans[0][0]} first and B wants to {plans[1][0]} first. What will happen?</p>}
        </Says>
      </div>
    </Lesson>
  );
}
