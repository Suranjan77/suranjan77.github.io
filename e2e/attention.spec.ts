import { test, expect } from "@playwright/test";

const says = ".ls-says";

test("change what a word pours, change the shares, and meet a shut jug", async ({ page }) => {
  await page.goto("/atlas/llms/self-attention");
  await expect(page.locator("[data-scene-ready=true]")).toBeVisible();
  await page.locator("summary", { hasText: "Change what a word pours" }).click();
  const bench = page.locator(".ls");
  await expect(bench).toContainText("now at (1, 1)");
  await page.getByRole("button", { name: "Keep a copy of this mix" }).click();
  await page.getByRole("group", { name: "Word to change" }).getByRole("button", { name: "Rain" }).click();
  await page.getByRole("slider", { name: "Pours, sideways" }).press("End");
  await expect(bench).toContainText("now at (2, 1)");
  await expect(page.locator(says)).toContainText("50% of “Rain”");
  await page.getByRole("button", { name: "Give Rain three shares to one" }).click();
  await page.reload();
  await page.locator("summary", { hasText: "Change what a word pours" }).click();
  await expect(bench).toContainText("now at (1.5, 0.5)");
  await page.getByRole("group", { name: "Word to change" }).getByRole("button", { name: "glass" }).click();
  await expect(page.locator(says)).toContainText("their jugs stay shut");
  await page.getByRole("slider", { name: "Pours, sideways" }).press("Home");
  await expect(bench).toContainText("now at (1.5, 0.5)");
});

test("the two example links open with later jugs shut and open", async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 320, height: 780 }, hasTouch: true, reducedMotion: "reduce" });
  for (const step of [1, 2]) {
    await page.goto("/atlas/llms/self-attention?embed=1&step=" + step);
    await expect(page.getByRole("button", { name: "Shut the jugs of later words" })).toHaveAttribute("aria-pressed", String(step === 1));
    const glass = page.getByRole("button", { name: /^Mix the cup for glass/ });
    await expect(glass).toHaveAccessibleName(step === 1 ? /jug is shut/ : /comes from this jug/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  }
  await page.close();
});
