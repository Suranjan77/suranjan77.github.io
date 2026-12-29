import { expect, test } from "@playwright/test";

const path = "/atlas/calculus/gradient-descent-optimisers";

test("Thopa gives a tip when asked, and the picture changes only after Show me", async ({ page }) => {
  await page.goto(path);
  await page.locator("[data-scene-ready]").waitFor();
  const ask = page.getByRole("button", { name: "Ask Thopa for a tip" }), line = page.locator(".ls-ask");
  await ask.press("Enter");
  await expect(line).toContainText("Something to try: Stuck on flat ground");
  await expect(page).not.toHaveURL(/step=/);
  await page.getByRole("button", { name: "Show me" }).click();
  await expect(page).toHaveURL(/step=2/);
  await expect(page.locator(".ls-says")).toContainText("The steps are tiny");
  await page.getByRole("button", { name: "What should I see?" }).click();
  await expect(line).toContainText("The steps have become tiny");
  await page.getByRole("button", { name: "Another tip" }).click();
  await expect(line).toContainText("Momentum rolls on");
  await page.keyboard.press("Escape");
  await expect(ask).toBeFocused();
  await page.goBack();
  await expect(page).not.toHaveURL(/step=/);
  await expect(page.locator(".ls-says")).toContainText("the next step goes right");
});

test("now and then he offers a tip himself, never twice after he was sent away", async ({ page }) => {
  await page.clock.install();
  await page.goto(path);
  await page.locator("[data-scene-ready]").waitFor();
  const offer = page.getByText("Something to try:");
  for (let i = 0; i < 6; i++) await page.getByRole("button", { name: "Take a step" }).click();
  await expect(offer).toHaveCount(0);
  await page.clock.fastForward(4000);
  await expect(offer).toBeVisible();
  await page.getByRole("button", { name: "Close the tip" }).click();
  for (let i = 0; i < 6; i++) await page.getByRole("button", { name: "Take a step" }).click();
  await page.clock.fastForward(60_000);
  await expect(offer).toHaveCount(0);
});

test("he keeps quiet with Calmer Thopa and in an embedded lesson", async ({ page }) => {
  await page.goto("/about");
  await page.getByLabel(/Calmer Thopa/).check();
  await page.clock.install();
  await page.goto(path);
  await page.locator("[data-scene-ready]").waitFor();
  await page.clock.fastForward(60_000);
  await expect(page.getByText("Something to try:")).toHaveCount(0);
  await page.goto(path + "?embed=1");
  await page.locator("[data-scene-ready]").waitFor();
  await expect(page.getByRole("button", { name: "Ask Thopa for a tip" })).toBeHidden();
});
