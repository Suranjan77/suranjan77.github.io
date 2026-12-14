import "katex/dist/katex.min.css";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import CopyButton from "@/components/cosmos/CopyButton";
import { findLesson, getLesson, getTrack, lessonPath, liveLessons, trackPath, type Lesson } from "@/content/curriculum";
import { dependents } from "@/content/curriculum/graph";
import LessonCodex from "@/features/lesson/LessonCodex";
import LessonHud from "@/features/lesson/LessonHud";
import { LessonScene } from "@/viz/registry";
import PlateLesson from "@/features/lesson/PlateLesson";
import { plateLenses, plateMaths } from "@/features/lesson/PlateLenses";
import LessonStage from "@/features/lesson/LessonStage";
import { getAbsoluteUrl } from "@/lib/site";
import { isHudLesson } from "@/viz/hud";
import { isPlateLesson } from "@/viz/plate-lessons";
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
  const embed = `<iframe src="${url}?embed=1" title="${lesson.title}" width="100%" height="720" style="border:0" loading="lazy"></iframe>`;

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
      "@type": lesson.slug === "vectors-and-dot-product" || lesson.slug === "bayes-rule" || lesson.slug === "gradients" || lesson.slug === "svd-low-rank" || lesson.slug === "self-attention" ? "CollectionPage" : "Course",
      name: track.title,
      url: getAbsoluteUrl(trackPath(lesson.track)),
    },
    keywords: lesson.tags.join(", "),
  };

  const breadcrumb = (
    <nav aria-label="Breadcrumb" className="label-mono text-ink-faint">
      <Link href="/atlas" className="hover:text-ink">
        All lessons
      </Link>
      <span className="mx-2" aria-hidden="true">
        /
      </span>
      <Link href={trackPath(lesson.track)} className="text-accent hover:underline">
        {track.title}
      </Link>
      <span className="mx-2" aria-hidden="true">
        /
      </span>
      <span>{String(lesson.order).padStart(2, "0")}</span>
    </nav>
  );
  const plate = isPlateLesson(lesson.slug);
  const hud = isHudLesson(lesson.slug) || plate; // plates also skip the stacked article below

  return (
    // Lessons not yet engraved keep the old dark design for their page only (site.css, the night scope).
    <article data-track={lesson.track} data-night={plate ? undefined : ""} className={hud ? "" : "mx-auto max-w-page px-4 pt-10 sm:px-6"}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      {lesson.slug === "vectors-and-dot-product" ? (
        <section className="vector-page">
          <nav className="vector-nav site-chrome" aria-label="Visualization">
            <a href={trackPath(lesson.track)}>← {track.title}</a>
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
            <CopyButton label="Copy view" />
          </nav>
          <h1>{lesson.title}</h1>
          <LessonScene slug={lesson.slug} />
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
            <CopyButton label="Copy view" />
          </nav>
          <h1>{lesson.title}</h1>
          <LessonScene slug={lesson.slug} />
          <details className="grad-reference">
            <summary>Further reading</summary>
            <ul>
              {prerequisites.map(item => <li key={item.slug}><a href={lessonPath(item)}>{item.title}</a></li>)}
              {lesson.references?.map(item => <li key={item.href}><a href={item.href}>{item.label}</a></li>)}
            </ul>
          </details>
        </section>
      ) : plate ? (
        <PlateLesson
          slug={lesson.slug}
          title={lesson.title}
          question={lesson.question}
          breadcrumb={breadcrumb}
          back={{ href: trackPath(lesson.track), label: track.title }}
          lenses={plateLenses(lesson, prerequisites, next, embed)}
          maths={plateMaths(lesson)}
          steps={lesson.steps ?? []}
        />
      ) : hud ? (
        <LessonHud
          slug={lesson.slug}
          title={lesson.title}
          question={lesson.question}
          breadcrumb={breadcrumb}
          codex={<LessonCodex lesson={lesson} prerequisites={prerequisites} next={next} embed={embed} />}
          steps={lesson.steps ?? []}
        />
      ) : (
        <>
          <header className="site-chrome max-w-4xl">
            {breadcrumb}
            <h1 className="mt-5 font-display text-display tracking-tight text-balance">{lesson.title}</h1>
            <p className="mt-4 text-xl text-accent text-pretty">{lesson.question}</p>
            <p className="mt-4 max-w-3xl text-ink-muted text-pretty">{lesson.summary}</p>
          </header>

          <div className="mt-10">
            <LessonStage slug={lesson.slug} title={lesson.title} steps={lesson.steps ?? []} />
          </div>
        </>
      )}

      {hud ? null : (
        <div className="site-chrome mt-16 grid gap-12 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="grid content-start gap-12">
            {lesson.maths?.length ? (
              <section aria-labelledby="maths-title">
                <h2 id="maths-title" className="font-display text-title">
                  The maths
                </h2>
                <dl className="mt-6 grid gap-4">
                  {lesson.maths.map((line) => (
                    <div key={line.label} className="grid gap-1 rounded-card hairline bg-surface/40 px-5 py-4 sm:grid-cols-[12rem_minmax(0,1fr)] sm:items-center sm:gap-6">
                      <dt className="label-mono text-ink-faint">{line.label}</dt>
                      <dd className="min-w-0 overflow-x-auto">
                        <Tex tex={line.tex} display />
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            ) : null}

            <section aria-labelledby="ai-title" className="rounded-card border border-accent-dim bg-accent-dim/40 p-6">
              <h2 id="ai-title" className="label-mono text-accent">
                Where this shows up in AI
              </h2>
              <p className="mt-3 text-lg text-ink text-pretty">{lesson.inAI}</p>
            </section>

            {lesson.assumptions?.length ? (
              <section aria-labelledby="assumptions-title">
                <h2 id="assumptions-title" className="font-display text-title">
                  What this picture simplifies
                </h2>
                <ul className="mt-5 grid gap-3 text-ink-muted">
                  {lesson.assumptions.map((item) => (
                    <li key={item} className="flex gap-3">
                      <span className="mt-2.5 size-1.5 shrink-0 rounded-pill bg-accent" aria-hidden="true" />
                      <span className="text-pretty">{item}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {lesson.references?.length ? (
              <section aria-labelledby="references-title">
                <h2 id="references-title" className="font-display text-title">
                  Further reading
                </h2>
                <ul className="mt-5 grid gap-2">
                  {lesson.references.map((reference) => (
                    <li key={reference.href}>
                      <a href={reference.href} className="text-ink-muted underline decoration-line-strong hover:text-ink hover:decoration-accent" rel="noopener">
                        {reference.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>

          <aside className="grid content-start gap-10">
            <section aria-labelledby="before-title">
              <h2 id="before-title" className="label-mono text-ink-faint">
                Builds on
              </h2>
              {prerequisites.length ? (
                <ul className="mt-4 grid gap-2 text-sm">
                  {prerequisites.map((item) => (
                    <li key={item.slug} data-track={item.track}>
                      <Link href={item.status === "live" ? lessonPath(item) : trackPath(item.track)} className="flex items-center gap-2 text-ink-muted hover:text-ink">
                        <span className={`size-2 rounded-pill ${item.status === "live" ? "bg-accent" : "border border-accent"}`} aria-hidden="true" />
                        {item.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 text-sm text-ink-muted">Nothing: this is a starting point.</p>
              )}
            </section>
            {next.length ? (
              <section aria-labelledby="after-title">
                <h2 id="after-title" className="label-mono text-ink-faint">
                  Leads to
                </h2>
                <ul className="mt-4 grid gap-2 text-sm">
                  {next.map((item) => (
                    <li key={item.slug} data-track={item.track}>
                      <Link href={item.status === "live" ? lessonPath(item) : trackPath(item.track)} className="flex items-center gap-2 text-ink-muted hover:text-ink">
                        <span className={`size-2 rounded-pill ${item.status === "live" ? "bg-accent" : "border border-accent"}`} aria-hidden="true" />
                        {item.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
            <section aria-labelledby="share-title">
              <h2 id="share-title" className="label-mono text-ink-faint">
                Share or embed
              </h2>
              <p className="mt-3 text-sm text-ink-muted">Links keep the current step and settings. Embeds show only the visualisation.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <CopyButton label="Copy link" />
                <CopyButton text={embed} label="Copy embed code" />
              </div>
            </section>
          </aside>
        </div>
      )}
    </article>
  );
}
