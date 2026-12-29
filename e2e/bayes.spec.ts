import { expect, test } from "@playwright/test";

const route = "/atlas/probability/bayes-rule";

test("the same nine people are a small part of one group and most of the other", async ({ page }) => {
  await page.goto(route);
  const says = page.locator(".ls-says");
  await expect(says).toContainText("15.38%");
  await page.getByRole("button", { name: "People who are ill", exact: true }).press("Space");
  await expect(says).toContainText("90%");
  await page.reload();
  await expect(says).toContainText("90%");
  await page.getByRole("button", { name: "People with a positive result" }).click();
  await page.getByRole("slider", { name: "How common the illness is" }).press("ArrowRight");
  await expect(says).not.toContainText("15.38%");
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(says).toContainText("15.38%");
});

test("examples, a second test and an empty group work in a narrow embed", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 320, height: 780 }, hasTouch: true, reducedMotion: "reduce" });
  const page = await context.newPage(), says = page.locator(".ls-says");
  for (const [i, expected] of ["15.38%", "90%", "48.65%", "47.62%", "81.82%", "76.6%"].entries()) {
    await page.goto(`${route}?embed=1&step=${i + 1}`);
    await expect(says).toContainText(expected);
    await expect(page.getByRole("button", { name: "Copy view" })).toBeHidden();
  }
  await page.goto(`${route}?embed=1&prevalence=10`);
  await page.getByText("More to change").tap();
  await page.getByRole("slider", { name: "Healthy people it gets wrong" }).press("Home");
  await expect(says).toContainText("100%");
  await page.goto(`${route}?embed=1&prevalence=0&falsePositiveRate=0`);
  await expect(says).toContainText("Nobody has a positive result");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await context.close();
});

test("works inside a real iframe", async ({ page }) => {
  await page.route("**/embed-check", request => request.fulfill({
    contentType: "text/html",
    body: `<iframe title="Bayes' rule" src="${route}?embed=1&amp;prevalence=10" width="360" height="720"></iframe>`,
  }));
  await page.goto("/embed-check");
  const frame = page.frameLocator("iframe");
  await expect(frame.locator(".ls-says")).toContainText("66.67%");
  await frame.getByRole("button", { name: "People who are ill", exact: true }).click();
  await expect(frame.locator(".ls-says")).toContainText("90%");
});
