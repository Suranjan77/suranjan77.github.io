"use client";

import { useTidefall } from "@/viz/kit/Tide";
import Tidefall from "./Tidefall";

import { Figure, Lesson, Press, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { mixedWarps } from "./model";

const width = 4, places = [0, 1, 2, 3, 4, 5, 6, 7];
// `bright` has one bit for each place. `held` is the place picked up, counted from 1.
export const spec = { bright: [0b01100101, 0, 255, 1], held: [0, 0, 8, 1], call: [0, 0, 1, 1] } as const;
const sorted = 0b00001111;
const presets = [{}, { bright: sorted }];
const calls = ["darker", "lighter"];

export default function Explorer() {
  const tide = useTidefall();
  const narrow = useNarrow();
  const { state, set, reset } = useExperiment(spec, presets);
  if (tide) return <Tidefall state={state} set={set} reset={reset} />;
  const isBright = (i: number) => (state.bright >> i & 1) === 1;
  const bright = places.filter(isBright), mixed = mixedWarps(bright, width), lost = mixed * width;
  const s = narrow ? { w: 360, h: 268, x: [2, 214], c: 36, y: 30, row: [104, 176], h2: 46, mid: 180 } : { w: 1000, h: 384, x: [20, 620], c: 90, y: 40, row: [164, 270], h2: 76, mid: 500 };
  const x = (i: number) => s.x[Math.floor(i / width)] + (i % width + .5) * s.c;
  const agree = (g: number) => new Set(places.slice(g * width, (g + 1) * width).map(isBright)).size === 1;
  function press(i: number) {
    const from = state.held - 1;
    if (from < 0) return set({ held: i + 1 });
    set({ held: 0, bright: isBright(from) === isBright(i) ? state.bright : state.bright ^ 1 << from ^ 1 << i });
  }
  const r = s.c / 2 - (narrow ? 2 : 6);

  return (
    <Lesson reset={reset} ask="Bright pixels must get darker and dark ones lighter. Each call gives a whole group one instruction, so some pixels wait. Press two pixels to swap them, and get rid of the waiting."
      working={<>
        <table><thead><tr><th>Group</th><th>Bright</th><th>Dark</th><th>Calls</th><th>Turns lost</th></tr></thead><tbody>
          {[0, 1].map(g => { const b = bright.filter(i => Math.floor(i / width) === g).length; return <tr key={g}><th scope="row">{g + 1}</th><td>{b}</td><td>{width - b}</td><td>{agree(g) ? 1 : 2}</td><td>{agree(g) ? 0 : width}</td></tr>; })}</tbody></table>
        <p>A group in which everyone needs the same thing is done after one call. A mixed group needs both calls: 2 × {width} = {2 * width} turns for {width} pixels, so {width} turns are lost. Here that is {mixed} × {width} = {lost}.</p>
        <p>The workers are called threads and a group of them is a warp. When a warp disagrees, its threads diverge. Threads that sit out a call are masked: they stay in step but change nothing.</p>
      </>}>
      <Figure size={[s.w, s.h]} label={`Two groups of four pixels. Bright: places ${bright.map(i => i + 1).join(", ") || "none"}. ${lost} turns are lost to waiting.`}>
        {[0, 1].map(g => <g key={g}>
          <text x={s.x[g] + 2 * s.c} y={s.y - 14} textAnchor="middle" className="is-quiet">group {g + 1}</text>
          {calls.map((name, turn) => {
            const needed = !agree(g) || isBright(g * width) === (turn === 0);
            return <g key={name} opacity={turn === state.call ? 1 : .55}>
              <rect x={s.x[g] - 2} y={s.row[turn]} width={4 * s.c + 4} height={s.h2} rx="5" fill={needed ? "#f3e8d1" : "none"} stroke={turn === state.call && needed ? "#382e27" : "#a4937f"} strokeWidth={turn === state.call && needed ? 2.5 : 1.5} strokeDasharray={needed ? undefined : "5 6"} />
              {!needed ? <text x={s.x[g] + 2 * s.c} y={s.row[turn] + s.h2 / 2 + 6} textAnchor="middle" className="is-quiet">not needed</text>
                : places.slice(g * width, (g + 1) * width).map(i => isBright(i) === (turn === 0)
                  ? <g key={i} transform={`translate(${x(i)} ${s.row[turn] + s.h2 / 2})`}><circle r={r * .66} fill="#2c8277" stroke="#382e27" strokeWidth="2" /><path d={`M${-r * .3} 0l${r * .2} ${r * .24}l${r * .4} ${-r * .46}`} fill="none" stroke="#fffaf0" strokeWidth={narrow ? 2.5 : 4} /></g>
                  : <text key={i} x={x(i)} y={s.row[turn] + s.h2 / 2 + 5} textAnchor="middle" style={{ fill: "#a3432f" }} className="is-strong">wait</text>)}
            </g>;
          })}
        </g>)}
        {places.map(i => <Press key={i} x={x(i)} y={s.y + s.c / 2} label={`${isBright(i) ? "Bright" : "Dark"} pixel, place ${i + 1}`} pressed={state.held === i + 1} onPress={() => press(i)}>
          <rect x={-s.c / 2} y={-s.c / 2 - 3} width={s.c} height={s.c + 8} fill="transparent" />
          <g transform={state.held === i + 1 ? "translate(0 -7)" : undefined}><rect x={-r} y={-r} width={2 * r} height={2 * r} rx="3" fill={isBright(i) ? "#fff4c9" : "#3c4a5a"} stroke={state.held === i + 1 ? "#c0532f" : "#382e27"} strokeWidth={state.held === i + 1 ? 5 : 2.5} /></g>
        </Press>)}
        {calls.map((name, turn) => { const y = s.row[turn] + s.h2 / 2, on = turn === state.call; return <g key={name}>
          <text x={s.mid} y={y - (narrow ? 4 : 8)} textAnchor="middle" className={on ? undefined : "is-quiet"}>call {turn + 1}</text>
          <text x={s.mid} y={y + (narrow ? 15 : 21)} textAnchor="middle" className={on ? "is-strong" : "is-quiet"} style={narrow ? { fontSize: 16 } : { fontSize: 27 }}>{name}</text>
        </g>; })}
      </Figure>
      <div className="ls-below">
        <button type="button" className="is-main" onClick={() => set({ call: 1 - state.call })}>{state.call ? "Back to the first call" : "Next call"}</button>
        <Says>
          {state.held ? <p>You are holding a {isBright(state.held - 1) ? "bright" : "dark"} pixel. Press the pixel it should change places with.</p>
            : lost ? <p>The call is “{calls[state.call]}”, and the {state.call ? "bright" : "dark"} pixels in a mixed group can only wait. In both calls together, <strong>{lost} turns are lost</strong>.</p>
            : <p><strong>Nobody waits.</strong> Each group needs only one call, because all four of its pixels want the same thing.</p>}
        </Says>
      </div>
    </Lesson>
  );
}
