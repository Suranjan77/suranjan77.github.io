import type { Metadata } from "next";
import Link from "next/link";
import Fleuron from "@/components/book/Fleuron";
import Frontispiece from "@/components/book/Frontispiece";
import { featuredLessons, getLesson, lessonPath, lessons, orderedTracks } from "@/content/curriculum";
import { plateNumber } from "@/content/curriculum/plates";
import Itinerary from "@/features/atlas/Itinerary";
import PartCard from "@/features/atlas/PartCard";
import PlateCard from "@/features/atlas/PlateCard";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: siteConfig.title },
  alternates: { canonical: "/" },
};

export default function HomePage() {
  const featured = [...featuredLessons()]
    .filter((l) => l.status === "live")
    .sort((a, b) => plateNumber(a.slug) - plateNumber(b.slug))
    .slice(0, 6);

  return (
    <div className="bk-wrap">
      <section aria-labelledby="hero-title" className="bk-hero">
        <div className="bk-narrow">
          <p className="bk-label">A notebook for the maths behind AI</p>
          <h1 id="hero-title" className="bk-h1">From noise<br />to <em>meaning.</em></h1>
          <p className="bk-lead">How does a machine learn from examples? It makes a prediction, measures the error and adjusts. Try it yourself with a single line.</p>
          <div className="bk-actions">
            <Link href="/atlas" className="bk-btn">Browse all lessons <span aria-hidden="true">→</span></Link>
            <Link href={lessonPath(getLesson("regression"))} className="bk-link">Explore regression</Link>
          </div>
        </div>
        <Frontispiece />
      </section>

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
          <p className="bk-sub bk-quiet">Two optional routes through related ideas. Start wherever you like.</p>
        </header>
        <div className="grid gap-14 lg:grid-cols-2 lg:gap-20">
          <Itinerary target="sampling-and-decoding" title="To the language models" blurb="From vectors and chance to a model that writes." />
          <Itinerary target="guidance" title="To diffusion" blurb="From Gaussian noise to a picture guided by a prompt." />
        </div>
      </section>
    </div>
  );
}
