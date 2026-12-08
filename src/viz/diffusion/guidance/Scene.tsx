"use client";

import DivineStage from "@/viz/divine/DivineStage";
import { mount } from "./scene.js";

export default function GuidanceScene() {
  return (
    <DivineStage
      mount={mount}
      label="Classifier-free guidance: two pictures, a rose window and a crescent moon, sharing one sky of static"
      description="Static that can become either a rose window or a crescent moon. Lift the spark to sample; the bead sets the guidance strength, and C swaps the prompt."
    />
  );
}
