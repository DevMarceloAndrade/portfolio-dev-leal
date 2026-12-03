"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

type Ric = (cb: () => void, opts?: { timeout: number }) => number;

/** Quanto tempo sem rolagem, ponteiro ou tecla conta como "parado". */
const QUIET_MS = 1200;
/**
 * Espera máxima por um período ocioso. Com o grafo do hero desenhando a 120 Hz, o navegador
 * quase nunca tem um período ocioso longo: sem teto, a fila nunca andava e as seções
 * chegavam frias na rolagem. Cada bloco custa 10–40 ms (desktop) num quadro de quem está
 * parado lendo o hero, em vez de cair no meio da rolagem.
 */
const IDLE_TIMEOUT_MS = 500;
/** Intervalo entre dois blocos. */
const GAP_MS = 350;

/**
 * Desktop: depois da carga, "aquece" os blocos com `content-visibility: auto` (.cv-auto),
 * um por vez e só quando a página está parada. Sem isso, o estilo, o layout e a pintura de
 * um bloco inteiro caíam no quadro em que ele chegava perto da tela, no meio da rolagem.
 *
 * Regras (r8: o aquecimento antigo, por relógio, tornava visível uma seção de ~5 mil px a
 * cada 160 ms e trocou o soluço da rolagem por um soluço no hero):
 * - começa só depois do load e de QUIET_MS sem rolagem, ponteiro ou tecla;
 * - um bloco por vez (período ocioso ou, no máximo, IDLE_TIMEOUT_MS), GAP_MS entre eles;
 * - qualquer rolagem, ponteiro ou tecla pausa a fila; ela volta após QUIET_MS de calma;
 * - os blocos são pequenos (cartões de estudo, seções de até ~2,4 mil px) e as alturas
 *   estimadas batem com as reais (globals.css), então pintar um não move o resto da página;
 * - blocos que o navegador já pintou (perto da tela) saem da fila.
 *
 * No celular nada acontece: lá o content-visibility segue poupando a CPU e a bateria.
 * Também marca `<html data-loaded>` no load (o grão do fundo entra aí, fora do caminho do LCP).
 */
export function CvWarmup() {
  const pathname = usePathname();
  useEffect(() => {
    const root = document.documentElement;
    const markLoaded = () => root.setAttribute("data-loaded", "");
    if (document.readyState === "complete") markLoaded();
    else window.addEventListener("load", markLoaded, { once: true });

    if (!window.matchMedia("(min-width: 1024px) and (pointer: fine)").matches) {
      return () => window.removeEventListener("load", markLoaded);
    }
    const w = window as Window & { requestIdleCallback?: Ric; cancelIdleCallback?: (id: number) => void };
    const ric: Ric = w.requestIdleCallback
      ? (cb, opts) => w.requestIdleCallback!(cb, opts)
      : (cb) => window.setTimeout(cb, 200);
    const cancelIdle = (id: number) => (w.cancelIdleCallback ? w.cancelIdleCallback(id) : window.clearTimeout(id));

    let lastInput = performance.now();
    let idle = 0;
    let timer = 0;
    let stopped = false;
    let queue: HTMLElement[] = [];

    // O bloco em si sempre tem caixa; quem fica "pulado" é o conteúdo (o primeiro filho).
    const isSkipped = (el: HTMLElement) => {
      const child = el.firstElementChild;
      return child && typeof child.checkVisibility === "function" ? !child.checkVisibility({ contentVisibilityAuto: true }) : true;
    };

    const schedule = (ms: number) => {
      window.clearTimeout(timer);
      cancelIdle(idle);
      timer = window.setTimeout(() => {
        idle = ric(step, { timeout: IDLE_TIMEOUT_MS });
      }, ms);
    };

    function step() {
      if (stopped) return;
      const calm = performance.now() - lastInput;
      if (calm < QUIET_MS) return schedule(QUIET_MS - calm + 50);
      queue = queue.filter((el) => el.isConnected && el.style.contentVisibility !== "visible" && isSkipped(el));
      const el = queue.shift();
      if (!el) return;
      el.style.contentVisibility = "visible";
      // O trabalho do bloco cai no próximo quadro; o seguinte só depois do intervalo.
      schedule(GAP_MS);
    }

    const onInput = () => {
      lastInput = performance.now();
    };
    const opts = { passive: true, capture: true } as const;
    window.addEventListener("wheel", onInput, opts);
    window.addEventListener("scroll", onInput, opts);
    window.addEventListener("pointermove", onInput, opts);
    window.addEventListener("pointerdown", onInput, opts);
    window.addEventListener("keydown", onInput, opts);
    window.addEventListener("touchstart", onInput, opts);

    const begin = () => {
      // Ordem do documento a partir da posição atual: o próximo bloco abaixo da tela primeiro.
      const all = [...document.querySelectorAll<HTMLElement>(".cv-auto")];
      const y = window.innerHeight;
      queue = [...all.filter((el) => el.getBoundingClientRect().top >= y), ...all.filter((el) => el.getBoundingClientRect().top < y)];
      schedule(QUIET_MS);
    };
    if (document.readyState === "complete") begin();
    else window.addEventListener("load", begin, { once: true });

    return () => {
      stopped = true;
      window.removeEventListener("load", markLoaded);
      window.removeEventListener("load", begin);
      window.removeEventListener("wheel", onInput, opts);
      window.removeEventListener("scroll", onInput, opts);
      window.removeEventListener("pointermove", onInput, opts);
      window.removeEventListener("pointerdown", onInput, opts);
      window.removeEventListener("keydown", onInput, opts);
      window.removeEventListener("touchstart", onInput, opts);
      window.clearTimeout(timer);
      cancelIdle(idle);
    };
  }, [pathname]);
  return null;
}
