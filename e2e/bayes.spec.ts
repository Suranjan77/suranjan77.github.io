import { expect, test } from "@playwright/test";

const route = "/atlas/probability/bayes-rule";

test("filters immediately, pins the original mix and restores a shared keyboard change", async ({ page }) => {
  await page.goto(route);
  const filter = page.getByRole("button", { name: "Keep positives" });
  const reading = page.locator(".bayes-reading");
  await expect(reading).toContainText("58.5 all positives");
  await expect(reading).toContainText("15.38%");
  await filter.press("Space");
  await expect(filter).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("49.5 unaffected", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Pin positive mix" }).click();
  const prevalence = page.getByRole("slider", { name: "Prevalence" });
  await prevalence.press("ArrowRight");
  await expect(prevalence).toHaveValue("1.1");
  await expect(page.getByText("Pinned · 1% prevalence · test 1")).toBeVisible();
  await page.reload();
  await expect(prevalence).toHaveValue("1.1");
  await expect(page.getByText("Pinned · 1% prevalence · test 1")).toBeVisible();
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(reading).toContainText("15.38%");
  await expect(filter).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByText("Pinned · 1% prevalence · test 1")).toHaveCount(0);
});

test("supports legacy presets, precise working and an empty selection in a narrow touch embed", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 320, height: 780 }, hasTouch: true, reducedMotion: "reduce" });
  const page = await context.newPage();
  for (const [step, expected] of ["15.38%", "15.38%", "15.38%", "15.38%", "81.82%", "76.6%"].entries()) {
    await page.goto(`${route}?embed=1&step=${step + 1}`);
    await expect(page.getByRole("heading", { name: "Bayes' rule", exact: true })).toBeVisible();
    await expect(page.locator(".bayes-reading")).toContainText(expected);
    await expect(page.getByRole("button", { name: "Copy view" })).toBeHidden();
  }
  await page.goto(`${route}?embed=1&prevalence=10&positives=1`);
  await expect(page.locator(".bayes-reading")).toContainText("66.67%");
  await page.getByText("Expected counts and Bayes’ rule", { exact: true }).tap();
  await expect(page.getByRole("row", { name: "Unaffected 45 855 900" })).toBeVisible();
  await page.getByText("Change the test or try a repeat", { exact: true }).tap();
  await page.getByRole("slider", { name: "False-positive rate" }).press("Home");
  await expect(page.locator(".bayes-reading")).toContainText("100%");
  await page.getByRole("button", { name: "Retest first positives" }).tap();
  await expect(page.getByRole("heading", { name: "Retest the first positives" })).toBeVisible();
  await page.getByRole("button", { name: "Retest first positives" }).tap();
  await expect(page.getByRole("heading", { name: "1,000 observations" })).toBeVisible();
  const expandedWidth = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(expandedWidth).toBeLessThanOrEqual(0);

  await page.goto(`${route}?embed=1&prevalence=0&falsePositiveRate=0&positives=1`);
  await expect(page.locator(".bayes-reading")).toContainText("Undefined");
  await expect(page.getByText("No positives", { exact: true })).toBeVisible();
  const width = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(width).toBeLessThanOrEqual(0);
  await context.close();
});

test("works inside a real iframe", async ({ page }) => {
  await page.route("**/embed-check", (request) => request.fulfill({
    contentType: "text/html",
    body: `<iframe title="Bayes' rule" src="${route}?embed=1&amp;prevalence=10" width="360" height="720"></iframe>`,
  }));
  await page.goto("/embed-check");
  const frame = page.frameLocator("iframe");
  await expect(frame.locator(".bayes-reading")).toContainText("66.67%");
  await frame.getByRole("button", { name: "Keep positives" }).click();
  await expect(frame.getByText("45 unaffected", { exact: true })).toBeVisible();
  await expect(frame.getByRole("button", { name: "Copy view" })).toBeHidden();
});
