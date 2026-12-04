import type { MetadataRoute } from "next";
import { lessonPath, liveLessons, orderedTracks, trackPath } from "@/content/curriculum";
import { getAbsoluteUrl } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: getAbsoluteUrl("/"), priority: 1, changeFrequency: "weekly" },
    { url: getAbsoluteUrl("/atlas"), priority: 0.9, changeFrequency: "weekly" },
    ...orderedTracks.map((track) => ({ url: getAbsoluteUrl(trackPath(track.id)), priority: 0.7, changeFrequency: "weekly" as const })),
    ...liveLessons().map((lesson) => ({ url: getAbsoluteUrl(lessonPath(lesson)), priority: 0.8, changeFrequency: "monthly" as const })),
    { url: getAbsoluteUrl("/about"), priority: 0.4, changeFrequency: "yearly" },
    { url: getAbsoluteUrl("/play"), priority: 0.5, changeFrequency: "monthly" },
  ];
}
