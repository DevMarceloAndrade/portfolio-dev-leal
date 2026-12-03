"use client";

import { useEffect } from "react";
import { isScrolling, onScrollState } from "@/lib/scroll-state";

/** Animações CSS infinitas (pulsos, bordas em pan, cursores) que estão rodando agora. */
function runningInfinite(list: Animation[]): Animation[] {
  return list.filter((a) => {
    if (a.playState !== "running" || !(a instanceof CSSAnimation)) return false;
    return a.effect?.getTiming().iterations === Infinity;
  });
}

/**
 * Enquanto a página rola, as animações CSS infinitas (pulsos, bordas em pan, cursores)
 * seguram o quadro e voltam ~180 ms depois que ela para. Cada uma é barata sozinha, mas
 * juntas faziam o compositor redesenhar camadas grandes a cada quadro da rolagem, bem
 * quando a GPU precisa rasterizar a seção que entra. Entradas de uma vez só (iterações
 * finitas) não são tocadas, e o que estava pausado fora da tela continua pausado.
 *
 * Seções que entram na tela no meio da rolagem (o AnimationPauser tira o data-offscreen
 * delas) também ficam seguras até a rolagem parar: antes, os pulsos do diagrama voltavam
 * a rodar justo no trecho em que a seção dele chegava.
 */
export function ScrollCalm() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const held = new Set<Animation>();
    const hold = (list: Animation[]) => {
      for (const a of runningInfinite(list)) {
        a.pause();
        held.add(a);
      }
    };
    // Um quadro depois de a seção perder o data-offscreen, o CSS já soltou as animações dela.
    let raf = 0;
    const pending = new Set<Element>();
    // Seguras por JS que estavam fora da tela quando a rolagem parou: pause() ignora o
    // animation-play-state dali em diante, então voltam por play() quando a seção reaparece.
    const deferred = new Set<Animation>();
    const mo = new MutationObserver((records) => {
      const scrolling = isScrolling();
      for (const r of records) {
        const el = r.target as Element;
        if (el.hasAttribute("data-offscreen")) continue;
        if (scrolling) pending.add(el);
        else
          for (const a of deferred) {
            const t = (a.effect as KeyframeEffect | null)?.target;
            if (t instanceof Element && el.contains(t) && !t.closest("[data-offscreen]")) {
              a.play();
              deferred.delete(a);
            }
          }
      }
      if (pending.size && !raf)
        raf = requestAnimationFrame(() => {
          raf = 0;
          if (isScrolling())
            pending.forEach((el) => {
              hold(el.getAnimations({ subtree: true }));
              // As que voltam com a seção ficam com o lote da rolagem.
              for (const a of deferred) {
                const t = (a.effect as KeyframeEffect | null)?.target;
                if (t instanceof Element && el.contains(t)) {
                  deferred.delete(a);
                  held.add(a);
                }
              }
            });
          pending.clear();
        });
    });
    mo.observe(document.body, { attributes: true, attributeFilter: ["data-offscreen"], subtree: true });
    const off = onScrollState((scrolling) => {
      if (scrolling) {
        hold(document.getAnimations());
        return;
      }
      for (const a of held) {
        const t = (a.effect as KeyframeEffect | null)?.target;
        // Saiu da tela durante a rolagem: fica parada até a seção voltar (ver deferred).
        if (t instanceof Element && t.closest("[data-offscreen]")) {
          deferred.add(a);
          continue;
        }
        a.play();
      }
      held.clear();
    });
    return () => {
      cancelAnimationFrame(raf);
      mo.disconnect();
      off();
    };
  }, []);
  return null;
}
