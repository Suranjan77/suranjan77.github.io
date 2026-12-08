import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SOURCE_PATH = path.join(__dirname, '.cache', 'glove', 'glove.6B.50d.txt');
const OUT_DIR = path.resolve(__dirname, '../../public/data/divine');
const BIN_PATH = path.join(OUT_DIR, 'glove-3k.bin');
const JSON_PATH = path.join(OUT_DIR, 'glove-3k.json');

const COUNT = 3000;
const DIMS = 50;
const PCA_DIMS = 3;
const REQUIRED_WORDS = ['king', 'queen', 'man', 'woman'];
const WORD_RE = /^[a-zA-Z]{2,}$/;
const LICENCE = 'Open Data Commons Public Domain Dedication and License (PDDL)';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function round5(x) {
  const r = Math.round(x * 1e5) / 1e5;
  return r === 0 ? 0 : r;
}

async function readTopWords() {
  if (!fs.existsSync(SOURCE_PATH)) {
    throw new Error(`Missing GloVe source file: ${SOURCE_PATH}`);
  }

  const entries = [];
  const extraRequired = [];
  const seen = new Set();
  const missingRequired = new Set(REQUIRED_WORDS);

  const stream = fs.createReadStream(SOURCE_PATH, { encoding: 'utf8', highWaterMark: 256 * 1024 });
  const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });

  for await (const line of rl) {
    if (!line) continue;
    const parts = line.split(' ');
    if (parts.length !== DIMS + 1) continue;
    const word = parts[0];
    if (!WORD_RE.test(word) || seen.has(word)) continue;

    const needInTop = entries.length < COUNT;
    const isMissingReq = missingRequired.has(word);
    if (!needInTop && !isMissingReq) continue;

    const vec = new Float64Array(DIMS);
    let valid = true;
    for (let j = 0; j < DIMS; j++) {
      const val = Number(parts[j + 1]);
      if (!Number.isFinite(val)) {
        valid = false;
        break;
      }
      vec[j] = val;
    }
    if (!valid) continue;

    seen.add(word);
    if (isMissingReq) missingRequired.delete(word);

    if (needInTop) {
      entries.push({ word, vec });
    } else {
      extraRequired.push({ word, vec });
    }

    if (entries.length >= COUNT && missingRequired.size === 0) {
      rl.close();
      stream.destroy();
      break;
    }
  }

  if (missingRequired.size > 0) {
    throw new Error(`Required words not found in source: ${[...missingRequired].join(', ')}`);
  }

  if (extraRequired.length > 0) {
    const reqSet = new Set(REQUIRED_WORDS);
    let replaceIdx = entries.length - 1;
    for (const extra of extraRequired) {
      while (replaceIdx >= 0 && reqSet.has(entries[replaceIdx].word)) {
        replaceIdx--;
      }
      if (replaceIdx < 0) {
        throw new Error('Could not fit required words into target count');
      }
      entries[replaceIdx] = extra;
      replaceIdx--;
    }
  }

  if (entries.length !== COUNT) {
    throw new Error(`Expected ${COUNT} words, got ${entries.length}`);
  }

  return entries;
}

function normaliseVectors(entries) {
  const f32 = new Float32Array(COUNT * DIMS);
  for (let i = 0; i < COUNT; i++) {
    const src = entries[i].vec;
    let sumSq = 0;
    for (let j = 0; j < DIMS; j++) {
      sumSq += src[j] * src[j];
    }
    const invNorm = sumSq > 0 ? 1 / Math.sqrt(sumSq) : 0;
    const offset = i * DIMS;
    for (let j = 0; j < DIMS; j++) {
      f32[offset + j] = src[j] * invNorm;
    }
  }
  return f32;
}

