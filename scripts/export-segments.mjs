// On Windows the static exporter writes nested route segments with path
// separators. The client requests dot-joined filenames on every platform.
// Retain the originals and only add missing aliases inside the export.
import { copyFileSync, existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, sep } from "node:path";

if (process.platform === "win32") {
  for (const file of readdirSync("out", { recursive: true })) {
    const parts = file.split(sep);
    const start = parts.findIndex(part => part.startsWith("__next."));
    if (start < 0 || start === parts.length - 1 || !file.endsWith(".txt")) continue;
    const alias = join("out", ...parts.slice(0, start), parts.slice(start).join("."));
    if (!existsSync(alias)) copyFileSync(join("out", file), alias);
  }
}

// Keep published links from the previous site working on the static host.
const legacyRoutes = {
  "/visualisations": "/atlas",
  "/concepts": "/atlas#chart-title",
  "/methodology": "/about",
  "/visualisations/attention": "/atlas/llms/self-attention",
  "/visualisations/backpropagation": "/atlas/deep-learning/backpropagation",
  "/visualisations/cnn-feature-maps": "/atlas/deep-learning/convolutions",
  "/visualisations/decision-tree": "/atlas/classical-ml/decision-trees",
  "/visualisations/genetic-algorithm": "/atlas/optimisation/genetic-algorithm",
  "/visualisations/gradient-descent": "/atlas/calculus/gradient-descent-optimisers",
  "/visualisations/k-means": "/atlas/classical-ml",
  "/visualisations/kernel-trick": "/atlas/classical-ml/support-vector-machines",
  "/visualisations/overfitting": "/atlas/classical-ml/bias-variance-overfitting",
  "/visualisations/particle-swarm": "/atlas/optimisation/particle-swarm",
  "/visualisations/pca": "/atlas/linear-algebra",
  "/visualisations/regression-boundary": "/atlas/classical-ml/regression",
  "/visualisations/token-sampling": "/atlas/llms/sampling-and-decoding",
};

for (const [previous, destination] of Object.entries(legacyRoutes)) {
  const [path, fragment] = destination.split("#");
  if (!existsSync(join("out", `${path.slice(1)}.html`))) {
    throw new Error(`Legacy link ${previous} points to a missing export: ${destination}`);
  }
  const hash = fragment ? `#${fragment}` : "";
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Page moved · Noise to Meaning</title>
  <link rel="canonical" href="${path}">
  <script>location.replace(${JSON.stringify(path)} + location.search + (location.hash || ${JSON.stringify(hash)}));</script>
</head>
<body>
  <p>This page has moved. <a href="${destination}">Open the current page</a>.</p>
</body>
</html>
`;
  const exportedPath = join("out", previous.slice(1));
  mkdirSync(exportedPath, { recursive: true });
  writeFileSync(`${exportedPath}.html`, html);
  writeFileSync(join(exportedPath, "index.html"), html);
}
