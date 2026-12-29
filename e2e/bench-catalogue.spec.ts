import { test, expect } from "@playwright/test";
import { catalogue } from "../src/features/bench/catalogue";

import { entries } from "../src/content/library";

const lessons = Object.values(catalogue);
function stageOf(lesson: (typeof lessons)[number], id: string) {
  let left = lesson.parts.findIndex(part => part[0] === id), stage = 0;
  while (left >= lesson.chapters[stage][1]) left -= lesson.chapters[stage++][1];
  return stage;
}
const reference = /\b(?:CITY\d+|DSA|HPC|ASE|modules?|lecture|slides|companion|topic \d+|round\d+_\w+|colab)\b/i;

test("search by the problem, then open the matching standalone activity", async ({ page }) => {
  await page.goto("/bench");
  await expect(page).toHaveURL("/atlas?subject=computing");
  const shelf = page.locator("#lessons");
  await expect(shelf.locator("li a")).toHaveCount(entries.filter(item => item.href.match(/data-structures|search-algorithms|parallel-computing|software-systems/)).length);
  await expect(shelf).not.toContainText(reference);
  await shelf.getByRole("searchbox").fill("undo");
  await shelf.getByRole("link", { name: "Linked lists" }).click();
  await expect(page).toHaveURL("/atlas/data-structures/linked-lists");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Linked lists");
});

test("old bookmarks retain the chosen activity", async ({ page }) => {
  for (const [old, slug, hash] of [
    ["dsa/1", "counting-work", "boxes"], ["dsa/2", "arrays", "lost"], ["hpc/6", "shared-memory", "choose"],
  ]) {
    await page.goto("/bench/" + old + "?example=1#" + hash);
    await page.waitForURL(url => url.pathname.replace(/\/$/, "") === entries.find(item => item.slug === slug)!.href);
    expect(new URL(page.url()).search).toBe("?example=1");
    await expect(page.locator(".bn-part")).toHaveAttribute("aria-label", lessons.find(item => item.slug === slug)!.parts.find(part => part[0] === hash)![1]);
  }
});

for (const lesson of lessons) {
  test(lesson.slug + " shows the right purpose on a fresh visit to each bookmark", async ({ page }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width: 375, height: 720 });
    const openings = new Map<string, string>();
    for (const [id, name] of lesson.parts) {
      // A clean document exercises first paint, not just the hashchange handler.
      await page.goto("about:blank");
      await page.goto("/bench/" + lesson.slug + "#" + id);
      const panel = page.locator(".bn-part");
      await expect(panel).toHaveAttribute("aria-label", name);
      const purpose = page.locator(".bn-purpose");
      await expect(purpose).toBeInViewport({ ratio: 1 });
      openings.set(id, await purpose.innerText());
    }
    for (const [id, purpose] of openings) {
      await page.evaluate(to => { location.hash = to; }, id);
      await expect(page.locator(".bn-purpose")).toHaveText(purpose);
    }
  });
}

for (const lesson of lessons) test(lesson.slug + " opens every part at phone and laptop widths", async ({ page }) => {
  test.setTimeout(60_000);
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/bench/" + lesson.slug + "#" + lesson.parts.at(-1)![0]);
  await expect(page.locator(".bn-title h1")).toHaveText(lesson.title);
  await expect(page.locator(".bn-part")).toHaveAttribute("aria-label", lesson.parts.at(-1)![1]);
  const purpose = page.locator(".bn-purpose");
  await expect(purpose).toBeInViewport();
  await expect(page.locator(".bn-part")).toHaveAccessibleDescription(await purpose.innerText());
  for (const width of [320, 1280]) {
    const openings = new Set<string>();
    await page.setViewportSize({ width, height: 800 });
    for (const [id, name] of lesson.parts) {
      // The first step opens with its stage, and every other one from the row below.
      const stage = page.locator(".bn-path button").nth(stageOf(lesson, id));
      if (await stage.getAttribute("aria-current") !== "true") await stage.click();
      const step = page.locator(".bn-steps").getByRole("button", { name, exact: true });
      if (await step.count()) await step.click();
      const panel = page.locator(".bn-part");
      await expect(panel).toHaveAttribute("aria-label", name);
      await expect(panel.locator("h2").first()).toBeVisible();
      await expect(purpose).toBeVisible();
      const opening = await purpose.innerText();
      expect(opening.trim()).not.toBe("");
      expect(opening).not.toMatch(reference);
      expect(openings.has(opening), lesson.slug + "#" + id).toBe(false);
      openings.add(opening);
      await expect(panel).toHaveAccessibleDescription(opening);
      expect(await purpose.evaluate(node => Boolean(node.compareDocumentPosition(
        document.querySelector(".bn-part")!,
      ) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
      expect(await panel.textContent(), lesson.slug + "#" + id).not.toMatch(reference);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), lesson.slug + "#" + id).toBeLessThanOrEqual(width + 1);
    }
  }
  expect(errors).toEqual([]);
});
