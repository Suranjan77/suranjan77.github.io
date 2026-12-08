"use client";

import DivineStage from "@/viz/divine/DivineStage";
import { mount } from "./scene.js";

export default function TrainingObjectiveScene() {
  return (
    <DivineStage
      mount={mount}
      label="The diffusion loss: rays of noise from every part of the picture converging on one point of static"
      description="A probe point in the static, with thousands of rays from every part of the rose window that could have sent a grain there. Drag the spark to aim the guessed ray; a ring shows the loss, which can shrink only to a floor."
    />
  );
}
