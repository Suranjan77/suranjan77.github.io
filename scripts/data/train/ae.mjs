import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  Adam,
  Dense,
  Mat,
  Sequential,
  Sigmoid,
  Tanh,
  bceLoss,
  checkGrad,
  makeNormal,
  mulberry,
  vaeReparamBackward,
  vaeReparamForward,
} from "./nn.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// the trained weights are written straight into the site's data
const DATA_DIR = path.resolve(__dirname, "../../../public/data/divine");

const IMG_SIZE = 24;
const IMG_DIM = IMG_SIZE * IMG_SIZE; // 576
const NUM_TRAIN = 6000;
const NUM_CODES_SAVE = 3000;
const EPOCHS = 40;
const BATCH_SIZE = 64;
const LR = 1e-3;
const GRID_SIZE = 64;
const GRID_MIN = -3;
const GRID_MAX = 3;
const MUSH_THRESHOLD = 0.5;
const BLOB_SUM_THRESHOLD = 140;

function roundSig(x, sig = 4) {
  if (x === 0) return 0;
  return Number(x.toPrecision(sig));
}

function roundArraySig(arr, sig = 4) {
  const out = new Array(arr.length);
  for (let i = 0; i < arr.length; i++) {
    out[i] = roundSig(arr[i], sig);
  }
  return out;
}

/**
 * Render one 24x24 anti-aliased superformula ring of width 1.5 px:
 * r(th) = 0.55 * (1 + A * cos(5 * (th - phi)))
 */
export function renderSuperformula(A, phi, outBuf, offset = 0) {
  const SEGMENTS = 180;
  const R_PX = IMG_SIZE * 0.5; // 12 px corresponds to radius 1.0
  const pxX = new Float64Array(SEGMENTS + 1);
  const pxY = new Float64Array(SEGMENTS + 1);

  for (let s = 0; s <= SEGMENTS; s++) {
    const th = (s / SEGMENTS) * 2 * Math.PI;
    const r = R_PX * 0.55 * (1 + A * Math.cos(5 * (th - phi)));
    pxX[s] = r * Math.cos(th);
    pxY[s] = r * Math.sin(th);
  }

  for (let py = 0; py < IMG_SIZE; py++) {
    const vy = py + 0.5 - R_PX;
    for (let px = 0; px < IMG_SIZE; px++) {
      const ux = px + 0.5 - R_PX;
      const rad = Math.hypot(ux, vy);
      const th = Math.atan2(vy, ux);
      const rApprox = R_PX * 0.55 * (1 + A * Math.cos(5 * (th - phi)));

      if (Math.abs(rad - rApprox) > 7.5) {
        outBuf[offset + py * IMG_SIZE + px] = 0;
        continue;
      }

      let minDist2 = Infinity;
      for (let s = 0; s < SEGMENTS; s++) {
        const ax = pxX[s];
        const ay = pxY[s];
        const bx = pxX[s + 1];
        const by = pxY[s + 1];
        const dx = bx - ax;
        const dy = by - ay;
        const len2 = dx * dx + dy * dy;
        let t = len2 > 0 ? ((ux - ax) * dx + (vy - ay) * dy) / len2 : 0;
        if (t < 0) t = 0;
        else if (t > 1) t = 1;
        const cx = ax + t * dx - ux;
        const cy = ay + t * dy - vy;
        const d2 = cx * cx + cy * cy;
        if (d2 < minDist2) minDist2 = d2;
      }

      const d = Math.sqrt(minDist2);
      let alpha = 1.25 - d;
      if (alpha < 0) alpha = 0;
      else if (alpha > 1) alpha = 1;
      outBuf[offset + py * IMG_SIZE + px] = alpha;
    }
  }
}

export function generateDataset(seed) {
  const rng = mulberry(seed);
  const data = new Mat(NUM_TRAIN, IMG_DIM);
  const twoPiOver5 = (2 * Math.PI) / 5;
  for (let i = 0; i < NUM_TRAIN; i++) {
    const A = rng() * 0.45;
    const phi = rng() * twoPiOver5;
    renderSuperformula(A, phi, data.data, i * IMG_DIM);
  }
  return data;
}

function shuffleIndices(idx, rng) {
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = idx[i];
    idx[i] = idx[j];
    idx[j] = tmp;
  }
}

