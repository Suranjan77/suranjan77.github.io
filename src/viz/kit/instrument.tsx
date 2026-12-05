"use client";

/**
 * The instrument HUD: controls and readouts for lessons drawn by the field.
 * Gauges, dials and switches in hairline and light rather than web forms, so
 * the panel reads as part of the observatory. Every piece is a native control
 * or carries the matching ARIA role.
 */
import { useId, type ReactNode } from "react";
import { formatNumber } from "./scale";

export function InstrumentSection({ label, children, aside }: { label: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="grid gap-3" aria-label={label}>
      <header className="flex items-center gap-3">
        <h3 className="instrument-label">{label}</h3>
        <span className="h-px flex-1 bg-line" aria-hidden="true" />
        {aside}
      </header>
      {children}
    </section>
  );
}

export interface GaugeProps {
  label: string;
  value: number;
  min: number;
  max: number;
  /** Where the arc's fill starts from (0 for a signed quantity, min otherwise). */
  origin?: number;
  format?: (value: number) => string;
  tone?: "accent" | "counter" | "ink";
  /** A short word under the number. */
  caption?: string;
}

/** A 240° dial with a lit arc from `origin` to `value`. */
export function Gauge({ label, value, min, max, origin = min, format = (v) => formatNumber(v), tone = "accent", caption }: GaugeProps) {
  const sweep = (240 * Math.PI) / 180;
  const start = Math.PI / 2 + (Math.PI * 2 - sweep) / 2;
  const angle = (v: number) => start + (Math.max(0, Math.min(1, (v - min) / (max - min || 1)))) * sweep;
  const r = 34;
  const point = (a: number, radius = r): [number, number] => [44 + radius * Math.cos(a), 44 + radius * Math.sin(a)];
  const arc = (a0: number, a1: number) => {
    const [x0, y0] = point(Math.min(a0, a1));
    const [x1, y1] = point(Math.max(a0, a1));
    const large = Math.abs(a1 - a0) > Math.PI ? 1 : 0;
    return `M ${x0} ${y0} A ${r} ${r} 0 ${large} 1 ${x1} ${y1}`;
  };
  const colour = tone === "accent" ? "var(--accent)" : tone === "counter" ? "var(--counter)" : "var(--color-ink)";
  const ticks = Array.from({ length: 13 }, (_, i) => start + (i / 12) * sweep);
  const text = format(value);
  return (
    <div className="grid justify-items-center" role="meter" aria-label={label} aria-valuemin={min} aria-valuemax={max} aria-valuenow={value} aria-valuetext={`${text}${caption ? `, ${caption}` : ""}`}>
      <svg viewBox="0 0 88 80" className="w-full max-w-[7.5rem]" aria-hidden="true">
        {ticks.map((a, i) => {
          const [x0, y0] = point(a, r + 5);
          const [x1, y1] = point(a, r + (i % 6 === 0 ? 10 : 8));
          return <line key={i} x1={x0} y1={y0} x2={x1} y2={y1} stroke="var(--color-ink-faint)" strokeWidth={i % 6 === 0 ? 1.2 : 0.7} />;
        })}
        <path d={arc(start, start + sweep)} fill="none" stroke="var(--color-line-strong)" strokeWidth="2" strokeLinecap="round" />
        <path d={arc(angle(origin), angle(value))} fill="none" stroke={colour} strokeWidth="3.5" strokeLinecap="round" style={{ filter: `drop-shadow(0 0 4px ${colour})` }} />
        <circle cx={point(angle(value))[0]} cy={point(angle(value))[1]} r="3.2" fill={colour} />
        <text x="44" y="47" textAnchor="middle" className="fill-ink font-mono text-[15px] tabular-nums">
          {text}
        </text>
        {caption ? (
          <text x="44" y="61" textAnchor="middle" className="fill-ink-faint font-mono text-[7px] uppercase tracking-[0.18em]">
            {caption}
          </text>
        ) : null}
      </svg>
      <span className="instrument-label -mt-2">{label}</span>
    </div>
  );
}

/**
 * A square matrix (2×2 or 3×3, row-major) in large type. Columns are where
 * the basis vectors land; they dim left to right, like the arrows on the stage.
 */
