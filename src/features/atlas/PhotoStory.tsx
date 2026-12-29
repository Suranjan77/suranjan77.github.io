import Inkling, { type Mood } from "@/features/companion/Inkling";
import { edgeMap, layers, photo } from "./photo";

/** Where one photo is in the story. Drawn on the server: nothing here moves. */
const skin = { w: "#fffaf0", s: "#f0b64b", r: "#a3432f", b: "#8fb8c4", g: "#6f8a3a", d: "#4a382c", h: "#e2c28f" } as Record<string, string>;
const cells = photo.flatMap((row, y) => [...row].map((c, x) => ({ c, x, y })));

function Photo({ x, y, size, fill = c => skin[c.c], frame = true }: { x: number; y: number; size: number; fill?: (cell: { c: string; x: number; y: number }) => string; frame?: boolean }) {
  const u = size / 8;
  return <g transform={`translate(${x} ${y})`}>
    {frame && <rect x="-4" y="-4" width={size + 8} height={size + 8} fill="#fffaf0" stroke="#382e27" strokeWidth="2" />}
    {cells.map(cell => <rect key={cell.x + "-" + cell.y} x={cell.x * u} y={cell.y * u} width={u + .4} height={u + .4} fill={fill(cell)} />)}
  </g>;
}
function Drop({ x, y, size, mood = "idle", flip, card }: { x: number; y: number; size: number; mood?: Mood; flip?: boolean; card?: string }) {
  const w = card ? card.length * 9 + 14 : 0;
  return <g transform={`translate(${x} ${y})`}>
    <svg x={-size / 2} y={-size * .958} width={size} height={size * 1.033} viewBox="0 0 120 124" overflow="visible">
      <g transform={flip ? "translate(120 0) scale(-1 1)" : undefined}><Inkling mood={mood} accessory="Plain" treat="π" /></g>
    </svg>
    {card && <g transform={`translate(${(flip ? -1 : 1) * (size * .4 + w / 2)} ${-size * .8})`}>
      <rect x={-w / 2} y="-13" width={w} height="26" rx="2" fill="#fffaf0" stroke="#232127" strokeWidth="2" /><text textAnchor="middle" y="6" fontSize="17" fontWeight="700">{card}</text></g>}
  </g>;
}
const grey = (n: number) => { const v = Math.round(255 * Math.max(0, Math.min(1, n))); return `rgb(${v} ${Math.round(v * .96)} ${Math.round(v * .88)})`; };

const album = (x: number, y: number, tone: string) => <g key={x} transform={`translate(${x} ${y})`}><rect x="-17" y="-13" width="34" height="26" fill="#fffaf0" stroke="#382e27" strokeWidth="2" /><path d="M-13 9V-9H13V9Z" fill={tone} /></g>;

const scenes = {
  dsa: <>
    <path d="M160 34L84 88M160 34L236 88M84 88L46 146M84 88L122 146M236 88L198 146" stroke="#8d7f72" strokeWidth="3" />
    <path d="M160 34L236 88L268 138" fill="none" stroke="#b0721c" strokeWidth="7" />
    {album(160, 34, "#c9d8d2")}{album(84, 88, "#e6d1b0")}{album(236, 88, "#cbb9cf")}{album(46, 146, "#d8c3b7")}{album(122, 146, "#b9c9da")}{album(198, 146, "#d5d9b0")}
    <Photo x={246} y={132} size={48} />
    <Drop x={272} y={129} size={48} mood="glee" />
  </>,
  hpc: <>
    <Photo x={116} y={36} size={144} fill={({ c, x, y }) => x < [6, 3, 7, 5][Math.floor(y / 2)] ? skin[c] : "#d9ccb4"} />
    {[0, 1, 2, 3].map(i => <g key={i}><path d={`M112 ${72 + i * 36}H264`} stroke="#382e27" strokeWidth={i < 3 ? 1.5 : 0} strokeDasharray="4 4" />
      <Drop x={116 + [6, 3, 7, 5][i] * 18} y={70 + i * 36} size={36} mood="curious" /></g>)}
  </>,
  maths: <>
    <Photo x={14} y={64} size={74} fill={({ x, y }) => grey(layers[0][y][x])} />
    <Photo x={118} y={64} size={74} fill={({ x, y }) => grey(.5 + layers[1][y][x])} />
    <Photo x={222} y={64} size={84} fill={({ x, y }) => grey(layers[0][y][x] + layers[1][y][x])} />
    <text x="103" y="108" textAnchor="middle" fontSize="28">+</text><text x="207" y="108" textAnchor="middle" fontSize="28">=</text>
    <text x="51" y="166" textAnchor="middle" fontSize="16">layer 1</text><text x="155" y="166" textAnchor="middle" fontSize="16">layer 2</text>
    <Drop x={264} y={61} size={48} mood="proud" />
  </>,
  ai: <>
    <Photo x={22} y={62} size={112} />
    <path d="M146 118h22m-9 -8l10 8l-10 8" fill="none" stroke="#382e27" strokeWidth="3" />
    <Photo x={184} y={62} size={112} fill={({ x, y }) => edgeMap[y][x] ? "#28584e" : "#fffaf0"} />
    <Drop x={214} y={59} size={42} mood="curious" card="a house!" />
  </>,
  software: <>
    {[0, 1, 2, 3, 4].map(i => <g key={i} transform={`translate(${24 + i * 57} ${70})`}>
      <rect width="46" height="88" rx="7" fill="#382e27" /><rect x="4" y="9" width="38" height="66" fill={i ? "#d9ccb4" : "#fffaf0"} />
      <circle cx="23" cy="81.500" r="3" fill="#d9ccb4" /></g>)}
    <Photo x={30} y={92} size={34} frame={false} />
    {[1, 2, 3, 4].map(i => <text key={i} x={47 + i * 57} y={117} textAnchor="middle" fontSize="17">old</text>)}
    <Drop x={47} y={71} size={50} mood="wave" card="new" />
  </>,
};

export default function PhotoStory({ subject }: { subject: string }) {
  return <svg viewBox="0 0 320 190" aria-hidden="true">{scenes[subject as keyof typeof scenes]}</svg>;
}
