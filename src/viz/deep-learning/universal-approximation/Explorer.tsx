"use client";

import { useId } from "react";
import { Choices, Figure, Handle, Lesson, More, Press, Range, Says, pointIn, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { evaluate, sampleXs } from "./model";
import { curve, interpolation, removeRectifiers, traceHinge } from "./hinges";
import styles from "./wire.module.css";

const place = [0, -3, 3, .01] as const;
const spec = { pieces: [2, 1, 6, 1], own: [0, 0, 5, 1], k1: place, k2: place, k3: place, k4: place, k5: place, hinge: [0, 0, 4, 1], offset: [0, -1, 1, .25], jump: [0, -6, 4, .25], probe: [-.5, -3, 3, .25], linear: [0, 0, 1, 1], error: [0, 0, 2, 1] } as const;
const presets = [{ pieces: 3 }, { pieces: 3, jump: 1 }, { pieces: 3, jump: 1, linear: 1 }, { pieces: 5 }, { pieces: 3, error: 1 }];
const xs = sampleXs(), apart = .2;
const cm = (v: number) => `${(Math.abs(v) * 10).toFixed(1)} cm`;
const count = (n: number) => n === 0 ? "no bends" : n === 1 ? "one bend" : `${n} bends`;

export default function Explorer() {
  const narrow = useNarrow(), ridge = useId();
  const { state, set, reset } = useExperiment(spec, presets);
  const { offset, jump, probe, linear, error } = state;
  const inner = state.own ? [state.k1, state.k2, state.k3, state.k4, state.k5].slice(0, state.own).sort((a, b) => a - b)
    : Array.from({ length: state.pieces - 1 }, (_, i) => -3 + 6 * (i + 1) / state.pieces);
  const fitted = interpolation([-3, ...inner, 3]);
  const hinge = Math.min(state.hinge, inner.length - 1), any = hinge >= 0;
  const t = any ? fitted.kinks[hinge] + offset : 0;
  const bent = any ? traceHinge(fitted, hinge, t, jump) : fitted;
  const net = linear ? removeRectifiers(bent) : bent;
  const changed = any && Boolean(offset || jump || linear);
  const ramp = (x: number) => any ? bent.weights[hinge] * (linear ? x - t : Math.max(0, x - t)) : 0;
  const wire = (x: number) => evaluate(net, x), first = (x: number) => evaluate(fitted, x);
  const worst = xs.reduce((best, x) => Math.abs(wire(x) - curve(x)) > Math.abs(wire(best) - curve(best)) + 1e-9 ? x : best, xs[0]);
  const gap = wire(worst) - curve(worst);
  const corners = [-3, ...[...net.kinks].sort((a, b) => a - b), 3];

  const wide = narrow ? 360 : 1000, high = narrow ? 270 : 392, edge = narrow ? 14 : 44;
  const heights = [...corners, ...inner].flatMap(x => [wire(x), first(x)]);
  const roof = Math.max(1.5, ...heights), floor = Math.min(-.75, ...heights);
  const above = narrow ? 32 : 60, below = narrow ? 48 : 62;
  const px = (x: number) => edge + (x + 3) / 6 * (wide - 2 * edge);
  const py = (y: number) => above + (roof - y) / (roof - floor) * (high - above - below);
  const line = (points: readonly number[], f: (x: number) => number) => points.map(x => `${px(x).toFixed(1)},${py(f(x)).toFixed(1)}`).join(" ");
  const unpx = (x: number) => (x - edge) / (wide - 2 * edge) * 6 - 3;

  const put = (bends: number[], pick: number) => set({ own: bends.length, pieces: bends.length + 1, ...Object.fromEntries(bends.map((x, i) => [`k${i + 1}`, x])), hinge: Math.max(0, pick), offset: 0, jump: 0, linear: 0 });
  const roomFor = (x: number) => inner.length < 5 && [-3, ...inner, 3].every(k => Math.abs(k - x) >= apart - 1e-9);
  function add(x: number) {
    if (!roomFor(x)) return;
    const next = [...inner, x].sort((a, b) => a - b);
    put(next, next.indexOf(x));
  }
  function move(i: number, x: number) {
    const low = (i ? inner[i - 1] : -3) + apart, up = (inner[i + 1] ?? 3) - apart;
    put(inner.map((k, j) => j === i ? Math.max(low, Math.min(up, x)) : k), i);
  }
  const middles = [-3, ...inner, 3].slice(1).map((x, i) => (x + [-3, ...inner][i]) / 2);
  const compared = error === 2 ? wire(probe) - ramp(probe) : error === 1 ? curve(probe) : first(probe);
  const probing = changed || error > 0;

  return <Lesson reset={reset}
    ask="Bend the brown wire so that it follows the painted green curve. Press a plus to add a bend."
    working={<>
      <p>The wire is the sum of a straight line and one ramp for each bend: f(x) = b + mx + Σ c · max(0, x − t). A ramp is 0 up to its bend t and rises steadily after it, so it can only change the wire from t onwards. In a network, each ramp is one hidden unit, and the max(0, ·) is called <b>ReLU</b>.</p>
      {any && <table><thead><tr><th>Bend</th><th>Place t</th><th>Change of slope c</th></tr></thead><tbody>{bent.weights.map((c, i) => <tr key={i}><td>{i + 1}</td><td>{(bent.kinks[i] * 10).toFixed(1)} cm</td><td>{c.toFixed(3)}</td></tr>)}</tbody></table>}
      <p>The painted curve is x²/4 − ¾, with 1 unit drawn as 10 cm. The wire touches it at every bend and at both ends, unless a bend was changed by hand. The biggest gap is looked up at 121 places along the curve, so a slightly bigger one could hide between two of them.</p>
      {any && <p>At {(probe * 10).toFixed(1)} cm bend {hinge + 1} adds {(ramp(probe) * 10).toFixed(2)} cm. The wire is {((wire(probe) - curve(probe)) * 10).toFixed(2)} cm above the curve there and {((wire(probe) - first(probe)) * 10).toFixed(2)} cm above the wire as first fitted.</p>}
    </>}>
    <Figure size={[wide, high]} label={`A wire with ${count(linear ? 0 : inner.length)} over a painted curve. The biggest gap is ${cm(gap)}.`}>
      <defs><clipPath id={ridge}><polygon points={`0,${py(curve(-3))} ${line(xs, curve)} ${wide},${py(curve(3))} ${wide},${high} 0,${high}`} /></clipPath></defs>
      <g data-tf={273} data-values={[wide, high].join(" ")} />
      <g clipPath={`url(#${ridge})`}><g data-tf={216} data-values={[0, 0, wide, high].join(" ")} /></g>
      <g data-tf={270} data-values={[narrow ? 13 : 22, ...xs.map(x => px(x)), ...xs.map(x => py(curve(x)))].join(" ")} />
      <polyline data-paper="" points={line(xs, curve)} fill="none" stroke="#a9cdb4" strokeWidth={narrow ? 13 : 22} strokeLinecap="round" />
      <path d={`M${line(xs, curve).replaceAll(" ", "L")}`} fill="none" stroke="transparent" strokeWidth="48" style={{ cursor: "copy" }}
        onClick={event => { const at = pointIn(event.currentTarget.ownerSVGElement!, event); if (at) add(Math.round(unpx(at.x) * 100) / 100); }} />
      {changed && <><polygon points={`${line(corners, wire)} ${line([-3, ...inner, 3].reverse(), first)}`} fill="#f0b64b" fillOpacity=".4" />
        <polyline points={line([-3, ...inner, 3], first)} fill="none" stroke="#6b5a49" strokeWidth="2.5" strokeDasharray="8 6" /></>}
      {error === 2 && any && <polyline points={line(corners, x => wire(x) - ramp(x))} fill="none" stroke="#913e28" strokeWidth="3" strokeDasharray="3 6" />}
      <path d={`M${px(worst)} ${py(wire(worst))}V${py(curve(worst))}`} stroke="#913e28" strokeWidth={narrow ? 3 : 4} />
      <g data-tf={271} data-values={[narrow ? 8 : 12, ...xs.map(x => px(x)), ...xs.map(x => py(wire(x))),
        corners.length, ...Array.from({ length: 7 }, (_, i) => [px(corners[i] ?? 3), py(wire(corners[i] ?? 3))]).flat()].join(" ")} />
      <g data-paper="">
        <polyline points={line(corners, wire)} fill="none" stroke="#5f3517" strokeWidth={narrow ? 8 : 12} strokeLinejoin="round" strokeLinecap="round" />
        <polyline points={line(corners, wire)} fill="none" stroke="#d48a4d" strokeWidth={narrow ? 4 : 7} strokeLinejoin="round" strokeLinecap="round" />
      </g>
      {probing && <><path d={`M${px(probe)} ${py(wire(probe))}V${py(compared)}`} stroke="#28584e" strokeWidth={narrow ? 5 : 7} />
        <Handle x={px(probe)} y={py(wire(probe))} axis="x" label="Measuring place" text={`${(probe * 10).toFixed(1)} cm along, difference ${cm(wire(probe) - compared)}`} now={probe} min={-3} max={3} onDrag={to => set({ probe: unpx(to.x) })} onStep={dx => set({ probe: probe + dx * .25 })}>
          <circle r={narrow ? 9 : 12} fill="#fffaf0" stroke="#28584e" strokeWidth="4" />
        </Handle></>}
      {!linear && inner.length < 5 && middles.map(x => roomFor(x) && <Press key={x.toFixed(3)} x={px(x)} y={py(curve(x)) + (narrow ? 23 : 33)} label={`Add a bend ${(x * 10).toFixed(0)} cm from the middle`} onPress={() => add(Math.round(x * 100) / 100)}>
        <circle r={narrow ? 21 : 24} fill="transparent" /><circle r={narrow ? 11 : 15} fill="#fffaf0" stroke="#28584e" strokeWidth="2.6" /><path d={narrow ? "M-6 0h12M0-6v12" : "M-8 0h16M0-8v16"} stroke="#28584e" strokeWidth="3" />
      </Press>)}
      {inner.map((x, i) => { const at = i === hinge ? t : x; return <Handle key={i} x={px(at)} y={py(wire(at))} axis="x" hit={narrow ? 20 : 24} label={`Bend ${i + 1}`} text={`${(at * 10).toFixed(1)} cm from the middle`} now={at} min={-3} max={3} onPress={() => set({ hinge: i, offset: 0, jump: 0 })} onDrag={to => move(i, Math.round(unpx(to.x) * 100) / 100)} onStep={dx => move(i, Math.round((x + dx * .1) * 100) / 100)}>
        <g data-tf={272} data-values={[narrow ? 8 : 11, Number(i === hinge), px(at), py(wire(at))].join(" ")} />
        <circle data-paper="" r={narrow ? 8 : 11} fill={i === hinge ? "#f0b64b" : "#fffaf0"} stroke="#382e27" strokeWidth="3" />
      </Handle>; })}
      <text x={px(worst) + (worst > 2.2 ? -8 : worst < 0 ? 14 : -14)} y={Math.min(py(wire(worst)), py(curve(worst))) - (narrow ? 14 : 20)} textAnchor={worst > 2.2 || worst >= 0 ? "end" : "start"} className="is-strong ls-halo" style={{ fill: "#913e28" }}>gap {cm(gap)}</text>
    </Figure>
    <div className={styles.act}>
      <button type="button" className={styles.main} disabled={!roomFor(worst) || Boolean(linear)} onClick={() => add(worst)}>Bend it at the biggest gap</button>
      <button type="button" disabled={!any} onClick={() => put(inner.filter((_, i) => i !== hinge), hinge - 1)}>Take a bend out</button>
      <Says>{changed ? <p>{linear ? <>Without its bend, every ramp runs both ways, so the wire is <strong>straight again</strong> and moves on both sides of the spot.</> : jump ? <>Before the yellow bend nothing moved. After it the wire is further and further from the dashed one: a bend changes only <strong>what comes after it</strong>.</> : <>The yellow bend has slipped along, so the wire no longer touches the curve after it.</>}</p>
        : <p>With {count(inner.length)}, the biggest gap is <strong>{cm(gap)}</strong>, at the red line. {inner.length < 5 ? "Between bends the wire is still straight." : "More bends would close the gaps further."}</p>}</Says>
    </div>
    <More>
      <Range label="Turn the wire more at the yellow bend" value={jump} min={-2} max={2} step={.25} onChange={value => set({ jump: value })} />
      <Range label="Slip the yellow bend along" value={offset} min={-1} max={1} step={.25} format={v => `${v * 10} cm`} onChange={value => set({ offset: value })} />
      <Choices label="Equal pieces of wire" options={["2", "3", "4", "5", "6"]} value={state.pieces - 2} onChange={i => set({ own: 0, pieces: i + 2, hinge: 0, offset: 0, jump: 0, linear: 0 })} />
      <Choices label="Each unit" options={["Bends the wire", "Only tilts it"]} value={linear} onChange={value => set({ linear: value })} />
      <Choices label="Measure at one place" options={["The change I made", "The gap to the curve", "What the yellow bend adds"]} value={error} onChange={value => set({ error: value })} />
      {probing && <p>At {(probe * 10).toFixed(1)} cm: {cm(wire(probe) - compared)} {error === 2 ? "from the yellow bend" : error === 1 ? "from the curve" : "of change"}.</p>}
    </More>
  </Lesson>;
}
