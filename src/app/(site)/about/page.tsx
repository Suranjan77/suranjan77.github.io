import PipPreferences from "@/features/companion/PipPreferences";
import type { Metadata } from "next";
import Link from "next/link";
import Fleuron from "@/components/book/Fleuron";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "About",
  description: "Who makes the site, how the visualisations are built, privacy, embedding and credits.",
  alternates: { canonical: "/about" },
};

const sections = [
  {
    id: "how",
    title: "How it is built",
    body: [
      "Each example pairs a drawing with a mathematical model. We check the calculations against known answers and use repeatable random draws so you can compare settings.",
      "Where a lesson simplifies something, it says so. Where a result comes from a paper or textbook, the lesson links to it.",
      "KaTeX typesets the reference equations. Open the working to connect the symbols with the current example.",
    ],
  },
  {
    id: "access",
    title: "Accessibility",
    body: [
      "Use Tab to reach the controls, arrow keys to adjust a focused slider, and Enter or Space to activate a button. Each example includes a text reading. Reset returns to the opening values.",
      "You can inspect the current state without waiting for an animation.",
    ],
  },
  {
    id: "privacy",
    title: "Privacy",
    body: [
      "Pip is an optional notebook pet. The timer counts how long this page is visible and resets when you leave. If you enable Memory, Pip saves lesson visit counts, the last lesson, help choices, outfit and nap preference in this browser. These stay on the device until you choose Forget everything below Meet Pip or clear site data. Anyone sharing the browser can see them. The student quiz never uses this memory.",
      "The site is a set of static files. There are no analytics, tracking pixels, cookies, accounts or advertising. The address bar records settings so you can share a particular view. Text entered in the tokenisation example stays after the # in the address. Anyone you send that link to can read it.",
    ],
  },
  {
    id: "embed",
    title: "Embedding",
    body: [
      "Every lesson has a “Copy embed code” button. Adding ?embed=1 to a lesson's address hides the header and footer and shows only the visualisation, which suits slides and course pages.",
    ],
  },
];

export default function AboutPage() {
  return (
    <div className="bk-wrap">
      <header className="bk-title-block">
        <span className="bk-label">About</span>
        <h1 className="bk-h1">About this site</h1>
        <p className="bk-sub">maths you can play with</p>
      </header>
      <div style={{ margin: "2.25rem 0 0" }}>
        <Fleuron />
      </div>

      <div className="bk-page">
        <div className="bk-body">
          <section aria-labelledby="preface-title">
            <h2 id="preface-title" className="bk-h3">
              What this is
            </h2>
            <p className="first flush">
              {siteConfig.author} makes {siteConfig.name}, a collection of interactive visualisations of the maths behind AI. Open any technique alongside a lecture, paper or notebook. Change an input, compare the result and inspect the calculation.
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

          <section id="pip" aria-labelledby="pip-title">
            <h2 id="pip-title" className="bk-h3">Meet Pip</h2>
            <p>Pip is a drop of ink with a head for maths and two unreliable feet. Tap a coral dot on the homepage to play catch. Tilt the line, lift Pip to the top edge of the page, or ask for “hang upside down”, “ink trail”, “splat” or “twins”.</p>
            <p>Drop Pip on a control, graph or link to inspect it. You can also tap those glasses and choose Inspect, then select an item with a tap or with Tab and Enter. After changing something, try “what changed?” or give Pip a pat for a passing thought. “Rewind” only rewinds Pip. Your experiment stays put.</p>
            <p>Focus Pip and press Enter to talk. Escape closes a reply or cancels an inspection. Press Escape on Pip to put him to sleep and give him a pat to wake him up. Reduced motion replaces the acrobatics with still poses.</p>
            <p>Pip uses handwritten replies and the readings on the page. It all works in your browser. Pip never sends or saves your words.</p>
            <PipPreferences />
          </section>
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
              A few interface pieces (the search, copy confirmation and loader) are adapted from{" "}
              <a href="https://github.com/isas1/forever-ai-components" className="bk-link" rel="noopener">
                Forever AI Components
              </a>{" "}
              by isas1, used under the MIT licence.
            </p>
            <p>
              Set in Fraunces and Source Serif 4, under the SIL Open Font Licence. Built with Next.js, React, Tailwind CSS and KaTeX.
            </p>
          </section>

          <p className="flush" style={{ marginTop: "2.5rem", textAlign: "left" }}>
            <Link href="/atlas" className="bk-btn">
              Browse all lessons
            </Link>
          </p>
        </div>

        <aside className="bk-margin" aria-labelledby="contents-title">
          <h2 id="contents-title" className="bk-label">
            Contents
          </h2>
          <ol>
            {[{ id: "preface-title", title: "What this is" }, ...sections, { id: "pip", title: "Meet Pip" }, { id: "credits", title: "Source and credits" }].map((s) => (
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
