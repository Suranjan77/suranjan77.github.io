// One lesson on its own in the Tidefall look, without building the site.
//   node scripts/view-lesson.mjs <slug> [port]                     serves it, and follows every change to the code
//   node scripts/view-lesson.mjs <slug> --shot=out/dir [--play=play.mjs]   photographs it at laptop, wide, phone and reduced motion
// play.mjs exports default async (page, shot) => { ...; await shot("name") } and is run at laptop size.
import { createServer } from "vite";
import { existsSync, mkdirSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const [slug, ...rest] = process.argv.slice(2);
const option = Object.fromEntries(rest.filter(a => a.startsWith("--")).map(a => a.slice(2).split("=")));
const track = readdirSync("src/viz").find(t => existsSync(`src/viz/${t}/${slug}/Explorer.tsx`));
if (!track) throw Error("There is no lesson " + slug);

const stubs = {
  "next/link": `import { createElement } from "react"; export default ({ href, prefetch, replace, scroll, ...rest }) => createElement("a", { href, ...rest });`,
  "next/navigation": `export const useRouter = () => ({ push() {}, replace() {}, prefetch() {}, refresh() {} }); export const usePathname = () => location.pathname; export const useSearchParams = () => new URLSearchParams(location.search);`,
  "next/dynamic": `import { createElement, lazy, Suspense } from "react"; export default load => { const Part = lazy(() => load().then(m => m.default ? m : { default: m })); return props => createElement(Suspense, null, createElement(Part, props)); };`,
};
const entry = `
import "katex/dist/katex.min.css"; import "/src/viz/kit/notebook.css"; import "/src/app/(site)/site.css"; import "/src/components/book/book.css";
import "/src/features/tidefall/tidefall.css"; import "/src/features/tidefall/notes.css";
import { createElement as h } from "react"; import { createRoot } from "react-dom/client";
import Explorer from "/src/viz/${track}/${slug}/Explorer.tsx"; import { getLesson } from "/src/content/curriculum/index.ts"; import { TipSteps } from "/src/viz/kit/Tips.tsx";
const lesson = getLesson("${slug}");
createRoot(document.getElementById("main-content")).render(h("article", { className: "interactive-lesson", "data-track": "${track}" },
  h("section", { className: "nb-page", "data-examples": lesson.steps?.length },
    h("nav", { className: "nb-nav site-chrome" }, h("a", { className: "to-world", href: "#" }, "← Back to the world")), h("h1", null, lesson.title), h("p", { className: "lesson-purpose" }, lesson.purpose),
    h(TipSteps, { steps: (lesson.steps ?? []).map(({ title, prompt, observe }) => ({ title, prompt, observe })) }, h(Explorer)))));`;
const html = `<!doctype html><html lang="en-GB" data-tidefall><head><meta name="viewport" content="width=device-width, initial-scale=1"><script>sessionStorage.setItem("tidefall", "on")</script>
<style>:root{--font-fraunces:Fraunces,Georgia;--font-source-serif:Georgia}</style></head><body class="flex min-h-dvh flex-col font-sans text-ink"><header style="height:59px;background:#111"></header><main id="main-content" class="min-w-0 flex-1"></main><script type="module" src="/@lesson"></script></body></html>`;

const server = await createServer({
  configFile: false, root: resolve("."), publicDir: "public", logLevel: "warn", cacheDir: `node_modules/.vite-lessons/${slug}`,
  resolve: { alias: { "@": resolve("src") } }, define: { "process.env": {} }, oxc: { jsx: { runtime: "automatic" } },
  server: { port: Number(rest.find(a => /^\d+$/.test(a)) ?? 0) || undefined, watch: option.shot ? null : { ignored: ["**/out/**", "**/.next/**", "**/art/**", "**/scripts/data/**", "**/public/**"] } },
  optimizeDeps: { entries: [`src/viz/${track}/${slug}/Explorer.tsx`], include: ["react", "react-dom/client", "react/jsx-runtime", "react/jsx-dev-runtime"] },
  plugins: [{
    name: "one-lesson", enforce: "pre",
    resolveId: id => id in stubs ? "\0" + id : id === "/@lesson" ? "\0lesson" : undefined,
    load: id => id === "\0lesson" ? entry : stubs[id.slice(1)],
    configureServer: s => () => { s.middlewares.use(async (request, reply, next) => request.url.split("?")[0] === "/index.html" || request.url === "/" ? (reply.setHeader("content-type", "text/html"), reply.end(await s.transformIndexHtml("/", html))) : next()); },
  }],
});
await server.listen();
const home = server.resolvedUrls.local[0];
console.log(home);

if (option.shot) {
  const { chromium } = await import("@playwright/test");
  mkdirSync(option.shot, { recursive: true });
  const args = ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"];
  const browser = await chromium.launch({ args }).catch(() => chromium.launch({ args, channel: "msedge" })).catch(() => chromium.launch({ args, channel: "chrome" }));
  const open = async (tag, view, more = {}) => {
    const page = await (await browser.newContext({ viewport: view, ...more })).newPage();
    page.on("pageerror", e => { console.log(tag, "ERROR", e.message.slice(0, 300)); process.exitCode = 1; });
    page.on("console", m => m.type() === "error" && console.log(tag, m.text().slice(0, 300)));
    page.setDefaultTimeout(6000);
    await page.goto(home, { timeout: 30000 });
    await page.locator(".scene[data-ready]").waitFor({ timeout: 15000 }).catch(() => { console.log(tag, "the scene never became ready"); process.exitCode = 1; });
    await page.waitForTimeout(700);
    const shot = name => page.screenshot({ path: `${option.shot}/${tag}-${name}.png` });
    await shot("start");
    console.log(tag, "sideways overflow", await page.evaluate(() => document.documentElement.scrollWidth - innerWidth));
    return [page, shot];
  };
  const [page, shot] = await open("laptop", { width: 1440, height: 900 });
  await Promise.all([
    (async () => option.play && (await import(pathToFileURL(resolve(option.play)))).default(page, shot))(),
    open("wide", { width: 2560, height: 1300 }),
    open("phone", { width: 390, height: 844 }, { isMobile: true, hasTouch: true, deviceScaleFactor: 2 }),
    open("still", { width: 1440, height: 900 }, { reducedMotion: "reduce" }),
  ]);
  await browser.close();
  await server.close();
  process.exit();
}
