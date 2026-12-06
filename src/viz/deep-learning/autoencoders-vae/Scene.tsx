"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useField, useFieldForm } from "@/features/field/FieldProvider";
import { pointerToStage, viewFor, type StageView } from "@/features/field/optics/stage";
import { HudSceneLayout } from "@/viz/kit/HudSceneLayout";
import { ActionButton, Segmented } from "@/viz/kit/controls";
import { VaeLightForm, type VaeLightState } from "./form";
import { codeBounds, codes, createTrainer, decodeOne, makeData, nearestDistance } from "./model";

export default function AutoencodersVaeScene() {
  const [mode, setMode] = useState<"ae" | "vae">("vae");
  const [probe, setProbe] = useState<[number, number]>([0.1, 0.1]);
  const [stageRect, setStageRect] = useState<DOMRect | null>(null);
  const stageElRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const data = useMemo(() => makeData(1, 30), []);
  const nets = useMemo(() => {
    const aeT = createTrainer(data, false, 0, 1);
    aeT.run(220);
    const vaeT = createTrainer(data, true, 0.6, 1);
    vaeT.run(220);
    return { ae: aeT.net, vae: vaeT.net };
  }, [data]);

  const variational = mode === "vae";
  const net = variational ? nets.vae : nets.ae;

  const view = useMemo<StageView | null>(
    () => (stageRect ? viewFor(stageRect.left, stageRect.top, stageRect.width, stageRect.height, 3.8, 2.3) : null),
    [stageRect],
  );
  const viewRef = useRef<StageView | null>(null);
  viewRef.current = view;

  const stateRef = useRef<VaeLightState>({ net, data, variational, probe });
  stateRef.current = { net, data, variational, probe };

  const field = useField();
  const form = useMemo(
    () => (field ? new VaeLightForm(field.capacity, () => viewRef.current, stateRef.current) : null),
    [field],
  );
  useLayoutEffect(() => {
    if (form) form.state = { net, data, variational, probe };
  }, [form, net, data, variational, probe]);
  useFieldForm(form, stageElRef);

  const measure = useCallback(() => {
    const el = stageElRef.current;
    if (el) setStageRect(el.getBoundingClientRect());
  }, []);
  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    if (ro && stageElRef.current) ro.observe(stageElRef.current);
    return () => {
      window.removeEventListener("resize", measure);
      ro?.disconnect();
    };
  }, [measure]);

  const setFromPointer = useCallback((clientX: number, clientY: number) => {
    const v = viewRef.current;
    if (!v) return;
    const [wx, wy] = pointerToStage(v, clientX, clientY);
    if (wx > -0.2) return;
    const { mu } = codes(net, data);
    const box = variational ? [[-2.6, 2.6], [-2.6, 2.6]] as [[number, number], [number, number]] : codeBounds(mu, 0.18);
    const u = Math.max(0, Math.min(1, (wx + 3.15) / 2.8));
    const t = Math.max(0, Math.min(1, (wy + 1.4) / 2.8));
    setProbe([
      box[0][0] + u * (box[0][1] - box[0][0]),
      box[1][0] + t * (box[1][1] - box[1][0]),
    ]);
  }, [net, data, variational]);

  const dist = useMemo(() => nearestDistance(decodeOne(net, probe), data), [net, probe, data]);

  return (
    <HudSceneLayout
      stage={
        <div
          ref={stageElRef}
          onPointerDown={(e) => {
            draggingRef.current = true;
            (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
            setFromPointer(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => { if (draggingRef.current) setFromPointer(e.clientX, e.clientY); }}
          onPointerUp={() => { draggingRef.current = false; }}
          className="relative h-full w-full cursor-move select-none touch-none"
        >
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full border border-hairline/70 bg-paper/55 px-4 py-1.5 backdrop-blur-md">
            <span className="font-display text-xs italic text-ink/90">
              {`${variational ? "VAE (KL-packed)" : "Plain Autoencoder"}  ·  z = (${probe[0].toFixed(2)}, ${probe[1].toFixed(2)})  ·  nearest-image dist = ${dist.toFixed(3)}`}
            </span>
          </div>
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-paper/45 px-3 py-1 font-mono text-[10px] tracking-wider uppercase text-ink-soft/75 backdrop-blur-sm">
            Drag probe z inside the latent sky (left) to decode an 8×8 light image (right)
          </div>
        </div>
      }
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <Segmented
            label="Model"
            value={mode}
            onChange={(m) => {
              setMode(m);
              setProbe([0, 0]);
            }}
            options={[
              { value: "ae", label: "Plain AE" },
              { value: "vae", label: "VAE" },
            ]}
          />
          <ActionButton
            onClick={() => {
              const u1 = Math.max(1e-4, Math.random());
              const u2 = Math.random();
              const z1 = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
              const z2 = Math.sqrt(-2 * Math.log(u1)) * Math.sin(2 * Math.PI * u2);
              setProbe([z1, z2]);
            }}
          >
            Sample z ~ N(0, I)
          </ActionButton>
        </div>
      }
    />
  );
}
