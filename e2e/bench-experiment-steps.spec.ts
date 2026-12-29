import { expect, test } from "@playwright/test";

test("the order in which alarms are added decides how deep the search goes", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/atlas/data-structures/search-trees");
  const says = page.locator(".ls-says");
  await expect(says).toContainText("7 checks");
  await page.getByRole("button", { name: "Empty the tree" }).click();
  await expect(says).toContainText("The tree is empty");
  for (const hour of ["09:00", "15:00"]) await page.getByRole("button", { name: `Add ${hour}` }).click();
  await page.getByRole("button", { name: "Add 18:00" }).press("Enter");
  await expect(says).toContainText("3 checks: 09:00 → 15:00 → 18:00");
  await page.getByRole("button", { name: "Find 09:00" }).click();
  await expect(says).toContainText("1 check");
  await page.getByRole("button", { name: "Middle one first" }).click();
  await expect(says).toContainText("Three levels is as low as seven alarms can go");
});

test("the first route found can be longer, and near stops first gives the shortest", async ({ page }) => {
  await page.goto("/atlas/search-algorithms/graphs");
  const says = page.locator(".ls-says");
  await expect(page.getByRole("button", { name: "Check Museum" })).toHaveCount(0);
  await page.getByRole("button", { name: "Check Market" }).press("Enter");
  await expect(says).toContainText("From Market you can go on to Museum, 2 links from College");
  for (const stop of ["Museum", "Quay"]) await page.getByRole("button", { name: `Check ${stop}` }).click();
  await expect(says).toContainText("this way takes 4 links");
  await expect(says).toContainText("The dashed green way takes 3 links");
  await page.getByRole("button", { name: "Start again" }).click();
  await expect(says).toContainText("From College you can reach Market and Park");
  await page.getByRole("button", { name: "Near stops first" }).click();
  await expect(says).toContainText("3 links: nothing shorter exists");
});

test("a fault in the very minute of the update still protects the other tills", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/atlas/software-systems/rollouts");
  const says = page.locator(".ls-says");
  const wait = page.getByRole("slider", { name: "Minute when all the others get the update" });
  await expect(says).toContainText("All 100 tills have the fault");
  for (let i = 0; i < 6; i++) await wait.press("ArrowRight");
  await expect(says).toContainText("All 100 tills have the fault");
  await wait.press("ArrowRight");
  await expect(says).toContainText("10 tills have the fault and 90 are safe");
  await wait.press("ArrowRight");
  await expect(says).toContainText("1 min before the others were due");
  const trial = page.getByRole("slider", { name: "Tills in the trial" });
  for (let i = 0; i < 9; i++) await trial.press("Shift+ArrowRight");
  await expect(says).toContainText("The trial was the whole shop");
});

test("the urgent job meets its deadline when the medium job is short or the priority is lent", async ({ page }) => {
  await page.goto("/atlas/software-systems/deadlines");
  const medium = page.getByRole("slider", { name: "Length of the medium job" });
  const says = page.locator(".ls-says");
  await expect(says).toContainText("84 ms: 9 ms late");
  for (let i = 0; i < 9; i++) await medium.press("ArrowLeft");
  await expect(says).toContainText("exactly on time");
  await medium.press("ArrowLeft");
  await expect(says).toContainText("1 ms early");
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await page.getByRole("button", { name: "Lend it the crown" }).click();
  await expect(says).toContainText("24 ms, 51 ms early");
});

test("only a shorter longest queue ends the job earlier", async ({ page }) => {
  await page.goto("/atlas/parallel-computing/workers");
  const says = page.locator(".ls-says");
  await expect(says).toContainText("19 minutes");
  // A file from another queue changes nothing.
  const seven = page.getByRole("slider", { name: "File of 7 minutes" });
  await seven.press("ArrowDown");
  await expect(seven).toHaveAttribute("aria-valuetext", "worker 4");
  await expect(says).toContainText("19 minutes");
  await page.getByRole("slider", { name: "File of 9 minutes" }).press("ArrowDown");
  await expect(says).toContainText("13 minutes");
  await page.goto("/atlas/parallel-computing/workers?step=2");
  await expect(says).toContainText("All four stop after 10 minutes");
});

test("nobody waits once each group wants the same thing", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/atlas/parallel-computing/pixel-threads");
  const says = page.locator(".ls-says");
  await expect(says).toContainText("8 turns are lost");
  for (const [dark, bright] of [[2, 6], [4, 7]]) {
    await page.getByRole("button", { name: `Dark pixel, place ${dark}` }).click();
    await expect(says).toContainText("You are holding a dark pixel");
    await page.getByRole("button", { name: `Bright pixel, place ${bright}` }).press("Enter");
  }
  await expect(says).toContainText("Nobody waits");
  await page.getByRole("button", { name: "Next call" }).click();
  await expect(page.locator(".ls-figure")).toContainText("lighter");
});

test("two sends wait for ever, and one receive lets both letters through", async ({ page }) => {
  await page.goto("/atlas/software-systems/messages");
  await expect(page).toHaveURL(/\/atlas\/parallel-computing\/messages/);
  const says = page.locator(".ls-says");
  await page.getByRole("button", { name: "Let them try" }).click();
  await expect(says).toContainText("Nothing will ever happen");
  await page.getByRole("button", { name: /Plan of machine B/ }).press("Enter");
  await page.getByRole("button", { name: "Let them try" }).click();
  await expect(says).toContainText("The first letter went through");
  await page.getByRole("button", { name: "Second letter" }).click();
  await expect(says).toContainText("Both letters arrived");
});
