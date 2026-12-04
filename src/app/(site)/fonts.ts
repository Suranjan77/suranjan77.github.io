import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";

/** Display serif: titles and the hero. A star-atlas plate feel. */
export const displayFont = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument",
  display: "swap",
});

/** Body text and controls. */
export const sansFont = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
  display: "swap",
});

/** Labels, readouts and numbers. */
export const monoFont = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

export const fontVariables = `${displayFont.variable} ${sansFont.variable} ${monoFont.variable}`;
