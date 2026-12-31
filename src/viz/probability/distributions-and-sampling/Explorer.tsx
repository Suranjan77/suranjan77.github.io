"use client";

import { Choices, Figure, Handle, Lesson, More, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { BIN_WIDTH, GROUP_IDS, GROUP_LABELS, HEIGHT_RANGE, drawPlaces, groups } from "./model";

const MOST = 500;
const spec = { group: [2, 0, 2, 1], picks: [60, 0, MOST, 20], lo: [164, 140, 200, 1], hi: [180, 140, 200, 1] } as const;
const presets = [{}, { picks: 500 }, { picks: 500, lo: 180, hi: 196 }, { picks: 500, lo: 150, hi: 166 }, { group: 0, picks: 500 }, { lo: 140, hi: 200, picks: 100 }];
const CDC = "https://www.cdc.gov/nchs/data/series/sr_03/sr03-050.pdf";
const percent = (n: number) => `${Math.round(n * 100)}%`;
const [low, high] = HEIGHT_RANGE;

export default function Explorer() {
  const narrow = useNarrow();
  const { state, set, reset } = useExperiment(spec, presets);
  const group = groups[GROUP_IDS[state.group]], n = state.picks;
  const lo = Math.min(state.lo, state.hi), hi = Math.max(state.lo, state.hi);
  const heights = drawPlaces(n).map(place => group.quantile(place));
  const inside = heights.filter(h => h >= lo && h < hi).length;
  const share = group.cdf(hi) - group.cdf(lo);

  const s = narrow ? { w: 360, h: 262, x: 8, base: 176, tall: 160, half: 94 } : { w: 1000, h: 366, x: 40, base: 256, tall: 240, half: 128 };
  const u = (s.w - 2 * s.x) / (190 - 140), px = (cm: number) => s.x + (cm - 140) * u;
  // People stand in columns 2 cm wide, so a column can be compared with the number the curve expects there.
  const columns = Array.from({ length: (high - low) / BIN_WIDTH }, () => 0);
  const people = heights.map(h => { const k = Math.floor((h - low) / BIN_WIDTH), from = low + k * BIN_WIDTH; return { x: from + 1, level: columns[k]++, in: h >= lo && h < hi }; });
  const expected = (cm: number) => Math.max(n, 20) * (group.cdf(cm + 1) - group.cdf(cm - 1));
  const peak = Math.max(...Array.from({ length: 26 }, (_, i) => expected(140 + i * 2)));
  const tall = Math.min(s.tall / Math.max(peak * 1.06, ...columns), BIN_WIDTH * u * .92);
  const wide = tall < 9 ? BIN_WIDTH * u * .62 : Math.min(tall, BIN_WIDTH * u - 2);
  const placements = Array.from({ length: MOST }, (_, i) => {
    const person = people[i];
    return person ? [px(person.x), s.base - person.level * tall, Number(person.in)] : [0, 0, 0];
  });
  const curve = Array.from({ length: 101 }, (_, i) => 140 + i / 2);
  const outline = (from: number, to: number) => curve.filter(cm => cm >= from && cm <= to).map(cm => `${px(cm).toFixed(1)},${(s.base - expected(cm) * tall).toFixed(1)}`).join(" ");
  const mid = Math.max(s.half, Math.min(s.w - s.half, px(lo) / 2 + px(hi) / 2));

  return (
    <Lesson reset={reset} ask="People are picked at random and lined up by height. Drag the two red gates and see how many people stand between them."
      working={<>
        <p>The curve is a prediction made before anyone is picked. The whole area under it stands for everyone, 100%. The gold part between {lo} and {hi} cm is {(share * 100).toFixed(1)}% of it.</p>
        <p>With {n} people that means about {(share * n).toFixed(1)}. The real count is {inside}. A random count is usually off by a few, and the share gets steadier as more people are picked.</p>
        <p>A curve cannot tell you the chance of being exactly 170 cm. The area above a single point is zero. Ask about a range instead.</p>
        <p>To pick someone, a random number between 0 and 1 is turned into a height with the inverse of the running total under the curve. The heights follow the <a href={CDC}>CDC&apos;s survey of US adults, 2021 to 2023</a> (Table 7): women average 161.2 cm and men 175.1 cm. Each group is drawn as a normal curve. &ldquo;Everyone&rdquo; is half of each.</p>
      </>}>
      <Figure size={[s.w, s.h]} label={`${n} people lined up by height. ${inside} of them are between ${lo} and ${hi} centimetres. The curve expects ${percent(share)}.`}>
        <g data-tf={590} data-values={[88, 0, 0, s.w, s.h, .29].join(" ")} />
        <g data-tf={403} data-values={[s.x, s.base, px(190) - s.x, narrow ? 1 : 0].join(" ")} />
        <defs><clipPath id="height-frame"><rect width={s.w} height={s.h} /></clipPath></defs>
        <polygon points={`${px(lo)},${s.base} ${outline(lo, hi)} ${px(hi)},${s.base}`} fill="#f0c668" fillOpacity=".75" clipPath="url(#height-frame)" />
        <g clipPath="url(#height-frame)">
          <g data-tf={400} data-values={[tall, wide, people.length, s.base, ...placements.flat()].join(" ")} />
          <g data-paper="">
          {people.map((person, i) => { const x = px(person.x), y = s.base - person.level * tall, small = tall < 9; return <g key={i} fill={person.in ? "#8d3f28" : "#8b8276"}>
            {small ? <rect x={x - wide / 2} y={y - tall + .8} width={wide} height={Math.max(1, tall - 1.4)} rx="1.5" />
              : <><circle cx={x} cy={y - tall * .74} r={tall * .19} /><path d={`M${x - wide * .29} ${y - 1}v${-tall * .28}a${wide * .29} ${tall * .22} 0 0 1 ${wide * .58} 0v${tall * .28}Z`} /></>}
          </g>; })}
          </g>
        </g>
        <g clipPath="url(#height-frame)">
          <g data-tf={401} data-values={[px(Math.min(190, state.lo)), px(Math.min(190, state.hi)), s.base, narrow ? 1 : 0].join(" ")} />
        </g>
        <polyline points={outline(140, 190)} fill="none" stroke="#25594e" strokeWidth={narrow ? 3 : 4.5} />
        <path d={`M${px(140)} ${s.base}H${px(190)}`} stroke="#382e27" strokeWidth="3" />
        {[140, 150, 160, 170, 180, 190].map(cm => <g key={cm}><path d={`M${px(cm)} ${s.base}v8`} stroke="#382e27" strokeWidth="2" /><text x={px(cm)} y={s.base + (narrow ? 22 : 28)} textAnchor={cm === 140 ? "start" : cm === 190 ? "end" : "middle"} className="is-quiet">{cm}{cm === 190 && !narrow && " cm"}</text></g>)}
        {([["lo", state.lo, "First gate"], ["hi", state.hi, "Second gate"]] as const).map(([key, cm, label]) => <Handle key={key} x={px(Math.min(190, cm))} y={s.base + (narrow ? 48 : 58)} axis="x" label={label} text={`${cm} cm`} now={cm} min={140} max={190}
          onDrag={to => set({ [key]: Math.max(140, Math.min(190, Math.round((to.x - s.x) / u + 140))) })} onStep={dx => set({ [key]: Math.max(140, Math.min(190, cm + dx)) })}>
          <g data-tf={402} data-values={[s.base, narrow ? 1 : 0].join(" ")} />
          <path data-paper="" d={`M0 -14V${-(s.base + (narrow ? 48 : 58)) + 12}`} stroke="#913e28" strokeWidth={narrow ? 3 : 4} />
          <rect x={narrow ? -21 : -30} y={narrow ? -14 : -18} width={narrow ? 42 : 60} height={narrow ? 27 : 35} rx="6" fill="#fffaf0" stroke="#913e28" strokeWidth="3" />
          <text y={narrow ? 5 : 7} textAnchor="middle" className="is-strong">{cm}</text>
        </Handle>)}
        <text x={mid} y={s.h - (narrow ? 8 : 10)} textAnchor="middle" className="is-strong" style={{ fill: "#7f3928", stroke: "#f7e8c8", strokeWidth: 3.5, paintOrder: "stroke" }}>{inside} {inside === 1 ? "person" : "people"} between the gates</text>
      </Figure>
      <div className="ls-below">
        <div className="ls-row">
          <button type="button" className="is-main" disabled={n >= MOST} onClick={() => set({ picks: n + 20 })}>Pick 20 more</button>
          <button type="button" disabled={n >= MOST} onClick={() => set({ picks: MOST })}>Pick {MOST} in all</button>
        </div>
        <Says>
          {!n ? <p>Nobody has been picked yet. The gold area already says what to expect: <strong>{percent(share)}</strong> of people between the gates.</p>
            : <p>The gold area is <strong>{percent(share)}</strong> of the curve, so expect about {Math.round(share * n)} of {n} people. The count is {inside}, which is {percent(inside / n)}. {n < 200 ? "Pick more people and compare again." : "With many people the two shares stay close."}</p>}
        </Says>
      </div>
      <More>
        <Choices label="Who is being picked" options={GROUP_IDS.map(id => GROUP_LABELS[id])} value={state.group} onChange={next => set({ group: next })} />
        <button type="button" disabled={!n} onClick={() => set({ picks: 0 })}>Send everyone away</button>
      </More>
    </Lesson>
  );
}
