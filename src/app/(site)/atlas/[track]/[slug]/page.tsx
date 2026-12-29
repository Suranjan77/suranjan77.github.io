import { LessonNav, RelatedLesson } from "@/features/lesson/LessonNav";
import "katex/dist/katex.min.css";
import "@/viz/kit/notebook.css";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CopyButton from "@/components/cosmos/CopyButton";
import { findLesson, getLesson, getTrack, lessonPath, liveLessons, trackPath, type Lesson } from "@/content/curriculum";
import { dependents } from "@/content/curriculum/graph";
import { LessonScene } from "@/viz/registry";
import { preview } from "@/lib/branding";
import { getAbsoluteUrl, siteConfig } from "@/lib/site";
import { Tex } from "@/viz/kit/Tex";
import { TipSteps } from "@/viz/kit/Tips";

export const dynamicParams = false;

export function generateStaticParams() {
  return liveLessons().map((lesson) => ({
    track: lesson.track,
    slug: lesson.slug,
  }));
}

function load(track: string, slug: string): Lesson | undefined {
  const lesson = findLesson(slug);
  return lesson && lesson.track === track && lesson.status === "live" ? lesson : undefined;
}

export async function generateMetadata({ params }: { params: Promise<{ track: string; slug: string }> }): Promise<Metadata> {
  const { track, slug } = await params;
  const lesson = load(track, slug);
  if (!lesson) return {};
  return {
    title: lesson.title,
    description: lesson.purpose,
    alternates: { canonical: lessonPath(lesson) },
    twitter: { card: "summary_large_image", title: lesson.title, description: lesson.purpose, images: [preview] },
    openGraph: {
      siteName: siteConfig.name,
      url: lessonPath(lesson),
      title: lesson.title,
      description: lesson.purpose,
      type: "article",
      images: [preview],
    },
    other: { "viz-technique": lesson.technique },
  };
}

export default async function LessonPage({ params }: { params: Promise<{ track: string; slug: string }> }) {
  const { track: trackId, slug } = await params;
  const lesson = load(trackId, slug);
  if (!lesson) notFound();
  const track = getTrack(lesson.track);
  const prerequisites = lesson.prerequisites.map(getLesson);
  const next = dependents(lesson.slug);
  const url = getAbsoluteUrl(lessonPath(lesson));

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LearningResource",
    name: lesson.title,
    description: lesson.purpose,
    url,
    learningResourceType: "Interactive visualisation",
    educationalLevel: "Higher education",
    timeRequired: `PT${lesson.minutes}M`,
    isPartOf: {
      "@type": "CollectionPage",
      name: track.title,
      url: getAbsoluteUrl(trackPath(lesson.track)),
    },
    keywords: lesson.tags.join(", "),
  };

  const reading = (
    <details>
      <summary>Where this is used &amp; further reading</summary>
      <div className="nb-reference">
        <p>{lesson.inAI}</p>
        <ul>
          {lesson.references?.map(item => <li key={item.href}><a href={item.href}>{item.label} ↗</a></li>)}
          {[...prerequisites, ...next].map(item => <li key={item.slug}><a href={lessonPath(item)}>{item.title}</a></li>)}
        </ul>
      </div>
    </details>
  );
  const embed = <div className="site-chrome"><CopyButton embedTitle={lesson.title} label="Copy embed code" /></div>;

  // A programming session has its own title, parts and saved work.
  if (lesson.parts) return (
    <article className="interactive-lesson computing-lesson" data-track={lesson.track}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <LessonNav slug={lesson.slug} className="bk-wrap lesson-trail" local />
      <LessonScene slug={lesson.slug} />
      <div className="nb-page">{reading}{embed}</div>
      <RelatedLesson slug={lesson.slug} />
    </article>
  );

  return (
    <article className="interactive-lesson" data-track={lesson.track}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <section className="nb-page" data-examples={lesson.steps?.length}>
        <LessonNav slug={lesson.slug} className="nb-nav" />
        <h1>{lesson.title}</h1>
        <p className="lesson-purpose">{lesson.purpose}</p>
        <TipSteps steps={(lesson.steps ?? []).map(({ title, prompt, observe }) => ({ title, prompt, observe }))}>
          <LessonScene slug={lesson.slug} />
        </TipSteps>
        <details>
          <summary>Equations &amp; assumptions</summary>
          <div className="nb-reference">
            <div>
              <p>{lesson.summary}</p>
              {lesson.assumptions?.map(text => <p key={text}>{text}</p>)}
            </div>
            <dl>
              {lesson.maths?.map(line => (
                <div key={line.label}>
                  <dt>{line.label}</dt>
                  <dd><Tex tex={line.tex} display /></dd>
                </div>
              ))}
            </dl>
          </div>
        </details>
        {reading}
        <details className="nb-examples site-chrome">
          <summary>Try another example</summary>
          <ul>
            {lesson.steps?.map((example, index) => (
              <li key={index}>
                <a href={`?step=${index + 1}`}>{example.title}</a>
                <span>{example.prompt}</span>
              </li>
            ))}
          </ul>
        </details>
        {embed}
      </section>
      <RelatedLesson slug={lesson.slug} />
    </article>
  );
}
