import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";

/*
 * Fontes do site, num módulo só: o layout de [lang] e o global-not-found usam
 * as mesmas instâncias (o next/font exige chamada no escopo do módulo).
 *
 * Só o subconjunto latin (cobre os acentos do português).
 * - Space Grotesk (display): pinta o nome gigante do hero, que é o LCP. Preload.
 * - Inter (corpo): texto corrido. Preload, com display "optional" (ver abaixo).
 * - JetBrains Mono (terminal, rótulos, números): sem preload (com preload, o LCP do
 *   estudo subia ~0,7 s no 4G lento); chega com swap e o fallback ajustado do next/font
 *   segura o layout. As linhas stack:/agentes: do hero têm quebra fixa (não dependem da
 *   largura da fonte; ver .listBreak em hero.module.css).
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

// "optional": o parágrafo do hero (candidato a LCP) pinta uma vez só, com o
// fallback métrico do next/font se a Inter não chegar a tempo; sem a troca
// tardia que repintava o texto e empurrava o LCP. Na próxima página ela já
// está no cache.
const sans = Inter({
  subsets: ["latin"],
  variable: "--ff-sans",
  display: "optional",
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
