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
      "Behind each picture is a small model that does the real calculation. We check the results against known answers and use repeatable random draws so you can compare settings.",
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
      "The Tidefall switch changes the artwork and controls. Your choice stays in this tab for the session. Embedded lessons keep the notebook view.",
      "Thopa is an optional notebook pet. If you enable Memory, Thopa keeps lesson visit counts, the last lesson, any saved outfit, the nap preference and the Calmer Thopa setting in this browser. Without Memory, Calmer Thopa lasts only until you close the tab. These stay on the device until you choose Forget everything below Meet Thopa or clear site data. Anyone sharing the browser can see them. The student quiz never uses this memory.",
      "The site is a set of static files. There are no analytics, tracking pixels, cookies, accounts or advertising. Programming activities keep work in the current tab for the session. The address bar records settings so you can share a particular view. Text entered in the tokenisation example stays after the # in the address. Anyone you send that link to can read it.",
    ],
  },
  {
    id: "embed",
    title: "Embedding",
    body: [
      "Every lesson has a “Copy embed code” button. Adding ?embed=1 to a lesson’s address hides the header and footer, which suits slides and web pages.",
    ],
  },
];

export default function AboutPage() {
  return (
    <div className="bk-wrap">
      <header className="bk-title-block">
        <span className="bk-label">About</span>
        <h1 className="bk-h1">About this site</h1>
        <p className="bk-sub">Explore a computer program one change at a time.</p>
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
              {siteConfig.author} makes {siteConfig.name}. Each lesson lets you inspect something a computer usually does out of sight, from looking up a step count to predicting the next word in a sentence. You can start with any example. Change one input and compare the result with the starting point.
            </p>
            <p>
              <Link href="/atlas" className="bk-link">All lessons</Link> brings five subjects together: data structures and algorithms, high-performance computing, maths, AI and software engineering. They meet in every program you use. Most lessons are one picture that you can change. Three are longer sessions where you write Python in your browser.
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
            <h2 id="pip-title" className="bk-h3">Meet Thopa</h2>
            <p>Thopa (थोपा, Nepali for “drop”) is a drop of ink with a head for maths and two unreliable feet. Find him by the line graph on the homepage. He’s rehearsing a scientific demonstration, and gravity has a speaking part.</p>
            <p>Pat his glasses or tap a coral dot to play catch. Lift him to the top edge to see how well those feet can hold on. Drop him on a control, graph or link and he’ll take a closer look. He can point things out, but you make the changes.</p>
            <p>Focus Thopa and press Enter for a pat. Hold him still for a second and release, or press Escape while he has focus, to put him to sleep. Another pat wakes him. On the home page and in the lists he livens up when you leave the page alone and settles down while you work. He keeps moving even when your device asks for reduced motion, since shared and lab computers often turn animations off for everyone. Tick “Keep Thopa still” below if you’d rather he followed that setting. Choose Calmer Thopa below for fewer, slower tricks.</p>
            <p>In a lesson he waits beside the task with a tip. Press him to get one. Now and then he offers one himself: something to try, which he sets up only if you say so. Send him away and he keeps his tips to himself. With Calmer Thopa he waits to be asked.</p>
            <p>He never sends the page or your words anywhere.</p>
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
            {[{ id: "preface-title", title: "What this is" }, ...sections, { id: "pip", title: "Meet Thopa" }, { id: "credits", title: "Source and credits" }].map((s) => (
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
