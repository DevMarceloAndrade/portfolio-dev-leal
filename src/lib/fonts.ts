import { IBM_Plex_Mono, IBM_Plex_Sans, Newsreader } from "next/font/google";

/*
 * Fontes do site, num módulo só: o layout de [lang] e o global-not-found usam
 * as mesmas instâncias (o next/font exige chamada no escopo do módulo).
 *
 * Só o subconjunto latin (já cobre os acentos do português). Preload apenas da
 * Plex Sans, que pinta o maior elemento da primeira tela (o parágrafo de
 * abertura). A Newsreader variável com o eixo opsz pesa ≈130 KB e, com preload,
 * disputava banda com a fonte do texto; ela chega com display: swap e o
 * fallback ajustado do next/font segura o layout. Itálico e Mono também sem
 * preload.
 */
const newsreader = Newsreader({
  subsets: ["latin"],
  style: ["normal"],
  axes: ["opsz"],
  variable: "--font-newsreader",
  display: "swap",
  preload: false,
});

const newsreaderItalic = Newsreader({
  subsets: ["latin"],
  style: ["italic"],
  variable: "--font-newsreader-italic",
  display: "swap",
  preload: false,
});

const plexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  // 600: cabeça embutida dos parágrafos dos estudos (.para-head).
  weight: ["400", "500", "600"],
  style: ["normal"],
  variable: "--font-plex-sans",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
  display: "swap",
  preload: false,
});

/** Classes que definem as variáveis --font-* no <html>. */
export const fontVariables = [newsreader, newsreaderItalic, plexSans, plexMono].map((f) => f.variable).join(" ");

/**
 * Aplica a preferência salva antes da primeira pintura (sem flash de tema).
 * Sem preferência salva, não toca no <html> e o CSS segue prefers-color-scheme.
 */
export const themeScript = `(function(){try{var t=localStorage.getItem("theme");if(t==="light"||t==="dark"){document.documentElement.dataset.theme=t;}}catch(e){}})();`;
