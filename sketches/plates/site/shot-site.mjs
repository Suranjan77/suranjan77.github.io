// Screenshots of the site mock, and the one-off paper tile.
//   node sketches/plates/site/shot-site.mjs [--paper] [--pages=home,list,part,lesson] [--settle=ms]
// Serves the repository with sketches/divine/tools/serve.mjs, opens each page in headless Chrome (Edge as fallback) and writes
//   sketches/plates/reports/shots/HS-<page>.png        1280x800, full page
//   sketches/plates/reports/shots/HS-<page>-phone.png  375x812 (device scale 2), full page
// --paper (also run when site/paper.png is missing) generates the seamless 768px laid-paper tile site/paper.png.
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve, ROOT } from '../../divine/tools/serve.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const opt = Object.fromEntries(process.argv.slice(2).map(a => { const [k, v] = a.replace(/^--/, '').split(/=(.*)/s); return [k, v ?? true]; }));
const pages = String(opt.pages || 'home,list,part,lesson').split(',');
const settle = +(opt.settle ?? 3500);
const shots = path.join(here, '../reports/shots');
fs.mkdirSync(shots, { recursive: true });

let browser;
for (const channel of ['chrome', 'msedge']) { try { browser = await chromium.launch({ channel, headless: true }); break; } catch { /* next */ } }
if (!browser) { console.error('no Chrome or Edge found'); process.exit(2); }

// ---------- the paper: tileable value noise, laid lines, chain lines, fibres, a little foxing ----------
if (opt.paper || !fs.existsSync(path.join(here, 'paper.png'))) {
  const pg = await browser.newPage();
  const dataUrl = await pg.evaluate(() => {
    const S = 768, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
    const h = (i, j, s) => { const n = Math.sin(((i % 1024) + 1024) % 1024 * 127.1 + ((j % 1024) + 1024) % 1024 * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); };
    // value noise on a lattice that wraps at period P cells
    const vn = (x, y, cell, s) => { const P = S / cell, fx = x / cell, fy = y / cell, i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
      const H = (ii, jj) => h(((ii % P) + P) % P, ((jj % P) + P) % P, s); return (H(i, j) * (1 - a) + H(i + 1, j) * a) * (1 - b) + (H(i, j + 1) * (1 - a) + H(i + 1, j + 1) * a) * b; };
    const im = g.createImageData(S, S), d = im.data;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const n = vn(x, y, 2, 1) * 0.35 + vn(x, y, 8, 2) * 0.3 + vn(x, y, 48, 3) * 0.4 + vn(x, y, 192, 4) * 0.45;
      const laid = (y % 4 === 0 ? 0.03 : 0) + (x % 64 < 1 ? 0.03 : 0);
      const v = 255 - (n * 9 + laid * 70);
      const k = (y * S + x) * 4; d[k] = v; d[k + 1] = v - 1; d[k + 2] = v - 4; d[k + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    let seed = 7; const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    g.strokeStyle = '#6b5030'; g.lineWidth = 0.6;
    for (let k = 0; k < 520; k++) { const x = R() * S, y = R() * S, a = R() * 6.28, l = 3 + R() * 9; g.globalAlpha = 0.05; for (const [ox, oy] of [[0, 0], [S, 0], [-S, 0], [0, S], [0, -S]]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + Math.cos(a + 0.6) * l * 0.6, y + oy + Math.sin(a + 0.6) * l * 0.6, x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); g.stroke(); } }
    g.fillStyle = '#9a6a34';
    for (let k = 0; k < 5; k++) { const x = R() * S, y = R() * S, r = 1 + R() * 3; g.globalAlpha = 0.05 + R() * 0.06; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    return c.toDataURL('image/png');
  });
  fs.writeFileSync(path.join(here, 'paper.png'), Buffer.from(dataUrl.split(',')[1], 'base64'));
  await pg.close();
  console.log('wrote paper.png');
}

const server = await serve(0);
const base = `http://127.0.0.1:${server.address().port}/sketches/plates/site/`;
let fail = 0;
for (const name of pages) {
  for (const phone of [false, true]) {
    const ctx = await browser.newContext({ viewport: phone ? { width: 375, height: 812 } : { width: 1280, height: 800 }, deviceScaleFactor: phone ? 2 : 1, isMobile: phone, hasTouch: phone });
    const tab = await ctx.newPage(); const errors = [];
    tab.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.text())) errors.push(m.text()); });
    tab.on('pageerror', e => errors.push('[pageerror] ' + e.message));
    tab.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('/favicon.ico')) errors.push(`[http ${r.status()}] ${r.url()}`); });
    await tab.goto(base + name + '.html', { waitUntil: 'load' });
    await tab.evaluate(() => document.fonts.ready);
    if (await tab.$('canvas[data-emblem]')) await tab.waitForFunction(() => document.documentElement.dataset.emblems === 'ready', null, { timeout: 15000 }).catch(() => errors.push('emblems never drew'));
    const hasPlate = await tab.evaluate(() => !!document.getElementById('plate') && !document.getElementById('plate').hidden).catch(() => false);
    if (await tab.$('#plate')) {
      await tab.waitForFunction(() => { const f = document.getElementById('plate'); return f.hidden === false; }, null, { timeout: 4000 }).catch(() => {});
      const live = await tab.evaluate(() => !document.getElementById('plate').hidden);
      if (live) await tab.waitForFunction(() => { const w = document.getElementById('plate').contentWindow; return w && w.sketch && w.sketch.ready; }, null, { timeout: 60000 }).catch(() => errors.push('plate never ready'));
      console.log(`${name}${phone ? ' (phone)' : ''}: plate iframe ${live ? 'LIVE' : 'placeholder'}`);
    }
    await tab.waitForTimeout(settle);
    const out = path.join(shots, `HS-${name}${phone ? '-phone' : ''}.png`);
    await tab.screenshot({ path: out, fullPage: true });
    const w = await tab.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    if (w[0] > w[1]) errors.push(`horizontal overflow: scrollWidth ${w[0]} > ${w[1]}`);
    console.log(out, errors.length ? 'ERRORS:\n  ' + errors.join('\n  ') : 'ok');
    if (errors.length) fail = 1;
    await ctx.close();
  }
}
await browser.close(); server.close();
process.exit(fail);
