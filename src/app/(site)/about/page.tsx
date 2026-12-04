import type { Metadata } from "next";
import Link from "next/link";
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
      "Each lesson pairs a small, pure model with a scene. The model holds the maths: seeded random numbers, exact formulas where they exist, and numerical methods where they do not. It is tested on its own against known answers and properties. The scene only draws what the model says.",
      "Where a lesson simplifies something, it says so under “What this picture simplifies”. Where a result comes from the literature, the lesson links to it.",
      "Equations are typeset with KaTeX when the site is built, so no maths renderer is sent to your browser.",
    ],
  },
  {
    id: "access",
    title: "Accessibility",
    body: [
      "Every draggable handle can also be moved with the keyboard: focus it and use the arrow keys, holding Shift for bigger steps. Steps move with ← and →. Each scene keeps a text description of its current state for screen readers.",
      "If your system asks for reduced motion, nothing animates on its own; animations become buttons you press.",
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
      "Every lesson has a “Copy embed code” button. Adding ?embed=1 to a lesson's address hides the site's header, footer and text, leaving only the visualisation, which suits slides and course pages.",
    ],
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-page px-4 pt-14 sm:px-6">
      <header className="max-w-3xl">
        <p className="label-mono text-ink-faint">About</p>
        <h1 className="mt-4 font-display text-display tracking-tight text-balance">Maths you can push on</h1>
        <p className="mt-5 text-lg text-ink-muted text-pretty">
          {siteConfig.author} builds {siteConfig.name}, an atlas of the mathematics behind modern AI. It starts from probability, linear algebra and
          calculus, and climbs through classical machine learning and deep networks to diffusion models and language models. Each lesson asks one
          question and lets you answer it by dragging, sliding and breaking things.
        </p>
      </header>

      <div className="mt-16 grid max-w-prose gap-14">
        {sections.map((section) => (
          <section key={section.id} id={section.id} aria-labelledby={`${section.id}-title`} className="scroll-mt-24">
            <h2 id={`${section.id}-title`} className="font-display text-title">
              {section.title}
            </h2>
            <div className="mt-4 grid gap-4 text-ink-muted">
              {section.body.map((paragraph) => (
                <p key={paragraph} className="text-pretty">
                  {paragraph}
                </p>
              ))}
              {section.id === "privacy" ? (
                <p className="text-pretty">
                  The <a href="/play" className="text-ink underline decoration-line-strong hover:decoration-accent">classroom quiz</a> passes messages through a
                  relay only while a session runs. Its{" "}
                  <a href="/play/privacy" className="text-ink underline decoration-line-strong hover:decoration-accent">
                    own privacy page
                  </a>{" "}
                  sets out what that involves.
                </p>
              ) : null}
            </div>
          </section>
        ))}

        <section id="credits" aria-labelledby="credits-title" className="scroll-mt-24">
          <h2 id="credits-title" className="font-display text-title">
            Source and credits
          </h2>
          <div className="mt-4 grid gap-4 text-ink-muted">
            <p className="text-pretty">
              The source is on{" "}
              <a href="https://github.com/suranjan77/suranjan77.github.io" className="text-ink underline decoration-line-strong hover:decoration-accent" rel="noopener">
                GitHub
              </a>
              . It has no explicit software licence, so being able to read it is not permission to redistribute it.
            </p>
            <p className="text-pretty">
              Several decorative pieces (the starfield, the text decode, the card spotlight, the loader, the copy confirmation, the step track, the
              command palette and the lost-signal art) are adapted from{" "}
              <a href="https://github.com/isas1/forever-ai-components" className="text-ink underline decoration-line-strong hover:decoration-accent" rel="noopener">
                Forever AI Components
              </a>{" "}
              by isas1, used under the MIT licence. The hero&rsquo;s denoising maths is this site&rsquo;s own.
            </p>
            <p className="text-pretty">
              Type is set in Instrument Serif, Geist and Geist Mono. Built with Next.js, React, Tailwind CSS and KaTeX.
            </p>
          </div>
        </section>

        <p>
          <Link href="/atlas" className="inline-flex min-h-11 items-center gap-2 rounded-pill bg-ink px-6 text-sm font-medium text-void hover:brightness-110">
            Enter the atlas <span aria-hidden="true">→</span>
          </Link>
        </p>
      </div>
    </div>
  );
}
