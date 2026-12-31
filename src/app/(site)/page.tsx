import Valley from "@/features/tidefall/Valley";
import type { Metadata } from "next";
import Link from "next/link";
import Frontispiece from "@/components/book/Frontispiece";
import Watch from "@/components/book/Watch";
import { getLesson, lessonPath } from "@/content/curriculum";
import SubjectIndex from "@/features/atlas/SubjectIndex";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: siteConfig.title },
  alternates: { canonical: "/" },
};

export default function HomePage() {
  return (
    <>
      <Valley />
      <div className="bk-wrap">
        <section aria-labelledby="hero-title" className="bk-hero" id="watch">
          <div className="bk-narrow">
            <h1 id="hero-title" className="bk-h1">How Computers <em>Work.</em></h1>
            <p className="bk-lead">See how a watch remembers your steps, a map finds a route and a language model chooses a word. Change an input and follow the result.</p>
            <div className="bk-actions">
              <Link href="/atlas" className="bk-btn">Browse all lessons</Link>
            </div>
          </div>
          <Watch />
        </section>

        <SubjectIndex />

        <section className="bk-hero" id="predict" aria-labelledby="predict-title">
          <div className="bk-narrow">
            <h2 id="predict-title" className="bk-example-title">From records to <em>predictions</em></h2>
            <p className="bk-lead">The watch looks up a value it already has. To estimate a missing value, a program can fit a line to pairs of measurements.</p>
            <p className="bk-lead">Each dot shows two measurements. The line predicts the second from the first. Tilt it to see how close the predictions get.</p>
            <div className="bk-actions">
              <Link href={lessonPath(getLesson("regression"))} className="bk-link">Explore regression</Link>
            </div>
          </div>
          <Frontispiece />
        </section>
      </div>
    </>
  );
}
