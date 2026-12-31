"use client";

import { memo, useId } from "react";
import { Figure, Handle, Lesson, More, Range, Says, pointIn, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { decodeGlyph, exemplar, gaussianPair, glyphNames, means, posteriorDraw } from "./posterior";
import styles from "./cloud.module.css";

const spec = { glyph: [6, 0, 7, 1], ex: [0, -4, 4, .001], ey: [0, -4, 4, .001], seed: [0, 0, 999, 1], priorMean: [0, 0, 1, 1], sx: [.25, .25, 2, .05], sy: [.25, .25, 2, .05], sample: [1, 0, 1, 1], pinX: [1, -4, 4, .001], pinY: [-1, -4, 4, .001], kept: [0, 0, 1, 1] } as const;
const old = { glyph: 0, ex: 1, ey: -1, sx: .5, sy: 2 };
const presets = [old, { ...old, sample: 0 }, { ...old, sx: 1 }, { ...old, ex: 0, ey: 0 }, { ...old, glyph: 6 }];
const n = (v: number) => v.toFixed(2).replace("-", "−");

/** A 16 × 16 drawing. Pixels with the same darkness share one path. */
const Drawing = memo(function Drawing({ image, size }: { image: number[]; size: number }) {
  const tones = new Map<number, string>();
  image.forEach((value, i) => {
    const tone = Math.round(Math.max(0, Math.min(1, value)) * 24);
    if (tone) tones.set(tone, (tones.get(tone) ?? "") + `M${i % 16} ${Math.floor(i / 16)}h1.03v1.03h-1.03z`);
  });
  return <g transform={`scale(${size / 16})`}>{[...tones].map(([tone, d]) => <path key={tone} d={d} fill="#382e27" fillOpacity={tone / 24} />)}</g>;
});

export default function Explorer() {
  const narrow = useNarrow(), blur = useId(), clip = useId();
  const { state, set, reset } = useExperiment(spec, presets);
  const { glyph, ex, ey, sx, sy, sample, pinX, pinY, seed, priorMean, kept } = state;
  const mu = priorMean ? ([0, 0] as const) : means[glyph];
  const draw = posteriorDraw(mu, [sx, sy], sample ? [ex, ey] : [0, 0]), pin = posteriorDraw(mu, [sx, sy], [pinX, pinY]);
  const [zx, zy] = draw.z, [kx, ky] = pin.z;
  const image = decodeGlyph([zx, zy]);
  const keptImage = decodeGlyph([kx, ky]);
  const source = exemplar(glyph);
  const stamps = means.map((_, i) => exemplar(i));
  const miss = image.reduce((sum, value, i) => sum + (value - source[i]) ** 2, 0) / image.length;
  const far = Math.hypot(sample ? ex : 0, sample ? ey : 0);

  const wide = narrow ? 360 : 1000, high = narrow ? 460 : 420;
  const mx = narrow ? 2 : 6, my = narrow ? 2 : 6, mw = narrow ? 356 : 540, mh = narrow ? 250 : 408;
  const scale = Math.min(mw / 2 / Math.max(narrow ? 2.1 : 2.3, Math.abs(zx) + .25, kept ? Math.abs(kx) + .25 : 0), mh / 2 / Math.max(narrow ? 1.5 : 1.75, Math.abs(zy) + .25, kept ? Math.abs(ky) + .25 : 0));
  const px = (u: number) => mx + mw / 2 + u * scale, py = (v: number) => my + mh / 2 - v * scale;
  const go = (at: { x: number; y: number }) => {
    const u = (at.x - mx - mw / 2) / scale, v = (my + mh / 2 - at.y) / scale;
    set({ ex: (u - mu[0]) / sx, ey: (v - mu[1]) / sy, sample: 1 });
  };
  const paper = narrow ? { x: 142, y: 266, s: 160 } : { x: 710, y: 46, s: 282 };
  const small = narrow ? 58 : 100, card = narrow ? 32 : 46;

  return <Lesson reset={reset}
    ask={`This model stores a drawing as a small cloud. Press a spot in or around the cloud to see the drawing it gives.`}
    working={<>
      <p>The model turns a drawing into two numbers and back. Those two numbers are its place on the map. A model that shrinks something and rebuilds it is called an <b>autoencoder</b>. When it stores a cloud in place of a dot, it is a <b>variational autoencoder</b>, or VAE.</p>
      <p>The cloud has a middle μ = ({mu.map(n).join(", ")}) and a width σ = ({n(sx)}, {n(sy)}). A spot is z = μ + σε, where ε = ({n(sample ? ex : 0)}, {n(sample ? ey : 0)}) says how many widths to go each way. That gives z = ({draw.z.map(n).join(", ")}). The dashed ring is one width from the middle.</p>
      <p>The average squared difference per pixel from the original is {miss.toFixed(3)} for this spot. Training looks at the average over many spots in the cloud.</p>
      <p>Training also keeps clouds from drifting far apart or shrinking to dots. The price for that is the KL divergence from a round cloud of width 1 at the centre of the map: ½Σ(μ² + σ² − 1 − log σ²) = {draw.kl.toFixed(3)}. It depends on the cloud, not on the spot you press.</p>
      <p>This little model was written by hand for eight drawings. The empty parts of the map have no drawing of their own, so the model blends what is nearby.</p>
    </>}>
    <Figure size={[wide, high]} label={`A map with eight drawings. The cloud belongs to ${glyphNames[glyph].toLowerCase()}. The red dot is at ${n(zx)}, ${n(zy)}.`}>
      <g data-tf={325} data-values={[wide, high, paper.x, paper.y, paper.s, Number(Boolean(kept))].join(" ")} />
      <defs><radialGradient id={blur}><stop offset="0" stopColor="#f0b64b" stopOpacity=".95" /><stop offset=".55" stopColor="#f0b64b" stopOpacity=".5" /><stop offset="1" stopColor="#f0b64b" stopOpacity="0" /></radialGradient><clipPath id={clip}><rect x={mx} y={my} width={mw} height={mh} /></clipPath></defs>
      <g data-tf={323} data-values={[mx, my, mw, mh].join(" ")} />
      <rect data-paper="" x={mx} y={my} width={mw} height={mh} fill="#fffaf0" stroke="#776656" strokeWidth="1.6" />
      <g clipPath={`url(#${clip})`}>
        <path d={`M${px(0)} ${my}V${my + mh}M${mx} ${py(0)}H${mx + mw}`} stroke="#cbbda6" strokeWidth="1.4" />
        <g data-tf={320} data-values={[px(mu[0]), py(mu[1]), sx * scale, sy * scale, px(zx), py(zy)].join(" ")} />
        <ellipse data-paper="" cx={px(mu[0])} cy={py(mu[1])} rx={sx * scale * 2.3} ry={sy * scale * 2.3} fill={`url(#${blur})`} />
        <ellipse cx={px(mu[0])} cy={py(mu[1])} rx={sx * scale} ry={sy * scale} fill="none" stroke="#8a5a14" strokeWidth="2.2" strokeDasharray="6 5" />
        {means.map(([u, v], i) => <g key={i} transform={`translate(${px(u) - card / 2} ${py(v) - card / 2})`} opacity={i === glyph ? 1 : .6}><g data-tf={324} data-values={[card, Number(i === glyph)].join(" ")} /><rect data-paper="" width={card} height={card} fill="#fffdf6" stroke={i === glyph ? "#8a5a14" : "#9b8a77"} strokeWidth={i === glyph ? 3 : 1.4} /><Drawing image={stamps[i]} size={card} /></g>)}
        <rect x={mx} y={my} width={mw} height={mh} fill="transparent" style={{ cursor: "crosshair" }} onClick={event => { const at = pointIn(event.currentTarget.ownerSVGElement!, event); if (at) go(at); }} />
        {Boolean(kept) && <circle cx={px(kx)} cy={py(ky)} r={narrow ? 9 : 13} fill="none" stroke="#28584e" strokeWidth="3.5" />}
      </g>
      <g data-tf={321} data-values={[paper.x, paper.y, paper.s, ...image, px(zx), py(zy)].join(" ")} />
      <g data-paper="">
        <rect x={paper.x - 6} y={paper.y - 6} width={paper.s + 12} height={paper.s + 12} fill="#913e28" />
        <rect x={paper.x} y={paper.y} width={paper.s} height={paper.s} fill="#fffdf6" /><g transform={`translate(${paper.x} ${paper.y})`}><Drawing image={image} size={paper.s} /></g>
      </g>
      <text x={paper.x + paper.s / 2} y={paper.y + paper.s + (narrow ? 24 : 34)} textAnchor="middle" className="is-strong">drawing at the red dot</text>
      <g transform={`translate(${narrow ? 10 : 576} ${narrow ? 264 : 42})`}><rect width={small} height={small} fill="#fffdf6" stroke="#8a5a14" strokeWidth="3" /><Drawing image={source} size={small} /><text x={small / 2} y={small + (narrow ? 17 : 24)} textAnchor="middle">original</text></g>
      {Boolean(kept) && <g transform={`translate(${narrow ? 313 : 576} ${narrow ? 264 : 194})`}><rect width={narrow ? 46 : small} height={narrow ? 46 : small} fill="#fffdf6" stroke="#28584e" strokeWidth="3" /><Drawing image={keptImage} size={narrow ? 46 : small} /><text x={narrow ? 23 : small / 2} y={narrow ? 63 : small + 24} textAnchor="middle">kept</text></g>}
      <Handle x={px(zx)} y={py(zy)} label="Spot on the map" text={`${n(zx)} across, ${n(zy)} up, ${far.toFixed(1)} cloud widths from the middle`} onDrag={go} onStep={(dx, dy) => set({ ex: (sample ? ex : 0) + dx * .1, ey: (sample ? ey : 0) + dy * .1, sample: 1 })}>
        <g data-tf={322} data-values={[narrow ? 9 : 12, px(zx), py(zy)].join(" ")} />
        <circle data-paper="" r={narrow ? 9 : 12} fill="#913e28" stroke="#fffaf0" strokeWidth="3" />
      </Handle>
    </Figure>
    <div className={styles.act}>
      <button type="button" className={styles.main} onClick={() => { const next = (seed + 1) % 1000, [a, b] = gaussianPair(next); set({ ex: a, ey: b, seed: next, sample: 1 }); }}>Pick a spot from the cloud by chance</button>
      <button type="button" onClick={() => set({ ex: 0, ey: 0, sample: 1 })}>Go to the middle</button>
      <Says><p>{far < .05 ? <>The middle of the cloud gives the {glyphNames[glyph].toLowerCase()} again, a little softer. Now press a spot beside it.</>
        : far < 2.2 ? miss < .09 ? <>The spot is {far.toFixed(1)} cloud widths from the middle. The drawing is {miss < .035 ? "nearly the same" : "a little different"}: one cloud stands for <strong>many similar drawings</strong>.</>
        : <>The spot is still in the cloud, {far.toFixed(1)} widths out, but the drawing is <strong>a quite different one</strong>. This cloud is so wide that it reaches other drawings.</>
        : <>That is {far.toFixed(1)} cloud widths out, where the cloud has almost faded. The model still draws something, but it is <strong>{miss < .05 ? "only by luck like the original" : "no longer the original"}</strong>.</>}</p></Says>
    </div>
    <More>
      <label>Drawing to store <select value={glyph} onChange={event => set({ glyph: Number(event.target.value), priorMean: 0 })}>{glyphNames.map((name, i) => <option key={name} value={i}>{name}</option>)}</select></label>
      <Range label="Width of the cloud" min={.25} max={2} step={.05} value={sx} onChange={value => set({ sx: value })} />
      <Range label="Height of the cloud" min={.25} max={2} step={.05} value={sy} onChange={value => set({ sy: value })} />
      <button type="button" onClick={() => set(kept ? { kept: 0 } : { kept: 1, pinX: sample ? ex : 0, pinY: sample ? ey : 0 })}>{kept ? "Take the kept drawing away" : "Keep this drawing to compare"}</button>
      <button type="button" onClick={() => set({ priorMean: 1, sx: 1, sy: 1 })}>Use one round cloud in the centre of the map</button>
    </More>
  </Lesson>;
}