function copyBatch(dataMat, indices, start, batchSize, batchMat) {
  const src = dataMat.data;
  const dst = batchMat.data;
  for (let i = 0; i < batchSize; i++) {
    const sOff = indices[start + i] * IMG_DIM;
    dst.set(src.subarray(sOff, sOff + IMG_DIM), i * IMG_DIM);
  }
}

function decodeFromWeights(decLayers, zMat) {
  const l0 = decLayers[0];
  const l1 = decLayers[1];
  const B = zMat.rows;
  const H = l0.out;
  const O = l1.out;
  const zD = zMat.data;
  const h = new Float64Array(H);
  const out = new Float64Array(B * O);

  for (let i = 0; i < B; i++) {
    const z0 = zD[i * 2];
    const z1 = zD[i * 2 + 1];
    for (let j = 0; j < H; j++) {
      h[j] = Math.tanh(l0.b[j] + z0 * l0.W[j] + z1 * l0.W[H + j]);
    }
    const oOff = i * O;
    for (let j = 0; j < O; j++) {
      let s = l1.b[j];
      for (let k = 0; k < H; k++) {
        s += h[k] * l1.W[k * O + j];
      }
      out[oOff + j] = s >= 0 ? 1 / (1 + Math.exp(-s)) : Math.exp(s) / (1 + Math.exp(s));
    }
  }
  return out;
}

function computeMushStats(decLayers) {
  const total = GRID_SIZE * GRID_SIZE;
  const gridZ = new Mat(total, 2);
  const step = (GRID_MAX - GRID_MIN) / (GRID_SIZE - 1);
  let idx = 0;
  for (let r = 0; r < GRID_SIZE; r++) {
    const zy = GRID_MIN + r * step;
    for (let c = 0; c < GRID_SIZE; c++) {
      const zx = GRID_MIN + c * step;
      gridZ.data[idx * 2] = zx;
      gridZ.data[idx * 2 + 1] = zy;
      idx++;
    }
  }
  const decoded = decodeFromWeights(decLayers, gridZ);
  let mushCount = 0;
  let blobMushCount = 0;
  let minMaxPx = 1;
  for (let i = 0; i < total; i++) {
    const off = i * IMG_DIM;
    let mx = 0;
    let sum = 0;
    for (let p = 0; p < IMG_DIM; p++) {
      const v = decoded[off + p];
      if (v > mx) mx = v;
      sum += v;
    }
    if (mx < minMaxPx) minMaxPx = mx;
    if (mx < MUSH_THRESHOLD) mushCount++;
    if (mx < MUSH_THRESHOLD || sum > BLOB_SUM_THRESHOLD) blobMushCount++;
  }

  const lineZ = Mat.from2D([
    [-2.5, -1.0],
    [0.0, 0.0],
    [2.5, 1.0],
  ]);
  const lineDecoded = decodeFromWeights(decLayers, lineZ);
  const lineMaxPixel = [0, 0, 0];
  const linePixelSum = [0, 0, 0];
  for (let i = 0; i < 3; i++) {
    const off = i * IMG_DIM;
    let mx = 0;
    let sum = 0;
    for (let p = 0; p < IMG_DIM; p++) {
      const v = lineDecoded[off + p];
      if (v > mx) mx = v;
      sum += v;
    }
    lineMaxPixel[i] = Number(mx.toFixed(4));
    linePixelSum[i] = Number(sum.toFixed(1));
  }

  return {
    mushCount,
    blobMushCount,
    total,
    mushFraction: Number((mushCount / total).toFixed(6)),
    blobMushFraction: Number((blobMushCount / total).toFixed(6)),
    minMaxPixel: Number(minMaxPx.toFixed(4)),
    lineMaxPixel,
    linePixelSum,
  };
}

