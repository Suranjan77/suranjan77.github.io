/**
 * Particle Swarm Optimisation (PSO) over the rugged 2D landscape:
 *   v ← w·v + c1·r1·(pBest − x) + c2·r2·(gBest − x)
 *   x ← x + v
 */
import { createRng } from "@/viz/kit/math/rng";
import { ruggedLoss } from "../landscapes-and-local-search/model";

export interface SwarmParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  px: number;
  py: number;
  pLoss: number;
}

export interface SwarmState {
  particles: SwarmParticle[];
  gx: number;
  gy: number;
  gLoss: number;
}

export function runPso(n: number, steps: number, inertia: number, c1: number, c2: number, seed = 1): SwarmState {
  const rng = createRng(seed);
  const particles: SwarmParticle[] = Array.from({ length: n }, () => {
    const x = rng.uniform(-2.3, 2.3);
    const y = rng.uniform(-1.9, 1.9);
    const loss = ruggedLoss(x, y);
    return { x, y, vx: rng.uniform(-0.2, 0.2), vy: rng.uniform(-0.2, 0.2), px: x, py: y, pLoss: loss };
  });

  let gx = particles[0].x;
  let gy = particles[0].y;
  let gLoss = particles[0].pLoss;
  for (const p of particles) {
    if (p.pLoss < gLoss) { gLoss = p.pLoss; gx = p.x; gy = p.y; }
  }

  for (let s = 0; s < steps; s++) {
    for (const p of particles) {
      const r1 = rng.next();
      const r2 = rng.next();
      p.vx = inertia * p.vx + c1 * r1 * (p.px - p.x) + c2 * r2 * (gx - p.x);
      p.vy = inertia * p.vy + c1 * r1 * (p.py - p.y) + c2 * r2 * (gy - p.y);
      const speed = Math.hypot(p.vx, p.vy);
      if (speed > 0.65) { p.vx = (p.vx / speed) * 0.65; p.vy = (p.vy / speed) * 0.65; }
      p.x = Math.max(-2.45, Math.min(2.45, p.x + p.vx));
      p.y = Math.max(-2.05, Math.min(2.05, p.y + p.vy));
      const loss = ruggedLoss(p.x, p.y);
      if (loss < p.pLoss) { p.pLoss = loss; p.px = p.x; p.py = p.y; }
      if (loss < gLoss) { gLoss = loss; gx = p.x; gy = p.y; }
    }
  }
  return { particles, gx, gy, gLoss };
}
