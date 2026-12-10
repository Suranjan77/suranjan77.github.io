import { Fraunces, Geist, Geist_Mono, Instrument_Serif, Source_Serif_4 } from "next/font/google";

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

/** Paper pages: titles, engraved capitals, labels and the signature line. */
export const romanFont = Fraunces({
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
  variable: "--font-fraunces",
  display: "swap",
});

/** Paper pages: the reading text. */
export const bookFont = Source_Serif_4({
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
  variable: "--font-source-serif",
  display: "swap",
});

export const fontVariables = `${displayFont.variable} ${sansFont.variable} ${monoFont.variable} ${romanFont.variable} ${bookFont.variable}`;
