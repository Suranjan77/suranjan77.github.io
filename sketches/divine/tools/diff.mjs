// Compare two PNG screenshots in headless Chrome via createImageBitmap on a 2D canvas.
// Prints per-channel MAD (0..255) and share of pixels differing by > 8 in any channel.
// Exits 0 if max-channel MAD < 1.0 and >8 share < 0.5%, else exits 1.
//
// Usage: node sketches/divine/tools/diff.mjs <a.png> <b.png> [--max-mad=1.0] [--max-over8=0.5]
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const [, , fileA, fileB, ...rest] = process.argv;
if (!fileA || !fileB) {
  console.error('usage: node sketches/divine/tools/diff.mjs <a.png> <b.png> [--max-mad=1.0] [--max-over8=0.5]');
  process.exit(2);
}
const opt = Object.fromEntries(rest.map(a => { const [k, v] = a.replace(/^--/, '').split(/=(.*)/s); return [k, v ?? true]; }));
const maxMadLim = +(opt['max-mad'] ?? 1.0);
const maxOver8Lim = +(opt['max-over8'] ?? 0.5);

const b64A = fs.readFileSync(path.resolve(fileA)).toString('base64');
const b64B = fs.readFileSync(path.resolve(fileB)).toString('base64');

let browser;
for (const channel of ['chrome', 'msedge']) {
  try { browser = await chromium.launch({ channel, headless: true }); break; } catch {}
}
if (!browser) { console.error('no Chrome or Edge found'); process.exit(2); }

const page = await browser.newPage();
const res = await page.evaluate(async ([a64, b64]) => {
  async function decode(b64) {
    const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    const bmp = await createImageBitmap(new Blob([bin], { type: 'image/png' }), {
      colorSpaceConversion: 'none', premultiplyAlpha: 'none'
    });
    const c = document.createElement('canvas');
    c.width = bmp.width; c.height = bmp.height;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(bmp, 0, 0);
    return { w: bmp.width, h: bmp.height, data: ctx.getImageData(0, 0, bmp.width, bmp.height).data };
  }
  const A = await decode(a64), B = await decode(b64);
  if (A.w !== B.w || A.h !== B.h) return { mismatch: `${A.w}x${A.h} vs ${B.w}x${B.h}` };
  const n = A.w * A.h, da = A.data, db = B.data;
  let sr = 0, sg = 0, sb = 0, sa = 0, over8 = 0;
  for (let i = 0; i < da.length; i += 4) {
    const dr = Math.abs(da[i] - db[i]);
    const dg = Math.abs(da[i + 1] - db[i + 1]);
    const dB = Math.abs(da[i + 2] - db[i + 2]);
    const dA = Math.abs(da[i + 3] - db[i + 3]);
    sr += dr; sg += dg; sb += dB; sa += dA;
    if (dr > 8 || dg > 8 || dB > 8 || dA > 8) over8++;
  }
  return { w: A.w, h: A.h, n, mad: [sr / n, sg / n, sb / n, sa / n], over8, over8Pct: (over8 / n) * 100 };
}, [b64A, b64B]);

await browser.close();

if (res.mismatch) {
  console.error(`dimension mismatch: ${res.mismatch}`);
  process.exit(1);
}
const [mr, mg, mb, ma] = res.mad;
const worstMad = Math.max(mr, mg, mb, ma);
const pass = worstMad < maxMadLim && res.over8Pct < maxOver8Lim;
console.log(
  `${path.basename(fileA)} vs ${path.basename(fileB)} (${res.w}x${res.h}): ` +
  `MAD R=${mr.toFixed(4)} G=${mg.toFixed(4)} B=${mb.toFixed(4)} A=${ma.toFixed(4)} (max=${worstMad.toFixed(4)}) | ` +
  `>8: ${res.over8Pct.toFixed(4)}% (${res.over8}/${res.n}) -> ${pass ? 'PASS' : 'FAIL'}`
);
process.exit(pass ? 0 : 1);