export function MatrixReadout({ name, m }: { name: string; m: readonly number[] }) {
  const size = m.length === 9 ? 3 : 2;
  const tones = ["text-ink", "text-ink-muted", "text-ink-faint"];
  const rows = Array.from({ length: size }, (_, r) => m.slice(r * size, r * size + size));
  return (
    <div className="flex items-center gap-3" aria-label={`${name} = [${rows.map((row) => `[${row.map((v) => formatNumber(v)).join(", ")}]`).join(", ")}]`}>
      <span className="font-display text-3xl italic text-ink" aria-hidden="true">
        {name}
      </span>
      <span className="instrument-matrix" style={{ gridTemplateColumns: `repeat(${size}, auto)` }} aria-hidden="true">
        {m.map((v, k) => (
          <span key={k} className={tones[k % size]}>
            {formatNumber(v)}
          </span>
        ))}
      </span>
    </div>
  );
}

export interface ScrubberProps {
  label: string;
  value: number;
  playing: boolean;
  onChange(value: number): void;
  onPlay(): void;
}

/** A timeline from 0 to 1 with a transport button. */
export function Scrubber({ label, value, playing, onChange, onPlay }: ScrubberProps) {
  const id = useId();
  return (
    <div className="grid grid-cols-[auto_1fr_auto] items-center gap-3">
      <button type="button" onClick={onPlay} className="instrument-icon" aria-label={playing ? `Restart: ${label}` : `Play: ${label}`}>
        <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true">
          {playing ? <path d="M3 2h3v12H3zM10 2h3v12h-3z" fill="currentColor" /> : <path d="M4 2l10 6-10 6z" fill="currentColor" />}
        </svg>
      </button>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <input
        id={id}
        type="range"
        className="instrument-range"
        min={0}
        max={1}
        step={0.01}
        value={value}
        aria-valuetext={`${Math.round(value * 100)}%`}
        style={{ ["--fill" as string]: `${value * 100}%` }}
        onChange={(event) => onChange(Number(event.currentTarget.value))}
      />
      <output htmlFor={id} className="w-9 text-right font-mono text-xs tabular-nums text-ink-muted">
        {Math.round(value * 100)}%
      </output>
    </div>
  );
}

export interface ModeSwitchProps<T extends string> {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange(value: T): void;
}

/** A row of latching switches; one is always down. */
export function ModeSwitch<T extends string>({ label, value, options, onChange }: ModeSwitchProps<T>) {
  return (
    <div role="radiogroup" aria-label={label} className="instrument-switch">
      {options.map((option) => (
        <button key={option.value} type="button" role="radio" aria-checked={option.value === value} onClick={() => onChange(option.value)}>
          {option.label}
        </button>
      ))}
    </div>
  );
}

/** The unit cube and its image under a 3×3 `m` (row-major), drawn in a small oblique view. */
export function TransformGlyph({ m }: { m: readonly number[] }) {
  const s = 5.5;
  // Oblique projection: x right, y up, z back and to the right.
  const flat = (x: number, y: number, z: number) => `${11 + (x + 0.45 * z) * s},${15 - (y + 0.35 * z) * s}`;
  const image = (x: number, y: number, z: number) => flat(m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z);
  const corners: [number, number, number][] = [
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
    [1, 1, 0],
    [1, 0, 1],
    [0, 1, 1],
    [1, 1, 1],
  ];
  const edges: [number, number][] = [
    [0, 1],
    [0, 2],
    [0, 3],
    [1, 4],
    [1, 5],
    [2, 4],
    [2, 6],
    [3, 5],
    [3, 6],
    [4, 7],
    [5, 7],
    [6, 7],
  ];
  const path = (point: (x: number, y: number, z: number) => string) => edges.map(([a, b]) => `M${point(...corners[a])}L${point(...corners[b])}`).join("");
  return (
    <svg viewBox="0 0 24 24" className="size-6" aria-hidden="true">
      <path d={path(flat)} fill="none" stroke="var(--color-ink-faint)" strokeWidth="0.5" strokeDasharray="1 1" />
      <path d={path(image)} fill="none" stroke="currentColor" strokeWidth="0.9" strokeLinejoin="round" />
    </svg>
  );
}

export function InstrumentButton({ children, onClick, pressed, label, wide }: { children: ReactNode; onClick(): void; pressed?: boolean; label?: string; wide?: boolean }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={pressed} aria-label={label} className={`instrument-button ${wide ? "col-span-full" : ""}`}>
      {children}
    </button>
  );
}
