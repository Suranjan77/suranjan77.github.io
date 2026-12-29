import { entries } from "@/content/library";
import Forward from "./Forward";

/** Early links and handouts named computing lessons under /bench. Each goes to the same place as search. */
export default function LegacyLink({ slug }: { slug?: string }) {
  const lesson = entries.find(item => item.slug === slug);
  if (slug && !lesson) throw new Error("Missing lesson for " + slug);
  return <Forward href={lesson?.href ?? "/atlas?subject=computing"} title={lesson?.title ?? "Computing lessons"} />;
}
