import { expect, test } from "@playwright/test";

const route = "/atlas/probability/bayes-rule";

test("shows both contributions at entry, switches reference group around the same 9, pins and restores", async ({ page }) => {
  await page.goto(route);
  const reading = page.locator(".bayes-reading");
  await expect(reading).toContainText("9 + 49.5 = 58.5");
  await expect(reading).toContainText("15.38%");
  await expect(page.getByText("Compare the same 9 cases")).toBeVisible();

  const amongAffected = page.getByRole("button", { name: "Among affected" });
  const amongPositives = page.getByRole("button", { name: "Among positives" });
  await expect(amongPositives).toHaveAttribute("aria-pressed", "true");

  await amongAffected.press("Space");
  await expect(amongAffected).toHaveAttribute("aria-pressed", "true");
  await expect(reading).toContainText("9 + 1 = 10");
  await expect(reading).toContainText("90%");

  await amongPositives.click();
  await expect(reading).toContainText("15.38%");

  await page.getByRole("button", { name: "Pin comparison" }).click();
  const prevalence = page.getByRole("slider", { name: "Prevalence" });
  await prevalence.press("ArrowRight");
  await expect(prevalence).toHaveValue("1.1");
  await expect(page.getByText("Pinned · 1% prevalence · test 1")).toBeVisible();

  await expect(page.locator(".bayes-pinned")).toContainText("Now · 1.1%");
  await page.reload();
  await expect(prevalence).toHaveValue("1.1");
  await expect(page.getByText("Pinned · 1% prevalence · test 1")).toBeVisible();

  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(reading).toContainText("15.38%");
  await expect(amongPositives).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("Pinned · 1% prevalence · test 1")).toHaveCount(0);
});

test("supports legacy presets, precise working, repeat and empty group in a narrow touch embed", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 320, height: 780 }, hasTouch: true, reducedMotion: "reduce" });
  const page = await context.newPage();
  for (const [step, expected] of ["15.38%", "15.38%", "15.38%", "15.38%", "81.82%", "76.6%"].entries()) {
    await page.goto(`${route}?embed=1&step=${step + 1}`);
    await expect(page.getByRole("heading", { name: "Bayes' rule", exact: true })).toBeVisible();
    await expect(page.locator(".bayes-reading")).toContainText(expected);
    await expect(page.getByRole("button", { name: "Copy view" })).toBeHidden();
  }

  await page.goto(`${route}?embed=1&prevalence=10`);
  await expect(page.locator(".bayes-reading")).toContainText("66.67%");
  await page.getByText("Expected counts and Bayes’ rule", { exact: true }).tap();
  await expect(page.getByRole("row", { name: "Unaffected 45 855 900" })).toBeVisible();

  await page.getByText("Change the test or try a repeat", { exact: true }).tap();
  await page.getByRole("slider", { name: "False-positive rate" }).press("Home");
  await expect(page.locator(".bayes-reading")).toContainText("100%");

  await page.getByRole("button", { name: "Retest first positives" }).tap();
  await expect(page.locator(".bayes-repeat-banner")).toBeVisible();
  await page.locator(".bayes-repeat-banner").getByRole("button", { name: "Return to one test" }).tap();
  await expect(page.locator(".bayes-repeat-banner")).toHaveCount(0);

  const expandedWidth = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(expandedWidth).toBeLessThanOrEqual(0);

  await page.goto(`${route}?embed=1&prevalence=0&falsePositiveRate=0`);
  await expect(page.locator(".bayes-reading")).toContainText("Undefined");
  await expect(page.getByText("No positives")).toBeVisible();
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
  await frame.getByRole("button", { name: "Among affected" }).click();
  await expect(frame.locator(".bayes-reading")).toContainText("90%");
  await expect(frame.getByRole("button", { name: "Copy view" })).toBeHidden();
});
