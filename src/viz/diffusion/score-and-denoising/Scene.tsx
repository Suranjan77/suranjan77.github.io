"use client";

import DivineStage from "@/viz/divine/DivineStage";
import { mount } from "./scene.js";

export default function ScoreAndDenoisingScene() {
  return (
    <DivineStage
      mount={mount}
      label="Score and denoising: one grain of static and every place it could have come from"
      description="A grain of static over a ghost of the rose window. The panes it could have come from light up, an arrow shows the score, and a small spark marks the best guess of its origin."
    />
  );
}
