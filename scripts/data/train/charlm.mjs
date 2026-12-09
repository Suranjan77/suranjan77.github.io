import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  Adam,
  Mat,
  checkGrad,
  mulberry,
  softmaxCrossEntropyLoss,
} from "./nn.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// the trained weights are written straight into the site's data
const DATA_DIR = path.resolve(__dirname, "../../../public/data/divine");
const REPO_ROOT = path.resolve(__dirname, "../../..");
const LESSONS_DIR = path.join(REPO_ROOT, "src", "content", "curriculum", "lessons");

const CONTEXT_LEN = 12;
const EMB_DIM = 16;
const HIDDEN_DIM = 256;
const LR = 2e-3;
const BATCH_SIZE = 128;
const TOTAL_STEPS = 30000;
const NUM_CKPTS = 30;
const SAMPLE_LEN = 240;
const SAMPLE_TEMP = 0.8;
const SAMPLE_SEED = 1;
const PROMPT = "the ";
const TRAIN_SEED = 42;

/**
 * Extract "..." and `...` string literals from src/content/curriculum/lessons/*.ts
 * in source order, join with newlines, lowercase, and map characters outside a-z,
 * space, and basic punctuation (.,;:'?!-) to space (collapsing repeated spaces).
 */
export function loadCorpus() {
  const files = fs
    .readdirSync(LESSONS_DIR)
    .filter((f) => f.endsWith(".ts"))
    .sort();
  const strings = [];
  const re = /"((?:\\.|[^"\\])*)"|`((?:\\.|[^`\\])*)`/g;
  for (const file of files) {
    const src = fs.readFileSync(path.join(LESSONS_DIR, file), "utf8");
    let m;
    while ((m = re.exec(src)) !== null) {
      let val = m[1] ?? m[2];
      // Unescape standard JS string escapes for double-quoted strings
      if (m[1] !== undefined) {
        val = val
          .replace(/\\n/g, " ")
          .replace(/\\t/g, " ")
          .replace(/\\"/g, '"')
          .replace(/\\\\/g, "\\");
      }
      strings.push(val);
    }
  }

  const raw = strings.join("\n").toLowerCase();
  const cleaned = raw
    .replace(/[^a-z .,;:'?!-]/g, " ")
    .replace(/ +/g, " ")
    .trim();

  const charSet = new Set(cleaned);
  const vocab = Array.from(charSet).sort();
  const charToId = new Map();
  vocab.forEach((ch, idx) => charToId.set(ch, idx));

  const ids = new Int32Array(cleaned.length);
  for (let i = 0; i < cleaned.length; i++) {
    ids[i] = charToId.get(cleaned[i]);
  }
  return { text: cleaned, vocab, charToId, ids };
}

class BengioCharLM {
  constructor(vocabSize, ctxLen, embDim, hiddenDim, rng) {
    this.V = vocabSize;
    this.C = ctxLen;
    this.E_dim = embDim;
    this.H = hiddenDim;
    const inDim = ctxLen * embDim;

    this.E = new Mat(vocabSize, embDim);
    this.W1 = new Mat(inDim, hiddenDim);
    this.b1 = new Mat(1, hiddenDim);
    this.W2 = new Mat(hiddenDim, vocabSize);
    this.b2 = new Mat(1, vocabSize);

    this.dE = new Mat(vocabSize, embDim);
    this.dW1 = new Mat(inDim, hiddenDim);
    this.db1 = new Mat(1, hiddenDim);
    this.dW2 = new Mat(hiddenDim, vocabSize);
    this.db2 = new Mat(1, vocabSize);

    const limE = 0.2;
    for (let i = 0; i < this.E.data.length; i++) {
      this.E.data[i] = (rng() * 2 - 1) * limE;
    }
    const lim1 = Math.sqrt(6 / (inDim + hiddenDim));
    for (let i = 0; i < this.W1.data.length; i++) {
      this.W1.data[i] = (rng() * 2 - 1) * lim1;
    }
    const lim2 = Math.sqrt(6 / (hiddenDim + vocabSize));
    for (let i = 0; i < this.W2.data.length; i++) {
      this.W2.data[i] = (rng() * 2 - 1) * lim2;
    }

    // Factored slot tables: M[s][v][j] = sum_e E[v, e] * W1[(s*E_dim + e), j]
    this.M = new Float64Array(ctxLen * vocabSize * hiddenDim);
    this.dM = new Float64Array(ctxLen * vocabSize * hiddenDim);
    this._h = null;
    this._logits = null;
    this._dH = null;
    this._ctx = null;
    this._B = 0;
  }

  params() {
    return [
      { w: this.E.data, dw: this.dE.data, name: "E" },
      { w: this.W1.data, dw: this.dW1.data, name: "W1" },
      { w: this.b1.data, dw: this.db1.data, name: "b1" },
      { w: this.W2.data, dw: this.dW2.data, name: "W2" },
      { w: this.b2.data, dw: this.db2.data, name: "b2" },
    ];
  }

  _buildLookupProj() {
    const { V, C, E_dim, H, M } = this;
    const eD = this.E.data;
    const w1D = this.W1.data;
    M.fill(0);

    for (let s = 0; s < C; s++) {
      const mSlot = s * V * H;
      const wSlot = s * E_dim * H;
      for (let v = 0; v < V; v++) {
        const eOff = v * E_dim;
        const mOff = mSlot + v * H;
        for (let e = 0; e < E_dim; e++) {
          const ev = eD[eOff + e];
          const wOff = wSlot + e * H;
          for (let j = 0; j < H; j++) {
            M[mOff + j] += ev * w1D[wOff + j];
          }
        }
      }
    }
  }

  forward(ctxIdx, B) {
    const { V, C, H, M } = this;
    this._ctx = ctxIdx;
    this._B = B;
    if (!this._h || this._h.rows !== B) {
      this._h = new Mat(B, H);
      this._logits = new Mat(B, V);
      this._dH = new Mat(B, H);
    }

    this._buildLookupProj();

    const b1D = this.b1.data;
    const hD = this._h.data;
    const w2D = this.W2.data;
    const b2D = this.b2.data;
    const outD = this._logits.data;

    for (let i = 0; i < B; i++) {
      const hOff = i * H;
      for (let j = 0; j < H; j++) hD[hOff + j] = b1D[j];

      const cOff = i * C;
      for (let s = 0; s < C; s++) {
        const v = ctxIdx[cOff + s];
        const mOff = (s * V + v) * H;
        for (let j = 0; j < H; j++) {
          hD[hOff + j] += M[mOff + j];
        }
      }

      for (let j = 0; j < H; j++) {
        hD[hOff + j] = Math.tanh(hD[hOff + j]);
      }

      const oOff = i * V;
      for (let v = 0; v < V; v++) outD[oOff + v] = b2D[v];
      for (let j = 0; j < H; j++) {
        const hj = hD[hOff + j];
        const wOff = j * V;
        for (let v = 0; v < V; v++) {
          outD[oOff + v] += hj * w2D[wOff + v];
        }
      }
    }
    return this._logits;
  }

  backward(dLogits) {
    const { V, C, E_dim, H, M, dM } = this;
    const B = this._B;
    const ctxIdx = this._ctx;
    const hD = this._h.data;
    const w2D = this.W2.data;
    const dlD = dLogits.data;
    const dw2D = this.dW2.data;
    const db2D = this.db2.data;
    const db1D = this.db1.data;
    const dhD = this._dH.data;
    const dED = this.dE.data;
    const dW1D = this.dW1.data;
    const eD = this.E.data;
    const w1D = this.W1.data;

    dw2D.fill(0);
    db2D.fill(0);
    db1D.fill(0);
    dM.fill(0);
    dED.fill(0);
    dW1D.fill(0);

    for (let i = 0; i < B; i++) {
      const oOff = i * V;
      const hOff = i * H;

      for (let v = 0; v < V; v++) {
        db2D[v] += dlD[oOff + v];
      }

      for (let j = 0; j < H; j++) {
        const hj = hD[hOff + j];
        const wOff = j * V;
        let gradH = 0;
        for (let v = 0; v < V; v++) {
          const g = dlD[oOff + v];
          dw2D[wOff + v] += hj * g;
          gradH += g * w2D[wOff + v];
        }
        // Tanh backward fused into dZ1 stored in dhD
        const dz = gradH * (1 - hj * hj);
        dhD[hOff + j] = dz;
        db1D[j] += dz;
      }

      const cOff = i * C;
      for (let s = 0; s < C; s++) {
        const v = ctxIdx[cOff + s];
        const dmOff = (s * V + v) * H;
        for (let j = 0; j < H; j++) {
          dM[dmOff + j] += dhD[hOff + j];
        }
      }
    }

    // Backprop from dM[s][v][j] into dE[v][e] and dW1[(s*E_dim + e)][j]
    for (let s = 0; s < C; s++) {
      const mSlot = s * V * H;
      const wSlot = s * E_dim * H;
      for (let v = 0; v < V; v++) {
        const eOff = v * E_dim;
        const dmOff = mSlot + v * H;
        for (let e = 0; e < E_dim; e++) {
          const wOff = wSlot + e * H;
          const ev = eD[eOff + e];
          let gradE = 0;
          for (let j = 0; j < H; j++) {
            const g = dM[dmOff + j];
            gradE += g * w1D[wOff + j];
            dW1D[wOff + j] += ev * g;
          }
          dED[eOff + e] += gradE;
        }
      }
    }
    void M;
  }

  sampleText(vocab, charToId, prompt, length, temperature, seed) {
    const rng = mulberry(seed);
    const spaceId = charToId.get(" ") ?? 0;
    const win = new Int32Array(this.C);
    win.fill(spaceId);
    for (let i = 0; i < prompt.length; i++) {
      const id = charToId.get(prompt[i]);
      if (id !== undefined) {
        win.copyWithin(0, 1);
        win[this.C - 1] = id;
      }
    }

    const eD = this.E.data;
    const w1D = this.W1.data;
    const b1D = this.b1.data;
    const w2D = this.W2.data;
    const b2D = this.b2.data;
    const h = new Float64Array(this.H);
    const logits = new Float64Array(this.V);
    const probs = new Float64Array(this.V);
    const invT = 1 / temperature;
    let out = "";

    for (let step = 0; step < length; step++) {
      for (let j = 0; j < this.H; j++) h[j] = b1D[j];
      for (let s = 0; s < this.C; s++) {
        const eOff = win[s] * this.E_dim;
        const wSlot = s * this.E_dim * this.H;
        for (let e = 0; e < this.E_dim; e++) {
          const ev = eD[eOff + e];
          const wOff = wSlot + e * this.H;
          for (let j = 0; j < this.H; j++) {
            h[j] += ev * w1D[wOff + j];
          }
        }
      }
      for (let j = 0; j < this.H; j++) h[j] = Math.tanh(h[j]);

      let mx = -Infinity;
      for (let v = 0; v < this.V; v++) {
        let s = b2D[v];
        for (let j = 0; j < this.H; j++) s += h[j] * w2D[j * this.V + v];
        const scaled = s * invT;
        logits[v] = scaled;
        if (scaled > mx) mx = scaled;
      }

      let sum = 0;
      for (let v = 0; v < this.V; v++) {
        const p = Math.exp(logits[v] - mx);
        probs[v] = p;
        sum += p;
      }
      const u = rng() * sum;
      let acc = 0;
      let chosen = this.V - 1;
      for (let v = 0; v < this.V; v++) {
        acc += probs[v];
        if (acc >= u) {
          chosen = v;
          break;
        }
      }

      out += vocab[chosen];
      win.copyWithin(0, 1);
      win[this.C - 1] = chosen;
    }
    return out;
  }
}

function getLogSpacedSteps(count, minStep, maxStep) {
  const steps = [];
  for (let i = 0; i < count; i++) {
    let s = Math.round(minStep * Math.pow(maxStep / minStep, i / (count - 1)));
    if (steps.length > 0 && s <= steps[steps.length - 1]) {
      s = steps[steps.length - 1] + 1;
    }
    steps.push(s);
  }
  steps[steps.length - 1] = maxStep;
  return steps;
}

function runCheck() {
  // 1. Gradient check on a tiny BengioCharLM
  const rng = mulberry(19);
  const tiny = new BengioCharLM(7, 4, 3, 6, rng);
  const ctx = new Int32Array([0, 2, 5, 1, 6, 3, 2, 4, 1, 0, 6, 2]);
  const targets = new Int32Array([3, 1, 5]);
  const res = checkGrad(
    () => softmaxCrossEntropyLoss(tiny.forward(ctx, 3), targets).loss,
    () => {
      const logits = tiny.forward(ctx, 3);
      const { loss, dOut } = softmaxCrossEntropyLoss(logits, targets);
      tiny.backward(dOut);
      return loss;
    },
    tiny.params()
  );
  console.log(
    `[charlm --check] gradCheck: checked=${res.checked}, maxRelErr=${res.maxRelErr.toExponential(3)}`
  );
  if (res.maxRelErr >= 1e-5) {
    console.error("Gradient check failed!", res.worst);
    process.exit(1);
  }

  // 2. Validate saved charlm.json
  const outPath = path.join(DATA_DIR, "charlm.json");
  const obj = JSON.parse(fs.readFileSync(outPath, "utf8"));
  if (obj.checkpoints.length !== NUM_CKPTS) {
    throw new Error(`Expected ${NUM_CKPTS} checkpoints, got ${obj.checkpoints.length}`);
  }
  for (let i = 0; i < obj.checkpoints.length; i++) {
    const cp = obj.checkpoints[i];
    if (typeof cp.text !== "string" || cp.text.length !== SAMPLE_LEN) {
      throw new Error(`Checkpoint ${i} text length ${cp.text?.length} !== ${SAMPLE_LEN}`);
    }
    if (i > 0 && cp.step <= obj.checkpoints[i - 1].step) {
      throw new Error(`Checkpoint steps not strictly increasing at ${i}`);
    }
  }
  console.log(
    `[charlm --check] charlm.json: vocab=${obj.vocab.length}, corpusChars=${obj.corpusChars}, checkpoints=${obj.checkpoints.length}, lossCurve=${obj.lossCurve.length}`
  );
  console.log(
    `  step 1 (${obj.checkpoints[0].loss}): ${JSON.stringify(obj.checkpoints[0].text.slice(0, 80))}`
  );
  console.log(
    `  step ${obj.checkpoints[14].step} (${obj.checkpoints[14].loss}): ${JSON.stringify(obj.checkpoints[14].text.slice(0, 80))}`
  );
  console.log(
    `  step ${obj.checkpoints[29].step} (${obj.checkpoints[29].loss}): ${JSON.stringify(obj.checkpoints[29].text.slice(0, 80))}`
  );
  console.log("[charlm --check] PASS");
}

function main() {
  if (process.argv.includes("--check")) {
    runCheck();
    return;
  }

  const t0 = performance.now();
  const corpus = loadCorpus();
  console.log(
    `Loaded lesson corpus: ${corpus.ids.length} chars, vocab size ${corpus.vocab.length} (${corpus.vocab.join("")})`
  );

  const rng = mulberry(TRAIN_SEED);
  const model = new BengioCharLM(
    corpus.vocab.length,
    CONTEXT_LEN,
    EMB_DIM,
    HIDDEN_DIM,
    rng
  );
  const opt = new Adam(model.params(), { lr: LR });

  const ckptSteps = getLogSpacedSteps(NUM_CKPTS, 1, TOTAL_STEPS);
  const ckptSet = new Set(ckptSteps);
  const curveSteps = new Set(getLogSpacedSteps(120, 1, TOTAL_STEPS));
  for (const s of ckptSteps) curveSteps.add(s);

  const maxStart = corpus.ids.length - CONTEXT_LEN - 1;
  const ctxBatch = new Int32Array(BATCH_SIZE * CONTEXT_LEN);
  const tgtBatch = new Int32Array(BATCH_SIZE);
  let dLogitsBuf = null;
  let ema = 0;
  const alpha = 0.02;

  const checkpoints = [];
  const lossCurve = [];

  for (let step = 1; step <= TOTAL_STEPS; step++) {
    for (let i = 0; i < BATCH_SIZE; i++) {
      const pos = Math.floor(rng() * maxStart);
      ctxBatch.set(corpus.ids.subarray(pos, pos + CONTEXT_LEN), i * CONTEXT_LEN);
      tgtBatch[i] = corpus.ids[pos + CONTEXT_LEN];
    }

    const logits = model.forward(ctxBatch, BATCH_SIZE);
    const res = softmaxCrossEntropyLoss(logits, tgtBatch, dLogitsBuf);
    dLogitsBuf = res.dOut;
    model.backward(dLogitsBuf);
    opt.step();

    ema = (1 - alpha) * ema + alpha * res.loss;
    const smoothLoss = ema / (1 - Math.pow(1 - alpha, step));

    if (curveSteps.has(step)) {
      lossCurve.push({ step, loss: Number(smoothLoss.toFixed(4)) });
    }
    if (ckptSet.has(step)) {
      const sample = model.sampleText(
        corpus.vocab,
        corpus.charToId,
        PROMPT,
        SAMPLE_LEN,
        SAMPLE_TEMP,
        SAMPLE_SEED
      );
      checkpoints.push({
        step,
        loss: Number(smoothLoss.toFixed(4)),
        text: sample,
      });
      console.log(
        `step ${String(step).padStart(5)} | loss=${smoothLoss.toFixed(4)} | ${sample.slice(0, 72)}`
      );
    }
  }

  const outPath = path.join(DATA_DIR, "charlm.json");
  const payload = {
    model: "charlm",
    seed: TRAIN_SEED,
    sampleSeed: SAMPLE_SEED,
    prompt: PROMPT,
    temperature: SAMPLE_TEMP,
    contextLength: CONTEXT_LEN,
    embeddingDim: EMB_DIM,
    hiddenDim: HIDDEN_DIM,
    vocab: corpus.vocab,
    corpusChars: corpus.ids.length,
    totalSteps: TOTAL_STEPS,
    batchSize: BATCH_SIZE,
    lr: LR,
    checkpoints,
    lossCurve,
  };
  fs.writeFileSync(outPath, JSON.stringify(payload));
  const kb = (fs.statSync(outPath).size / 1024).toFixed(1);
  console.log(
    `Wrote charlm.json (${kb} KB) in ${((performance.now() - t0) / 1000).toFixed(2)}s.`
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
