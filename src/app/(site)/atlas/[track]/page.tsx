import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import TrackGlyph from "@/components/cosmos/TrackGlyph";
import { getLesson, getTrack, isTrackId, lessonPath, lessonsInTrack, trackIds, trackPath, trackStats } from "@/content/curriculum";
import { trackNeighbours } from "@/content/curriculum/graph";
import LessonCard from "@/features/atlas/LessonCard";

export const dynamicParams = false;

export function generateStaticParams() {
  return trackIds.map((track) => ({ track }));
}

export async function generateMetadata({ params }: { params: Promise<{ track: string }> }): Promise<Metadata> {
  const { track } = await params;
  if (!isTrackId(track)) return {};
  const info = getTrack(track);
  return {
    title: info.title,
    description: `${info.tagline}. ${info.intro}`,
    alternates: { canonical: trackPath(track) },
  };
}

export default async function TrackPage({ params }: { params: Promise<{ track: string }> }) {
  const { track: id } = await params;
  if (!isTrackId(id)) notFound();
  const track = getTrack(id);
  const inTrack = lessonsInTrack(id);
  const stats = trackStats(id);
  const { needs, unlocks } = trackNeighbours(id);
  const outside = [...new Set(inTrack.flatMap((l) => l.prerequisites).filter((slug) => getLesson(slug).track !== id))].map(getLesson);

  return (
    <div data-track={id}>
      <header className="relative overflow-hidden border-b border-line">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_85%_0%,var(--accent-dim),transparent_55%)]" />
        <div className="mx-auto max-w-page px-4 pb-14 pt-14 sm:px-6">
          <nav aria-label="Breadcrumb" className="label-mono text-ink-faint">
            <Link href="/atlas" className="hover:text-ink">
              Atlas
            </Link>
            <span className="mx-2" aria-hidden="true">
              /
            </span>
            <span className="text-accent">{track.title}</span>
          </nav>
          <div className="mt-8 flex flex-wrap items-start gap-6">
            <TrackGlyph kind={track.glyph} size={72} />
            <div className="max-w-3xl flex-1">
              <h1 className="font-display text-display tracking-tight">{track.title}</h1>
              <p className="mt-2 text-lg text-accent">{track.tagline}</p>
              <p className="mt-5 text-lg text-ink-muted text-pretty">{track.intro}</p>
              <p className="mt-6 font-mono text-xs text-ink-faint">
                {stats.total} lessons · {stats.live} live · {stats.planned} charted
              </p>
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-page gap-14 px-4 pt-14 sm:px-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <section aria-labelledby="lessons-title">
          <h2 id="lessons-title" className="label-mono text-ink-faint">
            Lessons, in order
          </h2>
          <ol className="mt-6 grid gap-4 sm:grid-cols-2">
            {inTrack.map((lesson) => (
              <li key={lesson.slug}>
                <LessonCard lesson={lesson} />
              </li>
            ))}
          </ol>
        </section>

        <aside className="grid content-start gap-10">
          {outside.length ? (
            <section aria-labelledby="needs-title">
              <h2 id="needs-title" className="label-mono text-ink-faint">
                Builds on
              </h2>
              <ul className="mt-4 grid gap-2 text-sm">
                {outside.map((lesson) => (
                  <li key={lesson.slug} data-track={lesson.track}>
                    <Link
                      href={lesson.status === "live" ? lessonPath(lesson) : trackPath(lesson.track)}
                      className="flex items-center gap-2 text-ink-muted hover:text-ink"
                    >
                      <span className={`size-2 rounded-pill ${lesson.status === "live" ? "bg-accent" : "border border-accent"}`} aria-hidden="true" />
                      {lesson.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {needs.length || unlocks.length ? (
            <section aria-labelledby="links-title">
              <h2 id="links-title" className="label-mono text-ink-faint">
                Neighbouring tracks
              </h2>
              <dl className="mt-4 grid gap-4 text-sm">
                {needs.length ? (
                  <div>
                    <dt className="text-ink-faint">Draws on</dt>
                    <dd className="mt-1 flex flex-wrap gap-2">
                      {needs.map((t) => (
                        <Link key={t} href={trackPath(t)} data-track={t} className="rounded-pill hairline px-3 py-1 text-accent hover:glow">
                          {getTrack(t).title}
                        </Link>
                      ))}
                    </dd>
                  </div>
                ) : null}
                {unlocks.length ? (
                  <div>
                    <dt className="text-ink-faint">Leads to</dt>
                    <dd className="mt-1 flex flex-wrap gap-2">
                      {unlocks.map((t) => (
                        <Link key={t} href={trackPath(t)} data-track={t} className="rounded-pill hairline px-3 py-1 text-accent hover:glow">
                          {getTrack(t).title}
                        </Link>
                      ))}
                    </dd>
                  </div>
                ) : null}
              </dl>
            </section>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
