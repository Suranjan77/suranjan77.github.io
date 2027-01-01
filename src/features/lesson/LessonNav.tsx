import CopyButton from "@/components/cosmos/CopyButton";
import { followUp, related } from "@/content/related";
import { topicFor } from "@/content/library";

export function LessonNav({ slug, className, local = false }: { slug: string; className: string; local?: boolean }) {
  const topic = topicFor(slug);
  return <nav className={className + " site-chrome"} aria-label="Lesson navigation">
    <a className="to-world" href={`/?at=${slug}`}>← Back to the world</a>
    <a className="to-topic" href={topic.href}>← {topic.title}</a>
    <CopyButton label={local ? "Copy link" : "Copy view"} />
  </nav>;
}

export function RelatedLesson({ slug }: { slug: string }) {
  const connection = followUp[slug] ?? related[topicFor(slug).id];
  if (!connection) return null;
  return <aside className="lesson-connection site-chrome" aria-label="Related lesson">
    <h2>Try a related idea</h2>
    <p>{connection.why}</p>
    <a href={connection.target.href}>{connection.target.title} →</a>
  </aside>;
}
