import { expect, test } from "@playwright/test";
import { catalogue } from "../src/features/bench/catalogue";
import { entries, topics } from "../src/content/library";

const workbench = Object.values(catalogue);

test("every lesson is linked on the home page and in All lessons", async ({ page }) => {
  for (const path of ["/", "/atlas"]) {
    await page.goto(path);
    const links = page.locator("#lessons ul li a");
    const expected = entries.map(item => item.href);
    expect((await links.evaluateAll(nodes => nodes.map(n => n.getAttribute("href")))).sort()).toEqual(expected.sort());
  }
  const field = page.getByRole("searchbox", { name: "Find a lesson" });
  await field.fill("undo");
  await expect(page.locator("#lessons li a")).toHaveText([/Linked lists/]);
  await field.fill("no-such-result");
  await expect(page.locator("#lessons")).toContainText("No matches");
  await page.getByRole("button", {name: "Clear filters"}).click();
  await expect(field).toBeFocused();
  await expect(page.locator("#lessons li a")).toHaveCount(entries.length);
});

test("find a lesson by its example, then search from there for a maths lesson", async ({ page }) => {
  await page.setViewportSize({width: 360, height: 740});
  await page.goto("/");
  for (const [term, title, path] of [
    ["undo", "Linked lists", "/atlas/data-structures/linked-lists"],
    ["dot product", "Vectors and dot-product similarity", "/atlas/linear-algebra/vectors-and-dot-product"],
  ]) {
    await page.getByRole("button", {name: "Search", exact: true}).click();
    const search = page.getByRole("dialog").getByRole("combobox");
    await search.fill(term);
    await expect(page.getByRole("option").first()).toContainText(title);
    await search.press("Enter");
    await expect(page).toHaveURL(path);
    await expect(page.locator("h1")).toHaveText(title);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  }
});

test("topic menu and the public sitemap cover the entire collection", async ({ page, request }) => {
  await page.goto("/atlas?subject=computing");
  await page.locator(".bk-nav-menu summary").click();
  await expect(page.locator(".topic-menu a")).toHaveCount(topics.length);
  await page.locator(".topic-menu").getByText("Parallel computing", {exact:true}).click();
  await expect(page).toHaveURL("/atlas/parallel-computing");
  await page.getByRole("link", { name: /^One thread per pixel/ }).click();
  await expect(page).toHaveURL("/atlas/parallel-computing/pixel-threads");
  const xml = await (await request.get("/sitemap.xml")).text();
  const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => new URL(m[1]).pathname);
  for (const path of [...topics.map(t => t.href), ...entries.map(l => l.href)]) {
    expect(paths.filter(p => p === path)).toHaveLength(1);
  }
  for (const item of workbench) {
    const path = entries.find(entry => entry.slug === item.slug)!.href;
    const old = "/bench/" + item.slug;
    expect(paths).not.toContain(old);
    const redirect = await (await request.get(old)).text();
    expect(redirect).toContain("noindex");
    expect(redirect).toContain('href="' + path + '"');
    const html = await (await request.get(path)).text();
    expect(html).not.toMatch(/<meta name="robots" content="[^"]*noindex/);
    expect(html).toContain('rel="canonical" href="');
    expect(html).toContain(path + '"');
  }
});

test("a former collection bookmark opens a shareable filter that survives Back", async ({ page }) => {
  await page.goto("/bench");
  await expect(page).toHaveURL("/atlas?subject=computing");
  await expect(page.locator("#lessons li a")).toHaveCount(12);
  const search = page.getByRole("searchbox");
  await search.fill("undo and redo");
  await expect(page.locator("#lessons li a")).toHaveCount(1);
  await expect(page).toHaveURL(/q=undo\+and\+redo/);
  await page.reload();
  await expect(search).toHaveValue("undo and redo");
  await page.locator("#lessons li a").first().click();
  await expect(page.locator("h1")).toHaveText("Linked lists");
  await page.goBack();
  await expect(search).toHaveValue("undo and redo");
  await expect(page.locator("#lessons li a")).toHaveCount(1);
  await expect(page).toHaveURL(/subject=computing/);
  await page.locator("#lessons, main").getByText("Software engineering", { exact: true }).first().click();
  await search.fill("");
  await expect(page.locator("#lessons li a")).toHaveCount(2);
});

test("all five subjects have an example and the former name still finds computing", async ({ page }) => {
  await page.goto("/");
  for (const slug of ["search-trees", "pixel-threads", "svd-low-rank", "convolutions", "rollouts"]) {
    await expect(page.locator('#lessons section > a[href$="/' + slug + '"]')).toBeVisible();
  }
  await expect(page.locator("body")).not.toContainText("Workbench");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  const search = page.getByRole("combobox");
  await search.fill("workbench");
  await expect(page.getByRole("option").first()).toContainText("Computing");
  await search.press("Enter");
  await expect(page).toHaveURL("/atlas?subject=computing");
  await expect(page.locator("#lessons li a")).toHaveCount(12);
});
