import Link from "next/link";
import { lessonPath, lessons, orderedTracks, trackPath } from "@/content/curriculum";
import { siteConfig } from "@/lib/site";
import CommandPalette, { type PaletteEntry } from "./CommandPalette";
import NavLink from "./NavLink";
import { SiteMark } from "./Wordmark";

function paletteEntries(): PaletteEntry[] {
  const trackTitle = new Map(orderedTracks.map((t) => [t.id, t.title]));
  return [
    ...orderedTracks.map((track) => ({
      title: track.title,
      href: trackPath(track.id),
      track: track.id,
      hint: "Track",
      keywords: `${track.tagline} ${track.id}`.toLowerCase(),
    })),
    ...lessons.map((lesson) => ({
      title: lesson.title,
      href: lesson.status === "live" ? lessonPath(lesson) : trackPath(lesson.track),
      track: lesson.track,
      hint: trackTitle.get(lesson.track) ?? "",
      keywords: `${lesson.question} ${lesson.tags.join(" ")} ${trackTitle.get(lesson.track)}`.toLowerCase(),
      planned: lesson.status !== "live",
    })),
    { title: "The atlas", href: "/atlas", hint: "Page", keywords: "map star chart all lessons" },
    { title: "About", href: "/about", hint: "Page", keywords: "about method privacy licence embedding credits" },
    { title: "Classroom quiz", href: "/play", hint: "Page", keywords: "quiz play class students teacher" },
  ];
}

export default function SiteHeader() {
  return (
    <header className="site-header site-chrome sticky top-0 z-40 border-b border-line bg-ground/80 backdrop-blur-md">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-pill focus:bg-accent focus:px-4 focus:py-2 focus:text-void"
      >
        Skip to content
      </a>
      <div className="mx-auto flex h-header max-w-page items-center gap-2 px-4 sm:px-6">
        <Link href="/" className="mr-auto flex min-h-9 items-center gap-2.5 sm:mr-4" aria-label={`${siteConfig.name}, home`}>
          <SiteMark />
          <span className="font-display text-xl leading-none tracking-tight">{siteConfig.name}</span>
        </Link>
        <nav aria-label="Main" className="hidden items-center md:flex md:mr-auto">
          <NavLink href="/atlas">Atlas</NavLink>
          <details className="group relative">
            <summary className="flex min-h-9 list-none items-center gap-1 px-2.5 text-sm text-ink-muted transition-colors hover:text-ink [&::-webkit-details-marker]:hidden">
              Tracks
              <svg viewBox="0 0 12 12" className="size-3 transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <path d="M3 4.5L6 7.5L9 4.5" />
              </svg>
            </summary>
            <ul className="absolute left-0 top-full mt-2 grid w-72 gap-0.5 rounded-card hairline bg-surface p-2 shadow-2xl">
              {orderedTracks.map((track) => (
                <li key={track.id} data-track={track.id}>
                  <Link href={trackPath(track.id)} className="flex items-center gap-3 rounded-[4px] px-3 py-2 text-sm text-ink-muted hover:bg-raised hover:text-ink">
                    <span className="size-2 rounded-pill bg-accent" aria-hidden="true" />
                    {track.title}
                  </Link>
                </li>
              ))}
            </ul>
          </details>
          <NavLink href="/about">About</NavLink>
          <a href="/play" className="inline-flex min-h-9 items-center px-2.5 text-sm text-ink-muted transition-colors hover:text-ink">
            Classroom quiz
          </a>
        </nav>
        <CommandPalette entries={paletteEntries()} />
        <details className="group relative md:hidden">
          <summary className="grid size-9 list-none place-items-center rounded-pill hairline text-ink-muted [&::-webkit-details-marker]:hidden" aria-label="Menu">
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" className="group-open:hidden" />
              <path d="M6 6l12 12M18 6L6 18" className="hidden group-open:block" />
            </svg>
          </summary>
          <nav aria-label="Main" className="absolute right-0 top-full mt-2 grid w-64 gap-0.5 rounded-card hairline bg-surface p-2 shadow-2xl">
            <Link href="/atlas" className="rounded-[4px] px-3 py-2.5 text-sm hover:bg-raised">
              Atlas
            </Link>
            {orderedTracks.map((track) => (
              <Link key={track.id} href={trackPath(track.id)} data-track={track.id} className="flex items-center gap-3 rounded-[4px] px-3 py-2 text-sm text-ink-muted hover:bg-raised hover:text-ink">
                <span className="size-2 rounded-pill bg-accent" aria-hidden="true" />
                {track.title}
              </Link>
            ))}
            <Link href="/about" className="rounded-[4px] px-3 py-2.5 text-sm hover:bg-raised">
              About
            </Link>
            <a href="/play" className="rounded-[4px] px-3 py-2.5 text-sm hover:bg-raised">
              Classroom quiz
            </a>
          </nav>
        </details>
      </div>
    </header>
  );
}
