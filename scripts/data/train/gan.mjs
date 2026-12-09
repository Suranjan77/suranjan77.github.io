import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import {
  Adam,
  Dense,
  Mat,
  ReLU,
  Sequential,
  Sigmoid,
  bceLoss,
  checkGrad,
  makeNormal,
  mulberry,
} from "./nn.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// the trained weights are written straight into the site's data
const DATA_DIR = path.resolve(__dirname, "../../../public/data/divine");

const NUM_MODES = 8;
const RING_RADIUS = 1.0;
const REAL_STD = 0.05;
const BATCH_SIZE = 256;
const TOTAL_STEPS = 4000;
const CKPT_EVERY = 20;
const NUM_CKPTS = TOTAL_STEPS / CKPT_EVERY; // 200
const NUM_SAMPLE_PTS = 4096;
const GRID_SIZE = 64;
const GRID_MIN = -1.6;
const GRID_MAX = 1.6;
const LR = 1e-3;
const BETA1 = 0.5;
const BETA2 = 0.999;
const POINT_SCALE = 1000;
const MODE_RADIUS = 0.3;

const MODES = Array.from({ length: NUM_MODES }, (_, k) => {
  const th = (2 * Math.PI * k) / NUM_MODES;
  return [RING_RADIUS * Math.cos(th), RING_RADIUS * Math.sin(th)];
});

function sampleRealBatch(batchMat, rng, norm) {
  const d = batchMat.data;
  const B = batchMat.rows;
  for (let i = 0; i < B; i++) {
    const k = Math.floor(rng() * NUM_MODES);
    const [mx, my] = MODES[k];
    d[i * 2] = mx + REAL_STD * norm();
    d[i * 2 + 1] = my + REAL_STD * norm();
  }
}

function sampleLatentBatch(zMat, norm) {
  const d = zMat.data;
  for (let i = 0; i < d.length; i++) {
    d[i] = norm();
  }
}

function buildGridCoords() {
  const total = GRID_SIZE * GRID_SIZE;
  const mat = new Mat(total, 2);
  const step = (GRID_MAX - GRID_MIN) / GRID_SIZE;
  let idx = 0;
  for (let r = 0; r < GRID_SIZE; r++) {
    const y = GRID_MIN + (r + 0.5) * step;
    for (let c = 0; c < GRID_SIZE; c++) {
      const x = GRID_MIN + (c + 0.5) * step;
      mat.data[idx * 2] = x;
      mat.data[idx * 2 + 1] = y;
      idx++;
    }
  }
  return mat;
}

function encodePointsB64(ptsData) {
  const n = ptsData.length;
  const int16 = new Int16Array(n);
  let maxAbs = 0;
  for (let i = 0; i < n; i++) {
    const rounded = Math.round(ptsData[i] * POINT_SCALE);
    const clamped = rounded < -32767 ? -32767 : rounded > 32767 ? 32767 : rounded;
    int16[i] = clamped;
    const a = Math.abs(ptsData[i]);
    if (a > maxAbs) maxAbs = a;
  }
  if (maxAbs > 32.7) {
    throw new Error(`Point magnitude ${maxAbs} exceeds Int16 3-decimal range`);
  }
  const bytes = Buffer.from(int16.buffer, int16.byteOffset, int16.byteLength);
  return bytes.toString("base64");
}

function decodePointsB64(b64) {
  const buf = Buffer.from(b64, "base64");
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const n = buf.byteLength / 2;
  const out = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    out[i] = dv.getInt16(i * 2, true) / POINT_SCALE;
  }
  return out;
}

function encodeDiscB64(probsData) {
  const bytes = Buffer.allocUnsafe(probsData.length);
  for (let i = 0; i < probsData.length; i++) {
    let v = Math.round(probsData[i] * 255);
    if (v < 0) v = 0;
    else if (v > 255) v = 255;
    bytes[i] = v;
  }
  return bytes.toString("base64");
}

function evaluateModes(ptsData) {
  const n = ptsData.length / 2;
  const counts = new Int32Array(NUM_MODES);
  const r2 = MODE_RADIUS * MODE_RADIUS;

  for (let i = 0; i < n; i++) {
    const px = ptsData[i * 2];
    const py = ptsData[i * 2 + 1];
    let bestMode = -1;
    let bestD2 = Infinity;
    for (let k = 0; k < NUM_MODES; k++) {
      const dx = px - MODES[k][0];
      const dy = py - MODES[k][1];
      const d2 = dx * dx + dy * dy;
      if (d2 <= r2 && d2 < bestD2) {
        bestD2 = d2;
        bestMode = k;
      }
    }
    if (bestMode >= 0) counts[bestMode]++;
  }

  const fracs = Array.from(counts, (c) => c / n);
  const sorted = [...fracs].sort((a, b) => b - a);
  const top2Sum = sorted[0] + sorted[1];
  const minModeFrac = Math.min(...fracs);
  const activeModes = fracs.filter((f) => f >= 0.06).length;

  return {
    fracs: fracs.map((f) => Number(f.toFixed(4))),
    top2Sum: Number(top2Sum.toFixed(4)),
    minModeFrac: Number(minModeFrac.toFixed(4)),
    activeModes,
    isCollapse: top2Sum > 0.8,
    isCover: minModeFrac >= 0.06,
  };
}

