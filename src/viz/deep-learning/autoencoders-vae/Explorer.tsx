"use client";

import { memo, useMemo } from "react";
import { Choices, Notebook, Range, useExperiment } from "@/viz/kit/Notebook";
import { decodeGlyph, exemplar, gaussianPair, glyphNames, means, posteriorDraw } from "./posterior";

const spec = { glyph: [0, 0, 7, 1], ex: [1, -4, 4, 0.001], ey: [-1, -4, 4, 0.001], seed: [0, 0, 999, 1], priorMean: [0, 0, 1, 1], sx: [0.5, 0.25, 2, 0.05], sy: [2, 0.25, 2, 0.05], sample: [1, 0, 1, 1], pinX: [1, -4, 4, 0.001], pinY: [-1, -4, 4, 0.001] } as const;
const fmt = (n: number) => Number(n.toFixed(3)).toString();

const Thumb = memo(function Thumb({ image, name }: { image: number[]; name: string }) {
  const buckets = new Map<number, string>();
  for (let i = 0; i < image.length; i++) {
    const tone = Math.round(Math.max(0, Math.min(1, image[i])) * 32);
    if (!tone) continue;
    buckets.set(tone, (buckets.get(tone) ?? "") + `M${i % 16} ${Math.floor(i / 16)}h1v1h-1z`);
  }
  return <figure style={{margin: 0, minWidth: 85}}><svg viewBox="0 0 16 16" role="img" aria-label={name} style={{maxWidth: 125, shapeRendering: "crispEdges"}}>
    {[...buckets].map(([tone, d]) => <path key={tone} d={d} fill="#382e27" opacity={tone / 32} />)}
  </svg><figcaption>{name}</figcaption></figure>;
});

