// Run node scripts/render-book.mjs after changing the engraving recipes.
// Keep the finished artwork in the export so navigation never reruns the engraver.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import ts from "typescript";

async function moduleUrl(path) {
  const source = await readFile(path, "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
  });
  return "data:text/javascript;base64," + Buffer.from(outputText).toString("base64");
}

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.addScriptTag({
    type: "importmap",
    content: JSON.stringify({ imports: {
      "@/viz/plate/engine/burin.js": await moduleUrl("src/viz/plate/engine/burin.js"),
    } }),
  });
  const images = await page.evaluate(async ([front, emblems, curriculum]) => {
    const { engraveFrontispiece } = await import(front);
    const { engraveEmblem, PIGMENT } = await import(emblems);
    const { tracks } = await import(curriculum);
    function render(cut, width, height, scale) {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      context.scale(scale, scale);
      cut.draw(context, Infinity);
      return canvas.toDataURL("image/webp", 0.92).split(",")[1];
    }
    const hero = engraveFrontispiece();
    const result = {
      frontispiece: render(hero, 2160, 684, 1.8),
      "frontispiece-small": render(hero, 1080, 342, 0.9),
    };
    for (const { id, glyph } of tracks.filter(track => track.glyph)) {
      result[id] = render(engraveEmblem(glyph, PIGMENT[id]), 320, 320, 3.2);
    }
    return result;
  }, await Promise.all([
    moduleUrl("src/components/book/engraveFrontispiece.ts"),
    moduleUrl("src/components/book/emblems.ts"),
    moduleUrl("src/content/curriculum/tracks.ts"),
  ]));
  await mkdir("public/book", { recursive: true });
  for (const [name, data] of Object.entries(images)) {
    await writeFile(`public/book/${name}.webp`, Buffer.from(data, "base64"));
  }
} finally {
  await browser.close();
}
