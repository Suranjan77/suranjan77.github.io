import Link from "next/link";
import { getLesson, getTrack, lessonPath, trackPath, type LessonSlug } from "@/content/curriculum";
import { pathTo } from "@/content/curriculum/graph";

/** A derived route: every lesson needed to reach a target, as a line of stars. */
export default function RouteStrip({ target, title, blurb }: { target: LessonSlug; title: string; blurb: string }) {
  const route = pathTo(target).map(getLesson);
  return (
    <section className="rounded-card hairline bg-surface/50 p-5 sm:p-6" aria-label={title}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-display text-2xl">{title}</h3>
        <span className="label-mono text-ink-faint">{route.length} stops</span>
      </div>
      <p className="mt-1 text-sm text-ink-muted">{blurb}</p>
      <ol className="mt-5 flex flex-wrap items-center gap-y-3">
        {route.map((lesson, i) => {
          const live = lesson.status === "live";
          return (
            <li key={lesson.slug} data-track={lesson.track} className="flex items-center">
              <Link
                href={live ? lessonPath(lesson) : trackPath(lesson.track)}
                className="group flex items-center gap-2 rounded-pill py-1 pl-1 pr-2.5 text-xs text-ink-muted hover:bg-raised hover:text-ink"
                title={`${getTrack(lesson.track).title}: ${lesson.title}${live ? "" : " (charted)"}`}
              >
                <span
                  className={`size-2.5 rounded-pill ${live ? "bg-accent shadow-[0_0_10px_var(--accent-glow)]" : "border border-accent"}`}
                  aria-hidden="true"
                />
                <span className={i === route.length - 1 ? "text-ink" : ""}>{lesson.title}</span>
              </Link>
              {i < route.length - 1 ? <span className="mx-0.5 h-px w-3 bg-line-strong" aria-hidden="true" /> : null}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
