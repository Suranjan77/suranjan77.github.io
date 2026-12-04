"use client";

/**
 * Colours for canvas code. CSS tokens are OKLCH and may use color-mix, which
 * not every canvas implementation parses, so each token is resolved once to
 * sRGB by painting it into a 1×1 canvas.
 */
export interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

let probe: CanvasRenderingContext2D | null = null;
const cache = new Map<string, Rgba>();

export function resolveColor(css: string): Rgba {
  const key = css.trim();
  const hit = cache.get(key);
  if (hit) return hit;
  if (!probe) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    probe = canvas.getContext("2d", { willReadFrequently: true });
  }
  if (!probe || !key) return { r: 255, g: 255, b: 255, a: 1 };
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = "#000";
  probe.fillStyle = key;
  probe.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = probe.getImageData(0, 0, 1, 1).data;
  const value = { r, g, b, a: a / 255 };
  cache.set(key, value);
  return value;
}

export function rgba(color: Rgba, alpha = 1): string {
  return `rgba(${color.r},${color.g},${color.b},${(color.a * alpha).toFixed(3)})`;
}

export function mixRgba(a: Rgba, b: Rgba, t: number): Rgba {
  return {
    r: Math.round(a.r + (b.r - a.r) * t),
    g: Math.round(a.g + (b.g - a.g) * t),
    b: Math.round(a.b + (b.b - a.b) * t),
    a: a.a + (b.a - a.a) * t,
  };
}

export interface VizPalette {
  accent: Rgba;
  counter: Rgba;
  ink: Rgba;
  inkMuted: Rgba;
  inkFaint: Rgba;
  ground: Rgba;
  surface: Rgba;
  void: Rgba;
  line: Rgba;
  track: Record<string, Rgba>;
}

const trackNames = [
  "probability",
  "linear-algebra",
  "calculus",
  "classical-ml",
  "deep-learning",
  "diffusion",
  "llms",
  "optimisation",
];

/** Reads the palette as it applies to `element` (so [data-track] accents are honoured). */
export function readPalette(element: Element): VizPalette {
  const style = getComputedStyle(element);
  const read = (name: string, fallback: string) => resolveColor(style.getPropertyValue(name).trim() || fallback);
  return {
    accent: read("--accent", "#9ad"),
    counter: read("--counter", "#fc6"),
    ink: read("--color-ink", "#eef"),
    inkMuted: read("--color-ink-muted", "#aab"),
    inkFaint: read("--color-ink-faint", "#778"),
    ground: read("--color-ground", "#0b1020"),
    surface: read("--color-surface", "#121a30"),
    void: read("--color-void", "#070a14"),
    line: read("--color-line-strong", "rgba(200,210,255,.24)"),
    track: Object.fromEntries(trackNames.map((name) => [name, read(`--color-track-${name}`, "#fff")])),
  };
}

/** Font family string of an element, for canvas text. */
export function readFont(element: Element, weight = 400, size = 12): string {
  return `${weight} ${size}px ${getComputedStyle(element).fontFamily}`;
}
