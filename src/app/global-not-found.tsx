import type { Metadata } from "next";
import Link from "next/link";
import "@/viz/plate/fonts.css";
import "./(site)/site.css";
import "@/components/book/book.css";
import { fontVariables } from "./(site)/fonts";
import Fleuron, { Rule } from "@/components/book/Fleuron";

export const metadata: Metadata = {
  title: "Plate wanting",
  description: "This page does not exist.",
  robots: { index: false, follow: false },
  icons: { icon: [{ url: "/mark.svg", type: "image/svg+xml" }] },
};

/** The 404: a place in the book where a plate should be, and none is bound. */
export default function GlobalNotFound() {
  return (
    <html lang="en-GB" className={fontVariables}>
      <body className="min-h-dvh font-sans text-ink">
        <main id="main-content" className="bk-wrap grid min-h-dvh content-center">
          <Rule />
          <div className="bk-title-block" style={{ padding: "4.5rem 0 3.5rem" }}>
            <span className="bk-label">Not found · 404</span>
            <h1 className="bk-h1">Plate wanting.</h1>
            <p className="bk-sub">No plate is bound at this page. It may have moved when the atlas was re-engraved.</p>
            <div style={{ margin: "2.25rem 0" }}>
              <Fleuron />
            </div>
            <div className="flex flex-wrap justify-center gap-5">
              <Link href="/" className="bk-btn">
                To the frontispiece
              </Link>
              <Link href="/atlas" className="bk-btn">
                Open the List of Plates
              </Link>
            </div>
          </div>
          <Rule />
        </main>
      </body>
    </html>
  );
}