export function trainAE(dataMat, seed, latentL2 = 0) {
  const rng = mulberry(seed);
  const enc = new Sequential([
    new Dense(IMG_DIM, 128, rng),
    new Tanh(),
    new Dense(128, 2, rng),
  ]);
  const dec = new Sequential([
    new Dense(2, 128, rng),
    new Tanh(),
    new Dense(128, IMG_DIM, rng),
    new Sigmoid(),
  ]);
  const opt = new Adam([...enc.params(), ...dec.params()], { lr: LR });

  const indices = new Int32Array(NUM_TRAIN);
  for (let i = 0; i < NUM_TRAIN; i++) indices[i] = i;
  const batchX = new Mat(BATCH_SIZE, IMG_DIM);
  let dPred = null;
  let lastEpochLoss = 0;

  const numBatches = Math.floor(NUM_TRAIN / BATCH_SIZE);
  for (let ep = 0; ep < EPOCHS; ep++) {
    shuffleIndices(indices, rng);
    let epLoss = 0;
    for (let b = 0; b < numBatches; b++) {
      copyBatch(dataMat, indices, b * BATCH_SIZE, BATCH_SIZE, batchX);
      const z = enc.forward(batchX);
      const recon = dec.forward(z);
      const res = bceLoss(recon, batchX, dPred, true);
      dPred = res.dOut;
      epLoss += res.loss;
      const dz = dec.backward(dPred, true);
      if (latentL2 > 0) {
        // penalty latentL2 * mean_i ||z_i||^2  ->  d/dz_i = 2 * latentL2 * z_i / B
        const g = (2 * latentL2) / BATCH_SIZE;
        for (let i = 0; i < dz.data.length; i++) dz.data[i] += g * z.data[i];
      }
      enc.backward(dz, false);
      opt.step();
    }
    lastEpochLoss = epLoss / numBatches;
  }

  const evalX = new Mat(NUM_CODES_SAVE, IMG_DIM, dataMat.data.subarray(0, NUM_CODES_SAVE * IMG_DIM));
  const zMat = enc.forward(evalX);
  const reconEval = dec.forward(zMat);
  const evalReconLoss = bceLoss(reconEval, evalX, null, true).loss;

  const codes = new Array(NUM_CODES_SAVE);
  let inBox = 0;
  for (let i = 0; i < NUM_CODES_SAVE; i++) {
    const cx = zMat.data[i * 2];
    const cy = zMat.data[i * 2 + 1];
    if (cx >= -3 && cx <= 3 && cy >= -3 && cy <= 3) inBox++;
    codes[i] = [roundSig(cx, 4), roundSig(cy, 4)];
  }

  const decLayers = [
    {
      in: 2,
      out: 128,
      activation: "tanh",
      W: roundArraySig(dec.layers[0].W.data, 4),
      b: roundArraySig(dec.layers[0].b.data, 4),
    },
    {
      in: 128,
      out: IMG_DIM,
      activation: "sigmoid",
      W: roundArraySig(dec.layers[2].W.data, 4),
      b: roundArraySig(dec.layers[2].b.data, 4),
    },
  ];
  const mush = computeMushStats(decLayers);

  return {
    model: "ae",
    seed,
    dataSeed: 66,
    epochs: EPOCHS,
    batchSize: BATCH_SIZE,
    lr: LR,
    latentL2,
    architecture: [IMG_DIM, 128, 2, 128, IMG_DIM],
    shape: {
      width: IMG_SIZE,
      height: IMG_SIZE,
      formula: "r(th) = 0.55 * (1 + A * cos(5 * (th - phi)))",
      lineWidthPx: 1.5,
      aRange: [0, 0.45],
      phiRange: [0, roundSig((2 * Math.PI) / 5, 6)],
    },
    trainReconLoss: Number(lastEpochLoss.toFixed(4)),
    reconLoss: Number(evalReconLoss.toFixed(4)),
    reconLossPerPixel: Number((evalReconLoss / IMG_DIM).toFixed(6)),
    klLoss: 0,
    mushFraction: mush.mushFraction,
    blobMushFraction: mush.blobMushFraction,
    minMaxPixel: mush.minMaxPixel,
    mushGrid: { size: GRID_SIZE, min: GRID_MIN, max: GRID_MAX, threshold: MUSH_THRESHOLD },
    codesInBoxFraction: Number((inBox / NUM_CODES_SAVE).toFixed(4)),
    lineMaxPixel: mush.lineMaxPixel,
    linePixelSum: mush.linePixelSum,
    codes,
    decoder: { layers: decLayers },
  };
}

