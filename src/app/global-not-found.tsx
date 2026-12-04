import type { Metadata } from "next";
import Link from "next/link";
import "./(site)/site.css";
import { fontVariables } from "./(site)/fonts";
import LostSignal from "@/components/cosmos/LostSignal";

export const metadata: Metadata = {
  title: "Lost signal",
  description: "This page does not exist.",
  robots: { index: false, follow: false },
  icons: { icon: [{ url: "/mark.svg", type: "image/svg+xml" }] },
};

export default function GlobalNotFound() {
  return (
    <html lang="en-GB" className={`dark ${fontVariables}`}>
      <body className="min-h-dvh bg-ground font-sans text-ink antialiased">
        <main id="main-content" className="relative isolate grid min-h-dvh place-items-center overflow-hidden px-6">
          <div className="absolute inset-0 -z-10 opacity-80">
            <LostSignal />
          </div>
          <div className="max-w-prose rounded-card bg-ground/60 px-6 py-8 text-center backdrop-blur-sm">
            <p className="label-mono text-ink-faint">404 · lost signal</p>
            <h1 className="mt-4 font-display text-display text-balance">Nothing resolved here</h1>
            <p className="mt-6 text-ink-muted">This page does not exist, or it moved when the atlas was rebuilt.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/" className="inline-block rounded-pill hairline px-5 py-2 label-mono hover:glow">
                Back to the start
              </Link>
              <Link href="/atlas" className="inline-block rounded-pill hairline px-5 py-2 label-mono hover:glow">
                Open the atlas
              </Link>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
