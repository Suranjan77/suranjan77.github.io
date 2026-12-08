"use client";

import DivineStage from "@/viz/divine/DivineStage";
import { mount } from "./scene.js";

export default function ForwardNoisingScene() {
  return (
    <DivineStage
      mount={mount}
      label="Forward noising: a rose window drowning in its own dusk"
      description="Sixty-five thousand grains of a stained-glass window. Pull the spark down to let each grain's own noise in, until only a round glow is left."
    />
  );
}
