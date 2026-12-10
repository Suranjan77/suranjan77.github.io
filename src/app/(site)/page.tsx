import type { Metadata } from "next";
import Link from "next/link";
import Fleuron from "@/components/book/Fleuron";
import Frontispiece from "@/components/book/Frontispiece";
import { featuredLessons, lessonPath, lessons, liveLessons, orderedTracks } from "@/content/curriculum";
import { plateNumber } from "@/content/curriculum/plates";
import Itinerary from "@/features/atlas/Itinerary";
import PartCard from "@/features/atlas/PartCard";
import PlateCard from "@/features/atlas/PlateCard";
import { siteConfig } from "@/lib/site";
import { isPlateLesson } from "@/viz/plate-lessons";

export const metadata: Metadata = {
  title: { absolute: siteConfig.title },
  alternates: { canonical: "/" },
};

export default function HomePage() {
  const live = liveLessons();
  const firstPlate = [...live].sort((a, b) => plateNumber(a.slug) - plateNumber(b.slug))[0];
  // Lessons in the new style first.
  const featured = [...featuredLessons()]
    .filter((l) => l.status === "live")
    .sort((a, b) => Number(isPlateLesson(b.slug)) - Number(isPlateLesson(a.slug)) || plateNumber(a.slug) - plateNumber(b.slug))
    .slice(0, 6);

  return (
    <div className="bk-wrap">
      <section aria-labelledby="hero-title" className="bk-title-block" style={{ paddingTop: "2.75rem" }}>
        <span className="bk-label">The maths behind AI, made interactive</span>
        <h1 id="hero-title" className="bk-h1">
          From noise to meaning.
        </h1>
        <p className="bk-sub">{lessons.length} interactive lessons across {orderedTracks.length} topics</p>
      </section>

      <div style={{ marginTop: "2rem" }}>
        <Frontispiece />
      </div>

      <div className="bk-narrow" style={{ textAlign: "center", marginTop: "2.25rem" }}>
        <p className="bk-lead">
          Probability, linear algebra and calculus, and the models built from them: classical machine learning, deep networks, diffusion and
          large language models. Each lesson is a visualisation you can drag, adjust and step through, so you can see why the maths works rather than just read that it does.
        </p>
        <div className="flex flex-wrap justify-center gap-5" style={{ marginTop: "1.75rem" }}>
          <Link href="/atlas" className="bk-btn">
            Browse all lessons
          </Link>
          {firstPlate ? (
            <Link href={lessonPath(firstPlate)} className="bk-btn">
              Start with {firstPlate.title}
            </Link>
          ) : null}
        </div>
        <p className="bk-label bk-quiet" style={{ marginTop: "1.4rem" }}>
          {lessons.length} lessons · {orderedTracks.length} topics · free, no sign-up
        </p>
      </div>

      <section className="bk-section" aria-labelledby="parts-title">
        <header className="bk-section-head">
          <Fleuron />
          <h2 id="parts-title" className="bk-h2">
            Topics
          </h2>
          <p className="bk-sub bk-quiet">Start anywhere. Each topic lists what it builds on.</p>
        </header>
        <ul className="bk-grid is-4">
          {orderedTracks.map((track) => (
            <li key={track.id}>
              <PartCard track={track} />
            </li>
          ))}
        </ul>
      </section>

      <section className="bk-section" aria-labelledby="begin-title">
        <header className="bk-section-head">
          <Fleuron />
          <h2 id="begin-title" className="bk-h2">
            Good places to start
          </h2>
          <p className="bk-sub bk-quiet">Each one asks a single question and lets you work out the answer.</p>
        </header>
        <ul className="bk-grid is-3">
          {featured.map((lesson) => (
            <li key={lesson.slug}>
              <PlateCard lesson={lesson} showPart />
            </li>
          ))}
        </ul>
      </section>

      <section className="bk-section" id="routes" aria-labelledby="routes-title">
        <header className="bk-section-head">
          <Fleuron />
          <h2 id="routes-title" className="bk-h2">
            Learning paths
          </h2>
          <p className="bk-sub bk-quiet">Everything a goal depends on, in an order where nothing comes before what it needs.</p>
        </header>
        <div className="grid gap-14 lg:grid-cols-2 lg:gap-20">
          <Itinerary target="sampling-and-decoding" title="To the language models" blurb="From vectors and chance to a model that writes." />
          <Itinerary target="guidance" title="To diffusion" blurb="From Gaussian noise to a picture guided by a prompt." />
        </div>
        <p className="bk-quiet italic" style={{ textAlign: "center", marginTop: "1.75rem", fontSize: "1.02rem" }}>
          Lessons in italic are older versions that are being updated.
        </p>
      </section>
    </div>
  );
}
