"use client";

import { useMemo } from "react";
import { Choices, Figure, Lesson, More, Range, Says, pointIn, useNarrow } from "@/viz/kit/Lesson";
import { bounded } from "@/viz/kit/Pilot";
import { useView } from "@/viz/kit/useView";
import { decompose, inspect, motifs, size } from "./experiment";

const say = (n: number) => String(Number(n.toFixed(2))).replace("-", "−");
function parse(p: URLSearchParams) {
  const int = (key: string, fallback: number, max: number, min = 0) => Math.round(bounded(p.get(key), fallback, min, max));
  const step = int("step", 0, 6);
  return { rank: int("rank", [2, 1, 2, 3, 1, 6, 16][step], size), motif: int("motif", 0, 2), mode: int("mode", step === 4 ? 1 : 0, 1), row: int("row", 0, size), col: int("col", 0, size) };
}

// Quantise the ink only. Every reading comes from the numbers themselves.
function ink(values: Float64Array, signed: boolean) {
  const paths = new Map<number, string>();
  values.forEach((value, i) => {
    const tone = Math.round(Math.max(signed ? -1 : 0, Math.min(1, value)) * 32);
    if (tone) paths.set(tone, (paths.get(tone) ?? "") + `M${i % size} ${Math.floor(i / size)}h1v1h-1z`);
  });
  return [...paths].map(([tone, d]) => <path key={tone} d={d} fill={tone < 0 ? "#b34123" : signed ? "#205c50" : "#302620"} opacity={Math.abs(tone) / 32} />);
}

