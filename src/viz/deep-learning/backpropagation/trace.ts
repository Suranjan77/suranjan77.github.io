// Scalar shared ReLU with two readouts. All reverse terms use one snapshot.
export function traceWeight(w: number, x = 1, targets: readonly [number, number] = [0, 0]) {
  const z = w * x;
  const h = Math.max(0, z);
  const outputs = [h, 2 * h] as const;
  const residuals = [outputs[0] - targets[0], outputs[1] - targets[1]] as const;
  const returns = [residuals[0], 2 * residuals[1]] as const;
  const gate = z > 0 ? 1 : 0;
  return {
    z, h, outputs, residuals, returns, gate,
    loss: (residuals[0] ** 2 + residuals[1] ** 2) / 2,
    gradient: (returns[0] + returns[1]) * gate * x,
  };
}

/** The two pipes as weights of their own: which 0 is w, 1 is the pipe with weight 1, 2 the pipe with weight 2. */
export function nudgeOne(w: number, which: 0 | 1 | 2, delta: number) {
  const now = traceWeight(w);
  const blame = [now.gradient, now.residuals[0] * now.h, now.residuals[1] * now.h] as const;
  const weights = [w, 1, 2].map((value, i) => i === which ? value + delta : value);
  const h = Math.max(0, weights[0]);
  const loss = ((weights[1] * h) ** 2 + (weights[2] * h) ** 2) / 2;
  return { now, blame, loss, predicted: blame[which] * delta, measured: loss - now.loss };
}

export function nudgeWeight(w: number, delta: number) {
  const start = traceWeight(w);
  const end = traceWeight(w + delta);
  return {
    start, end,
    predicted: start.gradient * delta,
    measured: end.loss - start.loss,
    crossesKink: start.gate !== end.gate,
  };
}
