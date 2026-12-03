"use client";

import { useEffect, useRef } from "react";
import { onScrollState } from "@/lib/scroll-state";

/*
 * Spotlight sutil no fundo que segue o mouse (só ponteiro fino, desktop).
 * Fica atrás do conteúdo (z-index -1; o fundo está no <html>).
 *
 * Desempenho: o brilho é um disco de 1120 px com o gradiente já pintado, movido
 * só por `transform` (composição pura). Nada de custom property no <html>: isso
 * recalculava o estilo da página inteira a cada movimento do mouse.
 * Com prefers-reduced-motion fica parado.
 *
 * Enquanto a página rola o brilho esmaece (e volta quando ela para): o ponteiro não
 * se mexe na rolagem, e um disco de 1120 px a menos para compor por quadro deixa a
 * GPU livre para a seção que entra.
 */
const R = 560;

export function CursorGlow() {
  const el = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!fine.matches) return;
    let frame = 0;
    let x = 0;
    let y = 0;
    let shown = false;

    function paint() {
      frame = 0;
      const node = el.current;
      if (!node) return;
      node.style.transform = `translate3d(${x - R}px, ${y - R}px, 0)`;
      if (!shown) {
        shown = true;
        node.style.opacity = "1";
      }
    }
    function onMove(e: PointerEvent) {
      if (reduced.matches) return;
      x = e.clientX;
      y = e.clientY;
      if (!frame) frame = requestAnimationFrame(paint);
    }
    window.addEventListener("pointermove", onMove, { passive: true });
    const wrap = el.current?.parentElement;
    const offScroll = onScrollState((scrolling) => {
      if (!wrap) return;
      wrap.style.transition = scrolling ? "opacity 0.18s linear" : "opacity 0.6s ease-out";
      wrap.style.opacity = scrolling ? "0" : "";
    });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      offScroll();
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div
        ref={el}
        className="absolute left-0 top-0 opacity-0 transition-opacity duration-700 will-change-transform"
        style={{
          width: R * 2,
          height: R * 2,
          background:
            "radial-gradient(closest-side, rgb(124 92 255 / 0.13), rgb(44 229 255 / 0.05) 40%, transparent 70%)",
        }}
      />
    </div>
  );
}
