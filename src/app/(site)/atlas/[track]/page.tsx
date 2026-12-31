import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Emblem from "@/components/book/Emblem";
import { getLesson, isTrackId, lessonPath, lessonsInTrack } from "@/content/curriculum";
import { subjects, topics } from "@/content/library";
import { related } from "@/content/related";

export const dynamicParams = false;

export function generateStaticParams() {
  return topics.map(({ id }) => ({ track: id }));
}

type Props = { params: Promise<{ track: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { track } = await params;
  const topic = topics.find(t => t.id === track);
  if (!topic) return {};
  return { title: topic.title, description: topic.intro, alternates: { canonical: topic.href } };
}

export default async function TrackPage({ params }: Props) {
  const { track: id } = await params;
  const topic = topics.find(t => t.id === id);
  if (!topic) notFound();
  const subject = subjects.find(s => s.topics.includes(topic))!;
  const background = isTrackId(id)
    ? [...new Set(lessonsInTrack(id).flatMap(l => l.prerequisites).map(getLesson).filter(l => l.track !== id))]
    : [];
  const connection = related[id];
  return (
    <div className="bk-wrap topic-page" data-region={subject.id}>
      <nav className="lesson-trail" aria-label="Breadcrumb">
        <Link href="/atlas">All lessons</Link>
        <span aria-hidden="true">/</span>
        <span>{subject.title}</span>
      </nav>
      <header>
        <Emblem track={topic.id} label="" />
        <div>
          <h1>{topic.title}</h1>
          <p>{topic.intro}</p>
        </div>
      </header>
      <div className="topic-body">
        <section>
          <h2>Lessons</h2>
          <ul>
            {topic.lessons.map(lesson => (
              <li key={lesson.slug}>
                <Link href={lesson.href} prefetch={false}>
                  <strong>{lesson.title}</strong>
                  <span>{lesson.purpose}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <aside>
          {connection && <section>
            <h2>Try a related idea</h2>
            <p>{connection.why}</p>
            <Link className="bk-link" href={connection.target.href}>{connection.target.title}</Link>
          </section>}
          {background.length > 0 && <section>
            <h2>Useful background</h2>
            {background.map(lesson => <Link key={lesson.slug} className="bk-link" href={lessonPath(lesson)}>{lesson.title}</Link>)}
          </section>}
          <section>
            <h2>More in {subject.title}</h2>
            {subject.topics.filter(t => t !== topic).map(t => <Link className="bk-link" key={t.id} href={t.href}>{t.title}</Link>)}
          </section>
        </aside>
      </div>
    </div>
  );
}
