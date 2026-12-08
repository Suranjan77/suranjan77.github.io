"use client";

import { useLesson } from "@/features/lesson/context";
import DivineCanvas from "./DivineCanvas";
import type { DivineMount } from "./host";

/**
 * A lesson's Divine scene inside LessonHud: fills the stage, follows the
 * lesson step (scenes drive their spark to each step's beat via host.onStep),
 * and reports readiness and live notes to the observation log.
 */
export default function DivineStage({ mount, label, description }: { mount: DivineMount; label: string; description?: string }) {
  const { step, stepCount, setStep, markReady, report, showTick } = useLesson();
  return (
    <DivineCanvas
      mount={mount}
      label={label}
      description={description}
      className="divine-lesson [grid-area:stage]"
      step={step}
      stepCount={stepCount}
      setStep={setStep}
      report={report}
      showTick={showTick}
      onReady={markReady}
    />
  );
}
