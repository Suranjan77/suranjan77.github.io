"use client";

import { Arrow } from "@/viz/kit/Arrow";
import { Figure, Lesson, Press, Range, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { lookUp, parcels, shelfFor, shelves, stock, totals } from "./model";

const spec = { code: [5410, 0, 9999, 1], times: [1, 1, 10, 1] } as const;
const presets = [{}, { times: 2 }, { code: 9721, times: 10 }, { code: 1900 }, { code: 5000, times: 2 }];
const labels = (n: number) => n === 1 ? "1 label" : `${n} labels`;

export default function Explorer() {
  const narrow = useNarrow();
  const { state, set, reset } = useExperiment(spec, presets);
  const code = String(state.code).padStart(4, "0"), times = state.times;
  const all = stock(parcels, times), sums = totals(code, times), shelf = shelfFor(code, times);
  const { found, read } = lookUp(code, all[shelf]);
  const fullest = Math.max(...all.map(row => row.length));
  const s = narrow ? { w: 360, h: 402, tx: 56, tw: 60, box: 44, ty: 22, sy: 162, x: 2, dx: 35.6, pw: 33, ph: 25 }
    : { w: 1000, h: 508, tx: 230, tw: 132, box: 62, ty: 30, sy: 186, x: 5, dx: 99, pw: 90, ph: 34 };
  const left = (i: number) => s.x + i * s.dx, tile = (i: number) => s.tx + i * s.tw;
  const end = tile(3) + s.box / 2, sumY = s.ty + s.box + (narrow ? 44 : 54);
  const change = (i: number) => {
    const digits = [...code].map(Number);
    digits[i] = (digits[i] + 1) % 10;
    set({ code: Number(digits.join("")) });
  };

  return (
    <Lesson reset={reset} ask="A parcel shop works out the shelf from the code on the parcel, so nobody has to search every shelf. Its rule adds up the digits. Make the rule multiply first, and see if the parcels spread out."
      working={<>
        <p>Start with 0. For each digit, multiply by {times} and add the digit. For {code} the totals are {sums.join(", ")}. There are {shelves} shelves, so the shelf is the remainder when {sums[3]} is divided by {shelves}, which is {shelf}.</p>
        <table><thead><tr><th>Multiply by</th>{Array.from({ length: 10 }, (_, i) => <th key={i}>{i + 1}</th>)}</tr></thead>
          <tbody><tr><th scope="row">Fullest shelf</th>{Array.from({ length: 10 }, (_, i) => <td key={i}>{Math.max(...stock(parcels, i + 1).map(row => row.length))}</td>)}</tr></tbody></table>
        <p>A program calls the rule a hash function, the shelves buckets, and two codes on one shelf a collision.</p>
      </>}>
      <Figure size={[s.w, s.h]} label={`The code ${code} belongs on shelf ${shelf}, which holds ${all[shelf].length}. The fullest of the ten shelves holds ${fullest}.`}>
        <g data-tf={604} data-values={[s.w, s.h, s.sy, s.tx, s.ty, s.box, end].join(" ")} />
        {!narrow && <text x={s.tx - 28} y={s.ty + s.box / 2 + 6} textAnchor="end">Look for</text>}
        {[...code].map((digit, i) => <g key={i}>
          <Press x={tile(i)} y={s.ty} label={`Digit ${i + 1} is ${digit}. Make it ${(Number(digit) + 1) % 10}`} onPress={() => change(i)}>
            <path d={`M${s.box / 2 - 8} -6l8 -10l8 10Z`} fill="#8a5a14" />
            <g data-tf={602} data-values={[s.box, +digit].join(" ")} />
            <rect data-paper="" width={s.box} height={s.box} rx="4" fill="#fffaf0" stroke="#382e27" strokeWidth="2.5" />
            <text x={s.box / 2} y={s.box / 2 + (narrow ? 8 : 11)} textAnchor="middle" className="is-strong" style={{ fontSize: narrow ? 24 : 32 }}>{digit}</text>
          </Press>
          <text x={tile(i) + s.box / 2} y={sumY - (narrow ? 22 : 27)} textAnchor="middle" className="is-quiet">{i === 0 ? "" : times === 1 ? `+ ${digit}` : `× ${times} + ${digit}`}</text>
          <text x={tile(i) + s.box / 2} y={sumY} textAnchor="middle" className="is-strong">{sums[i]}</text>
          {i < 3 && <path d={`M${tile(i) + s.box / 2 + (narrow ? 18 : 30)} ${sumY - 6}h${s.tw - (narrow ? 38 : 62)}`} stroke="#8d7f72" strokeWidth="2" />}
        </g>)}
        <g data-tf={605} data-values={[end, sumY + 8, left(shelf) + s.pw / 2, s.sy - 5, s.pw].join(" ")} />
        <g data-paper=""><Arrow from={[end, sumY + 8]} to={[left(shelf) + s.pw / 2, s.sy - 5]} color="#8a5a14" width={narrow ? 3 : 5} /></g>
        {!narrow && <text x={end + 48} y={sumY}>ends in {shelf}, so shelf {shelf}</text>}
        {all.map((row, i) => <g key={i}>
          <g data-tf={603} data-values={[left(i), s.sy, s.pw, narrow ? 26 : 34, +(i === shelf), row.length].join(" ")} />
          <rect data-paper="" x={left(i)} y={s.sy} width={s.pw} height={narrow ? 26 : 34} rx="3" fill={i === shelf ? "#28584e" : "#8a6a4a"} />
          <text x={left(i) + s.pw / 2} y={s.sy + (narrow ? 18 : 24)} textAnchor="middle" className="is-strong" style={{ fill: "#fffaf0" }}>{i}</text>
          {row.map((parcel, k) => {
            const seen = i === shelf && k < read, wanted = parcel === code;
            return <Press key={parcel} x={left(i)} y={s.sy + (narrow ? 29 : 40) + k * s.ph} label={`Look for ${parcel}`} pressed={wanted} onPress={() => set({ code: Number(parcel) })}>
              <g data-tf={601} data-piece={parcel} data-values={[s.pw, s.ph - (narrow ? 2 : 4), +wanted, +seen, left(i), k * s.ph].join(" ")} />
              <rect data-paper="" width={s.pw} height={s.ph - (narrow ? 2 : 4)} fill={wanted ? "#f0b64b" : seen ? "#f6dfae" : "#fffaf0"} stroke="#382e27" strokeWidth={wanted ? 3 : 1.5} />
              <text data-ride="" x={s.pw / 2} y={narrow ? 16 : 21} textAnchor="middle" className={wanted ? "is-strong" : undefined} style={narrow ? { fontSize: 12.5 } : undefined}>{parcel}</text>
            </Press>;
          })}
        </g>)}
      </Figure>
      <div className="ls-below"><div style={{ width: "min(22rem, 100%)" }}><Range label="Before adding a digit, multiply by" value={times} min={1} max={10} step={1} onChange={next => set({ times: next })} /></div>
      <Says>
        <p>{found ? <>You read <strong>{labels(read)}</strong> on shelf {shelf} to find {code}.</>
          : read ? <>You read <strong>{labels(read)}</strong> on shelf {shelf}, and {code} isn’t there. It can’t be on another shelf, so you can stop.</>
          : <>Shelf {shelf} is <strong>empty</strong>, so there is no parcel {code}. You didn’t read a single label.</>}{" "}
          {times === 1 ? "This rule only adds, so codes that add up to 10 all land together." : times === 10 ? "Multiplying by 10 gives you the code itself, so only its last digit decides." : `The fullest shelf holds ${fullest} parcels.`}</p>
      </Says></div>
    </Lesson>
  );
}
