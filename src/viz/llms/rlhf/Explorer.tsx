"use client";

import { Arrow } from "@/viz/kit/Arrow";
import { Figure, Handle, Lesson, More, Range, Says, useExperiment, useNarrow } from "@/viz/kit/Lesson";
import { leashPull, optimum, policyReward, redistribute, reference } from "./experiment";
import styles from "./leash.module.css";

const spec = { a: [.8, 0, 1, .01], share: [.6, 0, 1, .01], beta: [1, 0, 4, .05], reward: [1, -1, 2, .1],
  free: [1, 0, 1, 1], adopted: [0, 0, 1, 1], oldBeta: [1, 0, 4, .05], oldReward: [1, -1, 2, .1] } as const;
/** Older links describe a chosen policy, so they open with the ball held at that place. */
const presets = [{ free: 0 }, { free: 0, beta: 2 }];
const f = (v: number) => (Math.abs(v) < .0005 ? "0.000" : v.toFixed(3)).replace("-", "−");
const two = (v: number) => (Math.abs(v) < .005 ? "0" : v.toFixed(2)).replace("-", "−");
const percent = (p: number) => p > 0 && p < .005 ? "<1%" : `${Math.round(p * 100)}%`;
const replies = ["long", "“4”", "“5”"], fills = ["#d88566", "#a9c3b2", "#e9d39f"];

