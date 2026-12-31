import { expect, test } from "@playwright/test";
import { topics } from "../src/content/library";

for (const width of [320, 390, 1366]) {
  test(`Tidefall landmarks and keyboard route at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 768 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const enter = page.getByRole("button", { name: "Switch to Tidefall" });
    const regions = page.getByRole("navigation", { name: "Explore subjects" });
    await expect(regions).toBeHidden();
    await enter.press("Enter");
    await expect(regions).toBeVisible();
    const signs = regions.getByRole("link");
    await expect(signs).toHaveCount(5);
    await expect(page.locator(".tf-scene")).toHaveAttribute("data-ready", "");
    for (const sign of await signs.all()) {
      const box = await sign.boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(44);
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(width);
      await sign.click({ trial: true });
    }
    await expect(page.getByRole("button", { name: /map animation/ })).toBeHidden();
    await regions.getByRole("link", { name: /^Maths/ }).press("Enter");
    await expect(page).toHaveURL(/atlas\?subject=maths$/);
    await expect(page.getByRole("radio", { name: "Maths" })).toBeChecked();
    await page.getByRole("link", { name: "Linear algebra", exact: true }).first().press("Enter");
    await page.getByRole("link", { name: /Eigenvectors/i }).first().press("Enter");
    await expect(page).toHaveURL(/linear-algebra\/eigenvectors$/);
    await expect(page.getByRole("button", { name: "Switch to Notebook" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}

test("switching keeps the computed shelf, share URL and controls, and embeds stay plain", async ({ page }) => {
  await page.goto("/atlas/data-structures/hash-tables?step=1");
  const reading = page.getByRole("group", { name: /code 5410 belongs/ });
  await expect(reading).toHaveAccessibleName(/shelf 0, which holds 8/);
  const enter = page.getByRole("button", { name: "Switch to Tidefall" });
  await enter.click();
  await expect(page).toHaveURL(/\?step=1$/);
  await expect(reading).toHaveAccessibleName(/shelf 0, which holds 8/);
  const multiplier = page.getByRole("slider", { name: /multiply by/ });
  await multiplier.press("ArrowRight");
  await expect(reading).toHaveAccessibleName(/shelf 8.*fullest of the ten shelves holds 2/);
  await expect(page).toHaveURL(/v.times=2/);
  const address = page.url();
  await page.getByRole("button", { name: "Switch to Notebook" }).click();
  await expect(multiplier).toHaveValue("2");
  expect(page.url()).toBe(address);
  await enter.click();
  await page.goto(address + "&embed=1");
  await expect(page.locator(".site-header")).toBeHidden();
  await expect(page.locator("html")).not.toHaveAttribute("data-tidefall");
  await expect(multiplier).toHaveValue("2");
});

test("the map can be stopped and replayed", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Switch to Tidefall" }).click();
  const pause = page.getByRole("button", { name: "Pause map animation" });
  await pause.click();
  const canvas = page.locator(".tf-scene canvas");
  const snapshot = () => canvas.evaluate(node => (node as HTMLCanvasElement).toDataURL());
  const still = await snapshot();
  await page.waitForTimeout(180);
  expect(await snapshot()).toEqual(still);
  await page.getByRole("button", { name: "Play map animation" }).click();
  await expect.poll(async () => (await snapshot()) !== still).toBe(true);
});

for (const topic of topics) {
  test(`Tidefall paints each ${topic.id} lesson on direct entry`, async ({ page }) => {
    const failures: string[] = [];
    page.on("pageerror", e => failures.push(e.message));
    page.on("console", m => {
      if (m.text().includes("Tidefall could not draw")) failures.push(m.text());
    });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.addInitScript(() => sessionStorage.setItem("tidefall", "on"));
    for (const { href, title } of topic.lessons) {
      await test.step(title, async () => {
        await page.goto(href);
        const marks = page.locator("g[data-tf][data-painted]:visible");
        await expect(marks.first()).toBeVisible();
        await expect(marks.locator("image:visible").first()).toBeVisible();
        expect(await marks.evaluateAll(groups => groups.every(g =>
          g.getAttribute("aria-hidden") === "true" && getComputedStyle(g).pointerEvents === "none"
          && !/NaN|Infinity/.test(g.innerHTML)))).toBe(true);
        expect(failures).toEqual([]);
      });
    }
  });
}

test("one bus follows a discovered link and comes to rest at the checked stop", async ({ page }) => {
  await page.goto("/atlas/search-algorithms/graphs");
  await page.getByRole("button", { name: "Switch to Tidefall" }).click();
  const bus = page.locator('g[data-tf="642"]');
  const market = page.getByRole("button", { name: "Check Market" });
  await expect(bus).toBeVisible();
  const start = await bus.boundingBox();
  const stop = await market.boundingBox();
  await market.press("Enter");
  await expect.poll(async () => {
    // Measure the painted chassis. The cast shadow extends to its right.
    const box = (await bus.locator("image").boundingBox())!;
    return Math.abs(box.x + box.width / 2 - stop!.x - stop!.width / 2);
  }).toBeLessThan(1);
  const end = await bus.boundingBox();
  expect(end!.x).toBeGreaterThan(start!.x);
  await page.waitForTimeout(180);
  expect(await bus.boundingBox()).toEqual(end);
  await expect(page.getByRole("button", { name: "Check Museum" })).toBeVisible();
  await page.getByRole("button", { name: "Switch to Notebook" }).click();
  await expect(bus).toBeHidden();
  await expect(page.getByRole("button", { name: "Check Museum" })).toBeVisible();
});

test("missing artwork only falls back for the affected parcels", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/tidefall/paint/44.webp", route => route.abort());
  await page.goto("/atlas/data-structures/hash-tables");
  const missing = page.waitForEvent("requestfailed", request => request.url().endsWith("/paint/44.webp"));
  await page.getByRole("button", { name: "Switch to Tidefall" }).click();
  await missing;
  await expect(page.locator('g[data-tf="602"] image').first()).toBeVisible();
  const label = page.getByRole("button", { name: "Look for 5410" });
  await expect(label.locator("[data-paper]")).toHaveCSS("opacity", "1");
  await page.getByRole("slider", { name: /multiply by/ }).press("ArrowRight");
  await expect(page.getByRole("group", { name: /code 5410 belongs/ })).toHaveAccessibleName(/shelf 8/);
  await expect(label.locator("[data-paper]")).toHaveCSS("opacity", "1");
});

test("a failed scene request leaves the original controls and diagram usable", async ({ page }) => {
  await page.route("**/tidefall/tidefall.wasm*", route => route.abort());
  await page.goto("/atlas/data-structures/hash-tables");
  await page.getByRole("button", { name: "Switch to Tidefall" }).click();
  const label = page.getByRole("button", { name: "Look for 5410" });
  await expect(label.locator("[data-paper]")).toHaveCSS("opacity", "1");
  await page.getByRole("slider", { name: /multiply by/ }).press("ArrowRight");
  await expect(page.getByRole("group", { name: /code 5410 belongs/ })).toHaveAccessibleName(/shelf 8/);
});

test("a cache hit keeps the load on the shelf, a new line costs one trip", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => sessionStorage.setItem("tidefall", "on"));
  await page.goto("/atlas/parallel-computing/pixels?v.read=3");
  const read = page.getByRole("slider", { name: "Pixels read" });
  const receipts = page.locator('g[data-tf="684"][data-painted]');
  const bags = receipts.locator('image[href$="/83.webp"]');
  const beads = receipts.locator('image[href$="/40.webp"]');
  const load = page.locator('g[data-tf="685"][data-painted] image[href$="/94.webp"]');
  await expect(bags).toHaveCount(1);
  await expect(beads).toHaveCount(2);
  await read.press("ArrowRight");
  await expect(beads).toHaveCount(3);
  await expect(bags).toHaveCount(1);
  await expect(load).toHaveCount(0);
  await read.press("ArrowRight");
  await expect(load).toBeVisible();
  await expect(bags).toHaveCount(2);
  await expect(beads).toHaveCount(3);
  await expect(page.getByText("2 trips for 5 pixels", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Switch to Notebook" }).click();
  await expect(read).toHaveValue("5");
  await expect(receipts).toHaveCount(0);
});
