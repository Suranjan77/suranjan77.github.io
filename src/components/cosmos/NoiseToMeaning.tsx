"use client";

/*
 * The home hero: Gaussian static that resolves into the eight-track
 * constellation of the atlas, by the same maths as the diffusion lessons.
 *
 * Particles follow the probability-flow ODE of a Gaussian mixture (one
 * component per track) whose score is exact, from a high noise level down to
 * almost none; they take their track's colour as the noise falls and the
 * component they belong to becomes clear. They hold, twinkle, dissolve back
 * into noise by the forward process, and resolve again.
 *
 * The twinkling background stars are adapted from "Twinkling Starfield"
 * (cosmic-space/03) in Forever AI Components by isas1, MIT licence:
 * https://github.com/isas1/forever-ai-components
 */
import { useRef } from "react";
import { createRng } from "@/viz/kit/math/rng";
import { createMixture, type Mixture } from "@/viz/kit/math/mixture";
import { mixRgba, rgba, type Rgba } from "@/viz/kit/tokens";
import { useAmbientCanvas, type AmbientFrame } from "./useAmbientCanvas";

const SIGMA_MAX = 3.2;
const SIGMA_MIN = 0.03;
const RESOLVE = 6.5;
const HOLD = 4;
const DISSOLVE = 2.6;
const CYCLE = RESOLVE + HOLD + DISSOLVE;
const CLUSTER_SPREAD = 0.11;

interface Particle {
  x: number;
  y: number;
  /** Fixed noise direction used by the forward (dissolve) process. */
  ex: number;
  ey: number;
  /** Position at the end of the resolve phase. */
  hx: number;
  hy: number;
  size: number;
  phase: number;
}

interface Star {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
}

export interface HeroTrack {
  id: string;
  title: string;
}

function buildMixture(count: number): Mixture {
  return createMixture(
    Array.from({ length: count }, (_, i) => {
      const angle = -Math.PI / 2 + (i * Math.PI * 2) / count;
      return { x: Math.cos(angle), y: Math.sin(angle), s: CLUSTER_SPREAD, weight: 1 };
    }),
  );
}

/** σ during the resolve phase: geometric from SIGMA_MAX to SIGMA_MIN, eased. */
function sigmaAt(progress: number): number {
  const eased = 1 - Math.pow(1 - progress, 1.6);
  return SIGMA_MAX * Math.pow(SIGMA_MIN / SIGMA_MAX, eased);
}

