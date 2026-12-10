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
      <p className="italic">An Atlas of the Mathematics of Artificial Intelligence</p>
      <nav aria-label="Colophon">
        <Link href="/">Frontispiece</Link>
        <Link href="/atlas">List of Plates</Link>
        <Link href="/about">About</Link>
        <Link href="/about#privacy">Privacy</Link>
      </nav>
      <p className="bk-script" lang="la">
        del. et sculp. {siteConfig.author}, {year}
      </p>
      <p className="bk-quiet italic">
        Every plate is drawn in your browser by your own hand, cut line by line in one ink. Nothing is tracked.
      </p>
      <p className="bk-quiet italic">
        Set in Bodoni Moda, EB Garamond and Pinyon Script (SIL Open Font Licence 1.1). A few interface pieces are adapted from{" "}
        <a href="https://github.com/isas1/forever-ai-components" className="bk-link" rel="noopener">
          Forever AI Components
        </a>{" "}
        (MIT).
      </p>
    </footer>
  );
}
