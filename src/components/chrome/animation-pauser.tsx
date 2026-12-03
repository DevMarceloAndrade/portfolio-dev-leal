"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Pausa as animações CSS infinitas das seções fora da tela: marca cada
 * <section>, <header> do <main>, <footer> e [data-pause-offscreen] com data-offscreen enquanto não
 * cruza a viewport (com folga de 10% da tela). O CSS global faz o resto
 * (animation-play-state: paused). Refaz a varredura a cada troca de rota.
 */
export function AnimationPauser() {
  const pathname = usePathname();
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) e.target.removeAttribute("data-offscreen");
          else e.target.setAttribute("data-offscreen", "");
        }
      },
      { rootMargin: "10% 0px 10% 0px" },
    );
    const scan = () => {
      // Só o nível mais alto: seções aninhadas herdam a pausa pelo seletor descendente.
      const els = document.querySelectorAll<HTMLElement>("main section, main header, footer, [data-pause-offscreen]");
      els.forEach((el) => {
        if (el.parentElement?.closest("[data-pause-root]")) return;
        el.setAttribute("data-pause-root", "");
        io.observe(el);
      });
    };
    scan();
    // Blocos que hidratam ou entram depois (dynamic import) também são vistos.
    const t = window.setTimeout(scan, 2500);
    return () => {
      window.clearTimeout(t);
      io.disconnect();
      document.querySelectorAll("[data-pause-root]").forEach((el) => {
        el.removeAttribute("data-pause-root");
        el.removeAttribute("data-offscreen");
      });
    };
  }, [pathname]);
  return null;
}
