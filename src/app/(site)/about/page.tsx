import type { Metadata } from "next";
import Link from "next/link";
import Fleuron from "@/components/book/Fleuron";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "About",
  description: "Who builds the atlas, how the visualisations are made, privacy, embedding and credits.",
  alternates: { canonical: "/about" },
};

const sections = [
  {
    id: "how",
    title: "How it is built",
    body: [
      "Each plate pairs a small, pure model with an engraving. The model holds the maths: seeded random numbers, exact formulas where they exist, and numerical methods where they do not. It is tested on its own against known answers and properties. The engraving only draws what the model says, in one ink, with tone made of lines and colour laid only on the thing being taught.",
      "Where a plate simplifies something, its explanation says so. Where a result comes from the literature, the plate links to it.",
      "Equations are typeset with KaTeX when the site is built, so no maths renderer is sent to your browser.",
    ],
  },
  {
    id: "access",
    title: "Accessibility",
    body: [
      "Every mark you can pull on a plate can also be moved with the keyboard: focus it and use the arrow keys, holding Shift for bigger steps. The states of a plate move with ← and →. Each plate keeps a text description of its current state for screen readers, and every claim drawn on a plate is also in the text.",
      "If your system asks for reduced motion, nothing is cut in front of you: every plate and every figure appears finished.",
    ],
  },
  {
    id: "privacy",
    title: "Privacy",
    body: [
      "The site is a set of static files. There are no analytics, tracking pixels, cookies, accounts or advertising. Lesson settings stay in your browser and appear in the address bar only so that you can share them.",
    ],
  },
  {
    id: "embed",
    title: "Embedding",
    body: [
      "Every plate has a “Copy embed code” button. Adding ?embed=1 to a plate's address hides the running head and colophon, leaving only the plate, which suits slides and course pages.",
    ],
  },
];

export default function AboutPage() {
  return (
    <div className="bk-wrap">
      <header className="bk-title-block">
        <span className="bk-label">Preface</span>
        <h1 className="bk-h1">About this atlas.</h1>
        <p className="bk-sub">maths you can push on</p>
      </header>
      <div style={{ margin: "2.25rem 0 0" }}>
        <Fleuron />
      </div>

      <div className="bk-page">
        <div className="bk-body">
          <section aria-labelledby="preface-title">
            <h2 id="preface-title" className="bk-h3">
              To the reader
            </h2>
            <p className="first flush">
              {siteConfig.author} makes {siteConfig.name}, an atlas of the mathematics behind modern AI. It begins with probability, linear algebra and
              calculus, and climbs through classical machine learning and deep networks to diffusion models and language models. Each plate asks one
              question and lets you answer it with your own hand: pull the mark, and the plate is cut again in front of you.
            </p>
          </section>
          {sections.map((section) => (
            <section key={section.id} id={section.id} aria-labelledby={`${section.id}-title`}>
              <h2 id={`${section.id}-title`} className="bk-h3">
                {section.title}
              </h2>
              {section.body.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </section>
          ))}

          <section id="credits" aria-labelledby="credits-title">
            <h2 id="credits-title" className="bk-h3">
              Source and credits
            </h2>
            <p>
              The source is on{" "}
              <a href="https://github.com/suranjan77/suranjan77.github.io" className="bk-link" rel="noopener">
                GitHub
              </a>
              . It has no explicit software licence, so being able to read it is not permission to redistribute it.
            </p>
            <p>
              A few interface pieces (the search, the copy confirmation, the step track and the loader of the earlier edition) are adapted from{" "}
              <a href="https://github.com/isas1/forever-ai-components" className="bk-link" rel="noopener">
                Forever AI Components
              </a>{" "}
              by isas1, used under the MIT licence.
            </p>
            <p>
              Set in Fraunces and Source Serif 4, under the SIL Open Font Licence; the lettering engraved inside the plates is cut in Bodoni Moda, EB Garamond and Pinyon Script. Built with Next.js, React, Tailwind CSS and KaTeX; the
              equations are typeset when the site is built, so no maths renderer is sent to your browser.
            </p>
          </section>

          <p className="flush" style={{ marginTop: "2.5rem", textAlign: "left" }}>
            <Link href="/atlas" className="bk-btn">
              Open the List of Plates
            </Link>
          </p>
        </div>

        <aside className="bk-margin" aria-labelledby="contents-title">
          <h2 id="contents-title" className="bk-label">
            Contents
          </h2>
          <ol>
            {[{ id: "preface-title", title: "To the reader" }, ...sections, { id: "credits", title: "Source and credits" }].map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="bk-link" style={{ textDecorationThickness: "0.6px" }}>
                  {s.title}
                </a>
              </li>
            ))}
          </ol>
          <p className="bk-script" style={{ marginTop: "1.5rem" }}>
            nothing is tracked
          </p>
        </aside>
      </div>
    </div>
  );
}
