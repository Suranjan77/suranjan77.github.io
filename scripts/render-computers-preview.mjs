// Run node scripts/render-computers-preview.mjs to refresh the static link preview.
// Use the same local artwork and type on every machine, without loading the site.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const file = path => new URL("../" + path, import.meta.url);
const embed = (path, type) => "data:" + type + ";base64," + readFileSync(file(path)).toString("base64");
const font = name => embed("src/viz/plate/fonts/" + name + "-VF.ttf", "font/ttf");
const thopa = readFileSync(file("public/mark.svg"), "utf8");
const width = 1200;
const height = 630;

// The four successive minutes from the watch in /bench/arrays.
const readings = [43, 35, 51, 47];
const cells = readings.map((steps, index) => `
  <g transform="translate(${722 + index * 96} 324)">
    <rect width="96" height="87" fill="${index === 2 ? "#18594f" : "#fbf5e5"}"
          stroke="#352d25" stroke-width="2"/>
    <text x="48" y="59" class="reading" fill="${index === 2 ? "#fff9e9" : "#28221c"}">${steps}</text>
    <text x="48" y="131" class="index" fill="${index === 2 ? "#18594f" : "#50453b"}">${index}</text>
  </g>`).join("");

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(`<!doctype html>
    <style>
      @font-face { font-family: Title; src: url(${font("BodoniModa")}); font-weight: 400 900 }
      @font-face { font-family: Emphasis; src: url(${font("BodoniModa-Italic")}); font-weight: 400 900 }
      @font-face { font-family: Text; src: url(${font("EBGaramond")}); font-weight: 400 800 }
      body { margin: 0; background: #f1e8d2 url(${embed("public/paper.jpg", "image/jpeg")}) center/cover; background-blend-mode: multiply }
      svg { display: block }
      text { font: 500 30px Text }
      .title { font: 620 93px Title; letter-spacing: -4px; font-variation-settings: 'opsz' 28; stroke: #28221c; stroke-width: .7px }
      .em { font-family: Emphasis; fill: #18594f; stroke: #18594f }
      .reading { font-size: 53px; text-anchor: middle }
      .index { font-size: 32px; text-anchor: middle }
      .tag { font-size: 34px; font-weight: 450 }
    </style>
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <g fill="#28221c">
        <path d="M64 54 H1136 M64 576 H1136" stroke="#28221c" stroke-width="2"/>
        <text x="64" y="184" class="title">How</text>
        <text x="64" y="284" class="title">Computers</text>
        <text x="64" y="384" class="title em">Work.</text>
        <text x="66" y="474" class="tag">Explore algorithms, software and AI</text>
        <text x="66" y="514" class="tag">with examples you can change.</text>
      </g>
      <defs>
        <pattern id="dots" width="24" height="24" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r="1.3" fill="#755435" opacity=".27"/>
        </pattern>
      </defs>
      <rect x="604" y="88" width="533" height="453" fill="url(#dots)"/>
      <g fill="#28221c" text-anchor="end">
        <text x="700" y="378">Steps</text>
        <text x="700" y="455">Index</text>
      </g>
      ${cells}
      <g transform="translate(671 127) rotate(-8 84 84)">
        ${thopa.replace("<svg ", '<svg width="168" height="168" ')}
      </g>
      <path d="M860 202 Q975 191 962 305 m-13 -19 13 19 14 -19" fill="none" stroke="#9d4025" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      <text x="928" y="173" text-anchor="middle" fill="#91361f" style="font-size:39px">Minute 3</text>
    </svg>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: fileURLToPath(file("public/computers-preview.png")) });
} finally {
  await browser.close();
}

