import { calculusLessons } from "./lessons/calculus";
import { computingLessons } from "./lessons/computing";
import { classicalMlLessons } from "./lessons/classical-ml";
import { deepLearningLessons } from "./lessons/deep-learning";
import { diffusionLessons } from "./lessons/diffusion";
import { linearAlgebraLessons } from "./lessons/linear-algebra";
import { llmLessons } from "./lessons/llms";
import { optimisationLessons } from "./lessons/optimisation";
import { probabilityLessons } from "./lessons/probability";
import type { LessonSlug, TrackId } from "./slugs";
import { tracks } from "./tracks";
import type { Lesson } from "./types";

export * from "./slugs";
export * from "./types";
export { tracks, getTrack } from "./tracks";

export const lessons: readonly Lesson[] = [
  ...computingLessons,
  ...probabilityLessons,
  ...linearAlgebraLessons,
  ...calculusLessons,
  ...classicalMlLessons,
  ...deepLearningLessons,
  ...diffusionLessons,
  ...llmLessons,
  ...optimisationLessons,
];

const bySlug = new Map<LessonSlug, Lesson>(lessons.map((lesson) => [lesson.slug, lesson]));

export function getLesson(slug: LessonSlug): Lesson {
  const lesson = bySlug.get(slug);
  if (!lesson) throw new Error(`Unknown lesson: ${slug}`);
  return lesson;
}

export function findLesson(slug: string): Lesson | undefined {
  return bySlug.get(slug as LessonSlug);
}

export function lessonsInTrack(track: TrackId): Lesson[] {
  return lessons.filter((lesson) => lesson.track === track).sort((a, b) => a.order - b.order);
}

export function liveLessons(): Lesson[] {
  return lessons.filter((lesson) => lesson.status === "live");
}

export function featuredLessons(): Lesson[] {
  return lessons.filter((lesson) => lesson.featured);
}

export function lessonPath(lesson: Pick<Lesson, "track" | "slug">): string {
  return `/atlas/${lesson.track}/${lesson.slug}`;
}

export function trackPath(track: TrackId): string {
  return `/atlas/${track}`;
}

export function trackStats(track: TrackId) {
  const inTrack = lessonsInTrack(track);
  const live = inTrack.filter((lesson) => lesson.status === "live").length;
  return { total: inTrack.length, live, planned: inTrack.length - live };
}

export const orderedTracks = [...tracks].sort((a, b) => a.order - b.order);
