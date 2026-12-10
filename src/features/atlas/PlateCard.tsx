import Link from "next/link";
import { getTrack, lessonPath, trackPath, type Lesson } from "@/content/curriculum";
import { plateNumber, roman } from "@/content/curriculum/plates";
import { isPlateLesson } from "@/viz/plate-lessons";

/**
 * One plate: its number, title in capitals, the question it answers in
 * italic. Lessons not yet engraved are marked as proofs of the earlier edition.
 */
export default function PlateCard({ lesson, showPart = false }: { lesson: Lesson; showPart?: boolean }) {
  const live = lesson.status === "live";
  const engraved = isPlateLesson(lesson.slug);
  return (
    <Link
      href={live ? lessonPath(lesson) : trackPath(lesson.track)}
      data-track={lesson.track}
      className={`bk-card is-plate${engraved ? "" : " is-proof"}`}
    >
      <span className="bk-card-top">
        <span className="bk-label">Pl. {roman(plateNumber(lesson.slug))}.</span>
        <span className="bk-label bk-quiet">{showPart ? getTrack(lesson.track).title : `${lesson.minutes} min`}</span>
      </span>
      <span className="bk-h3">{lesson.title}</span>
      <span className="q">{lesson.question}</span>
      <span className="bk-card-foot">
        {engraved ? (
          <>
            <span className="bk-swatch" aria-hidden="true" />
            <span className="bk-label bk-quiet">Engraved</span>
          </>
        ) : (
          <span className="bk-quiet italic" style={{ fontSize: "1rem" }}>
            {live ? "Earlier edition; engraving in preparation" : "In preparation"}
          </span>
        )}
      </span>
    </Link>
  );
}
