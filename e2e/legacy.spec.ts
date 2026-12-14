import { expect, test } from "@playwright/test";

const routes = [
  ["/visualisations", "/atlas"],
  ["/concepts", "/atlas#chart-title"],
  ["/methodology", "/about"],
  ["/visualisations/attention", "/atlas/llms/self-attention"],
  ["/visualisations/backpropagation", "/atlas/deep-learning/backpropagation"],
  ["/visualisations/cnn-feature-maps", "/atlas/deep-learning/convolutions"],
  ["/visualisations/decision-tree", "/atlas/classical-ml/decision-trees"],
  ["/visualisations/genetic-algorithm", "/atlas/optimisation/genetic-algorithm"],
  ["/visualisations/gradient-descent", "/atlas/calculus/gradient-descent-optimisers"],
  ["/visualisations/k-means", "/atlas/classical-ml"],
  ["/visualisations/kernel-trick", "/atlas/classical-ml/support-vector-machines"],
  ["/visualisations/overfitting", "/atlas/classical-ml/bias-variance-overfitting"],
  ["/visualisations/particle-swarm", "/atlas/optimisation/particle-swarm"],
  ["/visualisations/pca", "/atlas/linear-algebra"],
  ["/visualisations/regression-boundary", "/atlas/classical-ml/regression"],
  ["/visualisations/token-sampling", "/atlas/llms/sampling-and-decoding"],
];

for (const [previous, destination] of routes) {
  test(`previously published path ${previous} opens ${destination}`, async ({ page }) => {
    await page.goto(previous, { waitUntil: "commit" });
    await expect(page).toHaveURL(destination);
    await expect(page.locator("h1").first()).toBeVisible();
  });
}

test("legacy lesson links preserve the embedded example URL", async ({ page }) => {
  const state = "?embed=1&step=2&source=lecture%20notes#working";
  await page.goto(`/visualisations/attention/${state}`, { waitUntil: "commit" });
  await expect(page).toHaveURL(`/atlas/llms/self-attention${state}`);
  await expect(page.locator("[data-scene-ready]")).toBeAttached({ timeout: 15_000 });
  await expect(page.locator("header.site-chrome").first()).toBeHidden();
});

test("an explicit fragment takes precedence over the concept chart anchor", async ({ page }) => {
  await page.goto("/concepts/?source=notes#part-probability", { waitUntil: "commit" });
  await expect(page).toHaveURL("/atlas?source=notes#part-probability");
  await expect(page.locator("#part-probability")).toBeVisible();
});
