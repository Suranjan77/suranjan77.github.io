import ModeSwitch from "@/features/tidefall/ModeSwitch";
import Link from "next/link";
import { subjects } from "@/content/library";
import { siteConfig } from "@/lib/site";
import Pip from "@/features/companion/Pip";
import { Rule } from "@/components/book/Fleuron";
import CommandPalette from "./CommandPalette";
import NavLink from "./NavLink";
import PartsMenu from "./PartsMenu";

export default function SiteHeader() {
  return (
    <header className="site-header site-chrome bk-head bk-wrap">
      <a href="#main-content" className="bk-btn is-small sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:bg-ground">
        Skip to content
      </a>
      <div className="bk-head-row">
        <Link href="/" className="bk-head-site">{siteConfig.name}</Link>
        <nav aria-label="Main">
          <Link href="/" className="tf-home">Map</Link>
          <NavLink href="/atlas">All lessons</NavLink>
          <PartsMenu>
            <summary>
              Topics
              <svg viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
                <path d="M3 4.5L6 7.5L9 4.5" />
              </svg>
            </summary>
            <div className="topic-menu">
              {subjects.map(subject => (
                <div key={subject.id}>
                  <strong>{subject.title}</strong>
                  <ul>
                    {subject.topics.map(topic => (
                      <li key={topic.id}>
                        <Link href={topic.href} prefetch={false}>{topic.title}</Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </PartsMenu>
          <NavLink href="/about">About</NavLink>
        </nav>
        <div className="bk-head-end">
          <ModeSwitch><Pip /></ModeSwitch>
          <CommandPalette />
        </div>
      </div>
      <Rule />
    </header>
  );
}
