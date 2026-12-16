"use client";

import { Choices, Notebook, Range, useExperiment } from "@/viz/kit/Notebook";
import { useReducedMotion } from "@/viz/kit/hooks";
import HeightsFigure from "./HeightsFigure";
import { GROUP_IDS, GROUP_LABELS, LINE_SIZE, MAX_PICKS, drawPlaces, groups, personAt, personHeight, quarterCuts } from "./model";

const spec = {
  group: [2, 0, 2, 1],
  picks: [0, 0, MAX_PICKS, 1],
  place: [0.61, 0, 0.999, 0.001],
  quarters: [0, 0, 1, 1],
  prev: [0, 0, MAX_PICKS, 1],
} as const;

const steps = [
  { picks: 1, prev: 0 },
  { picks: 500, prev: 0 },
  { picks: 10, prev: 0 },
  { picks: 500, quarters: 1 },
  { group: 0, picks: 500 },
  { place: 0.5 },
];

const CDC = "https://www.cdc.gov/nchs/data/series/sr_03/sr03-050.pdf";

export default function Explorer() {
  const { state, set, reset } = useExperiment(spec, steps);
  const reduced = useReducedMotion();
  const id = GROUP_IDS[state.group];
  const g = groups[id];
  const places = drawPlaces(state.picks);
  const person = personAt(state.place);
  const height = personHeight(g, person);
  const edges = [personHeight(g, 0), ...quarterCuts(g), personHeight(g, LINE_SIZE - 1)];
  const widths = edges.slice(1).map((e, k) => (e - edges[k]).toFixed(1));
  const pick = (n: number) => set({ prev: state.picks, picks: Math.min(MAX_PICKS, state.picks + n) });
  const full = state.picks >= MAX_PICKS;

  return (
    <Notebook question="If you pick one adult at random, how tall will they be?" reset={reset}
      controls={<>
        <div className="nb-row">
          {[1, 10, 500].map((n) => <button type="button" key={n} disabled={full} onClick={() => pick(n)}>{`Pick ${n}`}</button>)}
        </div>
        <Range label="Place in the line" value={state.place} min={0} max={0.999} step={0.001}
          format={(v) => `${(v * 100).toFixed(1)}%`} onChange={(place) => set({ place })} />
        <Choices label="Group" options={GROUP_IDS.map((g) => GROUP_LABELS[g])} value={state.group} onChange={(group) => set({ group })} />
        <div className="nb-row">
          <button type="button" aria-pressed={state.quarters === 1} onClick={() => set({ quarters: state.quarters ? 0 : 1 })}>Split into quarters</button>
          <button type="button" disabled={state.picks === 0} onClick={() => set({ picks: 0, prev: 0 })}>Clear picks</button>
        </div>
      </>}
      reading={<p>
        {`Place ${(state.place * 100).toFixed(1)}% → person ${person + 1} of 1,000, ${height.toFixed(1)} cm.`}
        {state.picks > 0 && ` ${state.picks} picked so far.`}
        {state.quarters === 1 && ` Quarters span ${widths[0]}, ${widths[1]}, ${widths[2]} and ${widths[3]} cm.`}
      </p>}
      working={<>
        <p>Everyone in the group stands in a line from shortest to tallest. A random place u between 0 and 1 picks the person standing there, and their height is F⁻¹(u), the inverse of the cumulative curve F. Where the line rises slowly, many people share similar heights, so random places land there often. That is why the pile’s bars are longest where the outline bulges out furthest.</p>
        <p>Heights for adults aged 20 and over come from the <a href={CDC}>CDC&apos;s national survey, August 2021–August 2023</a> (Table 7): women average 161.2 cm and men 175.1 cm. Each is drawn as a normal curve whose spread (7.1 cm and 7.6 cm) best fits the published percentiles. &ldquo;Everyone&rdquo; mixes equal numbers of each.</p>
      </>}>
      <HeightsFigure group={id} places={places} newFrom={reduced ? state.picks : state.prev} place={state.place} quarters={state.quarters === 1} />
    </Notebook>
  );
}
