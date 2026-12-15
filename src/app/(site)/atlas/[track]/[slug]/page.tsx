import Pip from "@/features/companion/Pip";
import "katex/dist/katex.min.css";
import "@/viz/kit/notebook.css";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CopyButton from "@/components/cosmos/CopyButton";
import { findLesson, getLesson, getTrack, lessonPath, liveLessons, trackPath, type Lesson } from "@/content/curriculum";
import { dependents } from "@/content/curriculum/graph";
import { LessonScene } from "@/viz/registry";
import { plateMaths } from "@/features/lesson/PlateLenses";
import { preview } from "@/lib/branding";
import { getAbsoluteUrl } from "@/lib/site";
import { Tex } from "@/viz/kit/Tex";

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
    description: `${lesson.question} ${lesson.summary}`,
    alternates: { canonical: lessonPath(lesson) },
    openGraph: {
      title: lesson.title,
      description: lesson.question,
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
    description: lesson.summary,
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

  return (
    <article data-track={lesson.track}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      {lesson.slug === "vectors-and-dot-product" ? (
        <section className="vector-page">
          <nav className="vector-nav site-chrome" aria-label="Visualization">
            <a href={trackPath(lesson.track)}>← {track.title}</a>
            <Pip lesson />
            <CopyButton label="Copy view" />
          </nav>
          <h1>Vectors and the dot product</h1>
          <LessonScene slug={lesson.slug} />
          <details className="vector-reference">
            <summary>Equations &amp; assumptions</summary>
            <div className="vector-columns">
              <div>
                <p>{lesson.summary}</p>
                {lesson.assumptions?.map((text) => <p key={text}>{text}</p>)}
              </div>
              {plateMaths(lesson)}
            </div>
          </details>
          <details className="vector-reference">
            <summary>How AI uses these scores</summary>
            <div className="vector-columns">
              <p>{lesson.inAI}</p>
              <div>{lesson.references?.map((item) => <a key={item.href} href={item.href}>{item.label} ↗</a>)}</div>
            </div>
          </details>
        </section>
      ) : lesson.slug === "bayes-rule" ? (
        <section className="bayes-page">
          <nav className="bayes-nav site-chrome" aria-label="Visualization">
            <a href={trackPath(lesson.track)}>← {track.title}</a>
            <Pip lesson />
            <CopyButton label="Copy view" />
          </nav>
          <h1>{lesson.title}</h1>
          <LessonScene
            slug={lesson.slug}
            equation={<Tex tex={String.raw`P(H\mid+) = \frac{ps}{ps+(1-p)f}`} display />}
          />
          <details className="bayes-reference">
            <summary>Further reading</summary>
            <ul>
              {prerequisites.map(item => <li key={item.slug}><a href={lessonPath(item)}>{item.title}</a></li>)}
              {lesson.references?.map(item => <li key={item.href}><a href={item.href}>{item.label}</a></li>)}
            </ul>
          </details>
        </section>
      ) : lesson.slug === "gradients" || lesson.slug === "svd-low-rank" || lesson.slug === "self-attention" ? (
        <section className="grad-page">
          <nav className="grad-nav site-chrome" aria-label="Visualization">
            <a href={trackPath(lesson.track)}>← {track.title}</a>
            <Pip lesson />
            <CopyButton label="Copy view" />
          </nav>
          <h1>{lesson.title}</h1>
          <LessonScene
            slug={lesson.slug}
            equation={
              lesson.slug === "gradients" ? (
                <Tex
                  tex={String.raw`D_{\mathbf{u}} f(\mathbf{p}) = \left.\frac{d}{dt} f(\mathbf{p} + t\mathbf{u})\right|_{t=0} = \nabla f(\mathbf{p}) \cdot \mathbf{u} = \frac{\partial f}{\partial x} u_x + \frac{\partial f}{\partial y} u_y`}
                  display
                />
              ) : undefined
            }
          />
          <details className="grad-reference">
            <summary>Further reading</summary>
            <ul>
              {prerequisites.map(item => <li key={item.slug}><a href={lessonPath(item)}>{item.title}</a></li>)}
              {lesson.references?.map(item => <li key={item.href}><a href={item.href}>{item.label}</a></li>)}
            </ul>
          </details>
        </section>
      ) : (
        <section className="nb-page" data-examples={lesson.steps?.length}>
          <nav className="nb-nav site-chrome" aria-label="Visualization">
            <a href={trackPath(lesson.track)}>← {track.title}</a>
            <Pip lesson />
            <CopyButton label="Copy view" />
          </nav>
          <h1>{lesson.title}</h1>
          <LessonScene slug={lesson.slug} />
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
          <details>
            <summary>AI applications &amp; further reading</summary>
            <div className="nb-reference">
              <p>{lesson.inAI}</p>
              <ul>
                {lesson.references?.map(item => <li key={item.href}><a href={item.href}>{item.label} ↗</a></li>)}
                {[...prerequisites, ...next].map(item => <li key={item.slug}><a href={lessonPath(item)}>{item.title}</a></li>)}
              </ul>
            </div>
          </details>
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
          <div className="site-chrome"><CopyButton embedTitle={lesson.title} label="Copy embed code" /></div>
        </section>
      )}
    </article>
  );
}
