import { Barlow, Barlow_Condensed } from "next/font/google";

/** Tipografía del mock `index-sin-foto.html` (solo formulario / sección lead). */
export const formReferenceBarlow = Barlow({
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
  variable: "--font-form-sans",
});

export const formReferenceBarlowCondensed = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["500", "600"],
  display: "swap",
  variable: "--font-form-display",
});

export const formReferenceFontClassName = `${formReferenceBarlow.variable} ${formReferenceBarlowCondensed.variable}`;