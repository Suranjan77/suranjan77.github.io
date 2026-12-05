"use client";

/**
 * Mounts the field once for the whole visit: a fixed canvas behind every
 * page, and the engine loaded lazily behind it. The layout never unmounts on
 * client-side navigation, so neither does the field.
 */
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import type { FieldForm, FieldHandle } from "./types";

const FieldContext = createContext<FieldHandle | null>(null);

export function FieldProvider({ children }: { children: ReactNode }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [handle, setHandle] = useState<FieldHandle | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    let dispose: (() => void) | null = null;
    import("./engine")
      .then(({ FieldEngine }) => {
        if (cancelled) return;
        const engine = new FieldEngine(canvas);
        dispose = () => engine.dispose();
        setHandle(engine);
        canvas.dataset.fieldReady = "true";
        // For debugging in development only.
        if (process.env.NODE_ENV !== "production") (window as unknown as { __field: unknown }).__field = engine;
      })
      .catch((error: unknown) => {
        // WebGL is required by design; without it the pages still read, unlit.
        console.error("The field could not start:", error);
      });
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, []);

  // Each page has its own heading through the nebula; navigating glides between them.
  const pathname = usePathname();
  useEffect(() => {
    handle?.setRoute(pathname ?? "/");
  }, [handle, pathname]);

  return (
    <FieldContext.Provider value={handle}>
      <canvas ref={canvasRef} aria-hidden="true" className="field-canvas" />
      {children}
    </FieldContext.Provider>
  );
}

/** The field, once it has started; null before then. */
export function useField(): FieldHandle | null {
  return useContext(FieldContext);
}

/**
 * Shows `form` while `target` is on screen. Below `threshold` of it visible,
 * the particles are released back into noise, and they condense again when
 * the visitor scrolls back.
 */
export function useFieldForm(form: FieldForm | null, target: RefObject<Element | null>, threshold = 0.2): FieldHandle | null {
  const field = useField();
  const formRef = useRef(form);
  useLayoutEffect(() => {
    formRef.current = form;
  });

  useEffect(() => {
    const element = target.current;
    if (!field || !element || !form) return;
    let shown = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        const visible = entry.isIntersecting && entry.intersectionRatio >= threshold;
        if (visible === shown) return;
        shown = visible;
        field.setForm(visible ? formRef.current : null, element);
      },
      { threshold: [0, threshold, 0.5, 1] },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      field.setForm(null);
    };
  }, [field, form, target, threshold]);

  return field;
}
