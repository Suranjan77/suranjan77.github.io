"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useAnimationLoop, useReducedMotion, useThrottledValue } from "@/viz/kit/hooks";
import { plural } from "./ByHand";
import Picture from "./Picture";
import { fullest, HOW, NAMES, verdict } from "./report";
import { clock, DAY, helped, SIZES, waiting, type Day, type DayKind, type Method, type World } from "./world";

export const METHODS: Method[] = ["row", "order", "ten", "thousand"];
export const KINDS: DayKind[] = ["collections", "couriers"];
export type Setup = { size: number; day: number; left: number; right: number };
const SPEEDS = [["Slow", 40], ["Normal", 480], ["Fast", 1920]] as const;

export function Options({ label, options, value, onChange }: { label: string; options: readonly string[]; value: number; onChange: (i: number) => void }) {
  return <fieldset className="dp-options"><legend>{label}</legend><div>
    {options.map((o, i) => <button type="button" key={o} aria-pressed={i === value} onClick={() => onChange(i)}>{o}</button>)}
  </div></fieldset>;
}

/** The same day in two depots. `rule` holds the shelf of every parcel for the right-hand one. */
export default function RunDay({ world, setup, onSetup, rule }: {
  world: World; setup: Setup; onSetup: (patch: Partial<Setup>) => void; rule?: number[];
}) {
  const kind = KINDS[setup.day], stock = SIZES[setup.size];
  const left = useMemo(() => world.day(kind, stock, METHODS[setup.left]), [world, kind, stock, setup.left]);
  const right = useMemo(() => world.day(kind, stock, rule ? "rule" : METHODS[setup.right], rule), [world, kind, stock, setup.right, rule]);
  const key = `${kind} ${stock} ${setup.left} ${rule ? "rule" : setup.right}`;
  // a new set-up starts the day again
  const [clockAt, setClock] = useState({ key, t: 0, playing: false });
  const t = clockAt.key === key ? clockAt.t : 0, playing = clockAt.key === key && clockAt.playing;
  const [speed, setSpeed] = useState(1);
  const box = useRef<HTMLDivElement>(null);
  const exact = useRef(0);

  function go(to: number, play = false) {
    exact.current = to;
    setClock({ key, t: Math.floor(to), playing: play && to < DAY });
  }
  // keeps the day's length on a slow computer: fewer pictures, not a slower clock
  const drawnAt = useRef(0), shownAt = useRef(0), calm = useReducedMotion();
  useAnimationLoop((frame, now) => {
    const since = now - drawnAt.current, dt = since > 0 && since < 0.6 ? since : frame;
    drawnAt.current = now;
    const next = Math.min(DAY, exact.current + dt * SPEEDS[speed][1]);
    // with reduced motion, a new picture twice a second
    if (calm && next < DAY && now - shownAt.current < 0.5) { exact.current = next; return true; }
    shownAt.current = now;
    go(next, true);
    return next < DAY;
  }, playing, box);

  const over = t >= DAY;
  return <div className="dp-run" ref={box}>
    <div className="dp-setup">
      <Options label="Parcels in the depot" options={SIZES.map((n) => n.toLocaleString("en-GB"))} value={setup.size} onChange={(size) => onSetup({ size })} />
      <Options label="Who comes" options={["People", "Couriers"]} value={setup.day} onChange={(day) => onSetup({ day })} />
    </div>
    <p className="dp-about">{kind === "collections"
      ? "Sixty people each collect one parcel, and twelve new parcels arrive. That stays the same however many parcels there are."
      : "Forty couriers come. Each wants every parcel between two numbers, eight in all. Nothing new arrives."}</p>
    <div className="dp-pair">
      <Side day={left} t={t} value={setup.left} onChange={(i) => onSetup({ left: i })} name="First depot" />
      <Side day={right} t={t} value={setup.right} onChange={rule ? undefined : (i) => onSetup({ right: i })} name="Second depot" />
    </div>
    <div className="dp-play">
      <button type="button" className="bk-btn" onClick={() => (playing ? go(exact.current) : go(over ? 0 : t, true))}>
        {playing ? "Pause" : over ? "Run it again" : t > 0 ? "Carry on" : "Open the doors"}</button>
      <Options label="Speed" options={SPEEDS.map(([name]) => name)} value={speed} onChange={setSpeed} />
      {!over && <button type="button" className="bk-link" onClick={() => go(DAY)}>Go to closing time</button>}
    </div>
    <Queues left={left} right={right} t={t} onTime={(to) => go(to)} />
    <div className="dp-says" role="status">{over && <>
      <p><strong>{NAMES[left.method]}</strong> {verdict(left)}</p>
      {(rule || left.method !== right.method) && <p><strong>{NAMES[right.method]}</strong> {verdict(right)}{rule && <Crowd day={right} />}</p>}
    </>}</div>
  </div>;
}
function Crowd({ day }: { day: Day }) {
  const most = fullest(day)!;
  return <> It used {plural(most.used, "shelf").replace("shelfs", "shelves")}. The fullest, shelf {most.shelf}, held {plural(most.parcels, "parcel")}.</>;
}

