"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

type Idle = (cb: () => void) => number;

/**
 * Desktop: depois da carga, "aquece" as seções com `content-visibility: auto` (.cv-auto),
 * uma por vez, em momentos ociosos. Sem isso o navegador fazia estilo, layout e pintura de
 * uma seção inteira (2–5 mil px) no quadro em que ela chegava perto da tela, e a rolagem
 * engasgava justamente ao entrar em Trabalho, Consulta, Trajetória e Arquivo.
 *
 * A carga inicial não muda (o hero continua sendo a única coisa montada até aqui), e no
 * celular nada acontece: lá o content-visibility segue poupando a CPU.
 */
export function CvWarmup() {
  const pathname = usePathname();
  useEffect(() => {
    if (!window.matchMedia("(min-width: 1024px) and (pointer: fine)").matches) return;
    const ric: Idle =
      typeof window.requestIdleCallback === "function"
        ? (cb) => window.requestIdleCallback(cb, { timeout: 1500 })
        : (cb) => window.setTimeout(cb, 120);
    const cancel = (id: number) =>
      typeof window.cancelIdleCallback === "function" ? window.cancelIdleCallback(id) : window.clearTimeout(id);
    let idle = 0;
    let timer = 0;
    let stopped = false;
    const queue: HTMLElement[] = [];
    const next = () => {
      if (stopped) return;
      const el = queue.shift();
      if (!el) return;
      el.style.contentVisibility = "visible";
      // Uma seção por vez, com folga: o trabalho de cada uma cai num quadro só, longe do outro.
      timer = window.setTimeout(() => {
        idle = ric(next);
      }, 160);
    };
    const start = () => {
      queue.push(...document.querySelectorAll<HTMLElement>(".cv-auto"));
      idle = ric(next);
    };
    // Depois do boot e da primeira montagem do grafo do hero.
    const begin = () => {
      timer = window.setTimeout(start, 2500);
    };
    if (document.readyState === "complete") begin();
    else window.addEventListener("load", begin, { once: true });
    return () => {
      stopped = true;
      window.removeEventListener("load", begin);
      window.clearTimeout(timer);
      cancel(idle);
    };
  }, [pathname]);
  return null;
}
