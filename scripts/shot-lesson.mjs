// Screenshots of a lesson at each of its steps, on the real GPU, for checking a ported scene.
//
//   node scripts/shot-lesson.mjs /atlas/<track>/<slug> <out-prefix> [--steps=1,2,3] [--base=http://localhost:3000]
//        [--settle=3000] [--mobile] [--reduced] [--show]
//
// Needs a running site (npm run dev). Writes <out-prefix>-s<step>.png, prints each step's p, caption and
// observation log, and exits 1 on a console error or warning, or a scene that never reports ready.
import { chromium } from '@playwright/test';
const [, , path, out, ...rest] = process.argv;
if (!path || !out) { console.error('usage: shot-lesson.mjs /atlas/<track>/<slug> <out-prefix> [--steps=1,2] [--base=url] [--settle=ms] [--mobile] [--reduced] [--show]'); process.exit(2); }
const opt = Object.fromEntries(rest.map(a => { const [k, v] = a.replace(/^--/, '').split(/=(.*)/s); return [k, v ?? true]; }));
const base = String(opt.base ?? 'http://localhost:3000');
const steps = String(opt.steps ?? '1').split(',').map(Number);
const settle = +(opt.settle ?? 3000);
const args = [`--use-angle=${process.platform === 'win32' ? 'd3d11' : 'gl'}`, '--enable-gpu', '--ignore-gpu-blocklist'];
let browser;
for (const channel of ['chrome', 'msedge', 'chromium', undefined]) {
  try { browser = await chromium.launch({ channel, headless: true, args }); break; } catch { /* try the next */ }
}
if (!browser) { console.error('no Chrome, Edge or Chromium found'); process.exit(2); }
const ctx = await browser.newContext({ viewport: opt.mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 }, deviceScaleFactor: opt.mobile ? 2 : 1, isMobile: !!opt.mobile, hasTouch: !!opt.mobile, reducedMotion: opt.reduced ? 'reduce' : 'no-preference' });
const tab = await ctx.newPage();
const errors = [];
tab.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`[${m.type()}] ${m.text().slice(0, 400)}`); });
tab.on('pageerror', e => errors.push('[pageerror] ' + e.message));
let code = 0;
for (const s of steps) {
  await tab.goto(`${base}${path}?step=${s}`);
  const ok = await tab.waitForSelector('[data-scene-ready]', { timeout: 60000, state: 'attached' }).then(() => true, () => false);
  if (!ok) { errors.push(`[harness] step ${s} never ready`); code = 1; }
  await tab.waitForTimeout(settle);
  // --show presses the step card's Show me (guided scenes) and captures the step's goal.
  if (opt.show) { const b = tab.getByRole('button', { name: 'Show me' }); if (await b.count()) { await b.first().click(); await tab.waitForTimeout(settle); } }
  const info = await tab.evaluate(() => ({ ready: window.sketch?.ready, p: window.sketch?.p, fail: !!document.querySelector('.divine-fallback'), cap: document.querySelector('.divine-cap')?.textContent, log: [...document.querySelectorAll('[aria-label="Observation log"] li, [aria-label="Observation log"] p, [aria-label="Observation log"] .font-mono')].map(e => e.textContent).join(' | ').slice(0, 300) }));
  await tab.screenshot({ path: `${out}-s${s}.png` });
  console.log(`step ${s}:`, JSON.stringify(info));
}
const r = await tab.evaluate(() => { const c = document.createElement('canvas').getContext('webgl2'); if (!c) return 'NO WEBGL2'; const d = c.getExtension('WEBGL_debug_renderer_info'); return d ? c.getParameter(d.UNMASKED_RENDERER_WEBGL) : '?'; });
console.log('renderer:', r);
if (errors.length) { console.log(errors.join('\n')); code = 1; }
await browser.close();
process.exit(code);
