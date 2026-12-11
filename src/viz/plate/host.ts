import type { Scope } from "./scope.js";

/** What PlateStage hands a scene when it mounts (PlateHost adds the sheet, the controls, the caption and, for lessons not yet redesigned, the ruler). */
export interface StageHost {
  /** The scene's canvas; it fills the stage. */
  canvas: HTMLCanvasElement;
  /** A layer over the canvas for scene-made DOM (doors, links, hidden ranges). Children get pointer events; the layer itself does not. */
  overlay: HTMLDivElement;
  /** Owns every frame, timer, listener and worker; disposed on unmount. */
  scope: Scope;
  reduced: boolean;
  /** URL of a runtime data file in public/data/. */
  data(name: string): string;
  /** Fetch public/data/<name> as JSON; never settles after unmount. */
  json<T = unknown>(name: string): Promise<T>;
  /** Fetch public/data/<name> as an ArrayBuffer; never settles after unmount. */
  bin(name: string): Promise<ArrayBuffer>;
  /** Current lesson step (0-based) and how many there are. */
  readonly step: number;
  readonly stepCount: number;
  /** Called now with the current step, and whenever the lesson step changes. */
  onStep(fn: (step: number) => void): void;
  setStep(step: number): void;
  /** Report the step's challenge and live notes to the observation log. */
  report(status: { met: boolean; notes: readonly string[] }): void;
  /** Update the screen-reader description of what the scene shows. */
  describe(text: string): void;
  /** Set attributes on the canvas (role, aria-label, aria-valuemin…). */
  canvasAttrs(attrs: Record<string, string>): void;
  /**
   * Keyboard shortcuts. Listens on the window but skips text inputs and dialogs,
   * and only passes ←/→ when focus is inside the stage (←/→ elsewhere move lesson steps).
   */
  onKey(fn: (event: KeyboardEvent) => void): void;
  /** Client-side navigation (for scene-made links). */
  navigate(href: string): void;
  /** Whether the stage is on screen and the tab visible (runScene pauses otherwise). */
  visible(): boolean;
  /** The first frame has painted. */
  ready(): void;
  /** Give up and show the still fallback (also marks the stage ready). */
  fail(error: unknown): void;
}

