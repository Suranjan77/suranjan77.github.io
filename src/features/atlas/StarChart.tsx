import { getLesson, lessonPath, orderedTracks, trackPath } from "@/content/curriculum";
import { edges, starChart, trackAngle } from "@/content/curriculum/graph";
import StarChartHighlighter from "./StarChartHighlighter";

const SIZE = 1000;
const R = SIZE * 0.42;
const C = SIZE / 2;
/** Room either side for the track names. */
const PAD_X = 210;

/**
 * The whole curriculum as a star chart, rendered on the server. Each track owns
 * a sector; distance from the centre is prerequisite depth. Live lessons are
 * bright stars, planned ones are rings. Hovering or focusing a star lights its
 * prerequisite chain (client island).
 */
export default function StarChart() {
  const stars = starChart();
  const position = new Map(stars.map((s) => [s.slug, { x: C + s.x * R, y: C + s.y * R }]));

  return (
    <div className="star-chart relative">
      <svg viewBox={`${-PAD_X} -10 ${SIZE + 2 * PAD_X} ${SIZE + 20}`} className="mx-auto block h-auto w-full max-w-[64rem]" role="group" aria-label="Star chart of every lesson">
        <defs>
          <radialGradient id="chart-glow">
            <stop offset="0" stopColor="var(--color-raised)" stopOpacity="0.9" />
            <stop offset="1" stopColor="var(--color-ground)" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx={C} cy={C} r={R * 1.12} fill="url(#chart-glow)" />
        {[0.25, 0.5, 0.75, 1].map((k) => (
          <circle key={k} cx={C} cy={C} r={R * (0.2 + 0.74 * k)} fill="none" stroke="var(--color-line)" strokeDasharray={k === 1 ? undefined : "2 6"} />
        ))}
        {orderedTracks.map((track) => {
          const a = trackAngle(track.id) + Math.PI / orderedTracks.length;
          return <line key={track.id} x1={C} y1={C} x2={C + Math.cos(a) * R * 1.05} y2={C + Math.sin(a) * R * 1.05} stroke="var(--color-line)" />;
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
                stroke="var(--color-ink-faint)"
                strokeOpacity="0.22"
                strokeWidth="1"
              />
            );
          })}
        </g>
        {orderedTracks.map((track) => {
          const a = trackAngle(track.id);
          const x = C + Math.cos(a) * R * 1.13;
          const y = C + Math.sin(a) * R * 1.13;
          return (
            <a key={track.id} href={trackPath(track.id)} data-track={track.id} className="chart-track-label">
              <text
                x={x}
                y={y}
                textAnchor={Math.abs(Math.cos(a)) < 0.3 ? "middle" : Math.cos(a) > 0 ? "start" : "end"}
                dominantBaseline="middle"
                fill="var(--accent)"
                className="font-mono text-[15px] uppercase tracking-[0.14em]"
              >
                {track.title}
              </text>
            </a>
          );
        })}
        {stars.map((star) => {
          const lesson = getLesson(star.slug);
          const live = lesson.status === "live";
          const { x, y } = position.get(star.slug)!;
          return (
            <a
              key={star.slug}
              href={live ? lessonPath(lesson) : trackPath(lesson.track)}
              data-star={star.slug}
              data-track={lesson.track}
              className="chart-star outline-none"
              aria-label={`${lesson.title}${live ? "" : " (charted, not yet live)"}`}
            >
              <circle cx={x} cy={y} r="18" fill="transparent" />
              {live ? (
                <>
                  <circle cx={x} cy={y} r="11" fill="var(--accent)" opacity="0.18" />
                  <circle cx={x} cy={y} r="5.5" fill="var(--accent)" />
                </>
              ) : (
                <circle cx={x} cy={y} r="4.5" fill="var(--color-ground)" stroke="var(--accent)" strokeWidth="1.5" opacity="0.75" />
              )}
              <circle cx={x} cy={y} r="14" fill="none" stroke="var(--accent)" strokeWidth="1.5" className="chart-focus-ring" />
              <title>{lesson.title}</title>
            </a>
          );
        })}
      </svg>
      <StarChartHighlighter prerequisites={Object.fromEntries(stars.map((s) => [s.slug, [...getLesson(s.slug).prerequisites]]))} titles={Object.fromEntries(stars.map((s) => [s.slug, getLesson(s.slug).title]))} />
    </div>
  );
}
