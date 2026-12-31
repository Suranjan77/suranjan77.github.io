"use client";

import { Choices, Figure, Lesson, More, Range, Says, useNarrow } from "@/viz/kit/Lesson";
import { useView } from "@/viz/kit/useView";
import { counts, defaultInputs, formatPercent, readFrame, readInputs, type BayesCounts, type ReferenceFrame } from "./experiment";

type View = ReturnType<typeof read>;
const read = (params: URLSearchParams) => ({ ...readInputs(params.toString()), frame: readFrame(params.toString()) as ReferenceFrame });
const say = (n: number) => String(Number(n.toFixed(1)));
const whole = (n: number) => Math.abs(n - Math.round(n)) < .05 ? String(Math.round(n)) : `about ${Math.round(n)}`;

type Box = { x: number; y: number; w: number; h: number };
/** Fits a crowd into a box and gives each person a place. */
function crowd(total: number, box: Box, most: number) {
  const n = Math.max(1, total);
  for (let u = most; ; u *= .97) {
    const across = Math.floor(box.w / u), places: [number, number][] = [];
    for (let y = 0; y + u <= box.h + .01 && places.length < n; y += u) for (let i = 0; i < across && places.length < n; i++) places.push([box.x + i * u + u / 2, box.y + y + u / 2]);
    if (places.length >= n || u < 1.5) return { places: places.slice(0, total), u };
  }
}
const ring = (x: number, y: number, r: number) => `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
const cross = (x: number, y: number, r: number) => `M${x} ${y - r}V${y + r}M${x - r} ${y}H${x + r}`;

function People({ places, u, ill, marked, quiet }: { places: readonly [number, number][]; u: number; ill: (i: number) => boolean; marked: (i: number) => boolean; quiet?: boolean }) {
  const r = u * .36, path = (keep: (i: number) => boolean, draw = ring, size = r) => places.map(([x, y], i) => keep(i) ? draw(x, y, size) : "").join("");
  const across = places.findIndex(([, y]) => y !== places[0][1]);
  const types = places.map((_, i) => 2 * Number(ill(i)) + Number(marked(i)));
  const runs: number[] = [];
  for (let i = 0; i < types.length;) {
    const from = i++, kind = types[from];
    while (i < types.length && types[i] === kind) i++;
    runs.push(i - from, kind);
  }
  while (runs.length < 8) runs.push(0, 0);
  return <g>
    <g data-tf={410} data-values={[places[0]?.[0] ?? 0, places[0]?.[1] ?? 0, u, across < 1 ? Math.max(1, places.length) : across, Number(!!quiet), ...runs].join(" ")} />
    <g data-paper="">
    <path d={path(i => !ill(i) && !marked(i))} fill="#e4d9c4" stroke="#b9aa92" strokeWidth={u * .06} />
    <path d={path(i => !ill(i) && marked(i))} fill="#a9c9bf" stroke="#25594e" strokeWidth={u * .1} />
    <path d={path(i => ill(i) && !marked(i))} fill="#fffaf0" stroke="#a3432f" strokeWidth={u * .1} strokeDasharray={quiet ? undefined : `${u * .16} ${u * .12}`} />
    <path d={path(i => ill(i) && marked(i))} fill="#d9694a" stroke="#7d2f1c" strokeWidth={u * .1} />
    <path d={path(i => ill(i) && marked(i), cross, r * .5)} stroke="#fffaf0" strokeWidth={u * .13} />
    </g>
  </g>;
}

function Scene({ view, tally, narrow }: { view: View; tally: BayesCounts; narrow: boolean }) {
  const all = Math.round(tally.total), ill = Math.round(tally.affected), hit = Math.round(tally.truePositive), alarms = Math.round(tally.falsePositive);
  const positives = view.frame === "positives", group = positives ? hit + alarms : ill;
  const s = narrow ? { w: 360, h: 408 } : { w: 1000, h: 372 };
  const left: Box = narrow ? { x: 6, y: 26, w: 348, h: 138 } : { x: 10, y: 36, w: 400, h: 322 };
  const right: Box = narrow ? { x: 6, y: 212, w: 348, h: 186 } : { x: 520, y: 36, w: 470, h: 322 };
  // The last line of the box says what the two marks mean.
  const line = narrow ? 28 : 40, key = right.y + right.h - line / 2;
  const everyone = crowd(all, left, narrow ? 15 : 24), chosen = crowd(group, { ...right, h: right.h - line }, narrow ? 58 : 84);
  const marked = (i: number) => i < hit || (i >= ill && i < ill + alarms);
  return (
    <Figure size={[s.w, s.h]} label={`${all} people tested. ${group} are in the chosen group, ${hit} of them ill with a positive result.`}>
      <text x={left.x + 2} y={narrow ? 14 : 20} className="is-strong">{view.round === 2 ? `the ${whole(tally.total)} who were positive once` : "1,000 people take the test"}</text>
      <People {...everyone} ill={i => i < ill} marked={marked} quiet />
      <path d={narrow ? "M296 170h36v14h13l-31 22-31-22h13Z" : "M434 176h32v-16l34 34-34 34v-16h-32Z"} fill="#c9b691" />
      <text x={right.x + 2} y={narrow ? 202 : 20} className="is-strong">{positives ? "everyone with a positive result" : "everyone who is ill"}</text>
      <g data-tf={411} data-values={[right.x - 4, right.y - 3, right.w + 6, right.h + 6, Number(positives)].join(" ")} />
      <rect data-paper="" x={right.x - 4} y={right.y - 3} width={right.w + 6} height={right.h + 6} rx="10" fill="#fffaf0" fillOpacity=".65" stroke="#8a7a68" strokeWidth="2" />
      <People {...chosen} ill={i => positives ? i < hit : true} marked={i => positives || i < hit} />
      {[0, 1].map(i => {
        const x = right.x + (narrow ? 14 : 20) + i * right.w / 2, count = i ? group - hit : hit;
        return <g key={i}>
          <People places={[[x, key]]} u={narrow ? 22 : 30} ill={() => !positives || !i} marked={() => positives || !i} />
          <text x={x + (narrow ? 14 : 20)} y={key + (narrow ? 5 : 7)} className="is-strong">{count} {positives ? i ? "well" : "ill" : i ? "negative result" : "positive result"}</text>
        </g>;
      })}
    </Figure>
  );
}

export default function Explorer() {
  const narrow = useNarrow();
  const [view, set] = useView(read);
  const tally = counts(view), positives = view.frame === "positives";
  const { truePositive: hit, falsePositive: alarms, positive, affected } = tally;

  return (
    <Lesson reset={() => set({ ...defaultInputs, frame: "positives" })} ask="A test for an illness comes back positive. Is that person ill? Everyone with a positive result is in the framed box: count the ill ones, then make the illness more common."
      working={<>
        <table><thead><tr><th /><th>Positive</th><th>Negative</th><th>All</th></tr></thead><tbody>
          <tr><th scope="row">Ill</th><td>{say(hit)}</td><td>{say(tally.falseNegative)}</td><td>{say(affected)}</td></tr>
          <tr><th scope="row">Well</th><td>{say(alarms)}</td><td>{say(tally.trueNegative)}</td><td>{say(tally.unaffected)}</td></tr>
          <tr><th scope="row">All</th><td>{say(positive)}</td><td>{say(tally.total - positive)}</td><td>{say(tally.total)}</td></tr></tbody></table>
        <p>Ill and positive: {say(affected)} × {say(view.sensitivity)}% = {say(hit)}. Well and positive: {say(tally.unaffected)} × {say(view.falsePositiveRate)}% = {say(alarms)}. The chance that a positive person is ill is {say(hit)} ÷ ({say(hit)} + {say(alarms)}) = {formatPercent(tally.posterior)}. This is Bayes&apos; rule, done by counting.</p>
        <p>These are the numbers to expect on average, so they need not be whole. The picture rounds them. A second test counts as independent of the first here. Real repeat tests often are not.</p>
      </>}>
      <Scene view={view} tally={tally} narrow={narrow} />
      <Choices label="Who is in the framed box" options={["People with a positive result", "People who are ill"]} value={positives ? 0 : 1} onChange={i => set({ frame: i ? "affected" : "positives" })} />
      <Says>
        {!positives ? <p>The test finds <strong>{formatPercent(tally.affectedRatio)}</strong> of the people who are ill. But somebody with a positive result cannot use that number. They do not know whether they belong in this box.</p>
          : tally.posterior === null ? <p>Nobody has a positive result, so there is nobody to count.</p>
          : <p>In this box {whole(hit)} {Math.round(hit) === 1 ? "person is" : "people are"} ill and {whole(alarms)} {Math.round(alarms) === 1 ? "is" : "are"} well, so the chance of being ill after a positive result is <strong>{formatPercent(tally.posterior)}</strong>. {alarms > hit ? `Being ill is rare, so even a few false alarms among the many healthy people outnumber the real cases.` : "There are now more real cases than false alarms."}</p>}
      </Says>
      <div className="ls-row"><Range label="How common the illness is" value={view.prevalence} min={0} max={50} step={.5} format={n => `${say(n)}%`} onChange={prevalence => set({ prevalence })} /></div>
      <More>
        <Range label="Ill people the test finds" value={view.sensitivity} min={0} max={100} step={1} format={n => `${say(n)}%`} onChange={sensitivity => set({ sensitivity })} />
        <Range label="Healthy people it gets wrong" value={view.falsePositiveRate} min={0} max={50} step={.5} format={n => `${say(n)}%`} onChange={falsePositiveRate => set({ falsePositiveRate })} />
        <button type="button" aria-pressed={view.round === 2} disabled={view.round === 1 && !positive} onClick={() => set({ round: view.round === 1 ? 2 : 1, frame: "positives" })}>Test the positive people again</button>
      </More>
    </Lesson>
  );
}
