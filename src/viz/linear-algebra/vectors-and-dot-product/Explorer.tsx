"use client";

import { Arrow } from "@/viz/kit/Arrow";
import { Choices, Figure, Handle, Lesson, More, Says, useNarrow } from "@/viz/kit/Lesson";
import { useView } from "@/viz/kit/useView";
import { examples, projection, readExperiment } from "./experiment";
import { polar, queryAtAngle, rankByDot, rankBySimilarity, words } from "./model";

const read = (params: URLSearchParams) => readExperiment(params.toString());
const say = (n: number) => String(Number(n.toFixed(2))).replace("-", "−");
const step = (n: number, by: number) => Math.round(n / by) * by;

export default function Explorer() {
  const narrow = useNarrow();
  const [state, set] = useView(read);
  const search = state.mode === "search";
  const { shadow, dot, cosine } = projection(state);
  const query = queryAtAngle(state.angle), reach = rankByDot(query), nearest = rankBySimilarity(query)[0];
  const best = reach[0], along = best.dot / 1.5;

  const s = search ? narrow ? { w: 360, h: 276, x: 160, y: 154, u: 60 } : { w: 1000, h: 446, x: 450, y: 250, u: 100 }
    : narrow ? { w: 360, h: 290, x: 172, y: 176, u: 66 } : { w: 1000, h: 414, x: 380, y: 334, u: 128 };
  const at = (p: readonly [number, number]): [number, number] => [s.x + p[0] * s.u, s.y - p[1] * s.u];
  const tip = search ? at(query) : at(polar(state.angle, state.length));
  const turn = (to: { x: number; y: number }) => {
    const dx = (to.x - s.x) / s.u, dy = (s.y - to.y) / s.u;
    const angle = Math.max(0, Math.min(180, dy < 0 ? dx < 0 ? 180 : 0 : Math.atan2(dy, dx) * 180 / Math.PI));
    set(search ? { angle: Math.round(angle) } : { angle: Math.abs(angle - 90) < 2 ? 90 : Math.round(angle), length: Math.max(0, Math.min(2.5, step(Math.hypot(dx, Math.max(0, dy)), .05))) });
  };
  const foot = at([shadow, 0]), end = at([state.base, 0]), landing = at([query[0] / 1.5 * along, query[1] / 1.5 * along]), under = narrow ? 9 : 14;
  const right = Math.abs(shadow) < 1e-9;
  // The shadow of the best word lies along the query, on the side away from the word.
  const away = (query[0] * best.vector[1] - query[1] * best.vector[0] > 0 ? 1 : -1) * under / 1.5;
  const beside = ([x, y]: readonly [number, number]) => [x + query[1] * away, y + query[0] * away] as const;

  return (
    <Lesson reset={() => set(examples[search ? 5 : 0])} ask={search ? "Each dot is a word. Turn the red query arrow. Each word casts a shadow on it, and the word with the longest shadow scores highest." : "Light falls straight down on the red arrow. Turn the arrow and watch the length of its shadow."}
      working={search ? <>
        <table><thead><tr><th>Word</th><th>Dot product</th><th>Cosine</th></tr></thead><tbody>{reach.slice(0, 5).map(word => <tr key={word.word}><th scope="row">{word.word}</th><td>{say(word.dot)}</td><td>{say(word.cosine)}</td></tr>)}</tbody></table>
        <p>The dot product is the word&apos;s shadow on the query line times the query&apos;s length, 1.5. A long word arrow casts a long shadow. The cosine divides both lengths out, so only the angle is left. The ten word positions are made up for this example.</p>
      </> : <>
        <p>The shadow is {say(state.length)} × cos {say(state.angle)}° = {say(shadow)}. The dot product is {say(shadow)} × {say(state.base)} = {say(dot)}.</p>
        <p>From coordinates: a = ({say(shadow)}, {say(polar(state.angle, state.length)[1])}) and b = ({say(state.base)}, 0). Multiply matching parts and add: {say(shadow)} × {say(state.base)} + {say(polar(state.angle, state.length)[1])} × 0 = {say(dot)}.</p>
        <p>{state.length ? `Divide the dot product by both lengths and only the angle is left. This is the cosine similarity, here ${say(cosine)}. It runs from −1 to 1.` : "An arrow of length 0 points nowhere, so its cosine similarity is not defined."}</p>
      </>}>
      <Figure size={[s.w, s.h]} label={search ? `Ten words and a query at ${state.angle} degrees. ${best.word} has the highest dot product and ${nearest.word} is closest in direction.` : `Red arrow of length ${say(state.length)} at ${state.angle} degrees above a green arrow of length ${say(state.base)}. Its shadow is ${say(shadow)}.`}>
        <g data-tf={133} data-values={[search ? 88 : 89, 0, 0, s.w, s.h].join(" ")} />
        {search ? <>
          <path d={`M${at([-query[0] * 1.1, -query[1] * 1.1])}L${at([query[0] * 1.2, query[1] * 1.2])}`} stroke="#c9a79a" strokeWidth="2" strokeDasharray="6 7" />
          <path d={`M${at(best.vector)}L${beside(landing)}`} stroke="#8a7a68" strokeWidth="2.5" strokeDasharray="5 6" />
          <g data-tf={113} data-values={[...beside(at([0, 0])), ...beside(landing), narrow ? 7 : 11].join(" ")} />
          <path data-paper="" d={`M${beside(at([0, 0]))}L${beside(landing)}`} stroke="#382e27" strokeOpacity=".82" strokeWidth={narrow ? 7 : 11} />
          {words.map(({ word, vector }) => { const top = word === best.word, close = word === nearest.word, [x, y] = at(vector), out = (top ? vector[0] < 0 : query[0] * vector[1] - query[1] * vector[0] > 0) ? -1 : 1, crowded = Math.hypot(x - at(best.vector)[0], y - at(best.vector)[1]) < s.u * .5 && x < at(best.vector)[0], below = vector[1] < -.5 ? Math.hypot(...vector) > 1.16 : crowded || Math.hypot(...vector) < 1.16; return <g key={word}>
            {(top || close) && <path d={`M${at([0, 0])}L${x} ${y}`} stroke={top ? "#382e27" : "#25594e"} strokeWidth={narrow ? 2.5 : 4} />}
            <g data-tf={130} data-values={[x, y, narrow ? 11 : 17, top ? 1 : 0, close ? 1 : 0].join(" ")} />
            <circle data-paper="" cx={x} cy={y} r={narrow ? 5 : 8} fill={top ? "#382e27" : close ? "#25594e" : "#fffaf0"} stroke="#382e27" strokeWidth="2" />
            <text x={top || close ? x + out * (narrow ? 11 : 17) : x} y={top || close ? y + (narrow ? 1 : 5) : y + (below ? narrow ? 18 : 27 : narrow ? -10 : -15)} textAnchor={top || close ? out < 0 ? "end" : "start" : "middle"} className={(top || close ? "is-strong" : "is-quiet") + " ls-halo"}>{word}</text>
          </g>; })}
          <g data-tf={114} data-values={[s.x, s.y, ...tip, narrow ? 5 : 8, 0].join(" ")} />
          <g data-paper=""><Arrow from={at([0, 0])} to={tip} color="#b6472f" width={narrow ? 5 : 8} /></g>
        </> : <>
          <g data-tf={115} data-values={[narrow ? 13 : 21, tip[0], tip[1], s.y, s.u].join(" ")} />
          <g data-paper=""><circle cx={narrow ? 28 : 52} cy={narrow ? 26 : 44} r={narrow ? 13 : 22} fill="#f0b64b" stroke="#8a5a14" strokeWidth="2" />
          {[-.75, -.25, .25, .75].map(n => <path key={n} d={`M${tip[0] + n * s.u * .5} ${Math.max(6, tip[1] - s.u * .75)}v${narrow ? 16 : 28}`} stroke="#d9a441" strokeWidth="3" strokeLinecap="round" />)}</g>
          <g data-tf={131} data-values={[narrow ? 4 : 40, narrow ? 356 : 712, s.y, narrow ? 10 : 16, s.x, s.u].join(" ")} />
          <path data-paper="" d={`M${narrow ? 4 : 40} ${s.y}H${narrow ? 356 : 712}`} stroke="#cdbda5" strokeWidth="2" />
          <g data-tf={114} data-values={[s.x, s.y, ...end, narrow ? 5 : 8, 1].join(" ")} />
          <g data-paper=""><Arrow from={at([0, 0])} to={end} color="#25594e" width={narrow ? 5 : 8} /></g>
          <g data-tf={113} data-values={[s.x, s.y + under, foot[0], s.y + under, narrow ? 8 : 13].join(" ")} />
          <path data-paper="" d={`M${s.x} ${s.y + under}H${foot[0]}`} stroke="#382e27" strokeOpacity=".82" strokeWidth={narrow ? 8 : 13} />
          <path d={`M${tip[0]} ${tip[1]}V${s.y}`} stroke="#8a7a68" strokeWidth="2.5" strokeDasharray="5 6" />
          <g data-tf={114} data-values={[s.x, s.y, ...tip, narrow ? 6 : 9, 0].join(" ")} />
          <g data-paper=""><Arrow from={at([0, 0])} to={tip} color="#b6472f" width={narrow ? 6 : 9} /></g>
          <text x={(s.x + foot[0]) / 2} y={s.y + (narrow ? 32 : 46)} textAnchor="middle" className="is-strong ls-halo">{right ? "no shadow" : `shadow ${say(shadow)}`}</text>
          <Handle x={end[0]} y={end[1]} axis="x" label="Length of the green arrow" text={say(state.base)} now={state.base} min={.5} max={2.5}
            onDrag={to => set({ base: Math.max(.5, Math.min(2.5, step((to.x - s.x) / s.u, .05))) })} onStep={dx => set({ base: Math.max(.5, Math.min(2.5, step(state.base + dx * .05, .05))) })}>
            <circle r={narrow ? 7 : 10} fill="#fffaf0" stroke="#25594e" strokeWidth="4" /><text x={narrow ? 0 : 4} y={narrow ? -13 : -18} textAnchor="middle" className="is-strong" style={{ fill: "#25594e" }}>{say(state.base)}</text>
          </Handle>
          <g transform={narrow ? "translate(180 262)" : "translate(860 180)"} textAnchor="middle">
            {narrow ? <text className="is-strong" style={{ fontSize: 19 }}>{say(shadow)} × {say(state.base)} = {say(dot)}</text> : <>
              <text y="-44" className="is-quiet">shadow × green length</text><text y="-8" style={{ fontSize: 27 }}>{say(shadow)} × {say(state.base)}</text>
              <path d="M-90 14H90" stroke="#382e27" strokeWidth="2" /><text y="66" className="is-strong" style={{ fontSize: 50, fill: dot < 0 ? "#a3432f" : "#25594e" }}>{say(dot)}</text><text y="98" className="is-strong">dot product</text></>}
          </g>
        </>}
        <Handle x={tip[0]} y={tip[1]} label={search ? "Query arrow" : "Tip of the red arrow"} text={search ? `${state.angle} degrees` : `length ${say(state.length)}, ${state.angle} degrees`} now={state.angle} min={0} max={180}
          onDrag={turn} onStep={(dx, dy) => set({ angle: Math.max(0, Math.min(180, Math.round(state.angle - dx * 5))), ...(!search && { length: Math.max(0, Math.min(2.5, step(state.length + dy * .1, .05))) }) })}>
          <circle r={narrow ? 9 : 13} fill="#fffaf0" stroke="#b6472f" strokeWidth="4" />
        </Handle>
      </Figure>
      <Says>
        {search ? best.word === nearest.word ? <p><strong>{best.word}</strong> casts the longest shadow on the query and also points in the most similar direction. Turn the query to about 100° to see the two come apart.</p>
          : <p><strong>{best.word}</strong> has the longest shadow, so it wins the dot product. But <strong>{nearest.word}</strong> points in a more similar direction. A longer arrow can win without being a better match.</p>
          : !state.length ? <p>An arrow with no length has no shadow and no direction.</p>
          : right ? <p>At a right angle the light leaves <strong>no shadow at all</strong>. The dot product is 0, however long the arrows are.</p>
          : shadow < 0 ? <p>The shadow now falls <strong>behind</strong> the starting point. That makes the dot product negative: the arrows point more apart than together.</p>
          : <p>The shadow falls the same way as the green arrow, so the dot product is positive. It is <strong>{say(shadow)} × {say(state.base)} = {say(dot)}</strong>.{state.angle > 60 && " It is nearly gone: what happens at a right angle?"}</p>}
      </Says>
      <More>
        <Choices label="What to compare" options={["Two arrows", "A query and ten words"]} value={search ? 1 : 0} onChange={i => set(examples[i ? 5 : 0])} />
        {!search && <button type="button" onClick={() => set({ angle: 90, length: state.length || 1.8 })}>Turn to a right angle</button>}
      </More>
    </Lesson>
  );
}
