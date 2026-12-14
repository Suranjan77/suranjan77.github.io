import { lessonPath, lessons, orderedTracks, trackPath } from "@/content/curriculum";
import type { PaletteEntry } from "./CommandPalette";

let cached: PaletteEntry[] | null = null;

export function getPaletteEntries(): readonly PaletteEntry[] {
  if (cached) return cached;
  const trackTitle = new Map(orderedTracks.map((t) => [t.id, t.title]));
  cached = [
    ...orderedTracks.map((track) => ({
      title: track.title,
      href: trackPath(track.id),
      track: track.id,
      mark: "",
      hint: "Topic",
      keywords: `${track.tagline} ${track.id}`.toLowerCase(),
    })),
    ...lessons.map((lesson) => ({
      title: lesson.title,
      href: lesson.status === "live" ? lessonPath(lesson) : trackPath(lesson.track),
      track: lesson.track,
      mark: "",
      hint: trackTitle.get(lesson.track) ?? "",
      keywords: `${lesson.question} ${lesson.tags.join(" ")} ${trackTitle.get(lesson.track)}`.toLowerCase(),
      planned: lesson.status !== "live",
    })),
    { title: "All lessons", href: "/atlas", mark: "", hint: "Page", keywords: "contents chart all lessons list topics" },
    { title: "About", href: "/about", mark: "", hint: "Page", keywords: "about method privacy licence embedding credits" },
  ];
  return cached;
}