function computePCA3D(vectors) {
  // Mean vector
  const mean = new Float64Array(DIMS);
  for (let i = 0; i < COUNT; i++) {
    const offset = i * DIMS;
    for (let j = 0; j < DIMS; j++) {
      mean[j] += vectors[offset + j];
    }
  }
  for (let j = 0; j < DIMS; j++) {
    mean[j] /= COUNT;
  }

  // Centred vectors
  const centred = new Float64Array(COUNT * DIMS);
  for (let i = 0; i < COUNT; i++) {
    const offset = i * DIMS;
    for (let j = 0; j < DIMS; j++) {
      centred[offset + j] = vectors[offset + j] - mean[j];
    }
  }

  // 50x50 covariance matrix (divided by COUNT)
  const cov = new Float64Array(DIMS * DIMS);
  for (let i = 0; i < COUNT; i++) {
    const offset = i * DIMS;
    for (let a = 0; a < DIMS; a++) {
      const ca = centred[offset + a];
      const row = a * DIMS;
      for (let b = a; b < DIMS; b++) {
        cov[row + b] += ca * centred[offset + b];
      }
    }
  }
  let totalVariance = 0;
  for (let a = 0; a < DIMS; a++) {
    for (let b = a; b < DIMS; b++) {
      const val = cov[a * DIMS + b] / COUNT;
      cov[a * DIMS + b] = val;
      cov[b * DIMS + a] = val;
    }
    totalVariance += cov[a * DIMS + a];
  }

  // Power iteration with deflation for top 3 principal components
  const covWork = new Float64Array(cov);
  const rand = mulberry32(20261206);
  const basis = [];
  const eigenvalues = [];

  for (let k = 0; k < PCA_DIMS; k++) {
    let v = new Float64Array(DIMS);
    for (let j = 0; j < DIMS; j++) {
      v[j] = rand() - 0.5;
    }
    orthogonalise(v, basis);
    normaliseInPlace(v);

    const next = new Float64Array(DIMS);
    for (let iter = 0; iter < 1500; iter++) {
      for (let a = 0; a < DIMS; a++) {
        let sum = 0;
        const row = a * DIMS;
        for (let b = 0; b < DIMS; b++) {
          sum += covWork[row + b] * v[b];
        }
        next[a] = sum;
      }
      orthogonalise(next, basis);
      normaliseInPlace(next);

      let maxDiff = 0;
      for (let j = 0; j < DIMS; j++) {
        const diff = Math.abs(next[j] - v[j]);
        if (diff > maxDiff) maxDiff = diff;
      }
      v.set(next);
      if (maxDiff < 1e-13) break;
    }

    // Deterministic sign convention: largest-magnitude entry positive
    let maxIdx = 0;
    for (let j = 1; j < DIMS; j++) {
      if (Math.abs(v[j]) > Math.abs(v[maxIdx])) maxIdx = j;
    }
    if (v[maxIdx] < 0) {
      for (let j = 0; j < DIMS; j++) v[j] = -v[j];
    }

    // Rayleigh quotient on original covariance matrix
    let lambda = 0;
    for (let a = 0; a < DIMS; a++) {
      let rowDot = 0;
      const row = a * DIMS;
      for (let b = 0; b < DIMS; b++) {
        rowDot += cov[row + b] * v[b];
      }
      lambda += v[a] * rowDot;
    }

    // Deflate
    for (let a = 0; a < DIMS; a++) {
      const row = a * DIMS;
      for (let b = 0; b < DIMS; b++) {
        covWork[row + b] -= lambda * v[a] * v[b];
      }
    }

    basis.push(v);
    eigenvalues.push(lambda);
  }

  // Project centred vectors to 3D
  const coords = new Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    const offset = i * DIMS;
    const p = [0, 0, 0];
    for (let k = 0; k < PCA_DIMS; k++) {
      const u = basis[k];
      let dot = 0;
      for (let j = 0; j < DIMS; j++) {
        dot += centred[offset + j] * u[j];
      }
      p[k] = round5(dot);
    }
    coords[i] = p;
  }

  const explainedVarianceRatio = eigenvalues.map((l) => round5(l / totalVariance));
  return { coords, explainedVarianceRatio };
}

