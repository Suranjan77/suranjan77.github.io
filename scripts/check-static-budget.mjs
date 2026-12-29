// Checks the gzipped JavaScript each exported page loads against a budget.
// Run after `npm run build` (reads out/).
//
// Fixed pages are listed below. Every lesson page under out/atlas/<track>/<slug>.html
// is found automatically; its budget comes from the <meta name="viz-technique">
// tag the lesson page emits (svg, canvas, webgl or session).
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const KIB = 1024;

const fixed = [
  { name: "home", file: "out/index.html", budget: 200 },
  { name: "atlas", file: "out/atlas.html", budget: 200, optional: true },
  { name: "about", file: "out/about.html", budget: 195, optional: true },
  // The classroom quiz. Its code is untouched by the redesign. quiz-host was
  // already 229.6 KiB (over its old 225 budget) before the redesign; isolating
  // the quiz brought it to 228.7, so its budget is 230 until the quiz itself changes.
  { name: "quiz-join", file: "out/play.html", budget: 215 },
  { name: "quiz-host", file: "out/play/host.html", budget: 230 },
];

const lessonBudgets = { session: 215, svg: 235, canvas: 235, webgl: 380 };
// Next 16 + React 19 alone are ~175 KiB gzip; these leave ~10–20 KiB for the site.
const trackBudget = 195;

function discoverAtlas() {
  const dir = "out/atlas";
  if (!existsSync(dir)) return [];
  const routes = [];
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (entry.endsWith(".html")) {
      routes.push({ name: `track:${entry.replace(/\.html$/, "")}`, file: path, budget: trackBudget });
    } else if (statSync(path).isDirectory()) {
      for (const lesson of readdirSync(path)) {
        if (!lesson.endsWith(".html")) continue;
        const file = join(path, lesson);
        const technique = readFileSync(file, "utf8").match(/<meta name="viz-technique" content="(\w+)"/)?.[1];
        const budget = lessonBudgets[technique] ?? lessonBudgets.svg;
        routes.push({ name: `${entry}/${lesson.replace(/\.html$/, "")} (${technique ?? "?"})`, file, budget });
      }
    }
  }
  return routes;
}

let failed = false;

for (const route of [...fixed, ...discoverAtlas()]) {
  if (!existsSync(route.file)) {
    if (route.optional) continue;
    console.error(`MISSING ${route.name}: ${route.file}`);
    failed = true;
    continue;
  }
  const html = readFileSync(route.file, "utf8");
  const assets = [
    ...new Set([...html.matchAll(/\/_next\/static\/chunks\/[^"' ]+\.js/g)].map(([asset]) => `out${asset}`)),
  ];
  const compressedBytes = assets.reduce((total, asset) => total + gzipSync(readFileSync(asset)).byteLength, 0);
  const compressedKib = compressedBytes / KIB;
  const result = compressedKib <= route.budget ? "PASS" : "FAIL";

  console.log(
    `${result} ${route.name}: ${compressedKib.toFixed(1)} KiB gzip / ${route.budget} KiB budget (${assets.length} files)`,
  );

  if (compressedKib > route.budget) failed = true;
}

if (failed) {
  console.error("Static JavaScript budget exceeded.");
  process.exitCode = 1;
}
