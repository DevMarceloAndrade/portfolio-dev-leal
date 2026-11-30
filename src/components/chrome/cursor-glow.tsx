"use client";

import { useEffect, useRef } from "react";

/*
 * Spotlight sutil no fundo que segue o mouse (só ponteiro fino, desktop).
 * Fica atrás do conteúdo (z-index -1; o fundo está no <html>). Também publica
 * a posição do cursor em --cursor-x/--cursor-y no <html>, para outros
 * componentes reaproveitarem. Com prefers-reduced-motion fica parado.
 */
export function CursorGlow() {
  const el = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!fine.matches) return;
    const root = document.documentElement;
    let frame = 0;
    let x = 0;
    let y = 0;

    function paint() {
      frame = 0;
      root.style.setProperty("--cursor-x", `${x}px`);
      root.style.setProperty("--cursor-y", `${y}px`);
      if (el.current) el.current.style.opacity = "1";
    }
    function onMove(e: PointerEvent) {
      if (reduced.matches) return;
      x = e.clientX;
      y = e.clientY;
      if (!frame) frame = requestAnimationFrame(paint);
    }
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <div
      ref={el}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 opacity-0 transition-opacity duration-700"
      style={{
        background:
          "radial-gradient(560px circle at var(--cursor-x) var(--cursor-y), rgb(124 92 255 / 0.13), rgb(44 229 255 / 0.05) 40%, transparent 70%)",
      }}
    />
  );
}
