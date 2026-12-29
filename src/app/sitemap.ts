import type { MetadataRoute } from "next";
import { entries, topics } from "@/content/library";
import { getAbsoluteUrl } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: getAbsoluteUrl("/"), priority: 1, changeFrequency: "weekly" },
    { url: getAbsoluteUrl("/atlas"), priority: 0.9, changeFrequency: "weekly" },
    ...topics.map(topic => ({ url: getAbsoluteUrl(topic.href), priority: 0.7, changeFrequency: "weekly" as const })),
    ...entries.map(lesson => ({ url: getAbsoluteUrl(lesson.href), priority: 0.8, changeFrequency: "monthly" as const })),
    { url: getAbsoluteUrl("/about"), priority: 0.4, changeFrequency: "yearly" },
  ];
}
