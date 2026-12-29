import { expect, test } from "vitest";
import { liveLessons } from "./curriculum";
import { entries, topics } from "./library";
import { matchScore } from "./match";
import { getPaletteEntries } from "@/components/site/paletteEntries";

test("every published lesson has one topic, one address and one exact search result", () => {
  const slugs = liveLessons().map(item => item.slug);
  expect(entries.map(entry => entry.slug).sort()).toEqual(slugs.sort());
  expect(new Set(entries.map(entry => entry.href)).size).toBe(slugs.length);
  const index = getPaletteEntries();
  for (const entry of [...entries, ...topics]) {
    expect(index.filter(item => item.href === entry.href)).toHaveLength(1);
    const ranked = index.map(item => [item.href, matchScore(item.title, item.keywords, entry.title)] as const);
    expect(ranked.sort((a,b) => b[1] - a[1])[0][0]).toBe(entry.href);
  }
});

test.each([
  ["fitness watch", "/atlas/data-structures/arrays"],
  ["undo", "/atlas/data-structures/linked-lists"],
  ["GPU pixels", "/atlas/parallel-computing/pixel-threads"],
  ["shortest path", "/atlas/search-algorithms/graphs"],
  ["shared memory", "/atlas/parallel-computing/shared-memory"],
  ["dot product", "/atlas/linear-algebra/vectors-and-dot-product"],
])("search recognises %s", (term, href) => {
  const item = getPaletteEntries().find(entry => entry.href === href)!;
  expect(matchScore(item.title, item.keywords, term)).toBeGreaterThan(0);
});
