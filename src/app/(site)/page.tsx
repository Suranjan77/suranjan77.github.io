import type { Metadata } from "next";
import Link from "next/link";
import NoiseToMeaning from "@/components/cosmos/NoiseToMeaning";
import ScrambleText from "@/components/cosmos/ScrambleText";
import SpotlightCard from "@/components/cosmos/SpotlightCard";
import TrackGlyph from "@/components/cosmos/TrackGlyph";
import { featuredLessons, lessonPath, lessons, liveLessons, orderedTracks, trackPath, trackStats } from "@/content/curriculum";
import { trackNeighbours } from "@/content/curriculum/graph";
import LessonCard from "@/features/atlas/LessonCard";
import RouteStrip from "@/features/atlas/RouteStrip";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: siteConfig.title },
  alternates: { canonical: "/" },
};

export default function HomePage() {
  const live = liveLessons();
  const featured = [...featuredLessons()].sort((a, b) => Number(b.status === "live") - Number(a.status === "live")).slice(0, 6);
  const firstLive = live[0];

  return (
    <>
      <section className="relative isolate overflow-hidden border-b border-line" aria-labelledby="hero-title">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_68%_50%,color-mix(in_oklch,var(--color-surface)_55%,transparent),transparent_62%)]" />
        <div className="absolute inset-0 -z-10">
          <NoiseToMeaning tracks={orderedTracks.map(({ id, title }) => ({ id, title }))} />
        </div>
        <div className="mx-auto flex min-h-[calc(100svh-var(--spacing-header))] max-w-page flex-col justify-end px-4 pb-16 pt-24 sm:px-6 md:justify-center md:pb-24">
          <p className="label-mono text-ink-faint">An atlas of the maths behind AI</p>
          <h1 id="hero-title" className="mt-5 max-w-[11ch] font-display text-hero tracking-tight text-balance">
            <ScrambleText text="From noise to meaning" />
          </h1>
          <p className="mt-6 max-w-[34rem] text-lg text-ink-muted text-pretty">
            Probability, linear algebra and calculus, and the models built from them: classical machine learning, deep networks, diffusion and large
            language models. Every idea is something you can drag, slide and break.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href="/atlas" className="inline-flex min-h-11 items-center gap-2 rounded-pill bg-ink px-6 text-sm font-medium text-void transition hover:brightness-110">
              Enter the atlas
              <span aria-hidden="true">→</span>
            </Link>
            {firstLive ? (
              <Link
                href={lessonPath(firstLive)}
                data-track={firstLive.track}
                className="inline-flex min-h-11 items-center gap-2 rounded-pill hairline px-6 text-sm text-ink-muted transition hover:text-ink hover:glow"
              >
                Start with {firstLive.title.toLowerCase()}
              </Link>
            ) : null}
          </div>
          <p className="mt-10 font-mono text-xs text-ink-faint">
            {lessons.length} lessons charted · {live.length} live · 8 tracks
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-page px-4 pt-24 sm:px-6" aria-labelledby="tracks-title">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="label-mono text-ink-faint">Eight constellations</p>
            <h2 id="tracks-title" className="mt-3 font-display text-display tracking-tight">
              The tracks
            </h2>
          </div>
          <p className="max-w-md text-ink-muted">
            Start anywhere. Each track is a constellation of lessons, and every lesson names the ideas it builds on.
          </p>
        </div>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {orderedTracks.map((track) => {
            const stats = trackStats(track.id);
            const { needs } = trackNeighbours(track.id);
            return (
              <li key={track.id}>
                <SpotlightCard href={trackPath(track.id)} track={track.id} className="h-full">
                  <span className="flex h-full flex-col gap-4 p-5">
                    <span className="flex items-start justify-between">
                      <TrackGlyph kind={track.glyph} size={44} />
                      <span className="label-mono text-ink-faint">{String(track.order).padStart(2, "0")}</span>
                    </span>
                    <span>
                      <span className="block font-display text-[1.7rem] leading-tight">{track.title}</span>
                      <span className="mt-1 block text-sm text-ink-muted">{track.tagline}</span>
                    </span>
                    <span className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-3 font-mono text-xs text-ink-faint">
                      <span>
                        <span className="text-accent">{stats.live}</span> live · {stats.total} charted
                      </span>
                      <span>{needs.length ? `builds on ${needs.length}` : "foundation"}</span>
                    </span>
                  </span>
                </SpotlightCard>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="mx-auto max-w-page px-4 pt-24 sm:px-6" aria-labelledby="featured-title">
        <p className="label-mono text-ink-faint">Bright stars</p>
        <h2 id="featured-title" className="mt-3 font-display text-display tracking-tight">
          Start with these
        </h2>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((lesson) => (
            <li key={lesson.slug}>
              <LessonCard lesson={lesson} showTrack />
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto max-w-page px-4 pt-24 sm:px-6" aria-labelledby="routes-title">
        <p className="label-mono text-ink-faint">Routes</p>
        <h2 id="routes-title" className="mt-3 font-display text-display tracking-tight">
          Roads to the frontier
        </h2>
        <p className="mt-4 max-w-2xl text-ink-muted">
          Each route is every lesson a destination depends on, in an order that never asks for something you have not met. Bright stars are live;
          rings are charted and on their way.
        </p>
        <div className="mt-10 grid gap-4 lg:grid-cols-2">
          <RouteStrip target="sampling-and-decoding" title="The road to language models" blurb="From vectors and probability to a model that writes." />
          <RouteStrip target="guidance" title="The road to diffusion" blurb="From Gaussian noise to prompt-guided generation." />
        </div>
      </section>
    </>
  );
}
