"use client";

import { createContext } from "react";

/** Where PlateMargin renders the Observations lens of a plate page (null: it renders where it stands). */
export const PlateLensSlot = createContext<HTMLElement | null>(null);