export default function Explorer() {
  const {state, set, reset} = useExperiment(spec, [{}, {sample: 0}, {sx: 1}, {ex: 0, ey: 0}, {glyph: 6}]);
  const {glyph, ex, ey, sx, sy, sample, pinX, pinY, seed, priorMean} = state;
  const mu = priorMean ? ([0, 0] as const) : means[glyph];
  const { draw, decoded } = useMemo(() => {
    const m = priorMean ? ([0, 0] as const) : means[glyph];
    const d = posteriorDraw(m, [sx, sy], sample ? [ex, ey] : [0, 0]);
    return { draw: d, decoded: decodeGlyph(d.z) };
  }, [priorMean, glyph, sx, sy, sample, ex, ey]);
  const { pinned, pinnedDecoded } = useMemo(() => {
    const m = priorMean ? ([0, 0] as const) : means[glyph];
    const p = posteriorDraw(m, [sx, sy], [pinX, pinY]);
    return { pinned: p, pinnedDecoded: decodeGlyph(p.z) };
  }, [priorMean, glyph, sx, sy, pinX, pinY]);
  const source = useMemo(() => exemplar(glyph), [glyph]);
  const mse = decoded.reduce((a, v, i) => a + (v - source[i]) ** 2, 0) / source.length;
  const limit = Math.max(5.5, ...draw.z.map(Math.abs), ...pinned.z.map(Math.abs));
  const latent = (n: number) => n * 92 / limit;
  const noiseUnit = 11;
  function moveNoise(clientX: number, clientY: number, svg: SVGSVGElement) {
    const box = svg.getBoundingClientRect();
    const px = (clientX - box.left) * 360 / box.width;
    const py = (clientY - box.top) * 226 / box.height;
    set({ex: (px - 62) / noiseUnit, ey: (105 - py) / noiseUnit, sample: 1});
  }
  return <Notebook question="What changes when the same decoder sees a new posterior draw?" reset={reset}
    controls={<div className="nb-stack">
      <label>Glyph <select value={glyph} onChange={(e) => set({glyph: Number(e.target.value), priorMean: 0})}>{glyphNames.map((name, i) => <option key={name} value={i}>{name}</option>)}</select></label>
      <Range label="Move noise horizontally (ε₁)" value={ex} min={-4} max={4} step={0.1} format={fmt} onChange={(ex) => set({ex})} />
      <Range label="Move noise vertically (ε₂)" value={ey} min={-4} max={4} step={0.1} format={fmt} onChange={(ey) => set({ey})} />
      <Range label="Posterior scale σ₁" value={sx} min={0.25} max={2} step={0.05} onChange={(sx) => set({sx})} />
      <Range label="Posterior scale σ₂" value={sy} min={0.25} max={2} step={0.05} onChange={(sy) => set({sy})} />
      <Choices label="Decode" options={["Posterior mean", "Noise sample"]} value={sample} onChange={(sample) => set({sample})} />
      <div className="nb-row">
        <button onClick={() => {
          const nextSeed = (seed + 1) % 1000;
          const [ex, ey] = gaussianPair(nextSeed);
          set({ex, ey, seed: nextSeed, sample: 1});
        }}>Draw new noise</button>
        <button onClick={() => set({pinX: ex, pinY: ey})}>Pin this noise pair</button>
        <button onClick={() => set({priorMean: 1, sx: 1, sy: 1})}>Match the standard normal</button>
      </div>
    </div>}
    reading={<p>Offset ({draw.offset.map(fmt).join(", ")}) produces z = ({draw.z.map(fmt).join(", ")}). This reconstruction has pixel MSE {fmt(mse)}. The posterior KL is {fmt(draw.kl)} nats for either decoding mode.</p>}
    working={<p>This procedural example uses a lookup encoder and an analytic glyph decoder in its native two-dimensional latent space. z = μ + σ ⊙ ε. The contour is one standard deviation along each posterior axis. KL to the standard normal is ½Σ(μ² + σ² − 1 − log σ²). Expected reconstruction loss averages over draws. This view measures only the reconstruction shown. Dots mark encoded examples. Sparse regions have little support from the eight exemplars. Matching the standard normal replaces the encoder mean and both scales while keeping the source glyph for the reconstruction comparison.</p>}>
    <svg viewBox="0 0 360 226" role="img" aria-label={`Noise offsets are scaled from (${ex}, ${ey}) to (${draw.offset.map(fmt).join(", ")}), measured from the posterior mean.`}>
      <g fill="none" stroke="#a8998a"><path d="M13 105H111M62 55V155M128 105H351M240 12V200" /><circle cx="62" cy="105" r={noiseUnit} />
        <ellipse cx={240 + latent(mu[0])} cy={105 - latent(mu[1])} rx={latent(sx)} ry={latent(sy)} stroke="#48676b" strokeDasharray="5 3" />
      </g>
      {means.map(([u, v], i) => <circle key={i} cx={240 + latent(u)} cy={105 - latent(v)} r="2.5" fill="#867568" />)}
      <path d={`M62 105l${ex * noiseUnit} ${-ey * noiseUnit}M${240 + latent(mu[0])} ${105 - latent(mu[1])}l${latent(draw.offset[0])} ${-latent(draw.offset[1])}`} stroke="#a74733" strokeWidth="1.8" />
      <circle cx={62 + ex * noiseUnit} cy={105 - ey * noiseUnit} r="4" fill="#a74733" />
      <path d="M230 105h20m-10 -10v20" stroke="#382e27" />
      <rect x={233 + latent(mu[0])} y={98 - latent(mu[1])} width="14" height="14" fill="none" stroke="#48676b" strokeWidth="1.5" />
      <circle cx={240 + latent(pinned.z[0])} cy={105 - latent(pinned.z[1])} r="11" fill="none" stroke="#382e27" strokeDasharray="2 1" />
      <circle cx={240 + latent(draw.z[0])} cy={105 - latent(draw.z[1])} r="3.5" fill="#a74733" />
      <text x="62" y="182" fontSize="14" textAnchor="middle">Drag noise ε</text><text x="240" y="218" fontSize="14" textAnchor="middle">Latent z · ■ mean · ○ pin · + prior</text>
      <rect x="13" y="55" width="98" height="100" fill="transparent" style={{cursor: "crosshair", touchAction: "none"}}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          moveNoise(event.clientX, event.clientY, event.currentTarget.ownerSVGElement!);
        }}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) moveNoise(event.clientX, event.clientY, event.currentTarget.ownerSVGElement!);
        }} />
    </svg>
    <div style={{display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10}}>
      <Thumb image={source} name="Original" /><Thumb image={decoded} name="Current" /><Thumb image={pinnedDecoded} name="Pinned noise" />
    </div>
  </Notebook>;
}
