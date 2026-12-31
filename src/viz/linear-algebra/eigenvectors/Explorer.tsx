"use client";

import { Arrow } from "@/viz/kit/Arrow";
import { Choices, Figure, Handle, Lesson, More, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import type { Vec2 } from "@/viz/kit/math/vec";
import { experimentMatrices, powerIteration, probeDirection, probeImage } from "./model";

const spec = { degrees: [25, 0, 180, 0.1], matrix: [0, 0, 4, 1], iteration: [0, 0, 8, 1] } as const;
const presets = [{}, { degrees: 90 }, { degrees: 90, matrix: 1 }, { matrix: 2 }, { matrix: 3 }, { matrix: 4 }];
const moves = ["Stretch sideways, flip down", "Squash flat", "Lean", "Quarter turn", "Make everything bigger"];
const say = (n: number) => String(Number(n.toFixed(2))).replace("-", "−");

export default function Explorer() {
  const narrow = useNarrow();
  const { state, set, reset } = useExperiment(spec, presets);
  const matrix = experimentMatrices[state.matrix];
  const steps = powerIteration(matrix, probeDirection(state.degrees), state.iteration);
  const v = steps.at(-1)?.v ?? probeDirection(state.degrees);
  const { image, along, across } = probeImage(matrix, v);
  const gone = Math.hypot(...image) < 1e-9, kept = gone || Math.abs(across) < .012 * Math.max(1, Math.abs(along));
  // The turn of a line, between a quarter turn left and right. A reversed arrow is still on its line.
  const turn = gone ? 0 : Math.atan2(across, along) * 180 / Math.PI;
  const lean = turn > 90 ? turn - 180 : turn < -90 ? turn + 180 : turn;

  const s = narrow ? { w: 360, h: 418, x: 180, y: 128, u: 38 } : { w: 1000, h: 396, x: 260, y: 196, u: 60 };
  const at = (p: Vec2): [number, number] => [s.x + p[0] * s.u, s.y - p[1] * s.u];
  const board = narrow ? { x: 180, y: 293, r: 96 } : { x: 730, y: 206, r: 180 };
  const far = 3.05, grip = 1.75;
  const turnTo = (p: { x: number; y: number }) => {
    const angle = Math.atan2(s.y - p.y, p.x - s.x) * 180 / Math.PI;
    set({ degrees: ((angle % 180) + 180) % 180, iteration: 0 });
  };
  const now = Math.atan2(v[1], v[0]) * 180 / Math.PI;

  return (
    <Lesson reset={reset} ask={<>A matrix sends the dark line to the red arrow. Turn the dark line until the red arrow lies along it and the board is <em>level</em>.</>}
      working={<>
        <p>The dark line points along v = ({say(v[0])}, {say(v[1])}). The matrix [{matrix.slice(0, 2).map(say).join(", ")}; {matrix.slice(2).map(say).join(", ")}] sends it to ({say(image[0])}, {say(image[1])}).</p>
        <p>Split that arrow in two: {say(along)} along the old line and {say(across)} across it. When nothing is left across, v is an eigenvector and {say(along)} is its eigenvalue. A negative eigenvalue points the arrow the other way along the same line.</p>
        <p>Starting again from each result usually swings the line towards the eigenvector with the largest eigenvalue. This is called power iteration.</p>
      </>}>
      <Figure size={[s.w, s.h]} label={`A line at ${say(now)} degrees. The matrix ${gone ? "squashes it to a point" : `turns it by ${say(Math.abs(lean))} degrees`} and the board is ${kept ? "level" : "tilted"}.`}>
        <g data-tf={133} data-values={[88, 0, 0, s.w, s.h].join(" ")} />
        <g data-tf={137} data-values={[s.x, s.y, s.u, s.w, s.h].join(" ")} />
        <path data-paper="" d={`M${s.x - 3.2 * s.u} ${s.y}H${s.x + 3.2 * s.u}M${s.x} ${s.y - 3.2 * s.u}V${s.y + 3.2 * s.u}`} stroke="#cdbda5" strokeWidth="1.5" />
        <g data-tf={125} data-values={[s.x, s.y, s.u, narrow ? 2 : 3.2].join(" ")} />
        <circle data-paper="" cx={s.x} cy={s.y} r={s.u} fill="none" stroke="#b5a488" strokeWidth="1.5" strokeDasharray="4 5" />
        {steps.slice(0, -1).map((step, i) => <path key={i} d={`M${at([-step.v[0] * 2.6, -step.v[1] * 2.6])}L${at([step.v[0] * 2.6, step.v[1] * 2.6])}`} stroke="#8a7a68" strokeWidth="1.5" strokeDasharray="3 6" />)}
        <path d={`M${at([-v[0] * far, -v[1] * far])}L${at([v[0] * far, v[1] * far])}`} stroke="#382e27" strokeWidth={narrow ? 3 : 4} />
        {!gone && <Arrow from={at([0, 0])} to={at(image)} color="#b6472f" width={narrow ? 6 : 9} />}
        <circle cx={s.x} cy={s.y} r={gone ? 11 : 5} fill={gone ? "#b6472f" : "#382e27"} />
        <Handle x={at([v[0] * grip, v[1] * grip])[0]} y={at([v[0] * grip, v[1] * grip])[1]} label="Direction of the line" text={`${say(now)} degrees`} now={Number(now.toFixed(1))} min={0} max={180} axis="x"
          onDrag={turnTo} onStep={dx => set({ degrees: (((now - dx) % 180) + 180) % 180, iteration: 0 })}>
          <circle r={narrow ? 9 : 13} fill="#fffaf0" stroke="#382e27" strokeWidth="4" />
        </Handle>

        <g data-tf={121} data-values={[board.x, board.y, board.r, narrow ? 9 : 13, lean, kept ? 1 : 0].join(" ")} />
        <path data-paper="" d={`M${board.x} ${board.y}l${-board.r * .2} ${board.r * .32}h${board.r * .4}Z`} fill="#8a6b45" stroke="#382e27" strokeWidth="2" />
        <path d={`M${board.x - board.r * 1.15} ${board.y}h${board.r * 2.3}`} stroke="#8a7a68" strokeWidth="1.5" strokeDasharray="5 6" />
        <g data-tf={122} data-values={[board.x, board.y, board.r, narrow ? 9 : 13, lean, kept ? 1 : 0].join(" ")} />
        <g data-paper="" transform={`rotate(${-lean} ${board.x} ${board.y})`}>
          <rect x={board.x - board.r} y={board.y - 5} width={board.r * 2} height={narrow ? 9 : 13} rx="4" fill={kept ? "#25594e" : "#c4573a"} stroke="#382e27" strokeWidth="2" />
        </g>
        {kept && <text x={board.x} y={board.y - (narrow ? 18 : 28)} textAnchor="middle" className="is-strong" style={{ fill: "#25594e", fontSize: narrow ? 17 : 26 }}>eigenvalue {gone ? 0 : say(along)}</text>}
        <text x={narrow ? board.x : board.x + (kept ? 0 : Math.sign(lean) * board.r * .72)} y={narrow ? 404 : board.y + board.r * .32 + 30} textAnchor="middle" className="is-strong ls-halo">{gone ? "no line left" : kept ? "level: not turned" : `turned ${say(Math.abs(lean))}°`}</text>
      </Figure>
      <div className="ls-below">
        <button type="button" className="is-main" disabled={gone || state.iteration >= 8} onClick={() => set({ iteration: state.iteration + 1 })}>Start again from the red arrow</button>
        <Says>
          {gone ? <p>The matrix squashes this line to a single point. It is still an eigenvector, with eigenvalue <strong>0</strong>.</p>
            : kept ? <p>Found one. The matrix leaves this line where it was{Math.abs(Math.abs(along) - 1) < .005 ? <> at the <strong>same length</strong></> : <> and only makes it <strong>{say(Math.abs(along))} times as long</strong></>}{along < 0 && ", pointing the other way"}. It is an <strong>eigenvector</strong>{state.matrix === 4 && ". With this matrix, every line is"}.</p>
            : <p>The red arrow has left the dark line, so the board tips by {say(Math.abs(lean))}°. {state.matrix === 3 ? "A quarter turn moves every line. Is there any that stays?" : state.iteration ? "Each new start is closer to a line that stays." : "Keep turning until the red arrow lies on the line."}</p>}
        </Says>
      </div>
      <More><Choices label="What the matrix does" options={moves} value={state.matrix} onChange={next => set({ matrix: next, iteration: 0 })} /></More>
    </Lesson>
  );
}
