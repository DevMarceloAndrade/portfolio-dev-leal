import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";

/*
 * Fontes do site, num módulo só: o layout de [lang] e o global-not-found usam
 * as mesmas instâncias (o next/font exige chamada no escopo do módulo).
 *
 * Só o subconjunto latin (cobre os acentos do português).
 * - Space Grotesk (display): pinta o nome gigante do hero, que é o LCP. Preload.
 * - Inter (corpo): texto corrido. Preload.
 * - JetBrains Mono (terminal, rótulos, números): sem preload; chega com swap e o
 *   fallback ajustado do next/font segura o layout.
 *
 * As variáveis --ff-* são cruas; o @theme do globals.css as expõe como
 * --font-display, --font-sans e --font-mono (utilitários font-display, font-sans, font-mono).
 */
const display = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--ff-display",
  display: "swap",
});

const sans = Inter({
  subsets: ["latin"],
  variable: "--ff-sans",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--ff-mono",
  display: "swap",
  preload: false,
});

/** Classes que definem as variáveis --ff-* no <html>. */
export const fontVariables = [display, sans, mono].map((f) => f.variable).join(" ");
