import localFont from "next/font/local";

/*
 * Fontes do site, num módulo só: o layout de [lang] e o global-not-found usam
 * as mesmas instâncias (o next/font exige chamada no escopo do módulo).
 *
 * Arquivos próprios em src/assets/fonts (OFL): os mesmos variáveis "latin" do Google
 * Fonts, recortados (fontTools) para o que o site usa:
 * - eixo de peso só no intervalo usado (Inter e JetBrains Mono 400–700, Space Grotesk
 *   500–700);
 * - caracteres: ASCII, os acentos do português, a pontuação tipográfica (– — “ ” ‘ ’ … ‹ › •),
 *   × ÷ ° € − e as setas ↑ ↓ que o recorte do Google tinha. O resto cai na fonte do sistema,
 *   como antes (o recorte latin do Google também não tinha → ≈ ▍ ✓ ◆);
 * - recursos OpenType de texto (kern, liga, calt, tnum, case...).
 * Total 60 KB em vez de 102 KB (Inter 48 → 21, Space Grotesk 22 → 14, Mono 31 → 25): as três
 * baixam antes da primeira pintura, e no 4G lento cada 20 KB a menos é ~0,1 s de LCP.
 * Ao trocar texto com caractere novo fora do ASCII/português, refaça o recorte com
 * scripts/fonts/subset.sh (e atualize o unicode-range das três, igual nas três: o next/font só aceita literais), ou o glifo vem da fonte do sistema.
 *
 * - Space Grotesk (display): pinta o nome gigante do hero, que é o LCP. Preload.
 * - Inter (corpo): texto corrido. Preload, com display "optional": o parágrafo do hero pinta
 *   uma vez só, com o fallback métrico se a Inter não chegar a tempo (na próxima página ela
 *   já está no cache).
 * - JetBrains Mono (terminal, rótulos, números): sem preload; chega com swap e o fallback
 *   ajustado segura o layout (as linhas stack:/agentes: do hero têm quebra fixa).
 *
 * As variáveis --ff-* são cruas; o @theme do globals.css as expõe como
 * --font-display, --font-sans e --font-mono (utilitários font-display, font-sans, font-mono).
 */

const display = localFont({
  src: [{ path: "../assets/fonts/space-grotesk-latin-wght.woff2", weight: "500 700", style: "normal" }],
  variable: "--ff-display",
  display: "swap",
  adjustFontFallback: "Arial",
  declarations: [{ prop: "unicode-range", value: "U+0020-007E,U+00A0,U+00A7,U+00A9-00AB,U+00B0,U+00B2,U+00B7,U+00BA-00BB,U+00C0-00C3,U+00C7,U+00C9-00CA,U+00CD,U+00D3-00D5,U+00D7,U+00DA,U+00E0-00E3,U+00E7,U+00E9-00EA,U+00ED,U+00F3-00F5,U+00F7,U+00FA,U+00FC,U+2013-2014,U+2018-2019,U+201C-201D,U+2022,U+2026,U+2039-203A,U+20AC,U+2191,U+2193,U+2212" }],
});

const sans = localFont({
  src: [{ path: "../assets/fonts/inter-latin-wght.woff2", weight: "400 700", style: "normal" }],
  variable: "--ff-sans",
  display: "optional",
  adjustFontFallback: "Arial",
  declarations: [{ prop: "unicode-range", value: "U+0020-007E,U+00A0,U+00A7,U+00A9-00AB,U+00B0,U+00B2,U+00B7,U+00BA-00BB,U+00C0-00C3,U+00C7,U+00C9-00CA,U+00CD,U+00D3-00D5,U+00D7,U+00DA,U+00E0-00E3,U+00E7,U+00E9-00EA,U+00ED,U+00F3-00F5,U+00F7,U+00FA,U+00FC,U+2013-2014,U+2018-2019,U+201C-201D,U+2022,U+2026,U+2039-203A,U+20AC,U+2191,U+2193,U+2212" }],
});

const mono = localFont({
  src: [{ path: "../assets/fonts/jetbrains-mono-latin-wght.woff2", weight: "400 700", style: "normal" }],
  variable: "--ff-mono",
  display: "swap",
  preload: false,
  adjustFontFallback: "Arial",
  declarations: [{ prop: "unicode-range", value: "U+0020-007E,U+00A0,U+00A7,U+00A9-00AB,U+00B0,U+00B2,U+00B7,U+00BA-00BB,U+00C0-00C3,U+00C7,U+00C9-00CA,U+00CD,U+00D3-00D5,U+00D7,U+00DA,U+00E0-00E3,U+00E7,U+00E9-00EA,U+00ED,U+00F3-00F5,U+00F7,U+00FA,U+00FC,U+2013-2014,U+2018-2019,U+201C-201D,U+2022,U+2026,U+2039-203A,U+20AC,U+2191,U+2193,U+2212" }],
});

/** Classes que definem as variáveis --ff-* no <html>. */
export const fontVariables = [display, sans, mono].map((f) => f.variable).join(" ");
