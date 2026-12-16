import { useMemo } from "react";
import {
  BIN_WIDTH, GROUP_LABELS, HEIGHT_RANGE, LINE_SIZE,
  groups, personAt, personHeight, pileDensities, quarterCuts, type GroupId,
} from "./heights";
import { DENSITY_MAX, PILE_LEN, PILE_X0, QUARTER_FILLS, VIEW, barLength, xOfPlace, yOfHeight } from "./layout";
import "./heights.css";

const INK = "#382e27";
const AXIS = "#776558";
const GRID = "#d8c6b4";
const THREAD = "#9f3e2b";
const PILE = "#406b62";
const RECENT = 30;
const f = (n: number) => n.toFixed(2);

/** Closed step outline of people `from` to `to` (exclusive), standing on the 130 cm baseline. */
function skylinePath(line: readonly number[], from: number, to: number): string {
  const base = yOfHeight(HEIGHT_RANGE[0]);
  let d = `M${f(xOfPlace(from / LINE_SIZE))},${base}`;
  for (let i = from; i < to; i++) {
    const y = f(yOfHeight(line[i]));
    d += ` L${f(xOfPlace(i / LINE_SIZE))},${y} L${f(xOfPlace((i + 1) / LINE_SIZE))},${y}`;
  }
  return `${d} L${f(xOfPlace(to / LINE_SIZE))},${base} Z`;
}

const lineCache = new Map<GroupId, number[]>();
function lineOf(group: GroupId): number[] {
  let line = lineCache.get(group);
  if (!line) {
    line = Array.from({ length: LINE_SIZE }, (_, i) => personHeight(groups[group], i));
    lineCache.set(group, line);
  }
  return line;
}

export interface HeightsFigureProps {
  group: GroupId;
  /** Picked places in [0, 1), oldest first. */
  places: readonly number[];
  /** Picks at this index and later are drawn as new (animated). */
  newFrom: number;
  /** The marker's place in [0, 1). */
  place: number;
  quarters: boolean;
}

