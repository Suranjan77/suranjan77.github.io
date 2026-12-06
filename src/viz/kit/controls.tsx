"use client";

import { useId, type ReactNode } from "react";
import { formatNumber } from "./scale";

export function ControlGroup({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0 border-0 p-0">
      {title ? <legend className="label-mono mb-3 text-ink-faint">{title}</legend> : null}
      <div className="grid gap-4">{children}</div>
    </fieldset>
  );
}

export interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange(value: number): void;
  /** Formats the visible value and aria-valuetext. */
  format?: (value: number) => string;
  hint?: string;
}

export function Slider({ label, value, min, max, step = 0.01, onChange, format, hint }: SliderProps) {
  const id = useId();
  const text = format ? format(value) : formatNumber(value, step >= 1 ? 0 : 2);
  const fill = `${((value - min) / (max - min || 1)) * 100}%`;
  return (
    <div className="grid gap-1">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm text-ink-muted">
          {label}
        </label>
        <output htmlFor={id} className="font-mono text-sm tabular-nums text-ink">
          {text}
        </output>
      </div>
      <input
        id={id}
        type="range"
        className="kit-range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={text}
        style={{ ["--fill" as string]: fill }}
        onChange={(event) => onChange(Number(event.currentTarget.value))}
      />
      {hint ? <p className="text-xs text-ink-faint">{hint}</p> : null}
    </div>
  );
}

export interface SegmentedProps<T extends string> {
  label: string;
  value: T;
  options: readonly { value: NoInfer<T>; label: string }[];
  onChange(value: NoInfer<T>): void;
}

export function Segmented<T extends string>({ label, value, options, onChange }: SegmentedProps<T>) {
  const id = useId();
  const select = (index: number) => onChange(options[(index + options.length) % options.length].value);
  const current = options.findIndex((o) => o.value === value);
  return (
    <div className="grid gap-2">
      <span id={id} className="text-sm text-ink-muted">
        {label}
      </span>
      <div
        role="radiogroup"
        aria-labelledby={id}
        className="grid grid-cols-[repeat(auto-fit,minmax(4.5rem,1fr))] gap-1 rounded-[1.4rem] hairline p-1"
        onKeyDown={(event) => {
          if (event.key === "ArrowRight" || event.key === "ArrowDown") {
            event.preventDefault();
            select(current + 1);
          } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
            event.preventDefault();
            select(current - 1);
          }
        }}
      >
        {options.map((option, index) => {
          const checked = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={checked}
              tabIndex={checked || (current === -1 && index === 0) ? 0 : -1}
              onClick={() => onChange(option.value)}
              className={`min-h-9 rounded-pill px-3 py-1.5 text-center text-sm leading-tight transition-colors ${
                checked ? "bg-accent text-void" : "text-ink-muted hover:text-ink"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange(value: boolean): void }) {
  return (
    <button
      type="button"
      aria-pressed={checked}
      onClick={() => onChange(!checked)}
      className="flex min-h-10 items-center justify-between gap-3 rounded-card hairline px-3 text-left text-sm text-ink-muted hover:text-ink"
    >
      <span>{label}</span>
      <span
        aria-hidden="true"
        className={`relative h-5 w-9 rounded-pill transition-colors ${checked ? "bg-accent" : "bg-raised"}`}
      >
        <span
          className={`absolute top-0.5 h-4 w-4 rounded-pill bg-ink transition-transform ${
            checked ? "translate-x-4" : "translate-x-0.5"
          }`}
        />
      </span>
    </button>
  );
}

export function ActionButton({
  onClick,
  children,
  variant = "quiet",
  disabled,
  ariaLabel,
}: {
  onClick(): void;
  children: ReactNode;
  variant?: "primary" | "quiet";
  disabled?: boolean;
  ariaLabel?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-pill px-4 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
        variant === "primary" ? "bg-accent text-void hover:brightness-110" : "hairline text-ink-muted hover:text-ink hover:glow"
      }`}
    >
      {children}
    </button>
  );
}

export function Readout({ label, value, tone }: { label: string; value: string; tone?: "accent" | "counter" | "muted" }) {
  const colour = tone === "accent" ? "text-accent" : tone === "counter" ? "text-counter" : "text-ink";
  return (
    <div className="grid gap-0.5">
      <dt className="font-mono text-[0.7rem] tracking-wide text-ink-faint">{label}</dt>
      <dd className={`font-mono text-lg tabular-nums ${colour}`}>{value}</dd>
    </div>
  );
}

export function ReadoutGrid({ children }: { children: ReactNode }) {
  return <dl className="grid grid-cols-2 gap-x-4 gap-y-3">{children}</dl>;
}
