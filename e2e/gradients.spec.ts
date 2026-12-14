import { expect, test } from "@playwright/test";

const route = "/atlas/calculus/gradients";

test("turns the cut across east, north, steepest, level and reverse, and persists state", async ({ page }) => {
  await page.goto(route);
  const reading = page.locator(".grad-reading");
  await expect(reading).toContainText("+2");
  await expect(page.getByText("Turn the cut")).toBeVisible();

  await page.getByRole("button", { name: "North (90°)" }).click();
  await expect(reading).toContainText("+4");

  await page.getByRole("button", { name: "Steepest" }).click();
  await expect(reading).toContainText("+4.47");

  await page.getByRole("button", { name: "Level (0)" }).click();
  await expect(reading).toContainText("cancel to zero");

  await page.getByRole("button", { name: "East (0°)" }).click();
  await page.getByRole("button", { name: "Reverse (+180°)" }).click();
  await expect(reading).toContainText("−2");

  const overlayBtn = page.getByRole("button", { name: "Show ∇f overlay" });
  await overlayBtn.press("Space");
  await expect(overlayBtn).toHaveAttribute("aria-pressed", "true");

  await page.reload();
  await expect(overlayBtn).toHaveAttribute("aria-pressed", "true");
  await expect(reading).toContainText("−2");

  await page.getByRole("button", { name: "Saddle · x² − y²" }).click();
  await page.getByRole("button", { name: "Move to (0, 0)" }).click();
  await expect(reading).toContainText("saddle");

  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(reading).toContainText("+2");
  await expect(overlayBtn).toHaveAttribute("aria-pressed", "false");
});

test("supports legacy presets and narrow touch embed without horizontal overflow", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 320, height: 780 }, hasTouch: true, reducedMotion: "reduce" });
  const page = await context.newPage();

  for (const [step, expected] of ["+2", "+4.47", "cancel to zero", "+3.73", "saddle"].entries()) {
    await page.goto(`${route}?embed=1&step=${step + 1}`);
    await expect(page.getByRole("heading", { name: "Partial derivatives and gradients", exact: true })).toBeVisible();
    await expect(page.locator(".grad-reading")).toContainText(expected);
    await expect(page.getByRole("button", { name: "Copy view" })).toBeHidden();
  }

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  await context.close();
});

test("works inside a real iframe", async ({ page }) => {
  await page.route("**/embed-grad", (request) => request.fulfill({
    contentType: "text/html",
    body: `<iframe title="Partial derivatives and gradients" src="${route}?embed=1&amp;x=2&amp;y=0&amp;angle=0" width="360" height="720"></iframe>`,
  }));
  await page.goto("/embed-grad");
  const frame = page.frameLocator("iframe");
  await expect(frame.locator(".grad-reading")).toContainText("+4");
  await frame.getByRole("button", { name: "North (90°)" }).click();
  await expect(frame.locator(".grad-reading")).toContainText("flat at the pin");
  await expect(frame.getByRole("button", { name: "Copy view" })).toBeHidden();
});

test("keeps near-level cuts signed and the ring inside the map", async ({page}) => {
  await page.goto(route + "?angle=333.6");
  const reading = page.locator(".grad-reading");
  await expect(reading).toContainText("+0.01");
  await expect(reading).not.toContainText("cancel to zero");
  await page.getByRole("button",{name:"Level (0)"}).click();
  await page.reload();
  await expect(reading).toContainText("cancel to zero");
  await page.locator("#grad-angle").press("ArrowRight");
  await expect(reading).not.toContainText("cancel to zero");
  await page.goto(route + "?x=2.2&y=2.2&angle=90");
  const ring = page.locator(".grad-handle").first();
  await ring.click({trial:true});
});
