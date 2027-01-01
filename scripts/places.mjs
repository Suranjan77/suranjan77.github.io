// The 61 lessons in the order of the site, with the country of Tidefall that each belongs to.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createRequire } from "node:module";
import ts from "typescript";

const require = createRequire(import.meta.url);
require.extensions[".ts"] = (module, file) => {
  const source = readFileSync(file, "utf8").replaceAll('"@/', '"' + resolve("src").replaceAll("\\", "/") + "/");
  module._compile(ts.transpile(source, { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS }), file);
};
const { subjects } = require("../src/content/library.ts");
export const places = subjects.flatMap((subject, region) => subject.topics.flatMap((topic, quarter) =>
  topic.lessons.map(({ slug }, lane) => ({ slug, name: slug === "chain-rule-computational-graphs" ? "chain_rule" : slug.replaceAll("-", "_"), region, quarter, lane, count: topic.lessons.length }))));
