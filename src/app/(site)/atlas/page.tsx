import type { Metadata } from "next";
import Link from "next/link";
import Fleuron from "@/components/book/Fleuron";
import { lessonPath, lessons, lessonsInTrack, orderedTracks, trackPath } from "@/content/curriculum";
import { partNumber, plateNumber, roman } from "@/content/curriculum/plates";
import StarChart from "@/features/atlas/StarChart";
import { isPlateLesson } from "@/viz/plate-lessons";

export const metadata: Metadata = {
  title: "List of Plates",
  description: "Every plate in the atlas, by Part, and a chart of what each rests on: probability, linear algebra, calculus, classical machine learning, deep learning, diffusion, language models and optimisation.",
  alternates: { canonical: "/atlas" },
};

export default function AtlasPage() {
  const engraved = lessons.filter((l) => isPlateLesson(l.slug)).length;
  return (
    <div className="bk-wrap">
      <header className="bk-title-block">
        <span className="bk-label">{`${lessons.length} plates in ${orderedTracks.length} parts`}</span>
        <h1 className="bk-h1">List of Plates.</h1>
        <p className="bk-sub">with the Part in which each is bound, and what it rests on</p>
      </header>

      <div style={{ margin: "2.25rem 0 2.5rem" }}>
        <Fleuron />
      </div>

      <div className="bk-cols">
        {orderedTracks.map((track) => (
          <section key={track.id} data-track={track.id} aria-labelledby={`part-${track.id}`}>
            <div className="bk-part-h">
              <span className="bk-swatch" aria-hidden="true" />
              <h2 id={`part-${track.id}`} className="bk-h3" style={{ fontSize: "0.95rem", letterSpacing: "0.16em" }}>
                <Link href={trackPath(track.id)} style={{ textDecoration: "none", color: "inherit" }} className="hover:underline">
                  Part {roman(partNumber(track.id))}. {track.title}
                </Link>
              </h2>
            </div>
            <p className="bk-quiet italic" style={{ margin: "0.4rem 0 0.5rem", fontSize: "1.05rem" }}>
              {track.tagline}
            </p>
            <ol className="bk-toc">
              {lessonsInTrack(track.id).map((lesson) => {
                const live = lesson.status === "live";
                return (
                  <li key={lesson.slug} className={`bk-entry${isPlateLesson(lesson.slug) ? "" : " is-proof"}`}>
                    <span className="n">Pl. {roman(plateNumber(lesson.slug))}.</span>
                    <Link className="t" href={live ? lessonPath(lesson) : trackPath(lesson.track)}>
                      {lesson.title}
                    </Link>
                    <span className="dots" aria-hidden="true" />
                    <span className="p">{lesson.minutes} min</span>
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </div>
      <p className="bk-quiet italic" style={{ textAlign: "center", fontSize: "1.02rem" }}>
        {engraved} of {lessons.length} plates are engraved. Those set in italic are shown in the earlier edition while their engraving is in
        preparation.
      </p>

      <section className="bk-section" aria-labelledby="chart-title">
        <header className="bk-section-head">
          <Fleuron />
          <h2 id="chart-title" className="bk-h2">
            Chart of the Plates
          </h2>
          <p className="bk-sub bk-quiet">Foundations near the centre; the further out a plate, the more it rests on.</p>
        </header>
        <StarChart />
        <dl className="flex justify-center gap-10" style={{ marginTop: "1.5rem" }}>
          <div className="flex items-center gap-2.5">
            <dt>
              <svg width="26" height="26" viewBox="-13 -13 26 26" aria-hidden="true">
                <circle cx="1.2" cy="1" r="11" fill="#c8912e" opacity="0.42" style={{ mixBlendMode: "multiply" }} />
                <circle r="5" fill="var(--color-ink)" />
              </svg>
            </dt>
            <dd className="bk-label">Engraved</dd>
          </div>
          <div className="flex items-center gap-2.5">
            <dt>
              <svg width="26" height="26" viewBox="-13 -13 26 26" aria-hidden="true">
                <circle r="5" fill="none" stroke="var(--color-ink)" strokeWidth="1.2" />
                <circle r="1.4" fill="var(--color-ink)" />
              </svg>
            </dt>
            <dd className="bk-label">Earlier edition</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
