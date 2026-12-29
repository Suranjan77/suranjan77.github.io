import { subjects } from "@/content/library";
import { searchTerms } from "@/content/match";
import type { PaletteEntry } from "./CommandPalette";

let cached: PaletteEntry[] | null = null;

export function getPaletteEntries(): readonly PaletteEntry[] {
  if (cached) return cached;
  cached = [
    { title: "All lessons", href: "/atlas", mark: "", overview: true, hint: "Directory", keywords: "contents chart list topics" },
    { title: "Computing", href: "/atlas?subject=computing", mark: "", overview: true, hint: "Subject", keywords: "workbench programming code computing experiments" },
    ...subjects.flatMap(subject => subject.topics.flatMap(topic => [
      { title: topic.title, href: topic.href, mark: "", overview: true, hint: subject.title, keywords: subject.title + " " + subject.also },
      ...topic.lessons.map(item => ({
        title: item.title, href: item.href, mark: "", hint: topic.title,
        keywords: searchTerms(item, topic, subject),
      })),
    ])),
    { title: "Arrays in a fitness watch", href: "/#watch", mark: "", hint: "Example", keywords: "steps minutes index" },
    { title: "Predicting a value with a line", href: "/#predict", mark: "", hint: "Example", keywords: "regression machine learning mean squared error" },
    { title: "About", href: "/about", mark: "", hint: "Page", keywords: "method privacy licence embedding credits" },
  ];
  return cached;
}
