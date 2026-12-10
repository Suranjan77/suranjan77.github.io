import { getLesson, lessonPath, orderedTracks, trackPath } from "@/content/curriculum";
import { edges, starChart, trackAngle } from "@/content/curriculum/graph";
import { partNumber, plateNumber, roman } from "@/content/curriculum/plates";
import { isPlateLesson } from "@/viz/plate-lessons";
import StarChartHighlighter from "./StarChartHighlighter";

const SIZE = 1000;
const R = SIZE * 0.42;
const C = SIZE / 2;
/** Room either side for the track names. */
const PAD_X = 270;

/**
 * Every plate on one engraved chart, rendered on the server. Each Part owns a
 * sector; distance from the centre is how much a plate rests on. Engraved
 * plates are inked dots under their Part's wash; plates still in the earlier
 * edition are open rings. Hovering or focusing a plate cuts its chain of
 * prerequisites heavier (client island). Class names keep "star" for the tests.
 */
export default function StarChart() {
  const stars = starChart();
  const position = new Map(stars.map((s) => [s.slug, { x: C + s.x * R, y: C + s.y * R }]));

  return (
    <div className="star-chart bk-chart relative">
      <svg viewBox={`${-PAD_X} -10 ${SIZE + 2 * PAD_X} ${SIZE + 20}`} className="mx-auto block h-auto w-full max-w-[66rem]" role="group" aria-label="Chart of every plate and what it rests on">
        {[0.25, 0.5, 0.75, 1].map((k) => (
          <circle key={k} cx={C} cy={C} r={R * (0.2 + 0.74 * k)} fill="none" stroke="var(--color-ink)" strokeOpacity={k === 1 ? 0.9 : 0.35} strokeWidth={k === 1 ? 1.6 : 0.6} strokeDasharray={k === 1 ? undefined : "1 5"} strokeLinecap="round" />
        ))}
        <circle cx={C} cy={C} r={R * 0.94 + 5} fill="none" stroke="var(--color-ink)" strokeWidth="0.6" />
        {orderedTracks.map((track) => {
          const a = trackAngle(track.id) + Math.PI / orderedTracks.length;
          return <line key={track.id} x1={C + Math.cos(a) * R * 0.12} y1={C + Math.sin(a) * R * 0.12} x2={C + Math.cos(a) * R * 1.05} y2={C + Math.sin(a) * R * 1.05} stroke="var(--color-ink)" strokeOpacity="0.4" strokeWidth="0.6" />;
        })}
        <g className="chart-edges">
          {edges().map(({ from, to }) => {
            const a = position.get(from)!;
            const b = position.get(to)!;
            return (
              <line
                key={`${from}-${to}`}
                data-from={from}
                data-to={to}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke="var(--color-ink)"
                strokeOpacity="0.32"
                strokeWidth="0.8"
                strokeLinecap="round"
              />
            );
          })}
        </g>
        {orderedTracks.map((track) => {
          const a = trackAngle(track.id);
          const x = C + Math.cos(a) * R * 1.13;
          const y = C + Math.sin(a) * R * 1.13;
          const anchor = Math.abs(Math.cos(a)) < 0.3 ? "middle" : Math.cos(a) > 0 ? "start" : "end";
          return (
            <a key={track.id} href={trackPath(track.id)} data-track={track.id} className="chart-track-label">
              <text x={x} y={y - 9} textAnchor={anchor} dominantBaseline="middle" fill="var(--color-ink)" fontSize="12" opacity="0.7">
                Part {roman(partNumber(track.id))}.
              </text>
              <text x={x} y={y + 10} textAnchor={anchor} dominantBaseline="middle" fill="var(--color-ink)" fontSize="15">
                {track.title}
              </text>
            </a>
          );
        })}
        {stars.map((star) => {
          const lesson = getLesson(star.slug);
          const live = lesson.status === "live";
          const engraved = isPlateLesson(lesson.slug);
          const { x, y } = position.get(star.slug)!;
          return (
            <a
              key={star.slug}
              href={live ? lessonPath(lesson) : trackPath(lesson.track)}
              data-star={star.slug}
              data-track={lesson.track}
              className="chart-star"
              aria-label={`Plate ${roman(plateNumber(lesson.slug))}: ${lesson.title}${engraved ? "" : live ? " (earlier edition)" : " (in preparation)"}`}
            >
              <circle cx={x} cy={y} r="18" fill="transparent" />
              <g className="mark">
                {engraved ? (
                  <>
                    <circle className="wash" cx={x + 1.2} cy={y + 1} r="12" fill="var(--pigment)" opacity="0.42" style={{ mixBlendMode: "multiply" }} />
                    <circle cx={x} cy={y} r="5.2" fill="var(--color-ink)" />
                  </>
                ) : (
                  <>
                    <circle className="wash" cx={x + 1.2} cy={y + 1} r="10" fill="var(--pigment)" opacity="0" style={{ mixBlendMode: "multiply" }} />
                    <circle cx={x} cy={y} r="5" fill="var(--color-ground)" stroke="var(--color-ink)" strokeWidth="1.2" strokeDasharray={live ? undefined : "2 2"} />
                    {live ? <circle cx={x} cy={y} r="1.4" fill="var(--color-ink)" /> : null}
                  </>
                )}
              </g>
              <circle cx={x} cy={y} r="13" fill="none" stroke="var(--color-ink)" strokeWidth="1.4" className="chart-focus-ring" />
              <circle cx={x} cy={y} r="16" fill="none" stroke="var(--color-ink)" strokeWidth="0.6" className="chart-focus-ring" />
              <title>{`Pl. ${roman(plateNumber(lesson.slug))}. ${lesson.title}`}</title>
            </a>
          );
        })}
      </svg>
      <StarChartHighlighter prerequisites={Object.fromEntries(stars.map((s) => [s.slug, [...getLesson(s.slug).prerequisites]]))} titles={Object.fromEntries(stars.map((s) => [s.slug, getLesson(s.slug).title]))} />
    </div>
  );
}
