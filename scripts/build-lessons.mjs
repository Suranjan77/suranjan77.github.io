// Builds the Blood lessons: node scripts/build-lessons.mjs [--test] [name ...]. Each one is built beside the stage only, so an unfinished
// neighbour cannot stop it. With --test its Blood tests run first. Needs Blood 0.0.28 and LLVM's wasm-ld.
import { execFile } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { gzipSync } from "node:zlib";

const home = "blood/lessons", out = "public/tidefall/lessons";
const all = readdirSync(home).filter(name => name !== "stage" && existsSync(`${home}/${name}/package.blood`));
const test = process.argv.includes("--test"), wanted = process.argv.slice(2).filter(name => name !== "--test"), names = wanted.length ? wanted : all;
const linker = "C:/Program Files/LLVM/bin/wasm-ld.exe";
const env = { ...process.env, ...(!process.env.BLOOD_WASM_LD && existsSync(linker) && { BLOOD_WASM_LD: linker }) };
mkdirSync(out, { recursive: true });
let failed = false;
const queue = [...names];
const blood = (cwd, ...args) => new Promise((done, fail) => execFile("blood", args, { cwd, env, maxBuffer: 1 << 24 }, (error, stdout, stderr) => error ? fail(new Error(stdout + stderr)) : done(stdout)));
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let name; (name = queue.shift());) {
    const room = `node_modules/.cache/blood-lessons/${name}`, file = `${out}/${name}.wasm`, draft = resolve(`${file}.${process.pid}`), known = name.replaceAll("-", "_");
    try {
      mkdirSync(room, { recursive: true });
      cpSync(`${home}/workspace.blood`, `${room}/workspace.blood`);
      for (const part of ["stage", name]) { rmSync(`${room}/${part}`, { recursive: true, force: true }); cpSync(`${home}/${part}`, `${room}/${part}`, { recursive: true }); }
      if (test) console.log((await blood(room, "test", "--engine", "native", "-k", known)).trim().split("\n").at(-1));
      await blood(room, "build", known, "--target", "wasm32-unknown-unknown", "--emit", "cdylib", "--release", "-o", draft);
      renameSync(draft, file);
      const bytes = readFileSync(file);
      console.log(`${name}: ${(statSync(file).size / 1024).toFixed(1)} KiB, ${(gzipSync(bytes).length / 1024).toFixed(1)} KiB gzip`);
    } catch (error) { failed = true; console.error(`FAIL ${name}\n${error.message}`); }
  }
}));
process.exitCode = failed ? 1 : 0;
