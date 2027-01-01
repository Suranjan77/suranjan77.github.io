// Photographs a Blood lesson without the site, in about five seconds:
//   node scripts/look-at-lesson.mjs parts out.png --input=0.4 --size=1000x460 [--steps=0,0.2,3] [--then=1,2,3] [--marks]
// --input is what the page would send. --then is a second input, so that something moves. --steps are the seconds after that at
// which pictures are taken, side by side. --marks draws each mark with its number.
import { chromium } from "@playwright/test";
import ts from "typescript";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";

const [name, out, ...rest] = process.argv.slice(2);
const option = Object.fromEntries(rest.map(a => { const [k, v] = a.replace(/^--/, "").split("="); return [k, v ?? true]; }));
const numbers = text => String(text).split(",").map(Number), size = (option.size ?? "1000x520").split("x").map(Number);
const script = file => ts.transpileModule(readFileSync(`src/viz/kit/scene/${file}.ts`, "utf8"), { compilerOptions: { module: "ESNext", target: "ES2022" } }).outputText;
const server = createServer((request, reply) => {
  if (request.url.startsWith("/kit/")) { reply.setHeader("content-type", "text/javascript"); reply.end(script(request.url.slice(5))); }
  else if (request.url === "/") { reply.setHeader("content-type", "text/html"); reply.end("<body style='margin:0;background:linear-gradient(#fdf4dd,#f6e3bd);display:inline-flex;flex-wrap:wrap'>"); }
  else try { reply.end(readFileSync("public" + request.url)); } catch { reply.statusCode = 404; reply.end(); }
}).listen(0);
await new Promise(done => server.once("listening", done));
const args = ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"];
const browser = await chromium.launch({ args }).catch(() => chromium.launch({ args, channel: "msedge" })).catch(() => chromium.launch({ args, channel: "chrome" }));
const page = await browser.newPage({ viewport: { width: size[0] * Math.min(3, String(option.steps ?? "0").split(",").length), height: size[1] } });
page.on("console", m => console.log(m.text())); page.on("pageerror", e => { console.error(e.message); process.exitCode = 1; });
await page.goto(`http://localhost:${server.address().port}/`);
await page.evaluate(async ({ name, size, first, then, steps, marks }) => {
  const { makeLight } = await import("/kit/light"), { run, marksOf } = await import("/kit/run");
  const { instance } = await WebAssembly.instantiate(await (await fetch(`/tidefall/lessons/${name}.wasm`)).arrayBuffer(), {});
  const world = run(instance.exports, 65536);
  let ink = world.frame(first, .016), at = 0, begun = performance.now(), frames = 0;
  for (const stop of steps) {
    for (; at < stop - 1e-6; at += 1 / 60, frames++) ink = world.frame(then ?? first, 1 / 60);
    const box = document.createElement("div"), canvas = document.createElement("canvas"); box.style.cssText = `position:relative;width:${size[0]}px;height:${size[1]}px`; canvas.style.cssText = "width:100%;height:100%"; box.append(canvas); document.body.append(box);
    const light = await makeLight(canvas); light.resize(size[0], size[1]); light.load(ink, size); light.draw(false);
    const start = performance.now(); let count = 0; while (light.draw(true)) if (++count % 8 === 0) await new Promise(requestAnimationFrame);
    console.log(`at ${stop} s: ${ink[0]} solids, ${ink[1] / 3} triangles, ${ink[2]} marks, ${ink[3] ? "moving" : "at rest"}, settled in ${Math.round(performance.now() - start)} ms`);
    if (marks) marksOf(ink).forEach((m, i) => { const dot = document.createElement("div"); dot.textContent = `${i}: ${+m.v.toFixed(3)}`; dot.style.cssText = `position:absolute;left:${m.x}px;top:${m.y}px;font:bold 12px monospace;color:#fff;background:#000a;padding:1px 3px`; box.append(dot); });
  }
  if (frames) console.log(`Blood took ${((performance.now() - begun) / frames).toFixed(2)} ms a frame, pictures included`);
}, { name, size, first: numbers(option.input ?? "0"), then: option.then && numbers(option.then), steps: numbers(option.steps ?? "0"), marks: !!option.marks });
await page.screenshot({ path: out, fullPage: true });
await browser.close(); server.close();
