/**
 * The book's numbering: plates run straight through in Part order
 * (internal ids, never shown to readers); Parts are the tracks in order.
 */
import { lessons, lessonsInTrack, orderedTracks } from "./index";
import type { LessonSlug, TrackId } from "./slugs";

const NUMERALS: readonly [number, string][] = [
  [1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"],
  [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"],
];

export function roman(n: number): string {
  let out = "";
  for (const [value, letters] of NUMERALS) {
    while (n >= value) {
      out += letters;
      n -= value;
    }
  }
  return out;
}

const plateBySlug = new Map<LessonSlug, number>(
  orderedTracks.flatMap((track) => lessonsInTrack(track.id)).map((lesson, i) => [lesson.slug, i + 1]),
);

/** The plate's number, 1-based, straight through the book. */
export function plateNumber(slug: LessonSlug): number {
  const n = plateBySlug.get(slug);
  if (n === undefined) throw new Error(`Unknown plate: ${slug}`);
  return n;
}

/** The Part's number (the track's order). */
export function partNumber(track: TrackId): number {
  return orderedTracks.findIndex((t) => t.id === track) + 1;
}

/** "6 lessons" for a topic. */
export function plateRange(track: TrackId): string {
  const inTrack = lessonsInTrack(track);
  if (!inTrack.length) return "";
  return `${inTrack.length} ${inTrack.length === 1 ? "lesson" : "lessons"}`;
}

export const plateCount = lessons.length;
