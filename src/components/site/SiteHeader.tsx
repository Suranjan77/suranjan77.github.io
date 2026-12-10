import Link from "next/link";
import { lessonPath, lessons, orderedTracks, trackPath } from "@/content/curriculum";
import { plateRange } from "@/content/curriculum/plates";
import { siteConfig } from "@/lib/site";
import { Rule } from "@/components/book/Fleuron";
import CommandPalette, { type PaletteEntry } from "./CommandPalette";
import NavLink from "./NavLink";
import PartsMenu from "./PartsMenu";

function paletteEntries(): PaletteEntry[] {
  const trackTitle = new Map(orderedTracks.map((t) => [t.id, t.title]));
  return [
    ...orderedTracks.map((track) => ({
      title: track.title,
      href: trackPath(track.id),
      track: track.id,
      mark: "",
      hint: "Topic",
      keywords: `${track.tagline} ${track.id}`.toLowerCase(),
    })),
    ...lessons.map((lesson) => ({
      title: lesson.title,
      href: lesson.status === "live" ? lessonPath(lesson) : trackPath(lesson.track),
      track: lesson.track,
      mark: "",
      hint: trackTitle.get(lesson.track) ?? "",
      keywords: `${lesson.question} ${lesson.tags.join(" ")} ${trackTitle.get(lesson.track)}`.toLowerCase(),
      planned: lesson.status !== "live",
    })),
    { title: "All lessons", href: "/atlas", mark: "", hint: "Page", keywords: "contents chart all lessons list topics" },
    { title: "About", href: "/about", mark: "", hint: "Page", keywords: "about method privacy licence embedding credits" },
  ];
}

/** The site header: name, navigation and search. */
export default function SiteHeader() {
  return (
    <header className="site-header site-chrome bk-head bk-wrap">
      <a
        href="#main-content"
        className="bk-btn is-small sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:bg-ground"
      >
        Skip to content
      </a>
      <div className="bk-head-row">
        <Link href="/" className="bk-head-site">
          {siteConfig.name}
        </Link>
        <nav aria-label="Main">
          <NavLink href="/atlas">All lessons</NavLink>
          <PartsMenu>
            <summary>
              Topics
              <svg viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
                <path d="M3 4.5L6 7.5L9 4.5" />
              </svg>
            </summary>
            <ul>
              {orderedTracks.map((track) => (
                <li key={track.id} data-track={track.id}>
                  <Link href={trackPath(track.id)}>
                    <span className="bk-nav-title">{track.title}</span>
                    <span className="bk-label bk-quiet">{plateRange(track.id)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </PartsMenu>
          <NavLink href="/about">About</NavLink>
        </nav>
        <div className="bk-head-end">
          <CommandPalette entries={paletteEntries()} />
        </div>
      </div>
      <Rule />
    </header>
  );
}
