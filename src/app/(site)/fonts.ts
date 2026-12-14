import { Fraunces, Source_Serif_4 } from "next/font/google";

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

export const fontVariables = `${romanFont.variable} ${bookFont.variable}`;