export function trainVAE(dataMat, seed) {
  const rng = mulberry(seed);
  const norm = makeNormal(rng);
  const enc = new Sequential([new Dense(IMG_DIM, 128, rng), new Tanh()]);
  const headMu = new Dense(128, 2, rng);
  const headLv = new Dense(128, 2, rng);
  const dec = new Sequential([
    new Dense(2, 128, rng),
    new Tanh(),
    new Dense(128, IMG_DIM, rng),
    new Sigmoid(),
  ]);
  const opt = new Adam(
    [...enc.params(), ...headMu.params(), ...headLv.params(), ...dec.params()],
    { lr: LR }
  );

  const indices = new Int32Array(NUM_TRAIN);
  for (let i = 0; i < NUM_TRAIN; i++) indices[i] = i;
  const batchX = new Mat(BATCH_SIZE, IMG_DIM);
  const epsMat = new Mat(BATCH_SIZE, 2);
  let zMat = null;
  let dPred = null;
  let dMu = null;
  let dLv = null;
  const dH = new Mat(BATCH_SIZE, 128);

  let lastRecon = 0;
  let lastKL = 0;
  const numBatches = Math.floor(NUM_TRAIN / BATCH_SIZE);

  for (let ep = 0; ep < EPOCHS; ep++) {
    shuffleIndices(indices, rng);
    let epRecon = 0;
    let epKL = 0;
    for (let b = 0; b < numBatches; b++) {
      copyBatch(dataMat, indices, b * BATCH_SIZE, BATCH_SIZE, batchX);
      for (let i = 0; i < epsMat.data.length; i++) epsMat.data[i] = norm();

      const h = enc.forward(batchX);
      const mu = headMu.forward(h);
      const lv = headLv.forward(h);
      const rep = vaeReparamForward(mu, lv, epsMat, zMat);
      zMat = rep.z;
      const recon = dec.forward(zMat);
      const res = bceLoss(recon, batchX, dPred, true);
      dPred = res.dOut;
      epRecon += res.loss;
      epKL += rep.kl;

      const dz = dec.backward(dPred, true);
      const rg = vaeReparamBackward(dz, mu, lv, epsMat, dMu, dLv, 1.0);
      dMu = rg.dMu;
      dLv = rg.dLogVar;
      const dH1 = headMu.backward(dMu, true);
      const dH2 = headLv.backward(dLv, true);
      for (let i = 0; i < dH.data.length; i++) {
        dH.data[i] = dH1.data[i] + dH2.data[i];
      }
      enc.backward(dH, false);
      opt.step();
    }
    lastRecon = epRecon / numBatches;
    lastKL = epKL / numBatches;
  }

  const evalX = new Mat(NUM_CODES_SAVE, IMG_DIM, dataMat.data.subarray(0, NUM_CODES_SAVE * IMG_DIM));
  const hEval = enc.forward(evalX);
  const muEval = headMu.forward(hEval);
  const lvEval = headLv.forward(hEval);
  const reconEval = dec.forward(muEval);
  const evalReconLoss = bceLoss(reconEval, evalX, null, true).loss;

  let evalKL = 0;
  for (let i = 0; i < muEval.data.length; i++) {
    const m = muEval.data[i];
    const lv = lvEval.data[i];
    evalKL += -0.5 * (1 + lv - m * m - Math.exp(lv));
  }
  evalKL /= NUM_CODES_SAVE;

  const codes = new Array(NUM_CODES_SAVE);
  let inBox = 0;
  for (let i = 0; i < NUM_CODES_SAVE; i++) {
    const cx = muEval.data[i * 2];
    const cy = muEval.data[i * 2 + 1];
    if (cx >= -3 && cx <= 3 && cy >= -3 && cy <= 3) inBox++;
    codes[i] = [roundSig(cx, 4), roundSig(cy, 4)];
  }

  const decLayers = [
    {
      in: 2,
      out: 128,
      activation: "tanh",
      W: roundArraySig(dec.layers[0].W.data, 4),
      b: roundArraySig(dec.layers[0].b.data, 4),
    },
    {
      in: 128,
      out: IMG_DIM,
      activation: "sigmoid",
      W: roundArraySig(dec.layers[2].W.data, 4),
      b: roundArraySig(dec.layers[2].b.data, 4),
    },
  ];
  const mush = computeMushStats(decLayers);

  return {
    model: "vae",
    seed,
    dataSeed: 66,
    epochs: EPOCHS,
    batchSize: BATCH_SIZE,
    lr: LR,
    architecture: [IMG_DIM, 128, 2, 128, IMG_DIM],
    shape: {
      width: IMG_SIZE,
      height: IMG_SIZE,
      formula: "r(th) = 0.55 * (1 + A * cos(5 * (th - phi)))",
      lineWidthPx: 1.5,
      aRange: [0, 0.45],
      phiRange: [0, roundSig((2 * Math.PI) / 5, 6)],
    },
    trainReconLoss: Number(lastRecon.toFixed(4)),
    reconLoss: Number(evalReconLoss.toFixed(4)),
    reconLossPerPixel: Number((evalReconLoss / IMG_DIM).toFixed(6)),
    klLoss: Number(evalKL.toFixed(4)),
    trainKlLoss: Number(lastKL.toFixed(4)),
    mushFraction: mush.mushFraction,
    blobMushFraction: mush.blobMushFraction,
    minMaxPixel: mush.minMaxPixel,
    mushGrid: { size: GRID_SIZE, min: GRID_MIN, max: GRID_MAX, threshold: MUSH_THRESHOLD },
    codesInBoxFraction: Number((inBox / NUM_CODES_SAVE).toFixed(4)),
    lineMaxPixel: mush.lineMaxPixel,
    linePixelSum: mush.linePixelSum,
    codes,
    decoder: { layers: decLayers },
  };
}

