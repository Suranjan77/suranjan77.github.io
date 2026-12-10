import Link from "next/link";
import { siteConfig } from "@/lib/site";
import Fleuron, { Rule } from "@/components/book/Fleuron";

/** The colophon: who made the book, how, and in what type. */
export default function SiteFooter() {
  const year = 2026;
  return (
    <footer className="site-footer site-chrome bk-colophon bk-wrap">
      <Rule />
      <Fleuron />
      <p className="bk-caps" style={{ fontSize: "0.85rem", letterSpacing: "0.2em" }}>
        {siteConfig.name}
      </p>
      <p className="italic">Interactive lessons on the maths behind AI</p>
      <nav aria-label="Colophon">
        <Link href="/">Home</Link>
        <Link href="/atlas">All lessons</Link>
        <Link href="/about">About</Link>
        <Link href="/about#privacy">Privacy</Link>
      </nav>
      <p className="bk-script">
        Made by {siteConfig.author}, {year}
      </p>
      <p className="bk-quiet italic">
        Everything runs in your browser. Nothing is tracked.
      </p>
      <p className="bk-quiet italic">
        Set in Fraunces and Source Serif 4 (SIL Open Font Licence 1.1). A few interface pieces are adapted from{" "}
        <a href="https://github.com/isas1/forever-ai-components" className="bk-link" rel="noopener">
          Forever AI Components
        </a>{" "}
        (MIT).
      </p>
    </footer>
  );
}