export default function HeightsFigure({ group, places, newFrom, place, quarters }: HeightsFigureProps) {
  const line = lineOf(group);
  const g = groups[group];
  const skyline = useMemo(() => skylinePath(line, 0, LINE_SIZE), [line]);
  const quarterPeople = useMemo(() => [0, 1, 2, 3].map((k) => skylinePath(line, k * 250, (k + 1) * 250)), [line]);
  const outline = useMemo(() => {
    const pts: string[] = [];
    for (let cm = HEIGHT_RANGE[0]; cm <= HEIGHT_RANGE[1]; cm += 0.5) pts.push(`${f(PILE_X0 + barLength(g.density(cm)))},${f(yOfHeight(cm))}`);
    return pts.join(" ");
  }, [g]);

  const picked = places.map((u) => line[personAt(u)]);
  const densities = pileDensities(picked);
  const person = personAt(place);
  const height = line[person];
  const xp = xOfPlace((person + 0.5) / LINE_SIZE);
  const yh = yOfHeight(height);
  const cuts = quarterCuts(g);
  const edges = [line[0], ...cuts, line[LINE_SIZE - 1]];
  const ticks = Array.from({ length: 9 }, (_, i) => HEIGHT_RANGE[0] + i * 10);
  const first = Math.max(0, places.length - RECENT);
  const label = `A line of 1,000 adults (${GROUP_LABELS[group].toLowerCase()}) sorted by height. ${places.length} picked. ` +
    `Marker at place ${(place * 100).toFixed(1)}%, person ${person + 1}, ${height.toFixed(1)} cm.`;

  return (
    <svg viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} role="img" aria-label={label}>
      {quarters && edges.slice(0, 4).map((lo, k) => (
        <rect key={`b${k}`} data-part="quarter-band" x={60} y={yOfHeight(edges[k + 1])} width={PILE_X0 + PILE_LEN - 60}
          height={yOfHeight(lo) - yOfHeight(edges[k + 1])} fill={QUARTER_FILLS[k]} opacity={0.22} />
      ))}
      <text x={60} y={22} fontSize="15">1,000 adults, shortest to tallest</text>
      <text x={PILE_X0} y={22} fontSize="15">Heights picked so far</text>
      {ticks.map((cm) => (
        <g key={cm}>
          <line x1={56} x2={PILE_X0 + PILE_LEN} y1={yOfHeight(cm)} y2={yOfHeight(cm)} stroke={GRID} strokeDasharray="2 5" />
          <text x={50} y={yOfHeight(cm) + 4} fontSize="12" textAnchor="end">{cm}</text>
        </g>
      ))}
      <text x={50} y={30} fontSize="12" textAnchor="end">cm</text>
      <path data-part="skyline" d={skyline} fill="#6d5c4f" opacity={0.55} />
      {quarters && quarterPeople.map((d, k) => (
        <path key={`qp${k}`} data-part="quarter-people" d={d} fill={QUARTER_FILLS[k]} opacity={0.85} />
      ))}
      <line x1={60} x2={460} y1={400} y2={400} stroke={AXIS} />
      {[0, 0.25, 0.5, 0.75, 1].map((p) => (
        <text key={p} x={xOfPlace(p)} y={424} fontSize="12" textAnchor="middle">{p * 100}%</text>
      ))}
      <text x={260} y={438} fontSize="12" textAnchor="middle">Place in the line (shortest → tallest)</text>
      {quarters && [0, 1, 2, 3].map((k) => (
        <rect key={`q${k}`} data-part="quarter-line" x={60 + 100 * k} y={401} width={100} height={5} fill={QUARTER_FILLS[k]} />
      ))}
      <line x1={PILE_X0} x2={PILE_X0} y1={40} y2={400} stroke={AXIS} />
      <text x={PILE_X0} y={424} fontSize="12">more often →</text>
      {densities.map((d, k) => d > 0 && (
        <g key={`p${k}`}>
          <rect data-part="bar" x={PILE_X0} y={yOfHeight(HEIGHT_RANGE[0] + (k + 1) * BIN_WIDTH)} width={barLength(d)}
            height={BIN_WIDTH * 4.5} fill={`${PILE}55`} stroke={`${PILE}88`} />
          {d > DENSITY_MAX && (
            <path data-part="overflow" d={`M${PILE_X0 + PILE_LEN},${yOfHeight(HEIGHT_RANGE[0] + (k + 1) * BIN_WIDTH)} L${PILE_X0 + PILE_LEN + 8},${yOfHeight(HEIGHT_RANGE[0] + (k + 0.5) * BIN_WIDTH)} L${PILE_X0 + PILE_LEN},${yOfHeight(HEIGHT_RANGE[0] + k * BIN_WIDTH)} Z`} fill={PILE} />
          )}
        </g>
      ))}
      <polyline data-part="outline" points={outline} fill="none" stroke={INK} strokeWidth={2} />
      {places.slice(first).map((u, j) => {
        const i = personAt(u);
        const y = yOfHeight(line[i]);
        const cls = first + j >= newFrom ? "hs-new" : undefined;
        return (
          <g key={`k${first + j}`}>
            <circle data-part="pick" className={cls} cx={xOfPlace((i + 0.5) / LINE_SIZE)} cy={y} r={3} fill={PILE} />
            <circle data-part="pick-dot" className={cls} cx={PILE_X0} cy={y} r={2.5} fill={PILE} />
          </g>
        );
      })}
      <g data-part="marker">
        <polyline data-part="thread" points={`${f(xp)},400 ${f(xp)},${yh} ${PILE_X0},${yh}`} fill="none" stroke={THREAD} strokeWidth={2} />
        <path d={`M${f(xp)},402 L${f(xp - 6)},412 L${f(xp + 6)},412 Z`} fill={THREAD} />
        <circle cx={xp} cy={yh} r={4} fill={THREAD} />
        <circle cx={PILE_X0} cy={yh} r={4} fill={THREAD} />
      </g>
    </svg>
  );
}
