import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Emblem from "@/components/book/Emblem";
import Fleuron from "@/components/book/Fleuron";
import { getLesson, getTrack, isTrackId, lessonPath, lessonsInTrack, trackIds, trackPath } from "@/content/curriculum";
import { trackNeighbours } from "@/content/curriculum/graph";
import { partNumber, plateNumber, plateRange, roman } from "@/content/curriculum/plates";
import PlateCard from "@/features/atlas/PlateCard";
import { isPlateLesson } from "@/viz/plate-lessons";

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
  const engraved = inTrack.filter((l) => isPlateLesson(l.slug)).length;
  const { needs, unlocks } = trackNeighbours(id);
  const outside = [...new Set(inTrack.flatMap((l) => l.prerequisites).filter((slug) => getLesson(slug).track !== id))].map(getLesson);
  const n = roman(partNumber(id));

  return (
    <div data-track={id} className="bk-wrap">
      <nav aria-label="Breadcrumb" className="bk-label" style={{ paddingTop: "1.5rem" }}>
        <Link href="/atlas" className="bk-link">
          List of Plates
        </Link>
        <span className="bk-quiet" aria-hidden="true">
          {"  ·  "}
        </span>
        <span aria-current="page">Part {n}.</span>
      </nav>

      <header className="bk-part-title" style={{ paddingTop: "1.5rem" }}>
        <div className="bk-numeral">
          <span className="wash" aria-hidden="true" />
          <span className="rn" aria-hidden="true">
            {n}
          </span>
          <Emblem kind={track.glyph} track={id} label={`Emblem of ${track.title}`} className="bk-emblem" />
        </div>
        <div>
          <span className="bk-label">
            Part {n}. · {plateRange(id)}
          </span>
          <h1 className="bk-h1" style={{ marginTop: "0.9rem", fontSize: "clamp(2.2rem, 4vw, 3.4rem)" }}>
            {track.title}
          </h1>
          <p className="bk-sub">{track.tagline}</p>
          <p style={{ marginTop: "1.4rem", maxWidth: "36em", fontSize: "1.22rem", textWrap: "pretty" }}>{track.intro}</p>
          <p className="flex items-center gap-3" style={{ marginTop: "1.4rem" }}>
            <span className="bk-swatch" aria-hidden="true" />
            <span className="bk-label bk-quiet">
              {inTrack.length} plates · {engraved} engraved
            </span>
          </p>
        </div>
      </header>

      <section className="bk-section" aria-labelledby="plates-title" style={{ paddingTop: "4rem" }}>
        <header className="bk-section-head">
          <Fleuron />
          <h2 id="plates-title" className="bk-h2">
            The plates of Part {n}.
          </h2>
          <p className="bk-sub bk-quiet">In the order they are best read.</p>
        </header>
        <ol className="bk-grid is-3">
          {inTrack.map((lesson) => (
            <li key={lesson.slug}>
              <PlateCard lesson={lesson} />
            </li>
          ))}
        </ol>
      </section>

      {outside.length || needs.length || unlocks.length ? (
        <section className="bk-section" aria-labelledby="xref-title" style={{ paddingTop: "4.5rem" }}>
          <header className="bk-section-head">
            <Fleuron />
            <h2 id="xref-title" className="bk-h2">
              References to other Parts
            </h2>
          </header>
          <div className="bk-xref">
            <div>
              <h3 className="bk-h3">Plates this Part rests on</h3>
              {outside.length ? (
                <ul>
                  {outside.map((lesson) => (
                    <li key={lesson.slug} className="flex items-baseline gap-3">
                      <span className="bk-label" style={{ minWidth: "4.6rem" }}>
                        Pl. {roman(plateNumber(lesson.slug))}.
                      </span>
                      <Link className="bk-link" href={lesson.status === "live" ? lessonPath(lesson) : trackPath(lesson.track)}>
                        {lesson.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="bk-quiet italic" style={{ marginTop: "0.75rem" }}>
                  None outside itself.
                </p>
              )}
            </div>
            <div>
              <h3 className="bk-h3">Draws on</h3>
              {needs.length ? (
                <ul>
                  {needs.map((t) => (
                    <li key={t} data-track={t} className="flex items-baseline gap-3">
                      <span className="bk-label" style={{ minWidth: "4.6rem" }}>
                        Part {roman(partNumber(t))}.
                      </span>
                      <Link className="bk-link" href={trackPath(t)}>
                        {getTrack(t).title}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="bk-quiet italic" style={{ marginTop: "0.75rem" }}>
                  No other Part.
                </p>
              )}
            </div>
            <div>
              <h3 className="bk-h3">Leads to</h3>
              {unlocks.length ? (
                <ul>
                  {unlocks.map((t) => (
                    <li key={t} data-track={t} className="flex items-baseline gap-3">
                      <span className="bk-label" style={{ minWidth: "4.6rem" }}>
                        Part {roman(partNumber(t))}.
                      </span>
                      <Link className="bk-link" href={trackPath(t)}>
                        {getTrack(t).title}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="bk-quiet italic" style={{ marginTop: "0.75rem" }}>
                  No later Part.
                </p>
              )}
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
