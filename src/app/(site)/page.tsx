import type { Metadata } from "next";
import Link from "next/link";
import Fleuron from "@/components/book/Fleuron";
import Frontispiece from "@/components/book/Frontispiece";
import { featuredLessons, lessonPath, lessons, liveLessons, orderedTracks } from "@/content/curriculum";
import { plateNumber, roman } from "@/content/curriculum/plates";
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
  const engraved = lessons.filter((l) => isPlateLesson(l.slug)).length;
  const firstPlate = [...live].sort((a, b) => plateNumber(a.slug) - plateNumber(b.slug))[0];
  // Engraved plates first: they are the finished book.
  const featured = [...featuredLessons()]
    .filter((l) => l.status === "live")
    .sort((a, b) => Number(isPlateLesson(b.slug)) - Number(isPlateLesson(a.slug)) || plateNumber(a.slug) - plateNumber(b.slug))
    .slice(0, 6);

  return (
    <div className="bk-wrap">
      <section aria-labelledby="hero-title" className="bk-title-block" style={{ paddingTop: "2.75rem" }}>
        <span className="bk-label">An atlas of the mathematics of artificial intelligence</span>
        <h1 id="hero-title" className="bk-h1">
          From noise to meaning.
        </h1>
        <p className="bk-sub">in {roman(lessons.length)} plates, bound in {roman(orderedTracks.length)} parts</p>
      </section>

      <div style={{ marginTop: "2rem" }}>
        <Frontispiece />
      </div>

      <div className="bk-narrow" style={{ textAlign: "center", marginTop: "2.25rem" }}>
        <p className="bk-lead">
          Probability, linear algebra and calculus, and the models built from them: classical machine learning, deep networks, diffusion and
          large language models. Each idea is a plate that engraves itself in front of you, and your hand re-cuts it.
        </p>
        <div className="flex flex-wrap justify-center gap-5" style={{ marginTop: "1.75rem" }}>
          <Link href="/atlas" className="bk-btn">
            Open the List of Plates
          </Link>
          {firstPlate ? (
            <Link href={lessonPath(firstPlate)} className="bk-btn">
              Begin with Plate {roman(plateNumber(firstPlate.slug))}.
            </Link>
          ) : null}
        </div>
        <p className="bk-label bk-quiet" style={{ marginTop: "1.4rem" }}>
          {lessons.length} plates · {engraved} engraved · {orderedTracks.length} parts · one ink
        </p>
      </div>

      <section className="bk-section" aria-labelledby="parts-title">
        <header className="bk-section-head">
          <Fleuron />
          <h2 id="parts-title" className="bk-h2">
            The Eight Parts
          </h2>
          <p className="bk-sub bk-quiet">Begin anywhere. Each Part&rsquo;s page names the Parts it draws on.</p>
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
            Plates to begin with
          </h2>
          <p className="bk-sub bk-quiet">Each asks one question, and answers it under your hand.</p>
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
            Two itineraries
          </h2>
          <p className="bk-sub bk-quiet">Every plate a destination rests on, in an order that never asks for one you have not met.</p>
        </header>
        <div className="grid gap-14 lg:grid-cols-2 lg:gap-20">
          <Itinerary target="sampling-and-decoding" title="To the language models" blurb="From vectors and chance to a model that writes." />
          <Itinerary target="guidance" title="To diffusion" blurb="From Gaussian noise to a picture guided by a prompt." />
        </div>
        <p className="bk-quiet italic" style={{ textAlign: "center", marginTop: "1.75rem", fontSize: "1.02rem" }}>
          Plates set in italic are shown in the earlier edition while their engraving is in preparation.
        </p>
      </section>
    </div>
  );
}
