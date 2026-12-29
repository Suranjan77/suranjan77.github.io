import { icons, paper } from "@/lib/branding";
import { siteConfig } from "@/lib/site";
import type { Metadata } from "next";
import Link from "next/link";
import "./(site)/site.css";
import "@/components/book/book.css";
import { fontVariables } from "./(site)/fonts";
import Fleuron, { Rule } from "@/components/book/Fleuron";

export const viewport = { themeColor: paper, colorScheme: "light" };

export const metadata: Metadata = {
  title: "Page not found | " + siteConfig.name,
  description: "This page does not exist.",
  robots: { index: false, follow: false },
  icons,
};

/** The 404 page. */
export default function GlobalNotFound() {
  return (
    <html lang="en-GB" className={fontVariables}>
      <body className="min-h-dvh font-sans text-ink">
        <main id="main-content" className="bk-wrap grid min-h-dvh content-center">
          <Rule />
          <div className="bk-title-block" style={{ padding: "4.5rem 0 3.5rem" }}>
            <span className="bk-label">Not found · 404</span>
            <h1 className="bk-h1">Page not found</h1>
            <p className="bk-sub">There&rsquo;s nothing at this address. It may have moved when the site was reorganised.</p>
            <div style={{ margin: "2.25rem 0" }}>
              <Fleuron />
            </div>
            <div className="flex flex-wrap justify-center gap-5">
              <Link href="/" className="bk-btn">
                Go home
              </Link>
              <Link href="/atlas" className="bk-btn">
                Browse all lessons
              </Link>
            </div>
          </div>
          <Rule />
        </main>
      </body>
    </html>
  );
}
