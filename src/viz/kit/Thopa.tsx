"use client";

import { useLayoutEffect, useRef } from "react";
import Inkling, { type Accessory, type Mood } from "@/features/companion/Inkling";
import type { Act } from "@/features/companion/fieldNotes";

export type { Accessory, Mood };
export type Step = readonly [x: number, y: number];
/** hop: one arc. walk: steady along the route. slide: speeds up and eases out. drop: falls and lands. */
export type Gait = "hop" | "walk" | "slide" | "drop" | "none";

const still = () => typeof matchMedia === "undefined" || matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Points along a route, evenly spaced by distance. */
export function along(route: readonly Step[], count: number): Step[] {
  const legs = route.slice(1).map((to, i) => Math.hypot(to[0] - route[i][0], to[1] - route[i][1]));
  const total = legs.reduce((sum, leg) => sum + leg, 0);
  if (!total) return Array.from({ length: count + 1 }, () => route[0]);
  return Array.from({ length: count + 1 }, (_, n) => {
    let left = total * n / count, i = 0;
    while (i < legs.length - 1 && left > legs[i]) left -= legs[i++];
    const t = legs[i] ? Math.min(1, left / legs[i]) : 1, from = route[i], to = route[i + 1];
    return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t] as const;
  });
}

/**
 * Thopa as part of a picture. (x, y) is the ground under his feet, in the units of the picture. He moves only
 * when his place changes, so a visitor's action is always the cause. While something is dragged he keeps up
 * without a jump. He is hidden from screen readers: say the same thing in the sentence under the picture.
 */
export function Thopa({ x, y, size = 74, mood = "idle", gait = "hop", via, ms, facing = 1, tilt = 0, stretch = [1, 1],
  matrix, look, load, act, accessory = "Plain", opacity = 1 }: {
  x: number; y: number;
  /** His width. He is a little taller than he is wide. */
  size?: number;
  mood?: Mood; gait?: Gait;
  /** Places to pass through on the way, for a route that matters. */
  via?: readonly Step[];
  ms?: number;
  facing?: 1 | -1;
  /** Degrees, clockwise, about his feet. */
  tilt?: number;
  stretch?: readonly [number, number];
  /** A full 2 × 2 transform [a, b, c, d] in screen directions, for lessons where he is what gets transformed. */
  matrix?: readonly [number, number, number, number];
  /** A place he looks at. */
  look?: Step;
  /** A short text on the card in his hand. */
  load?: string;
  act?: Act; accessory?: Accessory; opacity?: number;
}) {
  const body = useRef<SVGGElement>(null);
  const last = useRef<Step | null>(null);
  const run = useRef<Animation | null>(null);
  const route = useRef(via);
  useLayoutEffect(() => { route.current = via; });

  useLayoutEffect(() => {
    const el = body.current, from = last.current;
    last.current = [x, y];
    if (!el || !from || gait === "none" || still() || !el.animate) return;
    let start = from;
    if (run.current?.playState === "running") {
      const now = new DOMMatrix(getComputedStyle(el).transform);
      start = [now.e, now.f];
      run.current.cancel();
    }
    const path: Step[] = [start, ...(route.current ?? []), [x, y]];
    const length = path.slice(1).reduce((sum, to, i) => sum + Math.hypot(to[0] - path[i][0], to[1] - path[i][1]), 0);
    if (length < 14) return;
    const high = gait === "hop" ? Math.min(70, 14 + length * .18) : 0;
    const frames = along(path, 24).map(([px, py], i) => {
      const t = i / 24;
      const up = gait === "hop" ? high * 4 * t * (1 - t) : gait === "walk" ? Math.abs(Math.sin(t * Math.PI * Math.max(2, Math.round(length / 40)))) * 5 : 0;
      return { transform: `translate(${px.toFixed(2)}px, ${(py - up).toFixed(2)}px)` };
    });
    run.current = el.animate(frames, {
      duration: ms ?? (gait === "walk" ? Math.min(2200, 260 + length * 3.2) : gait === "drop" ? 420 : Math.min(760, 300 + length * .7)),
      easing: gait === "drop" ? "cubic-bezier(.5, 0, .9, .6)" : gait === "slide" ? "cubic-bezier(.5, 0, .2, 1)" : "linear",
    });
  }, [x, y, gait, ms]);

  const gaze = look ? [look[0] - x, look[1] - (y - size / 2)] : [0, 0];
  const far = Math.hypot(gaze[0], gaze[1]) || 1;
  const wide = load ? Math.max(.42, .16 + load.length * .15) * size : 0;
  const m = matrix ?? [facing * stretch[0], 0, 0, stretch[1]];
  return (
    <g ref={body} className="th" aria-hidden="true" data-thopa={mood} opacity={opacity}
      style={{ transform: `translate(${x}px, ${y}px)`, ["--gaze-x" as string]: `${(gaze[0] / far * 5 * facing).toFixed(1)}px`,
        ["--gaze-y" as string]: `${(gaze[1] / far * 5).toFixed(1)}px`, ["--facing" as string]: matrix ? 1 : facing }}>
      <g className="th-pose" style={{ transform: `rotate(${tilt}deg) matrix(${m.join(",")},0,0)` }}>
        <svg x={-size / 2} y={-size * 115 / 120} width={size} height={size * 124 / 120} viewBox="0 0 120 124" overflow="visible">
          <Inkling mood={mood} accessory={accessory} treat="π" act={act} />
        </svg>
        {load && matrix && <Card x={size * .66} y={-size * .62} width={wide} size={size}>{load}</Card>}
      </g>
      {load && !matrix && <Card x={facing * (size * .42 + wide / 2)} y={-size * .74} width={wide} size={size}>{load}</Card>}
    </g>
  );
}

/** A card held up beside him. It stays upright, so the number can always be read. */
function Card({ x, y, width, size, children }: { x: number; y: number; width: number; size: number; children: string }) {
  const high = size * .42;
  return <g transform={`translate(${x} ${y})`}>
    <path d={`M0 ${high / 2}L${-Math.sign(x) * width * .34} ${high * .95}`} stroke="#5a4634" strokeWidth={size * .04} />
    <rect x={-width / 2} y={-high / 2} width={width} height={high} rx={size * .03} fill="#fffaf0" stroke="#232127" strokeWidth={size * .03} />
    <text textAnchor="middle" y={size * .1} style={{ fontSize: size * .29, fontWeight: 700 }}>{children}</text>
  </g>;
}
