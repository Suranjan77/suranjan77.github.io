"use client";

import DivineStage from "@/viz/divine/DivineStage";
import { mount } from "./scene.js";

export default function ReverseSamplingScene() {
  return (
    <DivineStage
      mount={mount}
      label="Reverse sampling: a rose window refocusing out of static"
      description="Sixty-five thousand grains of static. Lift the spark to run the sampler backwards from noise to the picture."
    />
  );
}
