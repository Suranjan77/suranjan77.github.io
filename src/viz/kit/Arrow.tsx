import type { Step } from "./Thopa";

/** An arrow with its own head, so two arrows of different colours need no shared marker. */
export function Arrow({ from, to, color, width = 6, dash }: { from: Step; to: Step; color: string; width?: number; dash?: string }) {
  const dx = to[0] - from[0], dy = to[1] - from[1], length = Math.hypot(dx, dy);
  if (length < 1) return null;
  const head = Math.min(width * 3.2, length * .7), ux = dx / length, uy = dy / length;
  const base = [to[0] - ux * head, to[1] - uy * head];
  return <g>
    <path d={`M${from[0]} ${from[1]}L${base[0]} ${base[1]}`} stroke={color} strokeWidth={width} strokeDasharray={dash} />
    <path d={`M${to[0]} ${to[1]}L${base[0] - uy * head * .5} ${base[1] + ux * head * .5}L${base[0] + uy * head * .5} ${base[1] - ux * head * .5}Z`} fill={color} />
  </g>;
}
