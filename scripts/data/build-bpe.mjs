// Byte-pair encoding over the site's own writing: every string literal in src/content/curriculum/lessons/*.ts.
//   node scripts/data/build-bpe.mjs   -> public/data/divine/bpe-merges.json
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dir = path.resolve(here, '../../src/content/curriculum/lessons');
const MERGES = 2000;

// A simple tokenizer: finds "..." '...' and `...` literals, skips comments, keeps template text (not ${ } code).
function literals(src) {
  const out = []; let i = 0; const n = src.length;
  while (i < n) {
    const c = src[i], d = src[i + 1];
    if (c === '/' && d === '/') { while (i < n && src[i] !== '\n') i++; continue; }
    if (c === '/' && d === '*') { i = src.indexOf('*/', i + 2); if (i < 0) break; i += 2; continue; }
    if (c === '"' || c === "'" || c === '`') {
      let s = ''; i++;
      while (i < n && src[i] !== c) {
        if (src[i] === '\\' && c !== '`') { const e = src[i + 1]; s += e === 'n' ? '\n' : e === 't' ? ' ' : e; i += 2; continue; }
        if (src[i] === '\\') { s += src[i] + src[i + 1]; i += 2; continue; } // String.raw: keep as written
        if (c === '`' && src[i] === '$' && src[i + 1] === '{') { let depth = 1; i += 2; while (i < n && depth) { if (src[i] === '{') depth++; else if (src[i] === '}') depth--; i++; } continue; }
        s += src[i++];
      }
      i++; out.push(s); continue;
    }
    i++;
  }
  return out;
}

let strings = [];
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.ts')).sort())
  strings.push(...literals(fs.readFileSync(path.join(dir, f), 'utf8')));
strings = strings.filter(s => !/^\.\.?\//.test(s) && s.length > 0); // drop import paths
const corpus = strings.join('\n');

// Pre-split on spaces; a space attaches to the start of the next word (GPT-2 style). Newlines split without a space.
const freq = new Map(); // word -> count, insertion order = first occurrence
for (const line of corpus.split('\n')) {
  const parts = line.split(' ');
  parts.forEach((w, k) => { if (w === '') return; const t = (k ? ' ' : '') + w; freq.set(t, (freq.get(t) || 0) + 1); });
}
const words = [...freq.keys()].map(w => [...w]); // arrays of characters
const counts = [...freq.values()];

const merges = [];
for (let m = 0; m < MERGES; m++) {
  const pc = new Map(); // insertion order = first occurrence in the corpus
  for (let k = 0; k < words.length; k++) {
    const w = words[k];
    for (let j = 0; j + 1 < w.length; j++) { const key = w[j] + '\u0000' + w[j + 1]; pc.set(key, (pc.get(key) || 0) + counts[k]); }
  }
  let best = null, bc = 0;
  for (const [k, c] of pc) if (c > bc) { bc = c; best = k; } // strict >: ties go to the first seen
  if (!best) break;
  const [a, b] = best.split('\u0000'); merges.push([a, b, bc]);
  for (const w of words) for (let j = 0; j + 1 < w.length; j++) if (w[j] === a && w[j + 1] === b) w.splice(j, 2, a + b);
}

const sentence = 'The keeper of the lighthouse wrote of glimmerwrought dusk and an eigenvector of dawn.';
const rare = 'glimmerwrought';
const info = { corpusChars: corpus.length, corpusWords: [...freq.values()].reduce((a, b) => a + b, 0), uniqueWords: freq.size, strings: strings.length, rareInCorpus: corpus.includes(rare) };
fs.writeFileSync(path.resolve(here, '../../public/data/divine/bpe-merges.json'), JSON.stringify({ ...info, sentence, merges: merges.map(([a, b]) => [a, b]) }));
console.log(info, 'merges', merges.length, 'first', merges.slice(0, 12).map(m => JSON.stringify(m[0] + '|' + m[1])).join(' '));
