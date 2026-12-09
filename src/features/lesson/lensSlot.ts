"use client";

import { createContext } from "react";

/**
 * The plate's legend: a box the scene places on the plate (host.legend), where the
 * page writes the lesson's equations. PlateStage hands its element up through this
 * setter; PlateLesson renders the server-made maths into it.
 */
export const PlateLegendSlot = createContext<(el: HTMLElement | null) => void>(() => {});