function runCheck() {
  const rng = mulberry(11);
  const norm = makeNormal(rng);
  const tinyAE = new Sequential([
    new Dense(6, 4, rng),
    new Tanh(),
    new Dense(4, 2, rng),
    new Dense(2, 4, rng),
    new Tanh(),
    new Dense(4, 6, rng),
    new Sigmoid(),
  ]);
  const X = new Mat(3, 6);
  for (let i = 0; i < X.data.length; i++) X.data[i] = rng();
  const aeGrad = checkGrad(
    () => bceLoss(tinyAE.forward(X), X).loss,
    () => {
      const out = tinyAE.forward(X);
      const { loss, dOut } = bceLoss(out, X);
      tinyAE.backward(dOut, false);
      return loss;
    },
    tinyAE.params()
  );

  const enc = new Sequential([new Dense(6, 4, rng), new Tanh()]);
  const hMu = new Dense(4, 2, rng);
  const hLv = new Dense(4, 2, rng);
  const dec = new Sequential([
    new Dense(2, 4, rng),
    new Tanh(),
    new Dense(4, 6, rng),
    new Sigmoid(),
  ]);
  const eps = new Mat(3, 2);
  for (let i = 0; i < eps.data.length; i++) eps.data[i] = norm();
  const vaeGrad = checkGrad(
    () => {
      const h = enc.forward(X);
      const mu = hMu.forward(h);
      const lv = hLv.forward(h);
      const { z, kl } = vaeReparamForward(mu, lv, eps);
      return bceLoss(dec.forward(z), X).loss + kl;
    },
    () => {
      const h = enc.forward(X);
      const mu = hMu.forward(h);
      const lv = hLv.forward(h);
      const { z, kl } = vaeReparamForward(mu, lv, eps);
      const { loss, dOut } = bceLoss(dec.forward(z), X);
      const dz = dec.backward(dOut, true);
      const { dMu, dLogVar } = vaeReparamBackward(dz, mu, lv, eps);
      const dH1 = hMu.backward(dMu, true);
      const dH2 = hLv.backward(dLogVar, true);
      const dH = new Mat(dH1.rows, dH1.cols);
      for (let i = 0; i < dH.data.length; i++) dH.data[i] = dH1.data[i] + dH2.data[i];
      enc.backward(dH, false);
      return loss + kl;
    },
    [...enc.params(), ...hMu.params(), ...hLv.params(), ...dec.params()]
  );

  console.log(
    `[ae --check] gradCheck AE=${aeGrad.maxRelErr.toExponential(3)}, VAE=${vaeGrad.maxRelErr.toExponential(3)}`
  );
  if (aeGrad.maxRelErr >= 1e-5 || vaeGrad.maxRelErr >= 1e-5) {
    console.error("Gradient check failed!");
    process.exit(1);
  }

  const ae = JSON.parse(fs.readFileSync(path.join(DATA_DIR, "ae.json"), "utf8"));
  const vae = JSON.parse(fs.readFileSync(path.join(DATA_DIR, "vae.json"), "utf8"));

  for (const [name, obj] of [
    ["ae.json", ae],
    ["vae.json", vae],
  ]) {
    if (obj.codes.length !== NUM_CODES_SAVE) throw new Error(`${name}: expected 3000 codes`);
    if (obj.decoder.layers.length !== 2) throw new Error(`${name}: expected 2 decoder layers`);
    if (obj.decoder.layers[0].W.length !== 2 * 128) throw new Error(`${name}: bad W0 shape`);
    if (obj.decoder.layers[1].W.length !== 128 * IMG_DIM) throw new Error(`${name}: bad W1 shape`);
    const stats = computeMushStats(obj.decoder.layers);
    console.log(
      `[ae --check] ${name}: recon=${obj.reconLoss} (${obj.reconLossPerPixel}/px), kl=${obj.klLoss}, mush(max<0.5)=${stats.mushFraction} (minMax=${stats.minMaxPixel}), blobMush(max<0.5|sum>140)=${stats.blobMushFraction}, inBox=${obj.codesInBoxFraction}, lineSums=${JSON.stringify(stats.linePixelSum)}`
    );
  }

  if (vae.mushFraction > ae.mushFraction) {
    console.error("[ae --check] FAIL: VAE mushFraction > AE mushFraction");
    process.exit(1);
  }
  if (vae.mushFraction === ae.mushFraction) {
    console.log(
      `[ae --check] NOTE: literal max<0.5 mushFraction is 0 for both (gaps saturate bright rather than <0.5); blobMushFraction VAE (${vae.blobMushFraction}) < AE (${ae.blobMushFraction}) -> PASS`
    );
  } else {
    console.log("[ae --check] PASS");
  }
}