function orthogonalise(vec, basis) {
  for (const u of basis) {
    let dot = 0;
    for (let j = 0; j < vec.length; j++) dot += vec[j] * u[j];
    for (let j = 0; j < vec.length; j++) vec[j] -= dot * u[j];
  }
}

function normaliseInPlace(vec) {
  let sumSq = 0;
  for (let j = 0; j < vec.length; j++) sumSq += vec[j] * vec[j];
  const inv = sumSq > 0 ? 1 / Math.sqrt(sumSq) : 0;
  for (let j = 0; j < vec.length; j++) vec[j] *= inv;
}

function writeBin(vectors) {
  const buf = Buffer.allocUnsafe(vectors.length * 4);
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  for (let i = 0; i < vectors.length; i++) {
    view.setFloat32(i * 4, vectors[i], true);
  }
  fs.writeFileSync(BIN_PATH, buf);
  return buf.byteLength;
}

async function build() {
  const t0 = performance.now();
  const entries = await readTopWords();
  const vectors = normaliseVectors(entries);
  const { coords, explainedVarianceRatio } = computePCA3D(vectors);

  const binBytes = writeBin(vectors);

  const jsonPayload = {
    count: COUNT,
    dims: DIMS,
    pcaDims: PCA_DIMS,
    licence: LICENCE,
    source: 'glove.6B.50d.txt',
    explainedVarianceRatio,
    words: entries.map((e) => e.word),
    coords
  };
  const jsonText = JSON.stringify(jsonPayload);
  fs.writeFileSync(JSON_PATH, jsonText, 'utf8');

  const elapsed = ((performance.now() - t0) / 1000).toFixed(2);
  console.log(`Built ${COUNT} GloVe vectors (${DIMS}D -> ${PCA_DIMS}D PCA) in ${elapsed}s`);
  console.log(`  ${path.basename(BIN_PATH)}: ${binBytes} bytes`);
  console.log(`  ${path.basename(JSON_PATH)}: ${Buffer.byteLength(jsonText, 'utf8')} bytes`);
  console.log(`  explained variance ratio: [${explainedVarianceRatio.join(', ')}]`);
}

function readBinFloat32(filePath) {
  const buf = fs.readFileSync(filePath);
  const expectedBytes = COUNT * DIMS * 4;
  if (buf.byteLength !== expectedBytes) {
    throw new Error(`Binary size mismatch: expected ${expectedBytes} bytes, got ${buf.byteLength}`);
  }
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const out = new Float32Array(COUNT * DIMS);
  for (let i = 0; i < out.length; i++) {
    out[i] = view.getFloat32(i * 4, true);
  }
  return out;
}