export default function Explorer() {
  const narrow = useNarrow();
  const { state: s, set, reset } = useExperiment(spec, presets);
  const rewards = [s.reward, 0, 0];
  const best = optimum(rewards, s.beta);
  const policy = s.adopted ? optimum([s.oldReward, 0, 0], s.oldBeta) : s.free ? best : redistribute(s.a, s.share);
  const start = policyReward(reference, rewards, s.beta), now = policyReward(policy, rewards, s.beta);
  const gain = now.expected - start.expected, cost = s.beta * now.kl, net = gain - cost;
  const long = policy[0], rest = policy[1] + policy[2], share = rest ? policy[1] / rest : s.share;
  const pull = leashPull(policy, s.beta);
  const balanced = Math.abs(net - (policyReward(best, rewards, s.beta).objective - start.objective)) < 5e-4;
  const move = (a: number) => set({ a, share, free: 0, adopted: 0 });

  // A slope with a flag at the end that is rewarded. A post stands where the model started.
  const g = narrow ? { x: 22, w: 316, mid: 160, rise: 34, unit: 52, r: 14, post: 32, bar: 252, bh: 28 } : { x: 90, w: 820, mid: 200, rise: 56, unit: 92, r: 24, post: 52, bar: 310, bh: 34 };
  const X = (a: number) => g.x + a * g.w, Y = (a: number) => g.mid - s.reward * (a - .5) * 2 * g.rise;
  const ball = { x: X(long), y: Y(long) - g.r }, post = { x: X(reference[0]), y: Y(reference[0]) };
  const top = post.y - g.post;
  const slack = Math.max(0, 1 - Math.abs(long - .5) * 5) * (narrow ? 12 : 22);
  const flag = X(s.reward >= 0 ? 1 : 0);
  const reach = (force: number) => Math.min(narrow ? 92 : 190, Math.abs(force) * g.unit);
  const arrows = [{ name: "reward", force: s.reward, colour: "#8a5a14" }, { name: "leash", force: -pull, colour: "#913e28" }];
  const edge = (p: number[], i: number) => g.x + g.w * p.slice(0, i).reduce((a, b) => a + b, 0);
  const strip = (p: number[], y: number, title: string) => <g>
    <text x={g.x} y={y - (narrow ? 6 : 9)}>{title}</text>
    <g data-tf={875} data-values={[g.x, y, g.w, g.bh, ...p].join(" ")} />
    <g data-paper="">{p.map((v, i) => <rect key={i} x={edge(p, i)} y={y} width={g.w * v} height={g.bh} fill={fills[i]} stroke="#5c4b3c" />)}</g>
    {p.map((v, i) => { const text = i ? replies[i] : `${replies[0]} ${percent(v)}`; return v * g.w > text.length * (narrow ? 7 : 10)
      && <text key={i} x={edge(p, i) + g.w * v / 2} y={y + g.bh * .68} textAnchor="middle" className={i ? undefined : "is-strong"}>{text}</text>; })}
  </g>;

  return <Lesson reset={reset} ask="People liked long replies, so long replies now earn a reward. A leash ties the model to where it started. Drag the model towards the flag, or change the leash."
    working={<>
      <p>A long reply scores {two(s.reward)}. “4” and “5” score 0. The average reward is each reply’s chance times its score. The leash takes away β times the distance from the starting model. That distance is called the KL divergence: the sum of p × ln(p ÷ starting p).</p>
      <table><thead><tr><th>Reply</th><th>At the start</th><th>Now</th><th>Chance × reward</th><th>p ln(p ÷ start)</th></tr></thead>
        <tbody>{policy.map((p, i) => <tr key={i}><th>{["“The sum of two plus two is four.”", "“4”", "“5”"][i]}</th><td>{reference[i]}</td><td>{f(p)}</td><td>{f(p * rewards[i])}</td><td>{f(now.terms[i])}</td></tr>)}</tbody></table>
      <p>Reward gained {f(gain)}, minus {two(s.beta)} × {f(now.kl)} = {f(cost)} for the leash, gives <strong>{f(net)}</strong>.</p>
      <p>The arrows are slopes: how fast the reward grows per extra share of long replies, and how fast the penalty grows. {s.beta > 0 ? `They are equal where each starting chance is multiplied by e^(reward ÷ β) and shared out again: ${best.map(f).join(", ")}.` : "With no leash, the top reward takes everything."}</p>
      <p>Where do the scores come from? People compare two replies, and the reward model learns to predict their choice. With these scores it expects the long reply to beat “4” in {percent(1 / (1 + Math.exp(-s.reward)))} of comparisons. This page solves a tiny case exactly and leaves out the training itself.</p>
    </>}>
    <Figure size={narrow ? [360, 350] : [1000, 426]} label={`${percent(long)} long replies, from 50% at the start. Reward ${f(gain)}, leash ${f(-cost)}, together ${f(net)}.`}>
      <g data-tf={870} data-values={[X(-.03), Y(-.03), X(1.03), Y(1.03), g.mid + g.rise * 1.25, narrow ? 1 : 0].join(" ")} />
      <g data-paper=""><path d={`M${X(-.03)} ${Y(-.03)}L${X(1.03)} ${Y(1.03)}V${g.mid + g.rise * 1.25}H${X(-.03)}Z`} fill="#e3d0a9" stroke="none" />
        <path d={`M${X(-.03)} ${Y(-.03)}L${X(1.03)} ${Y(1.03)}`} stroke="#5c4b3c" strokeWidth={narrow ? 4 : 6} /></g>
      <text x={post.x} y={g.mid + g.rise * 1.25 - (narrow ? 12 : 16)} textAnchor="middle" className="is-quiet">start</text>
      <text x={flag} y={g.mid + g.rise * 1.25 - (narrow ? 12 : 16)} textAnchor={s.reward >= 0 ? "end" : "start"} className="is-quiet">{s.reward >= 0 ? "only long replies" : "no long replies"}</text>
      <text x={narrow ? 4 : 62} y={narrow ? 16 : 28} className="is-strong">Question: what is 2 + 2?</text>
      <text x={narrow ? 4 : 62} y={narrow ? 35 : 54}>Just the number, please.</text>
      {s.reward !== 0 && <>
        <g data-tf={871} data-values={[flag, Y(s.reward > 0 ? 1 : 0), s.reward > 0 ? 1 : -1, narrow ? .62 : 1].join(" ")} />
        <g data-paper="" transform={`translate(${flag} ${Y(s.reward > 0 ? 1 : 0)}) scale(${narrow ? .62 : 1})`}>
          <path d="M0 0V-76" stroke="#5c4b3c" strokeWidth="5" strokeLinecap="round" />
          <path d={`M0 -76L${s.reward > 0 ? -40 : 40} -62L0 -48Z`} fill="#dca047" stroke="#5f3f0b" strokeWidth="2.5" strokeLinejoin="round" />
        </g></>}
      <g data-tf={872} data-values={[post.x, post.y, top, ball.x, ball.y, slack, s.beta, narrow ? 1 : 0, g.r].join(" ")} />
      <g data-paper=""><path d={`M${post.x} ${post.y}V${top}`} stroke="#5c4b3c" strokeWidth={narrow ? 6 : 9} strokeLinecap="round" />
        {s.beta > 0 && <path d={`M${post.x} ${top + 4}Q${(post.x + ball.x) / 2} ${(top + ball.y) / 2 + slack * 2} ${ball.x} ${ball.y}`} fill="none" stroke="#913e28" strokeWidth={1.5 + s.beta * (narrow ? 1.3 : 2)} strokeLinecap="round" />}</g>
      {s.beta === 0 && <text x={post.x} y={top - 10} textAnchor="middle" className="is-quiet">no leash</text>}
      {arrows.map(({ name, force, colour }, i) => {
        const size = reach(force), way = Math.sign(force), y = ball.y - g.r - (narrow ? 32 : 40) - i * (narrow ? 25 : 32);
        if (size < 4) return null;
        const room = way > 0 ? g.x + g.w * 1.06 - ball.x : ball.x - g.x + g.w * .04, long = Math.min(size, Math.max(30, room - (narrow ? 40 : 90)));
        return <g key={name}><g data-tf={873} data-values={[ball.x, y, ball.x + way * long, narrow ? 6 : 9, i].join(" ")} />
          <g data-paper=""><Arrow from={[ball.x, y]} to={[ball.x + way * long, y]} color={colour} width={narrow ? 6 : 9} /></g>
          <text data-ride="" x={ball.x - way * 8} y={y + 6} textAnchor={way > 0 ? "end" : "start"} className="is-strong" style={{ fill: colour }}>{name} {two(Math.abs(force))}</text></g>;
      })}
      <Handle x={ball.x} y={ball.y} axis="x" hit={narrow ? 26 : 38} label="Share of long replies" text={percent(long)} now={Math.round(long * 100)} min={0} max={100}
        onDrag={to => move((to.x - g.x) / g.w)} onStep={by => move(long + by * .01)}>
        <g data-tf={874} data-values={[ball.x, ball.y, g.r, s.reward, Math.max(-4, Math.min(4, pull || 0))].join(" ")} />
        <circle data-paper="" r={g.r} fill="#f0b64b" stroke="#382e27" strokeWidth={narrow ? 3 : 4} />
      </Handle>
      {strip(reference, g.bar, "Replies at the start")}
      {strip(policy, g.bar + (narrow ? 56 : 68), "Replies now")}
    </Figure>
    <div className="ls-below"><div className={styles.do}>
      <Range label="Leash strength" value={s.beta} min={0} max={4} step={.05} onChange={beta => set({ beta })} format={v => v ? two(v) : "no leash"} />
      <button type="button" disabled={!!s.free} onClick={() => set({ free: 1, adopted: 0 })}>Let go of the model</button>
    </div>
    <Says><p>{s.beta === 0 && s.free && s.reward > 0 ? <>With no leash the model goes all the way to the flag. It gives <strong>only long replies</strong>, though it was asked for just the number.</>
      : balanced && s.reward !== 0 ? <>The reward and the leash pull equally hard here, so the model stays. <strong>{percent(long)}</strong> of the replies are long. It was 50%.</>
      : <>The reward is worth {two(gain)} more than at the start. The leash takes back {two(cost)}. Together: <strong>{two(net)}</strong>, {net > .0005 ? "better than staying put." : net < -.0005 ? "worse than staying put, even with more reward." : "the same as staying put."}</>}</p></Says></div>
    <More>
      <Range label="Reward for a long reply" value={s.reward} min={-1} max={2} step={.1} onChange={reward => set({ reward })} format={two} />
      <Range label="Of the short replies, how many are “4”" value={Math.round(share * 100) / 100} min={0} max={1} step={.01} onChange={next => set({ share: next, a: long, free: 0, adopted: 0 })} format={percent} />
      <button type="button" onClick={() => set({ a: .5, share: .6, free: 0, adopted: 0 })}>Back to the start</button>
      <button type="button" aria-pressed={!!s.adopted} onClick={() => set(s.adopted ? { adopted: 0, free: 1 } : { adopted: 1, free: 0, oldBeta: s.beta, oldReward: s.reward })}>Hold the model at the balance point</button>
    </More>
  </Lesson>;
}
