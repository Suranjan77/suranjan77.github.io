import { entries } from "../src/content/library";
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

/** Every URL in the built sitemap, as a path. */
function sitemapPaths(): string[] {
  const xml = readFileSync("out/sitemap.xml", "utf8");
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => new URL(url).pathname);
}

const paths = sitemapPaths();
const lessons = paths.filter((p) => p.split("/").length === 4 && p.startsWith("/atlas/"));
/** Longer sessions have numbered parts where a picture has examples. */
const sessions = new Set(entries.filter(item => item.parts).map(item => item.href));
const quiz = ["/play", "/play/host", "/play/privacy"];

function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

test("the sitemap lists the home page, the atlas and at least one lesson", () => {
  expect(paths).toContain("/");
  expect(paths).toContain("/atlas");
  expect(lessons.length).toBeGreaterThan(0);
});

for (const path of [...new Set([...paths, ...quiz])]) {
  test(`${path} renders without errors and fits a phone`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(path, { waitUntil: "load" });
    if (lessons.includes(path)) await expect(page.locator("[data-scene-ready]")).toBeAttached();
    await expect(page.locator("h1").first()).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, "horizontal overflow at 390px").toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
}

for (const path of lessons) {
  test(`${path} mounts its scene, including with reduced motion`, async ({ browser }) => {
    for (const reducedMotion of ["no-preference", "reduce"] as const) {
      const context = await browser.newContext({ reducedMotion });
      const page = await context.newPage();
      const errors = watchErrors(page);
      await page.goto(path);
      await expect(page.locator("[data-scene-ready]")).toBeAttached({ timeout: 15_000 });
      await expect(page.locator(".lesson-purpose")).toBeVisible();
      await expect(page.locator(".site-header .bk-head-site")).toHaveText("How Computers Work");
      await expect(page.locator(".field-canvas")).toHaveCount(0);
      expect(errors).toEqual([]);
      await context.close();
    }
  });

  if (!sessions.has(path)) test(`${path} opens an example by keyboard, reloads and resets`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(path);
    const bench = page.locator("[data-scene-ready]");
    await expect(bench).toBeVisible({ timeout: 15_000 });
    const fingerprint = () => bench.evaluate(el => [
      el.textContent,
      ...Array.from(el.querySelectorAll("input,select"), input => (input as HTMLInputElement).value),
      ...Array.from(el.querySelectorAll("[aria-pressed]"), button => button.getAttribute("aria-pressed")),
    ]);
    const original = await fingerprint();
    await page.locator(".nb-examples summary").press("Enter");
    await page.locator(".nb-examples a").nth(1).press("Enter");
    await expect(page).toHaveURL(/[?&]step=2/);
    await expect(bench).toBeVisible({ timeout: 15_000 });
    const example = await fingerprint();
    await page.reload();
    await expect(bench).toBeVisible({ timeout: 15_000 });
    expect(await fingerprint()).toEqual(example);
    await bench.getByRole("button", {name: "Reset", exact: true}).press("Enter");
    await expect(page).not.toHaveURL(/[?&]step=/);
    expect(await fingerprint()).toEqual(original);
    const workings = bench.locator("details").last();
    await workings.locator("summary").press("Enter");
    await expect(workings).toHaveAttribute("open", "");
    await page.getByText("Equations & assumptions", { exact: true }).press("Enter");
    await expect(page.locator(".nb-reference .katex").first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test(`${path}?embed=1 hides the site chrome`, async ({ page }) => {
    await page.goto(`${path}?embed=1`);
    await expect(page.locator("[data-scene-ready]")).toBeAttached({ timeout: 15_000 });
    await expect(page.locator("header.site-chrome").first()).toBeHidden();
    await expect(page.locator("footer.site-footer")).toBeHidden();
    await expect(page.locator(".site-chrome:visible")).toHaveCount(0);
    if (await page.locator(".bn-foot").count()) {
      await expect(page.getByRole("button", { name: "Save my work" })).toBeVisible();
    }
  });
}

test("unknown pages show the missing-page heading", async ({ page }) => {
  await page.goto("/no-such-page");
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
});

test("the chart traces a plate's prerequisites on focus", async ({ page }) => {
  await page.goto("/atlas");
  await page.locator('[data-star="self-attention"]').focus();
  await expect(page.getByText(/builds on \d+ earlier lessons?/)).toBeVisible();
  expect(await page.locator(".chart-star.is-lit").count()).toBeGreaterThan(1);
});

test("the command palette finds a lesson", async ({ page }) => {
  await page.goto("/");
  const search = page.getByRole("combobox", {name:"Search lessons, topics and pages"});
  await expect(async () => {
    if (!(await search.isVisible())) await page.keyboard.press("Control+k");
    await expect(search).toBeFocused({timeout: 600});
  }).toPass({timeout: 5000});
  await page.keyboard.type("dot product");
  await expect(page.getByRole("option", {name:/Vectors and dot-product/i})).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/vectors-and-dot-product/);
});
