#!/usr/bin/env node
// Search and fetch components from the Forever AI Components registry
// (https://github.com/isas1/forever-ai-components) without loading the
// full index into an agent's context.
//
//   node forever.mjs facets
//   node forever.mjs search [--role=loader] [--perfTier=cheap,medium] [--q=text] [--limit=20] [--json]
//   node forever.mjs get <file>            e.g. text-effects/01-scramble-decode.html

import { mkdir, readFile, writeFile, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';

const BASE = 'https://raw.githubusercontent.com/isas1/forever-ai-components/main';
const CACHE = join(tmpdir(), 'forever-components-cache');
const TTL_MS = 24 * 60 * 60 * 1000;

async function cached(relPath, { ttl = TTL_MS } = {}) {
  const dest = join(CACHE, relPath);
  try {
    const s = await stat(dest);
    if (Date.now() - s.mtimeMs < ttl) return { path: dest, text: await readFile(dest, 'utf8') };
  } catch {}
  const res = await fetch(`${BASE}/${relPath}`);
  if (!res.ok) throw new Error(`GET ${relPath}: HTTP ${res.status}`);
  const text = await res.text();
  await mkdir(dirname(dest), { recursive: true });
  await writeFile(dest, text);
  return { path: dest, text };
}

function parseArgs(argv) {
  const flags = {};
  const pos = [];
  for (const a of argv) {
    const m = a.match(/^--([^=]+)(?:=(.*))?$/);
    if (m) flags[m[1]] = m[2] ?? true;
    else pos.push(a);
  }
  return { flags, pos };
}

// Pull the comparable values for a facet out of a record, whatever its shape.
function facetValues(c, key) {
  switch (key) {
    case 'scheme': return [c.palette?.scheme];
    case 'theme': return [c.themeSlug, c.theme];
    case 'a11y': return Object.entries(c.a11y ?? {}).filter(([, v]) => v).map(([k]) => k);
    default: {
      const v = c[key];
      return Array.isArray(v) ? v : [v];
    }
  }
}

const norm = (s) => String(s ?? '').toLowerCase();

async function search(flags) {
  const { text } = await cached('infinite/components.index.json');
  const { components } = JSON.parse(text);
  const limit = Number(flags.limit ?? 25);
  const skip = new Set(['limit', 'json', 'q']);

  let out = components.filter((c) => {
    for (const [key, raw] of Object.entries(flags)) {
      if (skip.has(key)) continue;
      const wanted = String(raw).split(',').map(norm);
      const have = facetValues(c, key).map(norm);
      if (!wanted.some((w) => have.includes(w))) return false;
    }
    if (flags.q) {
      const hay = norm([c.title, c.description, c.theme, ...(c.tags ?? [])].join(' '));
      if (!String(flags.q).split(/\s+/).every((t) => hay.includes(norm(t)))) return false;
    }
    return true;
  });

  // Cheap, curated, accessible first.
  const perfRank = { cheap: 0, medium: 1, heavy: 2 };
  const score = (c) =>
    (perfRank[c.perfTier] ?? 1) * 10 +
    (c.tier === 'needs-review' ? 5 : 0) -
    (c.labels?.includes('accessible') ? 1 : 0) -
    (c.labels?.includes('easy-to-modify') ? 1 : 0);
  out.sort((a, b) => score(a) - score(b));

  const total = out.length;
  out = out.slice(0, limit);
  if (flags.json) {
    console.log(JSON.stringify(out, null, 1));
    return;
  }
  console.log(`${total} match(es)${total > out.length ? `, showing ${out.length}` : ''}\n`);
  for (const c of out) {
    console.log(
      `${c.file}  [${c.role} | ${(c.technique ?? []).join('+')} | ${c.perfTier} | ${c.palette?.scheme ?? '?'} | ${c.tier}]\n` +
        `  ${c.title}: ${c.description}\n` +
        `  useCases: ${(c.useCases ?? []).join(', ')}  mood: ${(c.mood ?? []).join(', ')}  labels: ${(c.labels ?? []).join(', ')}\n`,
    );
  }
}

async function get(file) {
  if (!file || file.includes('..')) throw new Error('usage: get <file> (e.g. text-effects/01-scramble-decode.html)');
  const { path, text } = await cached(`infinite/${file.replace(/^infinite\//, '')}`);
  console.log(`Saved: ${path}  (${text.length} bytes, ${text.split('\n').length} lines)\n`);
  const m = text.match(/<script[^>]*id="forever-agent-meta"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) {
    console.log('(no forever-agent-meta block in this tile)');
    return;
  }
  try {
    console.log('forever-agent-meta:\n' + JSON.stringify(JSON.parse(m[1]), null, 2));
  } catch {
    console.log('forever-agent-meta (unparsed):\n' + m[1].trim());
  }
}

async function facets() {
  const { text } = await cached('infinite/facets.json');
  const { total, facets } = JSON.parse(text);
  console.log(`${total} components\n`);
  for (const [k, vals] of Object.entries(facets)) {
    console.log(`${k}: ${Object.entries(vals).map(([v, n]) => `${v}(${n})`).join(', ')}`);
  }
}

const [cmd, ...rest] = process.argv.slice(2);
const { flags, pos } = parseArgs(rest);
try {
  if (cmd === 'search') await search(flags);
  else if (cmd === 'get') await get(pos[0]);
  else if (cmd === 'facets') await facets();
  else {
    console.log('usage: forever.mjs facets | search [--facet=v1,v2 ...] [--q=text] [--limit=N] [--json] | get <file>');
    process.exit(cmd ? 1 : 0);
  }
} catch (e) {
  console.error(String(e.message ?? e));
  process.exit(1);
}
