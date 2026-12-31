"use client";

import { Figure, Lesson, More, Range, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { judge, optimalJudge, playerSnapshot, realPoints, uniformDensity } from "./players";
import styles from "./stamps.module.css";

const spec = { a: [-2, -3, 3, .01], b: [-2, -3, 3, .01], d0: [0, -6, 6, .001], d1: [0, -6, 6, .001], d2: [0, -6, 6, .001], player: [0, 0, 1, 1], optimal: [0, 0, 1, 1], seen: [0, 0, 18, 1], curve: [0, 0, 1, 1] } as const;
const presets = [{ curve: 1 }, { b: 2, curve: 1 }];
const clamp = (v: number, max: number) => Math.max(-max, Math.min(max, v));
const mm = (u: number) => 30 + 5 * u;
const kind = (u: number) => u >= -2.6 && u <= -1.4 ? 0 : u >= 1.4 && u <= 2.6 ? 1 : -1;
const n = (v: number) => v.toFixed(3).replace("-", "−");

function Stamp({ width, tall, forged }: { width: number; tall: number; forged?: boolean }) {
  return <><rect x={-width / 2} y={-tall / 2} width={width} height={tall} fill={forged ? "#e9b49c" : "#b9d5c3"} stroke="#382e27" strokeWidth="1.8" strokeDasharray="3 1.6" />
    <path d={forged ? `M${-width * .22} ${tall * .22}L0 ${-tall * .24}L${width * .22} ${tall * .22}Z` : `M${-width * .25} 0h${width * .5}`} fill="none" stroke={forged ? "#7d2f1b" : "#1e453d"} strokeWidth="2" /></>;
}

export default function Explorer() {
  const narrow = useNarrow();
  const { state, set, reset } = useExperiment(spec, presets);
  const { a, b, d0, d1, d2, seen, optimal } = state;
  const coeff = [d0, d1, d2] as const, run = playerSnapshot([a, b], coeff), total = run.fake.length;
  const flat = !d0 && !d1 && !d2, graph = Boolean(state.curve || optimal || !flat);
  const kinds = run.fake.map(kind), found = [0, 1].map(k => kinds.slice(0, seen).filter(v => v === k).length);
  const odd = seen - found[0] - found[1], done = seen === total;
  const empty = done && odd < total ? found.findIndex(v => v === 0) : -1;

  const wide = narrow ? 360 : 1000, unit = narrow ? 53 : 145, deck = narrow ? 290 : 396;
  const px = (u: number) => wide / 2 + u * unit;
  const shelf = narrow ? 24 : 34, shelfTall = narrow ? 66 : 96, rule = narrow ? 112 : 160, tray = narrow ? 138 : 196, trayTall = deck - tray - 4;
  const sizeOf = (u: number) => mm(u) * (narrow ? .5 : 1.2), tall = narrow ? 13 : 22, trayWide = unit * (narrow ? 1.96 : 1.8);
  // Nine stamps of one size lie in three rows of three.
  const lay = (centre: number, i: number, first: number) => ({ x: px(centre) + (i % 3 - 1) * (mm(centre) * (narrow ? .5 : 1.2) + (narrow ? 11 : 26)) - (narrow ? 3 : 6), y: first + Math.floor(i / 3) * (narrow ? 20 : 29) });
  const spot = (i: number) => { const second = i > 8 && Math.abs(a - b) < 1.7; return lay(i > 8 ? b : a, i % 9, tray + (narrow ? 17 : 24) + (second ? narrow ? 62 : 92 : 0)); };
  const graphTop = deck + (narrow ? 26 : 34), graphTall = narrow ? 66 : 92, high = graph ? graphTop + graphTall + (narrow ? 22 : 28) : deck + 6;
  const gy = (p: number) => graphTop + (1 - p) * graphTall;
  const curve = Array.from({ length: 61 }, (_, i) => -3 + i / 10).map(u => `${px(u).toFixed(1)},${gy(judge(u, coeff).probability).toFixed(1)}`).join(" ");
  const edges = [...new Set([-2, 2, a, b].flatMap(v => [v - .3, v + .3]))].sort((p, q) => p - q);
  const best = edges.slice(1).flatMap((to, i) => {
    const middle = (edges[i] + to) / 2, real = uniformDensity(middle, [-2, 2]), fake = uniformDensity(middle, [a, b]);
    return real + fake ? [{ from: edges[i], to, p: optimalJudge(real, fake) }] : [];
  });
  // Ten small steps for one player, with the other held still.
  function teachChecker() {
    let c: [number, number, number] = [d0, d1, d2];
    for (let i = 0; i < 10; i++) { const { dGrad } = playerSnapshot([a, b], c); c = [clamp(c[0] - dGrad[0], 6), clamp(c[1] - dGrad[1], 6), clamp(c[2] - dGrad[2], 6)]; }
    set({ d0: c[0], d1: c[1], d2: c[2], curve: 1 });
  }
  function teachForger() {
    let c: [number, number] = [a, b];
    for (let i = 0; i < 10; i++) { const { gGrad } = playerSnapshot(c, coeff); c = [clamp(c[0] - gGrad[0], 3), clamp(c[1] - gGrad[1], 3)]; }
    print({ a: c[0], b: c[1], curve: 1 });
  }
  const print = (next: Partial<typeof state>) => set({ ...next, seen: 0 });

  return <Lesson reset={reset}
    ask="Real stamps come in two sizes. Below them are a forger's copies. Check the copies one at a time, and then look at all of them together."
    working={<>
      <p>The forger is a small network that prints stamps around two sizes, {mm(a).toFixed(1)} mm and {mm(b).toFixed(1)} mm, each with a little wobble. The checker is another network that gives every size a chance of being real, D(x) = sigmoid(d₀ + d₁x/3 + d₂(x/3)²). The two learn against each other. Together they are a <b>generative adversarial network</b>, or GAN.</p>
      <table><thead><tr><th>Batch of 18</th><th>Small</th><th>Large</th><th>Neither</th></tr></thead><tbody><tr><td>Real</td><td>{realPoints.filter(u => kind(u) === 0).length}</td><td>{realPoints.filter(u => kind(u) === 1).length}</td><td>0</td></tr><tr><td>Forged</td><td>{kinds.filter(k => k === 0).length}</td><td>{kinds.filter(k => k === 1).length}</td><td>{kinds.filter(k => k < 0).length}</td></tr></tbody></table>
      <p>The checker&apos;s loss is {n(run.dLoss)} and the forger&apos;s loss is {n(run.gLoss)}. When one of them learns, it takes ten small steps of size 1 while the other is held still. The forger can only follow the slope of the checker&apos;s curve where its own stamps are: {n(judge(a, coeff).slope)} and {n(judge(b, coeff).slope)}. On a flat curve it gets no hint at all, even with a whole size missing. Missing a whole kind is called <b>mode collapse</b>.</p>
      <p>With as many real as forged stamps, the best possible checker answers real / (real + forged) at each size. Sizes that nobody prints have no answer.</p>
    </>}>
    <Figure size={[wide, high]} label={`${seen} of ${total} forged stamps checked. Small ${found[0]}, large ${found[1]}, neither ${odd}.`}>
      <g data-tf={333} data-values={[wide, deck, shelf, tray, tall].join(" ")} />
      {[-2, 2].map((u, k) => <g key={u}>
        <text x={px(u)} y={shelf - 9} textAnchor="middle">{narrow ? k ? "real, large" : "real, small" : k ? "real large stamps" : "real small stamps"}</text>
        <g data-tf={330} data-values={[px(u) - trayWide / 2, shelf, trayWide, shelfTall, 2].join(" ")} />
        <rect data-paper="" x={px(u) - trayWide / 2} y={shelf} width={trayWide} height={shelfTall} rx="6" fill="#e3eee4" stroke="#28584e" strokeWidth="2" />
        <g data-tf={330} data-values={[px(u) - trayWide / 2, tray, trayWide, trayTall, Number(empty === k)].join(" ")} />
        <rect data-paper="" x={px(u) - trayWide / 2} y={tray} width={trayWide} height={trayTall} rx="6" fill={empty === k ? "#fbe3d3" : "#fffaf0"} stroke={empty === k ? "#913e28" : "#776656"} strokeWidth={empty === k ? 4 : 2} strokeDasharray={empty === k ? "8 6" : undefined} />
      </g>)}
      {realPoints.map((u, i) => <g key={i} transform={`translate(${lay(i > 8 ? 2 : -2, i % 9, 0).x + (narrow ? 3 : 6)} ${lay(0, i % 9, shelf + (narrow ? 13 : 19)).y})`}><g data-tf={332} data-values={[sizeOf(u), tall].join(" ")} /><g data-paper=""><Stamp width={sizeOf(u)} tall={tall} /></g></g>)}
      <path d={`M${px(-3)} ${rule}H${px(3)}${[-3, -2, -1, 0, 1, 2, 3].map(u => `M${px(u)} ${rule - 5}v10`).join("")}`} stroke="#382e27" strokeWidth="2" />
      {[-2, 0, 2].map(u => <text key={u} x={px(u) + (narrow ? 0 : 0)} y={rule + (narrow ? 19 : 26)} textAnchor="middle" className="is-quiet">{mm(u)} mm</text>)}
      {run.fake.map((u, i) => { const at = spot(i), checked = i < seen; return <g key={i}>
        <g data-tf={331} data-values={[at.x, at.y, sizeOf(u), tall, Number(checked), kinds[i], Number(i === seen - 1 && !done)].join(" ")} />
        <g data-paper="" transform={`translate(${at.x} ${at.y})`} opacity={checked ? 1 : .35}>
          {i === seen - 1 && !done && <rect x={-sizeOf(u) / 2 - 6} y={-tall / 2 - 6} width={sizeOf(u) + 12} height={tall + 12} fill="#f0b64b" />}
          <Stamp width={sizeOf(u)} tall={tall} forged />{checked && <path transform={`translate(${sizeOf(u) / 2 + (narrow ? 7 : 11)} 0) scale(${narrow ? .7 : 1})`} d={kinds[i] < 0 ? "M-5-5L5 5M5-5L-5 5" : "M-6 0l4 5 8-10"} fill="none" stroke={kinds[i] < 0 ? "#913e28" : "#28584e"} strokeWidth="3.4" />}
        </g>
      </g>; })}
      {empty >= 0 && <text x={px(empty ? 2 : -2)} y={tray + (narrow ? 26 : 40)} textAnchor="middle" className="is-strong" style={{ fill: "#7d2f1b" }}>{narrow ? "none" : "none forged"}</text>}
      {graph && <>
        <text x={px(-3)} y={graphTop - (narrow ? 5 : 8)} className="is-quiet">{narrow ? "chance of being real, says the checker" : "how likely the checker thinks each size is real"}</text>
        <path d={`M${px(-3)} ${gy(0)}H${px(3)}M${px(-3)} ${gy(1)}H${px(3)}`} stroke="#9b8a77" strokeWidth="1.4" /><path d={`M${px(-3)} ${gy(.5)}H${px(3)}`} stroke="#9b8a77" strokeDasharray="3 6" />
        <polyline points={curve} fill="none" stroke="#382e27" strokeWidth={narrow ? 3 : 4} />
        {Boolean(optimal) && best.map(({ from, to, p }) => <path key={from} d={`M${px(from)} ${gy(p)}H${px(to)}`} stroke="#28584e" strokeWidth="6" />)}
        {[a, b].map((u, i) => <circle key={i} cx={px(u)} cy={gy(judge(u, coeff).probability)} r={narrow ? 5 : 8} fill="#e9b49c" stroke="#7d2f1b" strokeWidth="2.5" />)}
        <text x={px(3)} y={gy(1) - 5} textAnchor="end" className="is-quiet">100%</text><text x={px(3)} y={gy(0) - 6} textAnchor="end" className="is-quiet">0%</text>
      </>}
      <text x={wide / 2} y={tray + trayTall / 2 - (narrow ? 14 : 18)} textAnchor="middle">{narrow ? "forged" : "forged stamps"}</text>
      <text x={wide / 2} y={tray + trayTall / 2 + (narrow ? 14 : 20)} textAnchor="middle" className="is-strong" style={{ fontSize: narrow ? 19 : 30 }}>{seen} of {total}</text>
      <text x={wide / 2} y={tray + trayTall / 2 + (narrow ? 32 : 48)} textAnchor="middle">checked</text>
    </Figure>
    <div className={styles.act}>
      {done ? <button type="button" className={styles.main} onClick={() => print(empty >= 0 || odd ? { a: -2, b: 2 } : { a: -2, b: -2 })}>{empty >= 0 || odd ? "Have the forger print both sizes" : "Go back to one size only"}</button>
        : <><button type="button" className={styles.main} onClick={() => set({ seen: seen + 1 })}>Check the next stamp</button><button type="button" onClick={() => set({ seen: total })}>{seen ? "Check the rest" : "Check them all"}</button></>}
      <Says><p>{!seen ? <>There are 18 forged stamps. None of them has been checked yet.</>
        : !done ? <>This one is {mm(run.fake[seen - 1]).toFixed(1)} mm wide. {kinds[seen - 1] < 0 ? "No real stamp has that size, so it is an easy catch." : <>Real {kinds[seen - 1] ? "large" : "small"} stamps look just like that, so it <strong>passes</strong>.</>}</>
        : empty >= 0 ? <>{odd ? `${total - odd} of the 18 passed` : "Every stamp passed"}, yet one tray is <strong>empty</strong>. Not one {empty ? "large" : "small"} stamp was forged, and checking one at a time never showed it.</>
        : <>{found[0]} small, {found[1]} large{odd ? ` and ${odd} of the wrong size` : ""}. {odd ? "The odd ones are easy to catch." : <>Now the forger covers <strong>both sizes</strong>.</>}</>}</p></Says>
    </div>
    <More>
      <Range label="First size the forger prints" min={-3} max={3} step={.1} value={a} format={v => `${mm(v).toFixed(1)} mm`} onChange={value => print({ a: value })} />
      <Range label="Second size the forger prints" min={-3} max={3} step={.1} value={b} format={v => `${mm(v).toFixed(1)} mm`} onChange={value => print({ b: value })} />
      <div className="ls-row">
        <button type="button" onClick={teachChecker}>Let the checker learn a little</button>
        <button type="button" onClick={teachForger}>Let the forger learn a little</button>
      </div>
      <label><input type="checkbox" checked={graph} disabled={!flat} onChange={event => set({ curve: Number(event.target.checked), optimal: 0 })} /> Show what the checker thinks of each size</label>
      <label><input type="checkbox" checked={Boolean(optimal)} onChange={event => set({ optimal: Number(event.target.checked) })} /> Add the best possible checker (green)</label>
      {graph && flat && <p>The checker gives every size 50%. Its curve is flat, so the forger gets no hint about which way to go.</p>}
    </More>
  </Lesson>;
}