export default function Explorer() {
  const narrow = useNarrow();
  const [view, set] = useView(parse);
  const { rank, motif, mode } = view;
  const data = useMemo(() => decompose(motif), [motif]);
  const { image, delta, residual, cost, error } = useMemo(() => inspect(data, rank), [data, rank]);
  const { factors: f, original } = data;
  const worst = useMemo(() => residual.reduce((best, value, i) => Math.abs(value) > Math.abs(residual[best]) + 1e-9 ? i : best, 0), [residual]);
  const picked = view.row && view.col ? (view.row - 1) * size + view.col - 1 : worst;
  const row = Math.floor(picked / size), col = picked % size, miss = Math.abs(residual[picked]);
  const shown = useMemo(() => ink(mode ? delta : image, mode === 1), [mode, delta, image]);
  const base = useMemo(() => ink(original.data, false), [original]);
  const tiles = useMemo(() => Array.from(mode ? delta : image, n => Number(n.toFixed(4))).join(" "), [mode, delta, image]);
  const originalTiles = useMemo(() => Array.from(original.data, n => Number(n.toFixed(4))).join(" "), [original]);
  const last = rank - 1, u = f.u[last], v = f.v[last], exact = miss < .005 && Math.abs(residual[worst]) < .005;

  const g = narrow ? { w: 360, h: 416, x: 40, y: 48, u: 9.8, ox: 40, oy: 0, ou: 0 } : { w: 1000, h: 430, x: 90, y: 56, u: 10.8, ox: 590, oy: 56, ou: 10.8 };
  const strip = narrow ? 34 : 46;
  const pick = (event: { currentTarget: SVGElement; clientX: number; clientY: number }) => {
    const at = pointIn(event.currentTarget.ownerSVGElement!, event);
    if (at) set({ col: Math.max(1, Math.min(size, 1 + Math.floor((at.x - g.x) / g.u))), row: Math.max(1, Math.min(size, 1 + Math.floor((at.y - g.y) / g.u))) });
  };
  const layers = (next: number) => set({ rank: Math.max(0, Math.min(size, next)), row: 0, col: 0 });
  const full = size * size, scale = Math.max(cost.factored, full);

  return (
    <Lesson reset={() => set(parse(new URLSearchParams()))} ask="This picture is rebuilt from a few simple layers. Add one at a time. The red square marks the pixel that is still most wrong."
      working={<>
        {rank > 0 && <p>Each layer is made from two strips of {size} numbers, one down the side and one along the top. At the marked pixel, layer {rank} adds {say(u[row])} × {say(f.sigma[last])} × {say(v[col])} = {say(delta[picked])}. The middle number is the layer&apos;s strength, its singular value.</p>}
        <p>So far that pixel is {say(image[picked])}. In the original it is {say(original.data[picked])}. (0 is paper and 1 is full ink.)</p>
        <p>{rank} {rank === 1 ? "layer needs" : "layers need"} {rank} × ({size} + 1 + {size}) = {cost.factored} numbers. The original has {full}. The squared error over the whole picture is {say(error)}: the squares of the strengths you left out. No other choice of {rank} such layers does better.</p>
        <p>Strengths in order: {Array.from(f.sigma.slice(0, 8), say).join(", ")}…</p>
      </>}>
      <Figure size={[g.w, g.h]} label={`A picture rebuilt from ${rank} layers. The marked pixel, row ${row + 1} column ${col + 1}, is wrong by ${say(miss)}.`}>
        <g data-tf={133} data-values={[90, 0, 0, g.w, g.h].join(" ")} />
        <text x={g.x} y={narrow ? 10 : 8} dominantBaseline="hanging" className="is-strong ls-halo">{mode ? `layer ${rank} on its own` : `rebuilt from ${rank} ${rank === 1 ? "layer" : "layers"}`}</text>
        <g data-tf={123} data-values={`${g.x} ${g.y} ${g.u} ${size} ${mode} ${tiles} ${rank}`} />
        <g data-paper=""><rect x={g.x} y={g.y} width={size * g.u} height={size * g.u} fill="#fff9ea" />
        <g transform={`translate(${g.x} ${g.y}) scale(${g.u})`} shapeRendering="crispEdges">{shown}</g></g>
        {rank > 0 && Array.from({ length: size }, (_, j) => <g key={j}>
          <g data-tf={124} data-values={[g.x - 6, g.y - 5, g.x + j * g.u + 1, g.y + j * g.u + 1, g.u - 2, u[j] * strip, v[j] * strip * .55].join(" ")} />
          <g data-paper=""><rect x={g.x - 6 - Math.abs(u[j]) * strip} y={g.y + j * g.u + 1} width={Math.abs(u[j]) * strip} height={g.u - 2} fill={u[j] < 0 ? "#b34123" : "#205c50"} />
          <rect x={g.x + j * g.u + 1} y={g.y - 5 - Math.abs(v[j]) * strip * .55} width={g.u - 2} height={Math.abs(v[j]) * strip * .55} fill={v[j] < 0 ? "#b34123" : "#205c50"} /></g>
        </g>)}
        <rect x={g.x} y={g.y} width={size * g.u} height={size * g.u} fill="none" stroke="#5f5043" strokeWidth="2" />
        <rect x={g.x} y={g.y} width={size * g.u} height={size * g.u} fill="transparent" className="ls-pick" onClick={pick} />
        {!narrow && <>
          <text x={g.ox} y={8} dominantBaseline="hanging" className="is-strong ls-halo">the original</text>
          <g data-tf={123} data-values={`${g.ox} ${g.oy} ${g.ou} ${size} 0 ${originalTiles} -1`} />
          <g data-paper=""><rect x={g.ox} y={g.oy} width={size * g.ou} height={size * g.ou} fill="#fff9ea" />
          <g transform={`translate(${g.ox} ${g.oy}) scale(${g.ou})`} shapeRendering="crispEdges">{base}</g></g>
          <rect x={g.ox} y={g.oy} width={size * g.ou} height={size * g.ou} fill="none" stroke="#5f5043" strokeWidth="2" />
          {!exact && <rect className="ls-glide" style={{ transform: `translate(${g.ox + col * g.ou - 3}px, ${g.oy + row * g.ou - 3}px)` }} width={g.ou + 6} height={g.ou + 6} fill="none" stroke="#b6472f" strokeWidth="3.5" />}
        </>}
        {!exact && <rect className="ls-glide" style={{ transform: `translate(${g.x + col * g.u - 3}px, ${g.y + row * g.u - 3}px)` }} width={g.u + 6} height={g.u + 6} fill="none" stroke="#b6472f" strokeWidth="3.5" />}
        {narrow && <g><rect x={g.x} y={g.y + size * g.u + 12} width={size * g.u} height="14" fill="#fffaf0" stroke="#5f5043" /><rect x={g.x} y={g.y + size * g.u + 12} width={size * g.u * cost.factored / scale} height="14" fill="#7a9c90" /><path d={`M${g.x + size * g.u * full / scale} ${g.y + size * g.u + 7}v24`} stroke="#b6472f" strokeWidth="3" /><text x={g.x} y={g.y + size * g.u + 46}>{cost.factored} numbers, original {full}</text></g>}
      </Figure>
      <div className="ls-below">
        <div className="ls-row">
          <button type="button" className="is-main" disabled={rank === size} onClick={() => layers(rank + 1)}>Add a layer</button>
          <button type="button" disabled={!rank} onClick={() => layers(rank - 1)}>Take one off</button>
        </div>
        <Says>
          {exact ? <p>Nothing is wrong any more. This took {rank} {rank === 1 ? "layer" : "layers"}, or {cost.factored} numbers{cost.factored > full ? <>, which is <strong>more</strong> than the {full} in the original</> : <> in place of {full}</>}.</p>
            : <p>With {rank} {rank === 1 ? "layer" : "layers"} the marked pixel is still off by <strong>{say(miss)}</strong>. You are storing {cost.factored} numbers. The original needs {full}{cost.factored > full && ", so this is no longer a saving"}.</p>}
        </Says>
      </div>
      <More>
        <Range label="Layers" value={rank} min={0} max={size} step={1} onChange={layers} />
        <Choices label="Picture" options={motifs} value={motif} onChange={next => set({ motif: next, row: 0, col: 0 })} />
        <Choices label="Show" options={["The rebuilt picture", "Only the last layer"]} value={mode} onChange={next => set({ mode: next })} />
      </More>
    </Lesson>
  );
}
