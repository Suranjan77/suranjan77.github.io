import type { Metadata } from "next";
import TrackGlyph from "@/components/cosmos/TrackGlyph";
import { lessons, lessonsInTrack, liveLessons, orderedTracks, trackPath } from "@/content/curriculum";
import LessonCard from "@/features/atlas/LessonCard";
import StarChart from "@/features/atlas/StarChart";
import Link from "next/link";

export const metadata: Metadata = {
  title: "The atlas",
  description: "Every lesson on one star chart: probability, linear algebra, calculus, classical machine learning, deep learning, diffusion, language models and optimisation.",
  alternates: { canonical: "/atlas" },
};

export default function AtlasPage() {
  return (
    <div className="mx-auto max-w-page px-4 pt-14 sm:px-6">
      <header className="max-w-3xl">
        <p className="label-mono text-ink-faint">The atlas</p>
        <h1 className="mt-4 font-display text-display tracking-tight text-balance">Every idea, and what it rests on</h1>
        <p className="mt-5 text-lg text-ink-muted text-pretty">
          {lessons.length} lessons in eight tracks. Foundations sit near the centre; the further out a star, the more it builds on. {liveLessons().length} are
          live today; the rest are charted and on their way.
        </p>
      </header>

      <section className="mt-10" aria-label="Star chart">
        <StarChart />
      </section>

      <div className="mt-20 grid gap-20">
        {orderedTracks.map((track) => (
          <section key={track.id} data-track={track.id} aria-labelledby={`track-${track.id}`}>
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
              <div className="flex items-center gap-4">
                <TrackGlyph kind={track.glyph} size={40} />
                <div>
                  <h2 id={`track-${track.id}`} className="font-display text-title">
                    {track.title}
                  </h2>
                  <p className="text-sm text-ink-muted">{track.tagline}</p>
                </div>
              </div>
              <Link href={trackPath(track.id)} className="label-mono text-accent hover:underline">
                Track overview →
              </Link>
            </div>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {lessonsInTrack(track.id).map((lesson) => (
                <li key={lesson.slug}>
                  <LessonCard lesson={lesson} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