function runGanSeed(seed, { recordCheckpoints = false, lrG = LR, lrD = LR } = {}) {
  const rng = mulberry(seed);
  const norm = makeNormal(rng);

  const G = new Sequential([
    new Dense(2, 64, rng),
    new ReLU(),
    new Dense(64, 64, rng),
    new ReLU(),
    new Dense(64, 2, rng),
  ]);
  const D = new Sequential([
    new Dense(2, 64, rng),
    new ReLU(),
    new Dense(64, 64, rng),
    new ReLU(),
    new Dense(64, 1, rng),
    new Sigmoid(),
  ]);

  const gParams = G.params();
  const dParams = D.params();
  const optG = new Adam(gParams, { lr: lrG, beta1: BETA1, beta2: BETA2 });
  const optD = new Adam(dParams, { lr: lrD, beta1: BETA1, beta2: BETA2 });

  const evalRng = mulberry(10000 + seed);
  const evalNorm = makeNormal(evalRng);
  const fixedZ = new Mat(NUM_SAMPLE_PTS, 2);
  sampleLatentBatch(fixedZ, evalNorm);

  const gridCoords = recordCheckpoints ? buildGridCoords() : null;
  const realSampleData = new Float64Array(NUM_SAMPLE_PTS * 2);
  if (recordCheckpoints) {
    const rRng = mulberry(20000 + seed);
    const rNorm = makeNormal(rRng);
    sampleRealBatch(new Mat(NUM_SAMPLE_PTS, 2, realSampleData), rRng, rNorm);
  }

  const realX = new Mat(BATCH_SIZE, 2);
  const zBatch = new Mat(BATCH_SIZE, 2);
  const ones = new Mat(BATCH_SIZE, 1).fill(1);
  const zeros = new Mat(BATCH_SIZE, 1).fill(0);
  const dAccum = dParams.map((p) => new Float64Array(p.w.length));

  let dOutBuf = null;
  let lastDLoss = 0;
  let lastGLoss = 0;
  const checkpoints = recordCheckpoints ? [] : null;

  for (let step = 1; step <= TOTAL_STEPS; step++) {
    sampleRealBatch(realX, rng, norm);
    const dReal = D.forward(realX);
    const resReal = bceLoss(dReal, ones, dOutBuf, false);
    dOutBuf = resReal.dOut;
    for (let i = 0; i < dOutBuf.data.length; i++) dOutBuf.data[i] *= 0.5;
    D.backward(dOutBuf, false);
    for (let k = 0; k < dParams.length; k++) dAccum[k].set(dParams[k].dw);

    sampleLatentBatch(zBatch, norm);
    const fakeDetach = G.forward(zBatch);
    const dFake = D.forward(fakeDetach);
    const resFake = bceLoss(dFake, zeros, dOutBuf, false);
    dOutBuf = resFake.dOut;
    for (let i = 0; i < dOutBuf.data.length; i++) dOutBuf.data[i] *= 0.5;
    D.backward(dOutBuf, false);
    for (let k = 0; k < dParams.length; k++) {
      const dw = dParams[k].dw;
      const acc = dAccum[k];
      for (let i = 0; i < dw.length; i++) dw[i] += acc[i];
    }
    optD.step();
    lastDLoss = 0.5 * (resReal.loss + resFake.loss);

    sampleLatentBatch(zBatch, norm);
    const fake = G.forward(zBatch);
    const dG = D.forward(fake);
    const resG = bceLoss(dG, ones, dOutBuf, false);
    dOutBuf = resG.dOut;
    const dFakeIn = D.backward(dOutBuf, true);
    G.backward(dFakeIn, false);
    optG.step();
    lastGLoss = resG.loss;

    if (recordCheckpoints && step % CKPT_EVERY === 0) {
      const genPts = G.forward(fixedZ);
      const discGrid = D.forward(gridCoords);
      checkpoints.push({
        step,
        dLoss: Number(lastDLoss.toFixed(4)),
        gLoss: Number(lastGLoss.toFixed(4)),
        ptsB64: encodePointsB64(genPts.data),
        discB64: encodeDiscB64(discGrid.data),
      });
    }
  }

  const finalPts = G.forward(fixedZ);
  const metrics = evaluateModes(finalPts.data);

  return {
    seed,
    lrG,
    lrD,
    metrics,
    lastDLoss: Number(lastDLoss.toFixed(4)),
    lastGLoss: Number(lastGLoss.toFixed(4)),
    realPtsB64: recordCheckpoints ? encodePointsB64(realSampleData) : null,
    checkpoints,
  };
}

