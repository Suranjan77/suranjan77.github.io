"use client";

import { Choices, Figure, Lesson, More, Press, Range, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { memoryTrace, recurrentPulse } from "./intervention";

const spec = { t: [3, 1, 6, 1], f: [.8, 0, 1, .05], mode: [0, 0, 3, 1] } as const;
const presets = [{}, { mode: 1 }, { mode: 2 }, { mode: 1, f: .95 }, { t: 6, mode: 2 }];
const n = (v: number) => v === 0 ? "0" : v < .005 ? "~0" : v >= .995 ? "1" : v.toFixed(2);

export default function Explorer() {
  const narrow = useNarrow();
  const { state, set, reset } = useExperiment(spec, presets);
  const { t, f, mode } = state;
  const trace = memoryTrace(f, t, mode), plain = memoryTrace(f, t, 0), recurrent = recurrentPulse(f);
  const wide = narrow ? 360 : 1000, high = narrow ? 246 : 392;
  const col = wide / 8, mid = (i: number) => (i + .5) * col;
  const ww = narrow ? 34 : 86, wt = narrow ? 26 : 34, wh = narrow ? 56 : 118;
  const floor = narrow ? 206 : 334, ball = narrow ? 17 : 38, ground = narrow ? 116 : 190;

  return <Lesson reset={reset}
    ask="A network gets a number at step 0 and keeps it in its memory, the lower row. The windows show it. Press a window to shut it. Is the number lost?"
    working={<>
      <p>The memory is cₜ = fₜ · cₜ₋₁, because nothing new is written after step 0. Here f is the share that is kept. The window shows hₜ = oₜ · tanh(cₜ). Here o is 1 for an open window and 0 for a shut one, and tanh squeezes any number into the range from −1 to 1. A network with such gates and a separate memory is called an <b>LSTM</b>.</p>
      <p>In a real LSTM the gates are not set by hand. The network works them out at each step from the current input and what it showed last. A third gate decides how much of something new to write.</p>
      <table><thead><tr><th>Step</th><th>Keeps</th><th>Window</th><th>Memory</th><th>Shown</th><th>Simple network</th></tr></thead><tbody>{trace.map((cell, i) => <tr key={i}><td>{i}</td><td>× {cell.f}</td><td>{cell.o ? "open" : "shut"}</td><td>{cell.c.toFixed(4)}</td><td>{cell.h.toFixed(4)}</td><td>{recurrent[i].toFixed(4)}</td></tr>)}</tbody></table>
      <p>The last column is a simple recurrent network, hₜ = tanh({f} · hₜ₋₁). It has no separate memory: what it shows is all it has, so hiding the number would lose it.</p>
    </>}>
    <Figure size={[wide, high]} label={`Eight steps. At step ${t} the memory holds ${n(trace[t].c)} and the window shows ${n(trace[t].h)}. At step ${t + 1} the window shows ${n(trace[t + 1].h)}.`}>
      <g data-tf={300} data-values={[wide, ground, floor + (narrow ? 8 : 14), col, t].join(" ")} />
      <g data-paper="">
        <rect x="0" y="8" width={wide} height={ground - 8} fill="#d9b08c" stroke="#5e4632" strokeWidth="2" />
        <rect x="0" y={ground} width={wide} height={floor + (narrow ? 8 : 14) - ground} fill="#5a4a40" />
        <rect x={t * col} y={ground} width={col} height={floor + (narrow ? 8 : 14) - ground} fill="#7d6857" />
      </g>
      <path d={`M0 ${ground}H${wide}`} stroke="#5e4632" strokeWidth="3" />
      <text x={narrow ? 5 : 20} y={ground - (narrow ? 10 : 12)}>what the windows show</text>
      <text x={narrow ? 5 : 20} y={ground + (narrow ? 18 : 28)} style={{ fill: "#fffaf0" }}>memory</text>
      {trace.map((cell, i) => {
        const x = mid(i), shut = !cell.o, light = cell.h, here = i === t && mode > 0;
        const art = <>
          <g data-tf={301} data-values={[x, wt, ww, wh, Number(shut), light, Number(here)].join(" ")} />
          <g data-paper=""><rect x={x - ww / 2 - 3} y={wt - 3} width={ww + 6} height={wh + 6} fill={here ? "#f0b64b" : "#5e4632"} />
          <rect x={x - ww / 2} y={wt} width={ww} height={wh} fill="#2c3338" />
          {!shut && <rect x={x - ww / 2} y={wt} width={ww} height={wh} fill="#ffdc80" fillOpacity={Math.min(1, light * 1.25).toFixed(3)} />}
          {shut ? <><rect x={x - ww / 2} y={wt} width={ww} height={wh} fill="#28584e" />{Array.from({ length: 7 }, (_, k) => <path key={k} d={`M${x - ww / 2 + 3} ${wt + (k + .7) * wh / 7.4}h${ww - 6}`} stroke="#14362f" strokeWidth={narrow ? 2 : 4} />)}</>
            : <path d={`M${x} ${wt}V${wt + wh}M${x - ww / 2} ${wt + wh * .42}h${ww}`} stroke="#5e4632" strokeWidth={narrow ? 1.6 : 3} />}
          </g>
          <rect x={x - (narrow ? 16 : 28)} y={wt + wh - (narrow ? 20 : 34)} width={narrow ? 32 : 56} height={narrow ? 17 : 27} rx="3" fill="#fffaf0" />
          <text x={x} y={wt + wh - (narrow ? 7 : 14)} textAnchor="middle" className="is-strong" style={narrow ? { fontSize: 12.5 } : undefined}>{n(cell.h)}</text>
        </>;
        return i < 1 || i > 6 ? <g key={i}>{art}</g> : <Press key={i} label={`Window at step ${i}, ${shut ? "shut" : "open"}, shows ${n(cell.h)}`} pressed={shut} onPress={() => set({ t: i, mode: shut ? 0 : 1 })}>{art}</Press>;
      })}
      {trace.map((cell, i) => {
        const x = mid(i), y = floor - (narrow ? 22 : 54), here = i === t, r = ball * Math.sqrt(cell.c);
        return <g key={i}>
          {i > 0 && <text x={i * col} y={narrow ? floor - 52 : ground + 28} textAnchor="middle" style={{ fill: cell.f === f || i !== t ? "#e8dcc6" : "#ffd774", fontSize: narrow ? 12 : 16 }}>{narrow && !(i === 1 || i === t) ? "" : `×${cell.f}`}</text>}
          {plain[i].c > cell.c + .005 && <circle cx={x} cy={y} r={(ball * Math.sqrt(plain[i].c)).toFixed(2)} fill="none" stroke="#e8dcc6" strokeWidth="1.8" strokeDasharray="4 4" />}
          <g data-tf={302} data-values={[x, y, r].join(" ")} />
          {r > 0 && <circle data-paper="" cx={x} cy={y} r={r.toFixed(2)} fill="#ffd774" stroke="#8a5a14" strokeWidth="2" />}
          <text x={x} y={floor + (narrow ? 4 : 7)} textAnchor="middle" className="is-strong" style={{ fill: "#fffaf0", fontSize: narrow ? 12.5 : 17 }}>{n(cell.c)}</text>
          <text x={x} y={high - (narrow ? 14 : 18)} textAnchor="middle" className={here ? "is-strong" : "is-quiet"}>{i ? i : "step 0"}</text>
        </g>;
      })}
    </Figure>
    <Says><p>{mode === 1 ? <>The number seems gone, because the shut window shows 0. The memory below still holds <strong>{n(trace[t].c)}</strong>, and at step {t + 1} the number is back in the window.</>
      : mode === 2 ? <>The memory was wiped at step {t}. From here on every window shows <strong>0</strong>, because there is nothing left to show.</>
      : mode === 3 ? <>At step {t} the memory kept all of it, so every number from here on is a bit larger than before.</>
      : <>The number fades a little at each step: the memory keeps {Math.round(f * 100)}% of it every time. Every window is open.</>}</p></Says>
    <Choices label={`At step ${t}`} options={["Nothing special", "Shut the window", "Wipe the memory", "Keep all of it"]} value={mode} onChange={value => set({ mode: value })} />
    <More>
      <Range label="How much the memory keeps at each step" min={0} max={1} step={.05} value={f} format={v => `${Math.round(v * 100)}%`} onChange={value => set({ f: value })} />
      <Range label="Which step to change" min={1} max={6} step={1} value={t} onChange={value => set({ t: value })} />
    </More>
  </Lesson>;
}
