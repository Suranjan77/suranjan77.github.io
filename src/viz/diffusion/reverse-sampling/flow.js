// The exact reverse process for a finite data set (Plate XXXII). Self-contained, so it can be
// stringified into a worker: it must not refer to anything outside its own body.
//
// The data are M points y_i. The variance-preserving diffusion with the cosine schedule
//   x_t = a x_0 + s e,   a = cos(πt/2),  s = sin(πt/2)
// has the exact denoised mean (Tweedie)  ŷ(x, t) = Σ w_i y_i,  w = softmax(−|x − a y_i|² / 2s²),
// and the exact probability-flow ODE  dx/dt = −(π/2)(ŷ − a x)/s  (the stiff terms cancel; see the
// frontispiece sketch, which derives it). Three samplers walk from t = ts[0] to t = ts[K]:
//   ode   Heun steps of the flow (the reference: many small steps)
//   ddim  x_s = a_s ŷ + s_s ε̂,  ε̂ = (x − a ŷ)/s            (deterministic, η = 0)
//   ddpm  x_s = a_s ŷ + √(s_s² − σ²) ε̂ + σ z,  σ² = (s_s²/s²)(1 − a²/a_s²)   (fresh noise, η = 1)
// For speed, far-away data are skipped (beyond 6.2σ of the nearest) and, at high noise, nearby data
// are merged into cell means with counts; `exact: true` turns both off.
//
// in:  { Y, M, X0, n, ts, K, mode, seed, exact }   out: Float32Array((K + 1) · n · 2), every step's positions
export function solveSlice({ Y, M, X0, n, ts, K, mode = 'ode', seed = 1, exact = false }) {
  const HP = Math.PI / 2, LV = [0, 0.03, 0.06, 0.12, 0.24, 0.48, 0.96], GC = 0.3;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < M; i++) { const x = Y[2 * i], y = Y[2 * i + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  x0 -= 1e-3; y0 -= 1e-3;
  const NX = Math.ceil((x1 - x0) / GC) + 1, NY = Math.ceil((y1 - y0) / GC) + 1;
  const levels = LV.map(cs => {
    let cx, cy, cm;
    if (cs === 0) { cx = new Float64Array(M); cy = new Float64Array(M); cm = new Float64Array(M).fill(1); for (let i = 0; i < M; i++) { cx[i] = Y[2 * i]; cy[i] = Y[2 * i + 1]; } }
    else {
      const mp = new Map();
      for (let i = 0; i < M; i++) { const k = Math.floor((Y[2 * i] - x0) / cs) * 100003 + Math.floor((Y[2 * i + 1] - y0) / cs); let c = mp.get(k); if (!c) mp.set(k, c = [0, 0, 0]); c[0] += Y[2 * i]; c[1] += Y[2 * i + 1]; c[2]++; }
      const L = mp.size; cx = new Float64Array(L); cy = new Float64Array(L); cm = new Float64Array(L); let j = 0;
      for (const c of mp.values()) { cx[j] = c[0] / c[2]; cy[j] = c[1] / c[2]; cm[j] = c[2]; j++; }
    }
    const L = cx.length, cell = new Int32Array(L), start = new Int32Array(NX * NY + 1);
    for (let j = 0; j < L; j++) { const ci = Math.min(NX - 1, Math.floor((cx[j] - x0) / GC)), cj = Math.min(NY - 1, Math.floor((cy[j] - y0) / GC)); cell[j] = cj * NX + ci; start[cell[j] + 1]++; }
    for (let c = 0; c < NX * NY; c++) start[c + 1] += start[c];
    const fill = start.slice(0, NX * NY), sx = new Float64Array(L), sy = new Float64Array(L), sm = new Float64Array(L);
    for (let j = 0; j < L; j++) { const p = fill[cell[j]]++; sx[p] = cx[j]; sy[p] = cy[j]; sm[p] = cm[j]; }
    return { L, start, sx, sy, sm };
  });
  const tmpD = new Float64Array(M), tmpJ = new Int32Array(M), res = new Float64Array(3);
  // res = [ŷx, ŷy, distance to the nearest datum (scaled by a)]
  function mean(x, y, a, sg, lev, dprev) {
    const inv = 1 / (2 * sg * sg), { start, sx, sy, sm } = lev;
    let Ra = exact ? Infinity : 6.2 * sg + 1.6 * dprev, nc = 0, dm = Infinity;
    for (;;) {
      const Ry = Ra / a, cx = x / a, cy = y / a;
      const i0 = Math.max(0, Math.floor((cx - Ry - x0) / GC)), i1 = Math.min(NX - 1, Math.floor((cx + Ry - x0) / GC));
      const j0 = Math.max(0, Math.floor((cy - Ry - y0) / GC)), j1 = Math.min(NY - 1, Math.floor((cy + Ry - y0) / GC));
      const R2 = Ra * Ra; nc = 0; dm = Infinity;
      for (let cj = j0; cj <= j1; cj++) for (let ci = i0; ci <= i1; ci++) {
        const c = cj * NX + ci;
        for (let j = start[c], e = start[c + 1]; j < e; j++) { const dx = x - a * sx[j], dy = y - a * sy[j], d2 = dx * dx + dy * dy; if (d2 <= R2) { tmpD[nc] = d2; tmpJ[nc++] = j; if (d2 < dm) dm = d2; } }
      }
      if (nc > 0) { const dmin = Math.sqrt(dm); if (Ra >= dmin + 6.2 * sg) break; Ra = dmin + 6.2 * sg + 1e-9; } else Ra = Ra * 2 + 1;
    }
    let W = 0, bx = 0, by = 0;
    for (let k = 0; k < nc; k++) { const j = tmpJ[k], w = sm[j] * Math.exp(-(tmpD[k] - dm) * inv); W += w; bx += w * sx[j]; by += w * sy[j]; }
    res[0] = bx / W; res[1] = by / W; res[2] = Math.sqrt(dm);
  }
  const levelFor = (a, s) => { if (exact) return levels[0]; const need = 0.06 * s / a; for (let l = LV.length - 1; l > 0; l--) if (LV[l] <= need) return levels[l]; return levels[0]; };
  // a seeded Gaussian for DDPM's fresh noise (mulberry32 + Box–Muller)
  let st = (seed >>> 0) || 1;
  const uni = () => { st = (st + 0x6d2b79f5) >>> 0; let t = st; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const gauss = () => Math.sqrt(-2 * Math.log(uni() + 1e-12)) * Math.cos(2 * Math.PI * uni());

  const out = new Float32Array((K + 1) * n * 2), cx = new Float64Array(n), cy = new Float64Array(n), dp = new Float64Array(n).fill(Infinity);
  for (let i = 0; i < n; i++) { cx[i] = X0[2 * i]; cy[i] = X0[2 * i + 1]; out[2 * i] = cx[i]; out[2 * i + 1] = cy[i]; }
  for (let k = 0; k < K; k++) {
    const ta = ts[k], tb = ts[k + 1];
    const A = Math.max(1e-12, Math.cos(HP * ta)), S = Math.sin(HP * ta), A2 = tb <= 0 ? 1 : Math.max(1e-12, Math.cos(HP * tb)), S2 = tb <= 0 ? 0 : Math.sin(HP * tb);
    if (mode === 'ode') {
      const h = tb - ta, lev = levelFor(A2, S2);
      for (let i = 0; i < n; i++) {
        const x = cx[i], y = cy[i];
        mean(x, y, A, S, lev, dp[i]); const k1x = -HP * (res[0] - A * x) / S, k1y = -HP * (res[1] - A * y) / S; dp[i] = res[2];
        if (S2 > 0) {
          const xe = x + h * k1x, ye = y + h * k1y;
          mean(xe, ye, A2, S2, lev, dp[i]); const k2x = -HP * (res[0] - A2 * xe) / S2, k2y = -HP * (res[1] - A2 * ye) / S2;
          cx[i] = x + 0.5 * h * (k1x + k2x); cy[i] = y + 0.5 * h * (k1y + k2y);
        } else { cx[i] = x + h * k1x; cy[i] = y + h * k1y; }
        const o = ((k + 1) * n + i) * 2; out[o] = cx[i]; out[o + 1] = cy[i];
      }
    } else {
      const lev = levelFor(A, S);
      const sig2 = mode === 'ddpm' && S2 > 0 ? (S2 * S2 / (S * S)) * (1 - (A * A) / (A2 * A2)) : 0;
      const dir = Math.sqrt(Math.max(0, S2 * S2 - sig2)), sd = Math.sqrt(Math.max(0, sig2));
      for (let i = 0; i < n; i++) {
        const x = cx[i], y = cy[i];
        mean(x, y, A, S, lev, dp[i]); dp[i] = res[2];
        const ex = (x - A * res[0]) / S, ey = (y - A * res[1]) / S;
        let nx = A2 * res[0] + dir * ex, ny = A2 * res[1] + dir * ey;
        if (sd > 0) { nx += sd * gauss(); ny += sd * gauss(); }
        cx[i] = nx; cy[i] = ny;
        const o = ((k + 1) * n + i) * 2; out[o] = nx; out[o + 1] = ny;
      }
    }
  }
  return out;
}
