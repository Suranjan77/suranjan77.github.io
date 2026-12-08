// Headless screenshots of a sketch page, for agents to check their own frames.
//
//   node sketches/divine/tools/shot.mjs <page.html> <out-prefix> [--p=0,0.5,1] [--size=1280x800] [--mobile]
//        [--query=still&w=3] [--settle=2500]
//
// Serves the repository over http on a free localhost port (ES modules do not load from file://),
// opens the page in headless Google Chrome (falls back to Edge) on the real GPU, adds ?fast to the URL,
// waits for window.sketch.ready (or window.refocus's solver), then for each p calls window.sketch.set(p),
// waits --settle ms and writes <out-prefix>-p<p>.png. --mobile uses a 390x844 touch viewport.
// Prints the GPU renderer, the median/p95 of the page's window.__ft frame times when it writes them,
// and any console errors or warnings; exits 1 on an error or if WebGL 2 is missing.
import { chromium } from '@playwright/test';
import path from 'node:path';
import { serve, ROOT } from './serve.mjs';

const [, , page, out, ...rest] = process.argv;
if (!page || !out) { console.error('usage: shot.mjs <page.html> <out-prefix> [--p=..] [--size=WxH] [--mobile] [--query=..] [--settle=ms]'); process.exit(2); }
const opt = Object.fromEntries(rest.map(a => { const [k, v] = a.replace(/^--/, '').split(/=(.*)/s); return [k, v ?? true]; }));
const ps = (typeof opt.p === 'string' ? opt.p : '').split(',').filter(Boolean).map(Number);
const [W, H] = opt.mobile ? [390, 844] : String(opt.size ?? '1280x800').split('x').map(Number);
const settle = +(opt.settle ?? 2500);

const server = await serve(0);
const rel = path.relative(ROOT, path.resolve(page)).split(path.sep).join('/');
const url = `http://127.0.0.1:${server.address().port}/${rel}?fast${typeof opt.query === 'string' ? '&' + opt.query : ''}`;

let browser;
const args = ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'];
for (const channel of ['chrome', 'msedge']) {
  try { browser = await chromium.launch({ channel, headless: true, args }); break; } catch { /* try the next */ }
}
if (!browser) { console.error('no Chrome or Edge found'); server.close(); process.exit(2); }
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: opt.mobile ? 2 : 1, isMobile: !!opt.mobile, hasTouch: !!opt.mobile });
const tab = await ctx.newPage();
const errors = [];
tab.on('console', m => { if ((m.type() === 'error' || m.type() === 'warning') && !/favicon|Failed to load resource/.test(m.text())) errors.push(`[${m.type()}] ${m.text()}`); });
tab.on('pageerror', e => errors.push('[pageerror] ' + e.message));
tab.on('requestfailed', r => errors.push('[requestfailed] ' + r.url()));
tab.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('/favicon.ico')) errors.push(`[http ${r.status()}] ${r.url()}`); });
console.log('url:', url);
await tab.goto(url);
await tab.waitForFunction(() => {
  const s = window.sketch || window.refocus;
  if (!s) return false;
  if (typeof s.ready === 'boolean') return s.ready;
  if (typeof s.ready === 'number') return s.ready >= 47;
  return true;
}, null, { timeout: 120000 }).catch(() => errors.push('[harness] error: page never reported ready (window.sketch.ready)'));
const gl = await tab.evaluate(() => {
  const c = document.createElement('canvas').getContext('webgl2');
  if (!c) return 'NO WEBGL2';
  const d = c.getExtension('WEBGL_debug_renderer_info');
  return (d ? c.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'unknown') + ' | float targets: ' + !!c.getExtension('EXT_color_buffer_float');
});
console.log('renderer:', gl);
for (const p of ps.length ? ps : [null]) {
  if (p !== null) await tab.evaluate(v => (window.sketch || window.refocus)?.set(v), p);
  await tab.waitForTimeout(settle);
  const file = `${out}${p === null ? '' : '-p' + p}.png`;
  await tab.screenshot({ path: file });
  console.log('wrote', file);
}
// frame times: pages that log their draw times in window.__ft report median and p95 here (self-reporting, not a gate)
const ft = await tab.evaluate(() => (Array.isArray(window.__ft) && window.__ft.length ? window.__ft.slice() : null));
if (ft) {
  const s = [...ft].sort((a, b) => a - b);
  const at = f => { const i = f * (s.length - 1), lo = Math.floor(i), hi = Math.ceil(i); return s[lo] + (s[hi] - s[lo]) * (i - lo); };
  console.log(`frame times: median ${at(0.5).toFixed(2)} ms, p95 ${at(0.95).toFixed(2)} ms (${s.length} frames)`);
}
await browser.close();
server.close();
if (errors.length) console.log('CONSOLE:\n' + errors.join('\n'));
if (gl === 'NO WEBGL2' || errors.some(e => /error|pageerror|requestfailed|http 4|http 5/i.test(e))) process.exit(1);
