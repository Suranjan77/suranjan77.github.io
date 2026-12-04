import SpotlightCard from "@/components/cosmos/SpotlightCard";
import { getTrack, lessonPath, trackPath, type Lesson } from "@/content/curriculum";

export default function LessonCard({ lesson, showTrack = false }: { lesson: Lesson; showTrack?: boolean }) {
  const live = lesson.status === "live";
  const track = getTrack(lesson.track);
  return (
    <SpotlightCard
      href={live ? lessonPath(lesson) : trackPath(lesson.track)}
      track={lesson.track}
      dim={!live}
      className="h-full"
      ariaLabel={`${lesson.title}${live ? "" : " (charted, not yet live)"}`}
    >
      <span className="flex h-full flex-col gap-3 p-5">
        <span className="flex items-center justify-between gap-3">
          <span className="label-mono text-accent">
            {showTrack ? track.title : `${String(lesson.order).padStart(2, "0")}`}
          </span>
          <span className={`label-mono ${live ? "text-ink-muted" : "text-ink-faint"}`}>
            {live ? `${lesson.minutes} min` : "Charted"}
          </span>
        </span>
        <span className="font-display text-2xl leading-tight text-balance">{lesson.title}</span>
        <span className="text-sm text-ink-muted text-pretty">{lesson.question}</span>
        <span className="mt-auto flex items-center gap-2 pt-2 text-xs text-ink-faint">
          <span className={`size-1.5 rounded-pill ${live ? "bg-accent" : "border border-accent"}`} aria-hidden="true" />
          {live ? lesson.interaction : "On the chart; being built"}
        </span>
      </span>
    </SpotlightCard>
  );
}
