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
