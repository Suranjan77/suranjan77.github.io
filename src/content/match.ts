import type { Entry, Subject, Topic } from "./library";

export function searchTerms(entry: Entry, group: Topic, subject: Subject) {
  return [entry.title, entry.slug, entry.purpose, entry.keywords, group.title, subject.title, subject.also, subject.id === "maths" || subject.id === "ai" ? "" : "workbench"].join(" ");
}

/** Treat hyphenated names, typographic apostrophes and accents the same in both search surfaces. */
function normalise(text: string) {
  return text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/['’]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

export function matchScore(title: string, keywords: string, query: string) {
  const term = normalise(query);
  if (!term) return 1;
  const name = normalise(title);
  const text = normalise(keywords);
  let score = name === term ? 30 : name.startsWith(term) ? 12 : 0;
  for (const word of term.split(" ")) {
    if (word === "ai" && !name.split(" ").includes(word) && !text.split(" ").includes(word)) return 0;
    if (name.split(" ").includes(word)) score += 8;
    else if (name.includes(word)) score += 5;
    else if (text.includes(word)) score += 1;
    else return 0;
  }
  return score;
}
