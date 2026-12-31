"use client";

import { Choices, Figure, Lesson, Range, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { Arrow } from "@/viz/kit/Arrow";
import { cacheReads, pixelOrder } from "./model";

const n = 4, all = n * n;
const spec = { columns: [0, 0, 1, 1], read: [5, 0, all, 1] } as const;
const presets = [{}, { columns: 1, read: all }];
const sky = "#8fb8c4", sun = "#f0b64b", roof = "#a3432f", wall = "#fffaf0", grass = "#6f8a3a";
const photo = [sky, sky, sky, sun, sky, roof, roof, sky, sky, wall, wall, sky, grass, grass, grass, grass];
const trips = (reads: readonly { hit: boolean }[]) => reads.filter(r => !r.hit).length;
const count = (k: number) => k === 1 ? "1 trip" : `${k} trips`;

export default function Explorer() {
  const narrow = useNarrow();
  const { state, set, reset } = useExperiment(spec, presets);
  const byColumn = state.columns === 1, order = pixelOrder(n, n, byColumn), reads = cacheReads(order, n);
  const done = reads.slice(0, state.read), now = done.at(-1), row = now ? now.first / n : -1;
  const other = trips(cacheReads(pixelOrder(n, n, !byColumn), n));
  const s = narrow ? { w: 360, h: 392, px: 10, py: 20, c: 34, sx: 222, sy: 34, u: 26, dy: 38, bx: 28, by: 252, b: 34, ty: 330 }
    : { w: 1000, h: 432, px: 16, py: 26, c: 66, sx: 748, sy: 56, u: 50, dy: 66, bx: 400, by: 210, b: 50, ty: 352 };
  const centre = (i: number) => `${s.px + (i % n + .5) * s.c} ${s.py + (Math.floor(i / n) + .5) * s.c}`;
  const tw = narrow ? 21 : 58;

  return (
    <Lesson reset={reset} ask="A program reads this photo one pixel at a time. If a pixel is not on the shelf, its whole line has to be fetched from the store room. Find the way through the photo that needs fewer trips."
      working={<>
        <table><thead><tr><th>Order</th><th>Pixels</th><th>Trips</th></tr></thead><tbody>
          <tr><th scope="row">Along the rows</th><td>{all}</td><td>{trips(cacheReads(pixelOrder(n, n, false), n))}</td></tr>
          <tr><th scope="row">Down the columns</th><td>{all}</td><td>{trips(cacheReads(pixelOrder(n, n, true), n))}</td></tr></tbody></table>
        <p>The store room keeps the photo row by row, {n} pixels in a line. A trip always brings one whole line, and the shelf has room for one line only. {now ? `The last pixel read was number ${now.address}. It is in line ⌊${now.address} ÷ ${n}⌋ = ${row}.` : ""}</p>
        <p>In a program, the two orders are the same two loops with one swapped for the other. The shelf is the cache and a line on it is a cache line.</p>
      </>}>
      <Figure size={[s.w, s.h]} label={`A photo of ${all} pixels, a shelf with one line and a store room with four lines. ${state.read} pixels read ${byColumn ? "down the columns" : "along the rows"}, ${count(trips(done))} to the store room.`}>
        <g data-tf={682} data-values={[s.w, s.h, s.px, s.py, s.c, s.sx, s.sy, s.dy, s.u, s.bx, s.by, s.b, s.ty].join(" ")} />
        <text x={s.px} y={s.py - 7} className="is-quiet">photo</text>
        <g data-tf={680} data-values={[s.px, s.py, s.c, state.read, ...order, ...photo.map(c => parseInt(c.slice(1), 16))].join(" ")} />
        <g data-paper="">{photo.map((fill, i) => <rect key={i} x={s.px + i % n * s.c} y={s.py + Math.floor(i / n) * s.c} width={s.c} height={s.c} fill={fill} opacity={order.indexOf(i) < state.read ? 1 : .28} stroke="#fffaf0" />)}
        </g><rect x={s.px} y={s.py} width={n * s.c} height={n * s.c} fill="none" stroke="#382e27" strokeWidth="2.5" />
        {state.read > 1 && <path d={"M" + order.slice(0, state.read).map(centre).join("L")} fill="none" stroke="#382e27" strokeWidth={narrow ? 2 : 3} strokeLinejoin="round" opacity=".75" />}
        {now && <circle cx={centre(now.address).split(" ")[0]} cy={centre(now.address).split(" ")[1]} r={narrow ? 7 : 12} fill="#fffaf0" stroke="#382e27" strokeWidth="3" />}
        <text x={s.sx} y={s.sy - 12} className="is-quiet">store room</text>
        <g data-tf={683} data-values={[s.sx, s.sy, s.dy, s.u, row, ...photo.map(c => parseInt(c.slice(1), 16))].join(" ")} />
        <g data-paper="">{Array.from({ length: n }, (_, r) => <g key={r}>
          {photo.slice(r * n, r * n + n).map((fill, i) => <rect key={i} x={s.sx + 4 + i * s.u} y={s.sy + r * s.dy + 2} width={s.u - 3} height={s.u - 3} fill={fill} stroke="#382e27" strokeWidth={r === row ? 2.5 : 1} opacity={r === row ? 1 : .6} />)}
          <path d={`M${s.sx - 4} ${s.sy + r * s.dy + s.u + 2}h${n * s.u + 10}`} stroke="#8a6a4a" strokeWidth={narrow ? 4 : 7} />
        </g>)}</g>
        <g data-tf={681} data-values={[s.bx, s.by, s.b, row, now?.address ?? -1, s.sx, s.sy, s.dy, s.u, ...photo.map(c => parseInt(c.slice(1), 16))].join(" ")} />
        <g data-paper=""><rect x={s.bx - 8} y={s.by} width={n * s.b + 16} height={s.b + 12} rx="4" fill="#8a6a4a" stroke="#382e27" strokeWidth="2" />
        {[0, 1, 2, 3].map(i => <rect key={i} x={s.bx + i * s.b + 2} y={s.by + 6} width={s.b - 4} height={s.b - 4} fill={row < 0 ? "#d9ccb4" : photo[row * n + i]} stroke={now?.address === row * n + i ? "#232127" : "#fffaf0"} strokeWidth={now?.address === row * n + i ? 4 : 1} />)}</g>
        <text x={s.bx + n * s.b / 2} y={s.by + s.b + (narrow ? 29 : 40)} textAnchor="middle" className="is-quiet">shelf</text>
        <g data-tf={684} data-values={[s.px, s.ty, tw, state.read, ...reads.map(r => +r.hit)].join(" ")} />
        <g data-paper="">{reads.map((r, i) => { const x = s.px + i * tw, seen = i < state.read; return <g key={i}>
          <rect x={x} y={s.ty + (r.hit ? (narrow ? 16 : 24) : 0)} width={tw - (narrow ? 3 : 6)} height={r.hit ? (narrow ? 8 : 12) : narrow ? 24 : 36} fill={!seen ? "none" : r.hit ? "#8fb6a6" : "#c0532f"} stroke={seen ? "#382e27" : "#cdbfa9"} strokeWidth="1.5" />
        </g>; })}</g>
        <text x={s.px} y={s.ty + (narrow ? 44 : 64)} className="is-strong">{count(trips(done))} for {state.read} {state.read === 1 ? "pixel" : "pixels"}</text>
        <g data-tf={685} data-values={[s.bx, s.by, s.b, row, s.sx, s.sy, s.dy, s.u, now && !now.hit ? 1 : 0].join(" ")} />
        <g data-paper="">{now && !now.hit && <Arrow from={[s.sx - 10, s.sy + row * s.dy + s.u / 2]} to={narrow ? [s.bx + n * s.b * .8, s.by - 6] : [s.bx + n * s.b + 14, s.by + s.b / 2]} color="#c0532f" width={narrow ? 5 : 8} />}</g>
      </Figure>
      <Says>
        {state.read === all ? <p>The whole photo took <strong>{count(trips(done))}</strong>. {byColumn ? "Along the rows" : "Down the columns"}, the same pixels take {count(other)}. {byColumn ? "Each time only one pixel of the line was used, and then a different line was needed." : "Each line was used up before the next one was fetched."}</p>
          : !now ? <p>The shelf is empty. Move the slider to read the first pixel.</p>
          : now.hit ? <p>This pixel was <strong>already on the shelf</strong>. It came along with its neighbours on the last trip.</p>
          : <p>This pixel was not on the shelf, so its whole line was <strong>fetched from the store room</strong>. The line that was there had to go.</p>}
      </Says>
      <Choices label="Way through the photo" value={state.columns} options={["Along the rows", "Down the columns"]} onChange={columns => set({ columns, read: 1 })} />
      <Range label="Pixels read" value={state.read} min={0} max={all} step={1} onChange={read => set({ read })} />
    </Lesson>
  );
}
