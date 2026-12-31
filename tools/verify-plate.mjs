// Multimodal visual & DOM verifier for Next.js plate lessons.
//
// Usage:
//   node tools/verify-plate.mjs --all | <track>/<slug> [more track/slug ...] [--base=http://127.0.0.1:3000] [--steps=1,2,3] [--size=1920x1080] [--tidefall] [--out=_temp/verify]
//
// Captures _temp/verify/<slug>-s<k>.png (with ?step=k&still) for multimodal visual inspection,
// and checks runtime errors, viewport containment, footer collisions, legend visibility, and banned copy.
import { chromium } from "@playwright/test";
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";

const args = process.argv.slice(2);
const opts = {};
const targets = [];
for (const a of args) {
  if (a.startsWith("--")) {
    const [k, v] = a.slice(2).split(/=(.*)/s);
    opts[k] = v ?? true;
  } else {
    targets.push(a);
  }
}
if (opts.all) {
  const registry = await readFile("src/viz/registry.tsx", "utf8");
  targets.push(...Array.from(registry.matchAll(/import\("\.\/([^"]+)\/(?:Explorer|Scene)"\)/g), match => match[1]));
}
if (!targets.length) {
  console.error("Usage: node tools/verify-plate.mjs <track>/<slug> [...] [--base=http://127.0.0.1:3000] [--steps=1,2] [--size=1920x1080] [--tidefall]");
  process.exit(2);
}

const base = String(opts.base ?? "http://127.0.0.1:3000").replace(/\/$/, "");
const [W, H] = String(opts.size ?? "1920x1080").split("x").map(Number);
const outDir = path.resolve(String(opts.out ?? "_temp/verify"));
await mkdir(outDir, { recursive: true });

const BANNED = /\b(plate|engrav\w*|burin|burnish\w*|stippl\w*|hairline|roundel|frontispiece|colophon|folio|observatory|cosmos|galaxy|constellation|amphitheatre|spotlight)\b/i;

function rectsOverlap(a, b, pad = 2) {
  if (!a || !b || a.width === 0 || b.width === 0) return false;
  return !(a.right + pad <= b.left || b.right + pad <= a.left || a.bottom + pad <= b.top || b.bottom + pad <= a.top);
}

let browser = process.env.CHROMIUM_PATH ? await chromium.launch({ executablePath: process.env.CHROMIUM_PATH }) : undefined;
const launchArgs = ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"];
for (const channel of ["chrome", "msedge"]) {
  if (browser) break;
  try {
    browser = await chromium.launch({ channel, headless: true, args: launchArgs });
    break;
  } catch { /* try next */ }
}
if (!browser) browser = await chromium.launch({ headless: true });

let failures = 0;
for (const target of targets) {
  const [track, slug] = target.split("/");
  if (!track || !slug) {
    console.error(`Invalid target "${target}" — expected <track>/<slug>`);
    failures++;
    continue;
  }
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  if (opts.tidefall) {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.addInitScript(() => sessionStorage.setItem("tidefall", "on"));
  }
  const errs = [];
  page.on("console", (m) => {
    if (m.type() === "error" && !/favicon/.test(m.text())) errs.push(`[console] ${m.text()}`);
  });
  page.on("pageerror", (e) => errs.push(`[pageerror] ${e.message}`));

  // Probe step 1 to discover total steps if --steps is omitted
  const firstUrl = `${base}/atlas/${track}/${slug}?step=1&still`;
  await page.goto(firstUrl, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.waitForSelector("[data-scene-ready]", { timeout: 25000 });
  await page.evaluate(() => document.fonts.ready);

  const bayes = slug === "bayes-rule";
  const gradients = slug === "gradients";
  const lab = slug === "svd-low-rank" || slug === "self-attention";
  const examples = await page.locator(".nb-examples a").count();
  const notebook = examples > 0;
  const standalone = notebook || lab || bayes || gradients || slug === "vectors-and-dot-product";
  const totalSteps = notebook ? examples : slug === "self-attention" ? 2 : gradients ? 5 : standalone ? 6 : await page.evaluate(() => document.querySelectorAll(".plate-step-pip").length || 1);
  const stepList = opts.steps
    ? String(opts.steps).split(",").map(Number).filter((n) => n >= 1 && n <= totalSteps)
    : Array.from({ length: totalSteps }, (_, i) => i + 1);

  for (const s of stepList) {
    if (s !== 1) {
      await page.goto(`${base}/atlas/${track}/${slug}?step=${s}&still`, { waitUntil: "domcontentloaded", timeout: 30000 });
      await page.waitForSelector("[data-scene-ready]", { timeout: 25000 });
      await page.evaluate(() => document.fonts.ready);
    }
    if (opts.tidefall) {
      await page.getByRole("button", { name: "Switch to Notebook" }).waitFor();
      await page.locator("g[data-tf][data-painted]:visible").first().waitFor();
    }
    const pngPath = path.join(outDir, `${slug}-s${s}${opts.tidefall ? "-tidefall" : ""}.png`);
    await page.screenshot({ path: pngPath, fullPage: standalone });

    const audit = await page.evaluate(({ bayes, gradients, lab, notebook }) => {
      const box = (sel) => {
        const el = document.querySelector(sel);
        if (!el || el.hasAttribute("hidden")) return null;
        const r = el.getBoundingClientRect();
        return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
      };
      const capEl = document.querySelector('[data-layer="cap"]');
      const figCap = document.querySelector("figure figcaption")?.textContent ?? "";
      const visibleText = [capEl?.textContent ?? "", figCap, document.querySelector(".plate-steps")?.textContent ?? ""].join(" | ");
      return {
        diagram: box(notebook ? ".nb-visual, .ls-figure" : lab ? ".lab-diagram" : bayes ? ".bayes-diagram" : gradients ? ".grad-map-svg" : ".vector-diagram"),
        controls: box(notebook ? ".nb-controls, .ls-below .nb-range, .ls-below > button, .ls-row, .ls > .nb-options, .ls > .nb-range" : lab ? ".lab-controls" : bayes ? ".bayes-rate" : gradients ? ".grad-slider" : ".vector-control"),
        // A draggable slider inside the illustration intentionally shares its bounds.
        figureSlider: notebook ? box('.ls-figure .ls-handle[role="slider"][tabindex="0"]') : null,
        formula: box(notebook ? ".nb-reading, .ls-says" : lab ? ".lab-reading" : bayes ? ".bayes-reading" : gradients ? ".grad-reading" : ".vector-formula, .vector-ranks"),
        references: box(notebook ? ".nb-working summary" : lab ? ".grad-reference summary" : bayes ? ".bayes-reference summary" : gradients ? ".grad-reference summary" : ".vector-reference summary"),
        reset: box(".nb-question button, .ls-ask-does > button:last-child"),
        invalid: /\bNaN\b/.test(document.querySelector(".nb-workbench, .ls")?.textContent ?? ""),
        equations: document.querySelectorAll(".nb-reference .katex").length,
        filter: box(".bayes-frame-switch button"),
        scrollOverflowY: document.documentElement.scrollHeight - window.innerHeight,
        scrollOverflowX: document.documentElement.scrollWidth - window.innerWidth,
        back: box(".plate-back"),
        steps: box(".plate-steps"),
        toggle: box(".plate-lens-toggle"),
        cap: box('[data-layer="cap"]'),
        legend: box(".plate-legend"),
        visibleText,
      };
    }, { bayes, gradients, lab, notebook });

    const issues = [];
    if (!standalone && audit.scrollOverflowY > 2) issues.push(`vertical overflow ${audit.scrollOverflowY}px`);
    if (audit.scrollOverflowX > 0) issues.push(`horizontal overflow ${audit.scrollOverflowX}px`);
    if (standalone) {
      for (const key of ["diagram", "controls", "formula", "references"]) {
        if (key === "controls" && audit.figureSlider?.width && audit.figureSlider.height) continue;
        if (!audit[key]?.width || !audit[key]?.height) issues.push("missing " + key);
      }
      if (rectsOverlap(audit.diagram, audit.controls)) issues.push("control overlaps drawing");
      if (rectsOverlap(audit.diagram, audit.formula)) issues.push("reading overlaps drawing");
    }
    if (notebook) {
      if (!audit.reset || audit.reset.width < 44 || audit.reset.height < 44) issues.push("missing or undersized reset");
      if (audit.invalid) issues.push("invalid numeric reading");
      if (!audit.equations) issues.push("missing rendered equation");
    }
    if (bayes && (!audit.filter || audit.filter.width < 44 || audit.filter.height < 44)) issues.push("filter target below 44 × 44 CSS pixels");
    if (!standalone && !audit.steps) issues.push("missing .plate-steps footer bar");
    if (!standalone && !audit.legend) issues.push("missing visible .plate-legend equations");
    if (rectsOverlap(audit.back, audit.steps)) issues.push("back overlaps steps");
    if (rectsOverlap(audit.toggle, audit.steps)) issues.push("toggle overlaps steps");
    if (rectsOverlap(audit.cap, audit.back)) issues.push("caption overlaps back");
    if (rectsOverlap(audit.cap, audit.toggle)) issues.push("caption overlaps toggle");
    if (rectsOverlap(audit.cap, audit.steps)) issues.push("caption overlaps steps");
    const bannedMatch = audit.visibleText.match(BANNED);
    if (bannedMatch) issues.push(`banned copy word "${bannedMatch[0]}"`);

    const tag = issues.length || errs.length ? "WARN/FAIL" : "OK";
    console.log(`[${tag}] ${track}/${slug} step ${s}/${totalSteps} -> ${path.relative(process.cwd(), pngPath)}${issues.length ? " | " + issues.join("; ") : ""}`);
    if (issues.length) failures++;
  }
  if (errs.length) {
    console.log(`  ERRORS (${slug}):`, errs.join("\n  "));
    failures++;
  }
  await page.close();
}

await browser.close();
process.exit(failures > 0 ? 1 : 0);
