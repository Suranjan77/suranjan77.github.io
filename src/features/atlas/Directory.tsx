"use client";

import Link from "next/link";
import { useRef, useSyncExternalStore } from "react";
import Emblem from "@/components/book/Emblem";
import type { Subject } from "@/content/library";
import { inSubject } from "@/content/subject";
import { matchScore, searchTerms } from "@/content/match";
import styles from "./directory.module.css";

function subscribe(refresh: () => void) {
  window.addEventListener("popstate", refresh);
  window.addEventListener("filterschange", refresh);
  return () => {
    window.removeEventListener("popstate", refresh);
    window.removeEventListener("filterschange", refresh);
  };
}

function filterBy(subject: string, query: string) {
  const url = new URL(location.href);
  if (subject) url.searchParams.set("subject", subject);
  else url.searchParams.delete("subject");
  if (query) url.searchParams.set("q", query);
  else url.searchParams.delete("q");
  if (url.hash.startsWith("#part-")) url.hash = "";
  history.replaceState(null, "", url);
  window.dispatchEvent(new Event("filterschange"));
}

export default function Directory({ subjects }: { subjects: Subject[] }) {
  const search = useSyncExternalStore(subscribe, () => location.search, () => "");
  const params = new URLSearchParams(search);
  const wanted = params.get("subject") ?? "";
  // An older link may ask for computing, which is now three subjects.
  const selected = subjects.some(s => inSubject(s, wanted)) ? wanted : "";
  const query = params.get("q") ?? "";
  const field = useRef<HTMLInputElement>(null);
  const filtered = subjects.filter(s => inSubject(s, selected)).map(s => ({
    ...s,
    topics: s.topics.map(t => ({
      ...t,
      lessons: t.lessons.filter(l => !query.trim() || matchScore(l.title,
        searchTerms(l, t, s), query)),
    })).filter(t => t.lessons.length),
  })).filter(s => s.topics.length);
  const count = filtered.flatMap(s => s.topics).reduce((n, t) => n + t.lessons.length, 0);
  const options = [{ id: "", short: "All" }, ...subjects];

  return (
    <section className={styles.directory} aria-labelledby="library-title" id="lessons">
      <div className={styles.tools}>
        <div>
          <h1 id="library-title">All lessons</h1>
          <p>Search for a familiar task or a technical term. Each lesson starts with a working example.</p>
        </div>
        <div className={styles.find}>
          <label htmlFor="lookup">Find a lesson</label>
          <input id="lookup" type="search" ref={field} value={query}
            placeholder="Try bus routes or vectors"
            onChange={event => filterBy(selected, event.target.value)} />
        </div>
        <fieldset className={styles.filters}>
          <legend className="sr-only">Choose a subject</legend>
          {options.map(s => <label key={s.id}>
            <input className="sr-only" type="radio" name="subject" checked={selected === s.id} onChange={() => filterBy(s.id, query)} />
            <span>{s.short}</span>
          </label>)}
        </fieldset>
        <p className={styles.numbers} role="status">
          {count ? `${count} ${count === 1 ? "lesson" : "lessons"}${selected === "computing" ? " in computing" : ""}` : "No matches. Try a shorter word or clear the filters."}
          {(query || selected) && <button type="button" onClick={() => {
            filterBy("", ""); field.current?.focus();
          }}>Clear filters</button>}
        </p>
      </div>
      {filtered.map(s => (
        <div key={s.id} className={styles.subject} data-region={s.id}>
          <h2>{s.title}</h2>
          <div className={styles.grid}>
            {s.topics.map(topic => (
              <section key={topic.id} className={styles.topic} aria-labelledby={"part-" + topic.id}>
                <Emblem track={topic.id} label="" />
                <div>
                  <h3 id={"part-" + topic.id}><Link href={topic.href} prefetch={false}>{topic.title}</Link></h3>
                  <ul>
                    {topic.lessons.map(entry => (
                      <li key={entry.slug}>
                        <Link href={entry.href} prefetch={false} aria-label={entry.title} aria-describedby={"about-" + entry.slug + " effort-" + entry.slug}>
                          <span className={styles.name}>
                            <span>{entry.title}</span>
                            <span id={"effort-" + entry.slug} className={styles.effort}>
                              {entry.parts ? entry.parts + " parts, with Python" : entry.minutes + " min"}
                            </span>
                          </span>
                          <small id={"about-" + entry.slug}>{entry.purpose}</small>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </section>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}