async function searchSeedsParallel(seeds, lrG, lrD) {
  const maxConc = Math.min(20, Math.max(4, os.cpus().length - 2));
  const results = [];
  let next = 0;
  let active = 0;

  await new Promise((resolve, reject) => {
    function spawn() {
      while (active < maxConc && next < seeds.length) {
        const seed = seeds[next++];
        active++;
        const w = new Worker(__filename, {
          workerData: { seed, lrG, lrD },
        });
        w.on("message", (msg) => results.push(msg));
        w.on("error", reject);
        w.on("exit", (code) => {
          if (code !== 0) reject(new Error(`Worker exited with code ${code}`));
          active--;
          if (results.length === seeds.length) resolve();
          else spawn();
        });
      }
    }
    spawn();
  });

  results.sort((a, b) => a.seed - b.seed);
  return results;
}

function buildJsonOutput(kind, runRes, specNote = null) {
  const out = {
    kind,
    seed: runRes.seed,
    lrG: runRes.lrG,
    lrD: runRes.lrD,
    betas: [BETA1, BETA2],
    steps: TOTAL_STEPS,
    checkpointEvery: CKPT_EVERY,
    numCheckpoints: runRes.checkpoints.length,
    numPoints: NUM_SAMPLE_PTS,
    pointScale: POINT_SCALE,
    pointEncoding: "int16_le_base64",
    discEncoding: "uint8_base64",
    grid: { size: GRID_SIZE, min: GRID_MIN, max: GRID_MAX },
    realData: {
      modes: MODES,
      std: REAL_STD,
      numPoints: NUM_SAMPLE_PTS,
      ptsB64: runRes.realPtsB64,
    },
    finalMetrics: runRes.metrics,
    finalLosses: { d: runRes.lastDLoss, g: runRes.lastGLoss },
    checkpoints: runRes.checkpoints,
  };
  if (specNote) out.specNote = specNote;
  return out;
}

function runCheck() {
  const rng = mulberry(7);
  const G = new Sequential([
    new Dense(2, 4, rng),
    new ReLU(),
    new Dense(4, 2, rng),
  ]);
  const D = new Sequential([
    new Dense(2, 4, rng),
    new ReLU(),
    new Dense(4, 1, rng),
    new Sigmoid(),
  ]);
  for (const l of [G.layers[0], D.layers[0]]) {
    for (let i = 0; i < l.b.data.length; i++) l.b.data[i] = i % 2 === 0 ? 0.4 : -0.4;
  }
  const z = new Mat(3, 2);
  for (let i = 0; i < z.data.length; i++) z.data[i] = (rng() * 2 - 1) * 0.8 + (i % 2 ? 0.3 : -0.3);
  const ones = new Mat(3, 1).fill(1);
  const gradRes = checkGrad(
    () => bceLoss(D.forward(G.forward(z)), ones, null, false).loss,
    () => {
      const fake = G.forward(z);
      const pred = D.forward(fake);
      const { loss, dOut } = bceLoss(pred, ones, null, false);
      const dFake = D.backward(dOut, true);
      G.backward(dFake, false);
      return loss;
    },
    G.params()
  );
  console.log(`[gan --check] G->D gradCheck maxRelErr=${gradRes.maxRelErr.toExponential(3)}`);
  if (gradRes.maxRelErr >= 1e-5) {
    console.error("GAN gradient check failed!", gradRes.worst);
    process.exit(1);
  }

  for (const [fname, kind] of [
    ["gan-collapse.json", "collapse"],
    ["gan-good.json", "good"],
  ]) {
    const p = path.join(DATA_DIR, fname);
    const obj = JSON.parse(fs.readFileSync(p, "utf8"));
    if (obj.checkpoints.length !== NUM_CKPTS) {
      throw new Error(`${fname}: expected ${NUM_CKPTS} checkpoints, got ${obj.checkpoints.length}`);
    }
    const last = obj.checkpoints[obj.checkpoints.length - 1];
    const pts = decodePointsB64(last.ptsB64);
    const disc = Buffer.from(last.discB64, "base64");
    if (pts.length !== NUM_SAMPLE_PTS * 2) throw new Error(`${fname}: bad pts length`);
    if (disc.length !== GRID_SIZE * GRID_SIZE) throw new Error(`${fname}: bad disc grid length`);
    const metrics = evaluateModes(pts);
    console.log(
      `[gan --check] ${fname} (seed=${obj.seed}, lrG=${obj.lrG}, lrD=${obj.lrD}): top2=${metrics.top2Sum}, minMode=${metrics.minModeFrac}, active=${metrics.activeModes}/8, collapse=${metrics.isCollapse}, cover=${metrics.isCover}, modes=${JSON.stringify(metrics.fracs)}`
    );
    if (kind === "collapse" && !metrics.isCollapse) {
      throw new Error(`${fname}: final checkpoint does not satisfy collapse criterion`);
    }
    if (kind === "good" && !metrics.isCover) {
      throw new Error(`${fname}: final checkpoint does not satisfy cover criterion`);
    }
  }
  console.log("[gan --check] PASS");
}

