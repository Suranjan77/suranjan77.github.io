import Link from "next/link";
import { getLesson, lessonPath, trackPath, type LessonSlug } from "@/content/curriculum";
import { plateNumber, roman } from "@/content/curriculum/plates";
import { pathTo } from "@/content/curriculum/graph";
import { isPlateLesson } from "@/viz/plate-lessons";

/** An itinerary through the book: every plate a destination rests on, in an order that never asks for one not yet met. */
export default function Itinerary({ target, title, blurb }: { target: LessonSlug; title: string; blurb: string }) {
  const route = pathTo(target).map(getLesson);
  return (
    <section aria-label={title}>
      <h3 className="bk-h3" style={{ textAlign: "center" }}>
        {title}
      </h3>
      <p className="bk-sub" style={{ textAlign: "center", fontSize: "1.15rem", margin: "0.35rem 0 1.25rem" }}>
        {blurb} <span className="bk-quiet">{route.length} plates.</span>
      </p>
      <ol className="bk-toc">
        {route.map((lesson, i) => (
          <li key={lesson.slug} className={`bk-entry${isPlateLesson(lesson.slug) ? "" : " is-proof"}`}>
            <span className="n">{i + 1}.</span>
            <Link className="t" href={lesson.status === "live" ? lessonPath(lesson) : trackPath(lesson.track)}>
              {lesson.title}
            </Link>
            <span className="dots" aria-hidden="true" />
            <span className="p">Pl. {roman(plateNumber(lesson.slug))}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
