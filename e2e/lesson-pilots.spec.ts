import { expect, test } from "@playwright/test";

test("pilot diagrams stay unobstructed on a narrow phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  for (const path of ["search-algorithms/graphs", "probability/lln-and-clt", "deep-learning/convolutions"]) {
    await page.goto("/atlas/" + path);
    await expect(page.locator("[data-scene-ready]")).toBeVisible();
    await page.locator("figure, [role=grid], .ls-figure").first().scrollIntoViewIfNeeded();
    await expect(page.locator(".pip-slot, .pip-rover")).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  }
});

test("a longer ride survives a reload and can be compared with the shortest", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/atlas/search-algorithms/graphs");
  for (const stop of ["Market", "Museum", "Quay"]) await page.getByRole("button", { name: "Check " + stop }).press("Enter");
  const says = page.locator(".ls-says");
  await expect(says).toContainText("4 links");
  await page.reload();
  await expect(says).toContainText("4 links");
  await page.getByText("See the working", { exact: true }).press("Enter");
  await expect(page.locator(".nb-working")).toContainText("The shortest is College → Park → North → Harbour, with 3 links");
});

test("longer rows narrow the pile, more rows only fill it", async ({ page }) => {
  await page.goto("/atlas/probability/lln-and-clt");
  const plot = page.getByRole("group", { name: /Pile of/ });
  await expect(plot).toHaveAccessibleName(/64 averages, one for each row of 4\. Row 1 is at 0.868 /);
  await page.getByText("More to change").click();
  await page.getByRole("slider", { name: "How many rows" }).press("ArrowRight");
  await expect(plot).toHaveAccessibleName(/80 averages.*Row 1 is at 0.868 /);
  await page.getByRole("button", { name: "Make each row 16 long" }).press("Enter");
  await expect(plot).toHaveAccessibleName(/80 averages, one for each row of 16\. Row 1 is at 1.142 /);
  await expect(page.locator(".ls-says")).toContainText("0.25 minutes");
  await expect(page).toHaveURL(/v.rows=80/);
  await page.reload();
  await expect(plot).toHaveAccessibleName(/80 averages.*Row 1 is at 1.142 /);
});

test("two identical edges give the same score and one edit marks only affected outputs", async ({ page }) => {
  await page.goto("/atlas/deep-learning/convolutions");
  const cell = (name: RegExp) => page.getByRole("gridcell", { name });
  const source = cell(/Source row 2, column 3,/);
  await expect(cell(/Result row 1, column 2, value 3/)).toHaveAttribute("aria-selected", "true");
  await source.dragTo(cell(/Source row 6, column 5,/));
  await expect(cell(/Result row 5, column 4, value 3/)).toHaveAttribute("aria-selected", "true");
  await cell(/Result row 1, column 2,/).press("Enter");
  await page.getByRole("button", { name: "Edit pixels" }).click();
  await cell(/Source row 1, column 4, value 1/).click();
  await expect(cell(/Result row 1, column 2, value 2, changed/)).toHaveCount(1);
  await expect(cell(/changed after the edit/)).toHaveCount(1);
  await expect(page).toHaveURL(/v.brush=/);
  await page.reload();
  await expect(cell(/Result row 1, column 2, value 2/)).toHaveCount(1);
  await expect(cell(/Result row 5, column 4, value 3/)).toHaveCount(1);
});