function Side({ day, t, value, onChange, name }: { day: Day; t: number; value: number; onChange?: (i: number) => void; name: string }) {
  const queue = waiting(day, t).length, done = helped(day, t);
  const draw = useRef<Parameters<React.ComponentProps<typeof Picture>["onView"]>[0]>(null);
  const spoken = useThrottledValue(`${queue} waiting, ${done} helped`, 1500);
  useEffect(() => { draw.current?.show(t); }, [t]);
  return <section className="dp-side" aria-label={name}>
    {onChange ? <label className="dp-method"><span>{name}</span>
      <select value={value} onChange={(e) => onChange(Number(e.target.value))}>{METHODS.map((m, i) => <option key={m} value={i}>{NAMES[m]}</option>)}</select></label>
      : <p className="dp-method"><span>{name}</span><strong>{NAMES[day.method]}</strong></p>}
    <p className="dp-how">{HOW[day.method]}</p>
    <Picture day={day} label={`${NAMES[day.method]}, ${day.stock.toLocaleString("en-GB")} parcels. ${spoken}.`}
      onView={(v) => { draw.current = v; v?.show(t); }} />
    <p className="dp-count"><span><b>{queue}</b> waiting</span><span><b>{done}</b> of {day.visits.length} helped</span></p>
  </section>;
}

function Queues({ left, right, t, onTime }: { left: Day; right: Day; t: number; onTime: (t: number) => void }) {
  const W = 1000, H = 170, STEP = 60;
  const lines = useMemo(() => {
    const read = (day: Day) => Array.from({ length: DAY / STEP + 1 }, (_, i) => waiting(day, i * STEP).length);
    return [read(left), read(right)];
  }, [left, right]);
  const top = Math.max(8, ...lines.flat());
  const path = (line: number[]) => line.slice(0, Math.floor(t / STEP) + 1).map((n, i) => `${i ? "L" : "M"}${((i * STEP) / DAY) * W} ${H - 6 - (n / top) * (H - 24)}`).join("");
  return <figure className="dp-queues">
    <figcaption>People waiting <span className="dp-key" data-line="first">First depot</span> <span className="dp-key" data-line="second">Second depot</span></figcaption>
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={`People waiting at ${clock(t)}: ${waiting(left, t).length} in the first depot, ${waiting(right, t).length} in the second.`}>
      <line x1="0" x2={W} y1={H - 6} y2={H - 6} className="dp-axis" />
      <path d={path(lines[0])} data-line="first" /><path d={path(lines[1])} data-line="second" />
      <line x1={(t / DAY) * W} x2={(t / DAY) * W} y1="0" y2={H - 6} className="dp-now" />
    </svg>
    <input type="range" min={0} max={DAY} step={20} value={t} aria-label="Time of day" aria-valuetext={clock(t)} onChange={(e) => onTime(e.currentTarget.valueAsNumber)} />
    <p className="dp-hours"><span>9:00</span><strong>{clock(t)}</strong><span>17:00</span></p>
  </figure>;
}
