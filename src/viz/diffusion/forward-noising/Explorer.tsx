"use client";

import { useMemo, type PointerEvent } from "react";
import { Choices, Figure, Handle, Lesson, More, pointIn, Range, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { alphaAt, chainStepAt, chainSteps, fixtureIndex, forwardChain, noiseField, pixelTerms, portrait, side } from "./pixels";
import styles from "./portrait.module.css";

const pixels = side * side - 1;
const spec = { t: [.15, 0, 1, .01], r: [8, 0, side - 1, 1], c: [10, 0, side - 1, 1], seed: [19, 0, 999, 1], fixture: [1, 0, 1, 1], schedule: [0, 0, 1, 1],
  clean: [0, 0, 1, 1], chainMode: [0, 0, 1, 1], pinMode: [0, 0, 1, 1], pin: [fixtureIndex, 0, pixels, 1], pinT: [0, 0, 1, .01], pinSeed: [19, 0, 999, 1],
  pinFixture: [1, 0, 1, 1], pinSchedule: [0, 0, 1, 1] } as const;
const presets = [{ t: 0 }, { t: .25 }, { t: .5 }, { t: .25, schedule: 1 }, { t: .25, fixture: 0, seed: 20 }];
const fmt = (n: number) => (Math.abs(n) < .005 ? "0" : Number(n.toFixed(2)).toString()).replace("-", "−");
const percent = (p: number) => p > 0 && p < .005 ? "<1%" : `${Math.round(p * 100)}%`;

/** Paper, gold, green, ink: the colours of the drawing in order of darkness, so noise is made of the same paint. */
const paint = [[-1, 255, 246, 224], [-.35, 236, 176, 72], [.1, 104, 182, 164], [.35, 44, 130, 119], [1, 22, 40, 43]] as const;
function colour(value: number) {
  const v = Math.max(-1, Math.min(1, value)), i = Math.max(1, paint.findIndex(stop => v <= stop[0]));
  const a = paint[i - 1], b = paint[i], k = (v - a[0]) / (b[0] - a[0]);
  return `rgb(${[1, 2, 3].map(j => Math.round(a[j] + (b[j] - a[j]) * k)).join(",")})`;
}

export default function Explorer() {
  const narrow = useNarrow();
  const { state, set, reset } = useExperiment(spec, presets);
  const { t, r, c, seed, fixture, schedule, clean, chainMode, pin, pinT, pinSeed, pinFixture, pinSchedule, pinMode } = state;
  const i = r * side + c;
  const alpha = alphaAt(chainMode ? chainStepAt(t) / chainSteps : t, schedule);
  const { field, image } = useMemo(() => {
    const field = noiseField(seed, !!fixture);
    return { field, image: clean ? portrait : portrait.map((v, n) => chainMode ? forwardChain(n, seed, t, schedule).value : pixelTerms(v, field[n], alpha).value) };
  }, [clean, chainMode, seed, t, schedule, fixture, alpha]);
  const chain = forwardChain(i, seed, t, schedule);
  const from = chainMode ? chain.previous : portrait[i], draw = chainMode ? chain.innovation : field[i];
  const terms = chainMode ? chain : pixelTerms(portrait[i], field[i], alpha);
  const kept = pinMode ? forwardChain(pin, pinSeed, pinT, pinSchedule) : pixelTerms(portrait[pin], noiseField(pinSeed, !!pinFixture)[pin], alphaAt(pinT, pinSchedule));

  const g = narrow ? { x: 108, y: 3, cell: 15.6 } : { x: 262, y: 4, cell: 25.5 };
  const wide = side * g.cell, cell = (n: number) => Math.max(0, Math.min(side - 1, Math.floor(n)));
  const pick = (x: number, y: number) => set({ c: cell((x - g.x) / g.cell), r: cell((y - g.y) / g.cell) });
  const press = (event: PointerEvent<SVGRectElement>) => { const at = pointIn(event.currentTarget.ownerSVGElement!, event); if (at) pick(at.x, at.y); };
  const spot = { x: g.x + (c + .5) * g.cell, y: g.y + (r + .5) * g.cell };
  const recipe = [[chainMode ? "a step ago" : "picture", from, terms.a, terms.signal], ["noise", draw, terms.b, terms.noise]] as const;
  const box = narrow ? 44 : 62;

  return <Lesson reset={reset} ask="This picture of a drop with glasses is slowly buried in random noise. Move time along, or press a pixel to see what it is made of."
    working={<>
      <p>Each pixel is a number from −1 (paper) to 1 (ink). The mix is √A × picture + √(1 − A) × noise. Here A = {fmt(alpha)}, so the picture is multiplied by {fmt(terms.a)} and the noise by {fmt(terms.b)}. A is the share of the picture that is left. The two multipliers squared always add to 1.</p>
      <p>Pixel row {r + 1}, column {c + 1}: {fmt(terms.a)} × {fmt(from)} + {fmt(terms.b)} × {fmt(draw)} = <strong>{fmt(terms.value)}</strong>. The screen cannot show more than 1 or less than −1, so it stops there. The mix keeps the real number.</p>
      <p>{chainMode ? `Twenty small steps, each with its own fresh noise. This is step ${chain.step}: the pixel one step ago, scaled down a little, plus new noise.` : "Moving time keeps the same noise and changes how much of it is mixed in."} {fixture && i === fixtureIndex && !chainMode ? "The noise in this pixel is set to exactly −1, so at half time it cancels the ink." : `The noise comes from a random number list, number ${seed}.`}</p>
      <p>Picture strength compared with noise, A ÷ (1 − A), is {alpha === 1 ? "endless, as there is no noise yet" : fmt(alpha / (1 - alpha))}.</p>
    </>}>
    <Figure size={narrow ? [360, 340] : [1000, 416]} label={`${clean ? "Clean picture of a drop with glasses" : `Picture of a drop with glasses, with ${percent(1 - alpha)} noise`}. Pixel in row ${r + 1}, column ${c + 1}: ${fmt(terms.signal)} from the picture and ${fmt(terms.noise)} from noise make ${fmt(terms.value)}.`}>
      {([["picture", alpha], ["noise", 1 - alpha]] as const).map(([name, share], n) => <g key={name} transform={narrow ? `translate(50 ${84 + n * 78})` : `translate(116 ${150 + n * 128})`}>
        <text textAnchor="middle" className="is-strong" style={{ fontSize: narrow ? 26 : 50 }}>{percent(share)}</text>
        <text textAnchor="middle" y={narrow ? 21 : 32}>{name}</text>
      </g>)}

      <g data-tf={492} data-values={[g.x, g.y, wide, g.cell].join(" ")} />
      <rect data-paper="" x={g.x} y={g.y} width={wide} height={wide} fill="#fff6e0" />
      <g data-tf={490} data-values={[g.x, g.y, g.cell, side, ...image].join(" ")} />
      <g data-paper="" shapeRendering="crispEdges">{image.map((value, n) => <rect key={n} x={g.x + n % side * g.cell} y={g.y + Math.floor(n / side) * g.cell} width={g.cell + .4} height={g.cell + .4} fill={colour(value)} />)}</g>
      <rect x={g.x} y={g.y} width={wide} height={wide} fill="transparent" stroke="#5c4b3c" strokeWidth={narrow ? 3 : 5} style={{ cursor: "pointer" }} onPointerDown={press} />
      <Handle x={spot.x} y={spot.y} hit={narrow ? 18 : 22} label="Chosen pixel" text={`Row ${r + 1}, column ${c + 1}: ${fmt(terms.value)}`} now={i} min={0} max={pixels}
        onDrag={to => pick(to.x, to.y)} onStep={(dx, dy) => set({ c: cell(c + dx), r: cell(r - dy) })}>
        <g data-tf={493} data-values={[g.cell, image[i], i].join(" ")} />
        <rect data-paper="" x={-g.cell / 2 - 2} y={-g.cell / 2 - 2} width={g.cell + 4} height={g.cell + 4} fill={colour(image[i])} stroke="#fff" strokeWidth={narrow ? 5 : 7} />
        <rect x={-g.cell / 2 - 2} y={-g.cell / 2 - 2} width={g.cell + 4} height={g.cell + 4} fill="none" stroke="#c23f1f" strokeWidth={narrow ? 3 : 4} />
      </Handle>

      {!narrow && <text x="722" y="24" className="is-strong">This pixel</text>}
      {[...recipe, ["mix", terms.value, 1, terms.value] as const].map(([name, value, times, part], n) => {
        const x = narrow ? 8 + n * 122 : 722, y = narrow ? 280 : 46 + n * 128, last = n === 2;
        return <g key={n} transform={`translate(${x} ${y})`}>
          {last && !narrow && <path d="M0 -14h270" stroke="#5c4b3c" strokeWidth="3" />}
          <g data-tf={491} data-values={[box, value, Number(last)].join(" ")} />
          <rect data-paper="" width={box} height={box} fill={colour(value)} stroke={last ? "#c23f1f" : "#5c4b3c"} strokeWidth={last ? 4 : 2} />
          <text x={box + (narrow ? 7 : 16)} y={narrow ? 14 : 22} className={last ? "is-strong" : undefined}>{name}</text>
          <text x={box + (narrow ? 7 : 16)} y={narrow ? 35 : 52} className="is-strong" style={{ fontSize: narrow ? 17 : 26 }}>{fmt(part)}</text>
          {!narrow && !last && <text x={box + 90} y="51" className="is-quiet">= {fmt(times)} × {fmt(value)}</text>}
          {n > 0 && <text x={narrow ? -9 : box / 2} y={narrow ? 28 : -24} textAnchor="middle" className="is-strong" style={{ fontSize: narrow ? 18 : 28 }}>{last ? "=" : "+"}</text>}
        </g>;
      })}
    </Figure>
    <div className="ls-below">
      <div className={styles.time}><Range label="Time" value={t} min={0} max={1} step={.01} onChange={t => set({ t })} format={v => v ? v === 1 ? "all the way" : `${Math.round(v * 100)}% of the way` : "not started"} /></div>
      <Says><p>{alpha === 1 ? "No noise yet. This is the clean picture." : alpha === 0 ? "Nothing of the picture is left. Only noise." : <>The mix is {percent(alpha)} picture and {percent(1 - alpha)} noise. {
        Math.abs(terms.value) < .02 ? <>In the chosen pixel, ink and noise are equally strong and opposite, so they <strong>cancel out</strong>.</>
          : alpha > .6 ? "You can still tell what it shows." : alpha > .25 ? "The drop is getting hard to spot." : "The drop is almost gone."}</>} {t > 0 && "A model learns to undo this."}</p></Says>
    </div>
    <More>
      <button type="button" onClick={() => set({ seed: (seed + 1) % 1000, fixture: 0 })}>Try different noise</button>
      <button type="button" aria-pressed={!!clean} onClick={() => set({ clean: 1 - clean })}>Show the clean picture</button>
      <Choices label="How the picture fades" options={["At an even rate", "Slowly, then fast"]} value={schedule} onChange={schedule => set({ schedule })} />
      <Choices label="Where the noise comes from" options={["One lot, mixed in more and more", "A new lot at each of 20 steps"]} value={chainMode} onChange={chainMode => set({ chainMode })} />
      <div className={styles.keep}><button type="button" onClick={() => set({ pin: i, pinT: t, pinSeed: seed, pinFixture: fixture, pinSchedule: schedule, pinMode: chainMode })}>Keep this pixel to compare</button>
        <p>Kept: row {Math.floor(pin / side) + 1}, column {pin % side + 1}, at {Math.round(pinT * 100)}% of the way. Picture {fmt(kept.signal)} + noise {fmt(kept.noise)} = {fmt(kept.value)}.</p></div>
    </More>
  </Lesson>;
}
