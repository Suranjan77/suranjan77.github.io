import Link from "next/link";
import { getTrack, lessonPath, trackPath, type Lesson } from "@/content/curriculum";

/**
 * One plate: its number, title in capitals, the question it answers in
 * italic.
 */
export default function PlateCard({ lesson, showPart = false }: { lesson: Lesson; showPart?: boolean }) {
  const live = lesson.status === "live";
  return (
    <Link
      href={live ? lessonPath(lesson) : trackPath(lesson.track)}
      data-track={lesson.track}
      className="bk-card is-plate"
    >
      <span className="bk-card-top">
        <span className="bk-label">{lesson.minutes} min</span>
        <span className="bk-label bk-quiet">{showPart ? getTrack(lesson.track).title : ""}</span>
      </span>
      <span className="bk-h3">{lesson.title}</span>
      <span className="q">{lesson.question}</span>
      <span className="bk-card-foot">
        {live ? (
          <>
            <span className="bk-swatch" aria-hidden="true" />
          </>
        ) : (
          <span className="bk-quiet italic" style={{ fontSize: "1rem" }}>
            Coming soon
          </span>
        )}
      </span>
    </Link>
  );
}
