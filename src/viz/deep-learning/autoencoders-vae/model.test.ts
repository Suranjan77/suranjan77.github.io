import { describe, expect, it } from "vitest";
import { biggestHole, codeBounds, codes, createTrainer, initNet, LATENT, lossAndGrads, makeData, mapQuality, objective, PIXELS, render, type Net } from "./model";

describe("autoencoder and VAE", () => {
  const data = makeData(5);

  it("draws three kinds of picture with values in [0, 1]", () => {
    expect(data.n).toBe(120);
    const ring = render(2, 2);
    expect(Math.max(...ring)).toBeLessThanOrEqual(1);
    expect(Math.min(...data.images)).toBeGreaterThanOrEqual(0);
    // A horizontal bar on row 3 is brightest on row 3.
    const bar = render(0, 3);
    expect(bar[3 * 8 + 4]).toBeCloseTo(1, 12);
  });

  it("has a KL term of zero when the encoder outputs N(0, 1) exactly", () => {
    const net = initNet(1);
    for (const key of ["Wm", "bm", "Wv", "bv"] as const) net[key].fill(0);
    const { kl } = lossAndGrads(net, data.images.slice(0, 3 * PIXELS), 3, true, 1, new Float64Array(3 * LATENT));
    expect(kl).toBeCloseTo(0, 14);
  });

  it("backpropagates exactly, for both models (finite differences)", () => {
    const n = 4;
    const X = data.images.slice(0, n * PIXELS);
    const eps = Float64Array.from({ length: n * LATENT }, (_, i) => Math.sin(i + 1));
    for (const variational of [false, true]) {
      const net = initNet(2);
      const { grads } = lossAndGrads(net, X, n, variational, 0.7, eps);
      const h = 1e-6;
      const probe: [keyof Net, number][] = [["We", 37], ["be", 3], ["Wm", 5], ["bm", 1], ["Wd", 9], ["Wo", 200], ["bo", 17]];
      if (variational) probe.push(["Wv", 4], ["bv", 0]);
      for (const [key, i] of probe) {
        const original = net[key][i];
        net[key][i] = original + h;
        const up = objective(lossAndGrads(net, X, n, variational, 0.7, eps), 0.7);
        net[key][i] = original - h;
        const down = objective(lossAndGrads(net, X, n, variational, 0.7, eps), 0.7);
        net[key][i] = original;
        expect(grads[key][i], `${variational ? "vae" : "ae"} ${key}[${i}]`).toBeCloseTo((up - down) / (2 * h), 5);
      }
    }
  });

  // Training both models once is the slow part; share it between the claims below.
  const ae = createTrainer(data, false, 11);
  const vae = createTrainer(data, true, 11);
  const start = { ae: NaN, vae: NaN };
  ae.run(1);
  vae.run(1);
  start.ae = ae.last.recon;
  start.vae = vae.last.recon + vae.last.kl;
  ae.run(799);
  vae.run(799);

  it("learns to reconstruct", () => {
    expect(ae.last.recon).toBeLessThan(start.ae * 0.5);
    expect(vae.last.recon + vae.last.kl).toBeLessThan(start.vae * 0.6);
  });

  it("packs the VAE's codes near the origin, at roughly unit scale", () => {
    const { mu } = codes(vae.net, data);
    let mean = 0;
    let sq = 0;
    for (const v of mu) {
      mean += v / mu.length;
      sq += (v * v) / mu.length;
    }
    expect(Math.abs(mean)).toBeLessThan(0.5);
    expect(Math.sqrt(sq)).toBeLessThan(2);
  });

  it("decodes the space between codes more plausibly with the VAE than the plain autoencoder", () => {
    const aeBox = codeBounds(codes(ae.net, data).mu, 0);
    const vaeBox: [[number, number], [number, number]] = [[-2, 2], [-2, 2]];
    const aeHoles = mapQuality(ae.net, data, aeBox);
    const vaeHoles = mapQuality(vae.net, data, vaeBox);
    expect(vaeHoles).toBeLessThan(aeHoles);
    // The plain autoencoder's worst gap is clearly implausible.
    const hole = biggestHole(ae.net, data, aeBox);
    expect(hole.distance).toBeGreaterThan(0.15);
    expect(hole.z[0]).toBeGreaterThanOrEqual(aeBox[0][0]);
    expect(hole.z[0]).toBeLessThanOrEqual(aeBox[0][1]);
  });
});
