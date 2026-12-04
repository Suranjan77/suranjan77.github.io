"use client";

/*
 * 404 art: particles spiral into a dark centre and never resolve into anything.
 * Adapted from "Black-hole Accretion Swirl" (cosmic-space/02) in Forever AI
 * Components by isas1, MIT licence: https://github.com/isas1/forever-ai-components
 *
 * Changes: colours from the site palette (the track accents cool to ink as
 * they fall in), seeded randomness, shared pause/reduced-motion handling, no
 * pointer boost.
 */
import { useRef } from "react";
import { createRng } from "@/viz/kit/math/rng";
import { mixRgba, rgba } from "@/viz/kit/tokens";
import { useAmbientCanvas } from "./useAmbientCanvas";

interface Grain {
  angle: number;
  radius: number;
  speed: number;
  hue: number;
}

const trackOrder = ["probability", "linear-algebra", "calculus", "classical-ml", "deep-learning", "diffusion", "llms", "optimisation"];

export default function LostSignal() {
  const grains = useRef<Grain[]>([]);

  const canvasRef = useAmbientCanvas(
    () => {
      const rng = createRng(404);
      grains.current = Array.from({ length: 150 }, () => ({
        angle: rng.next() * Math.PI * 2,
        radius: 40 + rng.next() * 160,
        speed: 0.4 + rng.next() * 0.5,
        hue: rng.int(trackOrder.length),
      }));
    },
    ({ ctx, width, height, dt, palette, still }) => {
      const cx = width / 2;
      const cy = height / 2;
      const scale = Math.min(width, height) / 420;
      if (still) ctx.clearRect(0, 0, width, height);
      else {
        ctx.fillStyle = rgba(palette.ground, 0.24);
        ctx.fillRect(0, 0, width, height);
      }
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, 0.42);
      ctx.rotate(0.35);
      for (const g of grains.current) {
        if (!still) {
          g.angle += dt * 60 * g.speed * (60 / Math.max(g.radius, 30)) * 0.022;
          g.radius -= dt * 60 * 0.16;
          if (g.radius < 26) {
            g.radius = 180 + ((g.angle * 997) % 30);
          }
        }
        const heat = 1 - (g.radius - 26) / 160;
        const colour = mixRgba(palette.track[trackOrder[g.hue]], palette.inkFaint, Math.max(0, Math.min(1, heat)));
        ctx.fillStyle = rgba(colour, 0.35 + (1 - heat) * 0.6);
        ctx.beginPath();
        ctx.arc(Math.cos(g.angle) * g.radius * scale, Math.sin(g.angle) * g.radius * scale, (1 + (1 - heat) * 1.4) * scale, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      const horizon = ctx.createRadialGradient(cx, cy, 2, cx, cy, 32 * scale);
      horizon.addColorStop(0, rgba(palette.void, 1));
      horizon.addColorStop(0.7, rgba(palette.void, 1));
      horizon.addColorStop(0.9, rgba(palette.accent, 0.35));
      horizon.addColorStop(1, rgba(palette.accent, 0));
      ctx.fillStyle = horizon;
      ctx.beginPath();
      ctx.arc(cx, cy, 32 * scale, 0, Math.PI * 2);
      ctx.fill();
    },
  );

  return <canvas ref={canvasRef} aria-hidden="true" className="block h-full w-full" />;
}