export default function NoiseToMeaning({ tracks, className = "" }: { tracks: readonly HeroTrack[]; className?: string }) {
  const state = useRef({
    mixture: buildMixture(tracks.length),
    particles: [] as Particle[],
    stars: [] as Star[],
    responsibilities: new Float64Array(tracks.length),
    trackColours: [] as Rgba[],
    labelFont: "",
    width: 0,
    height: 0,
  });

  const setup = ({ width, height }: { width: number; height: number }) => {
    const s = state.current;
    const rng = createRng(2024);
    const area = width * height;
    const count = Math.round(Math.min(1500, Math.max(420, area / 520)));
    const sigma = SIGMA_MAX;
    s.particles = Array.from({ length: count }, () => {
      const ex = rng.gaussian();
      const ey = rng.gaussian();
      return { x: ex * sigma, y: ey * sigma, ex, ey, hx: 0, hy: 0, size: 0.7 + rng.next() * 1.2, phase: rng.next() * 6.283 };
    });
    s.stars = Array.from({ length: Math.round(Math.min(160, area / 9000)) }, () => ({
      x: rng.next(),
      y: rng.next(),
      r: 0.3 + rng.next() * 1.1,
      phase: rng.next() * 6.283,
      speed: 0.4 + rng.next() * 1.3,
    }));
    s.width = width;
    s.height = height;
  };

  const canvasRef = useAmbientCanvas(setup, (frame: AmbientFrame) => {
    const s = state.current;
    const { ctx, width, height, palette, still } = frame;
    if (s.trackColours.length === 0 || still) {
      s.trackColours = tracks.map((t) => palette.track[t.id]);
      const el = ctx.canvas;
      s.labelFont = `500 10px ${getComputedStyle(el).getPropertyValue("--font-geist-mono") || "ui-monospace"}, ui-monospace, monospace`;
    }

    ctx.clearRect(0, 0, width, height);

    // Layout: the constellation sits right of the headline on wide screens.
    // The text column is 34rem wide inside the 76rem page container; the
    // ring (radius `unit`, labels centred under each cluster) fits to its right.
    const pageLeft = Math.max(0, (width - 1216) / 2) + 24;
    const textRight = pageLeft + 544 + 40;
    const half = (width - 24 - textRight) / 2;
    const wideUnit = Math.min(height * 0.31, half - 90);
    const wide = width >= 1100 && wideUnit >= 150;
    const cx = wide ? textRight + half : width * 0.5;
    const cy = wide ? height * 0.48 : height * 0.58;
    const unit = wide ? wideUnit : Math.min(width * 0.36, height * 0.26);
    const fade = wide ? 1 : 0.55;

    // Background stars (adapted from Twinkling Starfield).
    const t = frame.time;
    for (const star of s.stars) {
      const twinkle = still ? 0.6 : 0.5 + 0.5 * Math.sin(t * star.speed + star.phase);
      ctx.fillStyle = rgba(palette.ink, (0.12 + twinkle * 0.45) * fade);
      ctx.beginPath();
      ctx.arc(star.x * width, star.y * height, star.r * (0.7 + twinkle * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }

    const cycle = still ? RESOLVE + 0.01 : t % CYCLE;
    const resolving = cycle < RESOLVE;
    const holding = !resolving && cycle < RESOLVE + HOLD;
    const progress = resolving ? cycle / RESOLVE : 1;
    let sigma: number;

    const { mixture, particles, responsibilities } = s;
    const components = mixture.components;
    const n = components.length;

    if (still) {
      // One resolved frame: run the flow to the end once.
      sigma = SIGMA_MIN;
      const steps = 90;
      for (const p of particles) {
        p.x = p.ex * SIGMA_MAX;
        p.y = p.ey * SIGMA_MAX;
        let prev = SIGMA_MAX;
        for (let i = 1; i <= steps; i++) {
          const next = sigmaAt(i / steps);
          flowStep(mixture, p, prev, next);
          prev = next;
        }
      }
    } else if (resolving) {
      // Probability-flow ODE from σ(prev) to σ(now), in a few sub-steps for stability.
      const prevProgress = Math.max(0, (cycle - frame.dt) / RESOLVE);
      const from = cycle - frame.dt <= 0 ? SIGMA_MAX : sigmaAt(prevProgress);
      sigma = sigmaAt(progress);
      if (cycle - frame.dt <= 0) {
        for (const p of particles) {
          p.x = p.ex * SIGMA_MAX;
          p.y = p.ey * SIGMA_MAX;
        }
      }
      const sub = 3;
      for (const p of particles) {
        let prev = from;
        for (let i = 1; i <= sub; i++) {
          const next = from + ((sigma - from) * i) / sub;
          flowStep(mixture, p, prev, next);
          prev = next;
        }
        p.hx = p.x;
        p.hy = p.y;
      }
    } else if (holding) {
      sigma = SIGMA_MIN;
    } else {
      // Forward process: x_σ = x_0 + σ ε, with σ rising back to the maximum.
      const k = (cycle - RESOLVE - HOLD) / DISSOLVE;
      sigma = SIGMA_MIN + (SIGMA_MAX - SIGMA_MIN) * k * k;
      for (const p of particles) {
        p.x = p.hx + p.ex * sigma;
        p.y = p.hy + p.ey * sigma;
      }
    }

    // Draw particles, coloured by how clearly they belong to one track.
    const grey = palette.inkMuted;
    for (const p of particles) {
      let best = 0;
      let max = -Infinity;
      for (let k = 0; k < n; k++) {
        const c = components[k];
        const v = c.s * c.s + sigma * sigma;
        const dx = p.x - c.x;
        const dy = p.y - c.y;
        const value = -(dx * dx + dy * dy) / (2 * v);
        responsibilities[k] = value;
        if (value > max) {
          max = value;
          best = k;
        }
      }
      let total = 0;
      for (let k = 0; k < n; k++) total += Math.exp(responsibilities[k] - max);
      const confidence = (1 / total - 1 / n) / (1 - 1 / n);
      const colour = mixRgba(grey, s.trackColours[best], Math.max(0, Math.min(1, confidence)));
      const twinkle = holding ? 0.75 + 0.25 * Math.sin(t * 2.2 + p.phase) : 1;
      const alpha = (0.35 + 0.6 * Math.max(0, confidence)) * twinkle * fade;
      const x = cx + p.x * unit;
      const y = cy + p.y * unit;
      if (x < -4 || y < -4 || x > width + 4 || y > height + 4) continue;
      ctx.fillStyle = rgba(colour, alpha);
      const r = p.size * (0.8 + 0.5 * Math.max(0, confidence));
      ctx.fillRect(x - r / 2, y - r / 2, r, r);
    }

    // Track names fade in once the constellation has resolved (wide screens only).
    if (wide) {
      const labelAlpha = still ? 0.85 : holding ? Math.min(1, (cycle - RESOLVE) / 0.8) * 0.85 : resolving ? Math.max(0, (progress - 0.85) / 0.15) * 0.85 : Math.max(0, 1 - (cycle - RESOLVE - HOLD) / 0.6) * 0.85;
      if (labelAlpha > 0.01) {
        ctx.font = s.labelFont;
        ctx.textBaseline = "middle";
        tracks.forEach((track, i) => {
          const c = components[i];
          const lx = cx + c.x * unit;
          const ly = cy + c.y * unit + unit * CLUSTER_SPREAD * 3.6;
          ctx.textAlign = "center";
          ctx.fillStyle = rgba(s.trackColours[i], labelAlpha);
          ctx.fillText(track.title.toUpperCase(), lx, ly);
        });
      }
    }
  });

  return <canvas ref={canvasRef} aria-hidden="true" className={`block h-full w-full ${className}`} />;
}

function flowStep(mixture: Mixture, p: Particle, sigma: number, sigmaNext: number) {
  // Inline score for speed (see viz/kit/math/mixture.ts for the reference version).
  const components = mixture.components;
  let max = -Infinity;
  const n = components.length;
  const logs = flowScratch;
  for (let k = 0; k < n; k++) {
    const c = components[k];
    const v = c.s * c.s + sigma * sigma;
    const dx = p.x - c.x;
    const dy = p.y - c.y;
    const value = Math.log(c.weight / v) - (dx * dx + dy * dy) / (2 * v);
    logs[k] = value;
    if (value > max) max = value;
  }
  let total = 0;
  let gx = 0;
  let gy = 0;
  for (let k = 0; k < n; k++) {
    const c = components[k];
    const v = c.s * c.s + sigma * sigma;
    const r = Math.exp(logs[k] - max);
    total += r;
    gx += (r * (c.x - p.x)) / v;
    gy += (r * (c.y - p.y)) / v;
  }
  const step = 0.5 * (sigma * sigma - sigmaNext * sigmaNext);
  p.x += (step * gx) / total;
  p.y += (step * gy) / total;
}

const flowScratch = new Float64Array(16);
