import Link from "next/link";
import { orderedTracks, trackPath } from "@/content/curriculum";
import StarDivider from "@/components/cosmos/StarDivider";
import { siteConfig } from "@/lib/site";
import { SiteMark } from "./Wordmark";

export default function SiteFooter() {
  return (
    <footer className="site-footer site-chrome mt-24 border-t border-line bg-void/60">
      <div className="mx-auto max-w-page px-4 py-14 sm:px-6">
        <StarDivider className="mb-12" />
        <div className="grid gap-10 sm:grid-cols-[1.4fr_1fr_1fr]">
          <div className="max-w-sm">
            <Link href="/" className="flex items-center gap-2.5">
              <SiteMark />
              <span className="font-display text-xl">{siteConfig.name}</span>
            </Link>
            <p className="mt-4 text-sm text-ink-muted">{siteConfig.shortDescription}. Every visualisation runs in your browser; nothing is tracked.</p>
          </div>
          <nav aria-label="Tracks">
            <h2 className="label-mono text-ink-faint">Tracks</h2>
            <ul className="mt-4 grid gap-2 text-sm">
              {orderedTracks.map((track) => (
                <li key={track.id} data-track={track.id}>
                  <Link href={trackPath(track.id)} className="inline-flex items-center gap-2 text-ink-muted hover:text-ink">
                    <span className="size-1.5 rounded-pill bg-accent" aria-hidden="true" />
                    {track.title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-label="Site">
            <h2 className="label-mono text-ink-faint">Site</h2>
            <ul className="mt-4 grid gap-2 text-sm text-ink-muted">
              <li>
                <Link href="/atlas" className="hover:text-ink">
                  The atlas
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-ink">
                  About
                </Link>
              </li>
              <li>
                <Link href="/about#privacy" className="hover:text-ink">
                  Privacy
                </Link>
              </li>
              <li>
                <a href="/play" className="hover:text-ink">
                  Classroom quiz
                </a>
              </li>
              <li>
                <a href="/play/privacy" className="hover:text-ink">
                  Quiz privacy
                </a>
              </li>
            </ul>
          </nav>
        </div>
        <p className="mt-12 text-xs text-ink-faint">
          © {siteConfig.author}. Animated ornaments adapted from{" "}
          <a href="https://github.com/isas1/forever-ai-components" className="underline hover:text-ink-muted">
            Forever AI Components
          </a>{" "}
          (MIT).
        </p>
      </div>
    </footer>
  );
}