async function main() {
  if (process.argv.includes("--check")) {
    runCheck();
    return;
  }

  const t0 = performance.now();
  const seeds = Array.from({ length: 40 }, (_, i) => i + 1);
  console.log("Searching GAN seeds 1..40 with exact spec Adam(lr=1e-3, betas=[0.5, 0.999])...");
  const exactResults = await searchSeedsParallel(seeds, LR, LR);

  let coverSeed = null;
  let collapseSeed = null;
  let bestExactTop2 = 0;
  let bestExactSeed = null;

  for (const r of exactResults) {
    const m = r.metrics;
    if (coverSeed === null && m.isCover) coverSeed = r.seed;
    if (collapseSeed === null && m.isCollapse) collapseSeed = r.seed;
    if (m.top2Sum > bestExactTop2) {
      bestExactTop2 = m.top2Sum;
      bestExactSeed = r.seed;
    }
  }
  console.log(
    `Exact spec 1..40 summary: coverSeed=${coverSeed}, collapseSeed=${collapseSeed} (max top2=${bestExactTop2.toFixed(3)} at seed=${bestExactSeed})`
  );

  let collapseLrG = LR;
  let collapseLrD = LR;
  let collapseNote = null;

  if (collapseSeed === null) {
    console.log(
      "0/40 exact-spec seeds achieved >80% within 0.3 of <=2 modes; searching seeds 1..40 with lrG=2e-3, lrD=2e-4 for collapse run..."
    );
    collapseLrG = 2e-3;
    collapseLrD = 2e-4;
    const asymResults = await searchSeedsParallel(seeds, collapseLrG, collapseLrD);
    for (const r of asymResults) {
      if (r.metrics.isCollapse) {
        collapseSeed = r.seed;
        console.log(
          `Found collapse under asymmetric LR at seed=${collapseSeed}: top2=${r.metrics.top2Sum}, modes=${JSON.stringify(r.metrics.fracs)}`
        );
        break;
      }
    }
    collapseNote = `0/40 exact-spec seeds collapsed (max top2=${bestExactTop2} at seed ${bestExactSeed}); recorded with lrG=2e-3, lrD=2e-4 (same architecture, betas [0.5, 0.999], non-saturating loss, batch 256, 4000 steps) at seed ${collapseSeed}.`;
  }

  if (coverSeed === null || collapseSeed === null) {
    console.error(`Failed to find cover (${coverSeed}) or collapse (${collapseSeed})!`);
    process.exit(1);
  }

  console.log(
    `Recording 200 checkpoints: cover seed=${coverSeed} (lr=${LR}), collapse seed=${collapseSeed} (lrG=${collapseLrG}, lrD=${collapseLrD})...`
  );
  const coverRes = runGanSeed(coverSeed, { recordCheckpoints: true, lrG: LR, lrD: LR });
  const collapseRes = runGanSeed(collapseSeed, {
    recordCheckpoints: true,
    lrG: collapseLrG,
    lrD: collapseLrD,
  });

  const collapsePath = path.join(DATA_DIR, "gan-collapse.json");
  const goodPath = path.join(DATA_DIR, "gan-good.json");
  fs.writeFileSync(
    collapsePath,
    JSON.stringify(buildJsonOutput("collapse", collapseRes, collapseNote))
  );
  fs.writeFileSync(goodPath, JSON.stringify(buildJsonOutput("good", coverRes)));

  const cSize = (fs.statSync(collapsePath).size / (1024 * 1024)).toFixed(2);
  const gSize = (fs.statSync(goodPath).size / (1024 * 1024)).toFixed(2);
  console.log(
    `Wrote gan-collapse.json (${cSize} MB, seed=${collapseSeed}) and gan-good.json (${gSize} MB, seed=${coverSeed}) in ${((performance.now() - t0) / 1000).toFixed(2)}s.`
  );
}

if (!isMainThread && workerData && typeof workerData.seed === "number") {
  const res = runGanSeed(workerData.seed, {
    recordCheckpoints: false,
    lrG: workerData.lrG,
    lrD: workerData.lrD,
  });
  parentPort.postMessage(res);
} else if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  main();
}