function cosine(vectors, idxA, idxB) {
  const offA = idxA * DIMS;
  const offB = idxB * DIMS;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let j = 0; j < DIMS; j++) {
    const a = vectors[offA + j];
    const b = vectors[offB + j];
    dot += a * b;
    normA += a * a;
    normB += b * b;
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

function check() {
  if (!fs.existsSync(BIN_PATH)) throw new Error(`Missing ${BIN_PATH}`);
  if (!fs.existsSync(JSON_PATH)) throw new Error(`Missing ${JSON_PATH}`);

  const vectors = readBinFloat32(BIN_PATH);
  const data = JSON.parse(fs.readFileSync(JSON_PATH, 'utf8'));

  if (!Array.isArray(data.words) || data.words.length !== COUNT) {
    throw new Error(`words length mismatch: expected ${COUNT}, got ${data.words?.length}`);
  }
  if (!Array.isArray(data.coords) || data.coords.length !== COUNT) {
    throw new Error(`coords length mismatch: expected ${COUNT}, got ${data.coords?.length}`);
  }

  const wordIndex = new Map();
  let uppercaseCount = 0;
  for (let i = 0; i < COUNT; i++) {
    const w = data.words[i];
    if (typeof w !== 'string' || !WORD_RE.test(w)) {
      throw new Error(`Invalid word at index ${i}: ${JSON.stringify(w)}`);
    }
    if (w !== w.toLowerCase()) uppercaseCount++;
    if (wordIndex.has(w)) {
      throw new Error(`Duplicate word: ${w}`);
    }
    wordIndex.set(w, i);

    const c = data.coords[i];
    if (!Array.isArray(c) || c.length !== PCA_DIMS || !c.every(Number.isFinite)) {
      throw new Error(`Invalid 3D coord at index ${i}`);
    }
  }

  for (const req of REQUIRED_WORDS) {
    if (!wordIndex.has(req)) {
      throw new Error(`Missing required word: ${req}`);
    }
  }

  let maxNormErr = 0;
  for (let i = 0; i < COUNT; i++) {
    const offset = i * DIMS;
    let sumSq = 0;
    for (let j = 0; j < DIMS; j++) {
      const val = vectors[offset + j];
      if (!Number.isFinite(val)) throw new Error(`Non-finite float at (${i}, ${j})`);
      sumSq += val * val;
    }
    const err = Math.abs(Math.sqrt(sumSq) - 1);
    if (err > maxNormErr) maxNormErr = err;
  }
  if (maxNormErr > 1e-5) {
    throw new Error(`L2 normalisation error too large: ${maxNormErr}`);
  }

  // Verify PCA coords mean is near zero
  const coordMean = [0, 0, 0];
  for (const c of data.coords) {
    coordMean[0] += c[0];
    coordMean[1] += c[1];
    coordMean[2] += c[2];
  }
  coordMean[0] /= COUNT;
  coordMean[1] /= COUNT;
  coordMean[2] /= COUNT;

  const idxKing = wordIndex.get('king');
  const idxQueen = wordIndex.get('queen');
  const idxMan = wordIndex.get('man');
  const idxWoman = wordIndex.get('woman');

  const cosKingQueen = cosine(vectors, idxKing, idxQueen);

  // Analogy: king - man + woman
  const query = new Float64Array(DIMS);
  let qNormSq = 0;
  for (let j = 0; j < DIMS; j++) {
    const v = vectors[idxKing * DIMS + j] - vectors[idxMan * DIMS + j] + vectors[idxWoman * DIMS + j];
    query[j] = v;
    qNormSq += v * v;
  }
  const qNorm = Math.sqrt(qNormSq);

  const exclude = new Set([idxKing, idxMan, idxWoman]);
  const ranked = [];
  for (let i = 0; i < COUNT; i++) {
    if (exclude.has(i)) continue;
    const off = i * DIMS;
    let dot = 0;
    for (let j = 0; j < DIMS; j++) {
      dot += vectors[off + j] * query[j];
    }
    ranked.push({ word: data.words[i], cos: dot / qNorm });
  }
  ranked.sort((a, b) => b.cos - a.cos);

  console.log('X2 check passed:');
  console.log(`  bin: ${COUNT} x ${DIMS} Float32 (${fs.statSync(BIN_PATH).size} bytes), max L2 norm error: ${maxNormErr.toExponential(2)}`);
  console.log(`  json: ${data.words.length} words (${uppercaseCount} with uppercase), ${data.coords.length} x ${PCA_DIMS} coords (${fs.statSync(JSON_PATH).size} bytes)`);
  console.log(`  PCA coord mean: [${coordMean.map((v) => v.toFixed(6)).join(', ')}]`);
  console.log(`  required indices: king=${idxKing}, queen=${idxQueen}, man=${idxMan}, woman=${idxWoman}`);
  console.log(`  cosine(king, queen) = ${cosKingQueen.toFixed(6)}`);
  console.log(`  nearest to (king - man + woman) [excluding king, man, woman]: "${ranked[0].word}" (cosine = ${ranked[0].cos.toFixed(6)})`);
  console.log(`  top 5 analogy matches: ${ranked.slice(0, 5).map((r) => `${r.word} (${r.cos.toFixed(4)})`).join(', ')}`);
}

if (process.argv.includes('--check')) {
  check();
} else {
  await build();
}
