import Link from "next/link";
import Emblem from "@/components/book/Emblem";
import { subjects } from "@/content/library";
import PhotoStory from "./PhotoStory";
import styles from "./subjects.module.css";

/** One photo passes through all five subjects. Each stage opens a lesson that explains it. */
const story: Record<string, { act: string; text: string; slug: string; label: string }> = {
  dsa: { act: "Find it", text: "An album keeps its photos in order, so a program can find one without looking at them all.", slug: "search-trees", label: "Find an alarm in three checks" },
  hpc: { act: "Edit it", text: "A photo has millions of pixels. Many workers can change them at the same time.", slug: "pixel-threads", label: "Give every pixel its own worker" },
  maths: { act: "Shrink it", text: "To a computer, a photo is a grid of numbers. A few simple layers added together come close to it.", slug: "svd-low-rank", label: "Rebuild a picture from layers" },
  ai: { act: "Recognise it", text: "A program can look for edges first, then for shapes made of edges, then for a house.", slug: "convolutions", label: "Find the edges in a picture" },
  software: { act: "Share it", text: "Before everyone gets the new version of a photo app, a few people try it.", slug: "rollouts", label: "Decide how long to test" },
};

export default function SubjectIndex() {
  return <section id="lessons" className={styles.index} aria-labelledby="subject-heading">
    <h2 id="subject-heading">One photo, five subjects</h2>
    <p className={styles.intro}>Follow a photo from an album to somebody else’s phone. Each stop is a subject you can open.</p>
    <ol className={styles.story}>
      {subjects.map(subject => {
        const { act, text, slug, label } = story[subject.id];
        const lesson = subject.topics.flatMap(topic => topic.lessons).find(item => item.slug === slug)!;
        return <li key={subject.id}><section aria-labelledby={"subject-" + subject.id}>
          <div className={styles.picture}><PhotoStory subject={subject.id} /></div>
          <div className={styles.words}>
            <h3 id={"subject-" + subject.id}><span>{act}</span> {subject.title}</h3>
            <p>{text}</p>
          </div>
          <Link className={styles.example} href={lesson.href} prefetch={false}>{label} <span aria-hidden="true">→</span></Link>
          <div className={styles.topics}>{subject.topics.map(topic => (
            <details key={topic.id}>
              <summary>
                <Emblem track={topic.id} label="" />
                {topic.title}
                <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16">
                  <path d="m3 6 5 5 5-5" stroke="currentColor" strokeWidth="1.7" fill="none" />
                </svg>
              </summary>
              <ul>{topic.lessons.map(item => <li key={item.slug}>
                <Link href={item.href} prefetch={false}>{item.title}</Link>
              </li>)}</ul>
              <Link className={styles.more} href={topic.href} prefetch={false}>About {topic.title} →</Link>
            </details>
          ))}</div>
        </section></li>;
      })}
    </ol>
  </section>;
}