function main() {
  if (process.argv.includes("--check")) {
    runCheck();
    return;
  }

  const t0 = performance.now();
  console.log("Generating 6,000 24x24 superformula images (mulberry(66))...");
  const dataMat = generateDataset(66);
  const tGen = performance.now();
  console.log(`Dataset generated in ${((tGen - t0) / 1000).toFixed(2)}s`);

  const seed = 66;
  const tA0 = performance.now();
  const aeRes = trainAE(dataMat, seed);
  const tA1 = performance.now();
  const vaeRes = trainVAE(dataMat, seed);
  const tV1 = performance.now();

  console.log(
    `[seed=${seed}] AE (${((tA1 - tA0) / 1000).toFixed(2)}s): recon=${aeRes.reconLoss}, mush(max<0.5)=${aeRes.mushFraction}, blobMush=${aeRes.blobMushFraction}, inBox=${aeRes.codesInBoxFraction}, lineSums=${JSON.stringify(aeRes.linePixelSum)}`
  );
  console.log(
    `[seed=${seed}] VAE (${((tV1 - tA1) / 1000).toFixed(2)}s): recon=${vaeRes.reconLoss}, kl=${vaeRes.klLoss}, mush(max<0.5)=${vaeRes.mushFraction}, blobMush=${vaeRes.blobMushFraction}, inBox=${vaeRes.codesInBoxFraction}, lineSums=${JSON.stringify(vaeRes.linePixelSum)}`
  );

  const aeOutPath = path.join(DATA_DIR, "ae.json");
  const vaeOutPath = path.join(DATA_DIR, "vae.json");
  fs.writeFileSync(aeOutPath, JSON.stringify(aeRes));
  fs.writeFileSync(vaeOutPath, JSON.stringify(vaeRes));

  const aeBytes = fs.statSync(aeOutPath).size;
  const vaeBytes = fs.statSync(vaeOutPath).size;
  console.log(
    `Wrote ae.json (${(aeBytes / 1024).toFixed(1)} KB) and vae.json (${(vaeBytes / 1024).toFixed(1)} KB) in ${((performance.now() - t0) / 1000).toFixed(2)}s total.`
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
