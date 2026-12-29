import type { ReactNode } from "react";
import { Thopa } from "@/viz/kit/Thopa";

/** Eight things to wear, one for each bit. `icon` fits a 40 × 40 box, `worn` fits his 120 × 124 drawing. */
export const things: readonly { name: string; icon: ReactNode; worn: ReactNode; behind?: boolean }[] = [
  { name: "crown", icon: <path d="M-15 12L-17-9-7 1 0-13 7 1 17-9 15 12Z" fill="#efbd52" />,
    worn: <path d="M55 24l0-27 11 13 12-18 6 21 17-9-5 26Q78 14 55 24Z" fill="#efbd52" strokeWidth="3" /> },
  { name: "scarf", icon: <path d="M-17-7Q0 3 17-7L16 2 7 5 11 15 2 16-2 6Q-12 5-17 2Z" fill="#d6633e" />,
    worn: <path d="M18 83q43 22 85 0l-4 13q-6 5-17 8l12 14-13 6-16-18Q34 110 21 96Z" fill="#d6633e" strokeWidth="3" /> },
  { name: "balloon", icon: <><path d="M0 5V17" fill="none" /><ellipse cy="-5" rx="10" ry="12" fill="#c8506a" /></>,
    worn: <><path d="M2 82Q-10 54-10 22" fill="none" strokeWidth="2.5" /><ellipse cx="-10" cy="4" rx="16" ry="20" fill="#c8506a" strokeWidth="3" /><path d="M-18-2q2-9 8-11" fill="none" stroke="#ffd9df" strokeWidth="3" /></> },
  { name: "flower", icon: <><path d="M0 0V17M0 11l8-5" fill="none" stroke="#2f6b3a" strokeWidth="3" />{[0, 72, 144, 216, 288].map(a => <circle key={a} cy="-12" cx="0" r="5" transform={`rotate(${a} 0 -5)`} fill="#fff7e0" strokeWidth="1.6" />)}<circle cy="-5" r="4" fill="#e2a52c" strokeWidth="1.6" /></>,
    worn: <><path d="M120 66V34" fill="none" stroke="#2f6b3a" strokeWidth="4" />{[0, 72, 144, 216, 288].map(a => <circle key={a} cx="120" cy="14" r="8" transform={`rotate(${a} 120 25)`} fill="#fff7e0" strokeWidth="2.4" />)}<circle cx="120" cy="25" r="7" fill="#e2a52c" strokeWidth="2.4" /></> },
  { name: "boots", icon: <path d="M-7-15H5V3L15 7V14H-7Z" fill="#7c3f9b" />,
    worn: <path d="M35 94h15v24H22q-1-9 13-10ZM69 94h15v14q13 1 13 10H69Z" fill="#7c3f9b" strokeWidth="3" /> },
  { name: "spots", icon: <>{[[-8, -7, 6], [8, -4, 5], [-2, 9, 6]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#f0b64b" strokeWidth="1.6" />)}</>,
    worn: <>{[[47, 20, 6], [66, 29, 5], [23, 76, 6], [96, 78, 6], [60, 98, 6]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#f0b64b" strokeWidth="2" />)}</> },
  { name: "moustache", icon: <path d="M0-3Q-9-9-17 5-7 9 0 3 7 9 17 5 9-9 0-3Z" fill="#4a2c20" />,
    worn: <path d="M61 75Q44 66 32 87 48 93 61 84 75 93 90 85 77 66 61 75Z" fill="#4a2c20" strokeWidth="3" /> },
  { name: "cape", behind: true, icon: <path d="M-7-14H7L16 14Q0 8-16 14Z" fill="#2f5f9e" />,
    worn: <path d="M40 42L-8 112Q24 100 60 114 96 100 130 112L84 42Z" fill="#2f5f9e" strokeWidth="3.4" /> },
];

/** Thopa dressed by a string of eight bits. (x, y) is the ground under his feet. */
export function Dressed({ bits, x, y, size }: { bits: string; x: number; y: number; size: number }) {
  const scale = size / 120;
  const layer = (behind: boolean) => <g transform={`translate(${x - size / 2} ${y - size * 115 / 120}) scale(${scale})`} stroke="#232127" strokeLinejoin="round" strokeLinecap="round">
    {things.map((thing, i) => bits[i] === "1" && Boolean(thing.behind) === behind && <g key={thing.name}>{thing.worn}</g>)}
  </g>;
  return <g aria-hidden="true">{layer(true)}<Thopa x={x} y={y} size={size} gait="none" />{layer(false)}</g>;
}
