"use client";

import { useEffect, useRef } from "react";

/** Barra fina de progresso de leitura no topo, com o gradiente-assinatura. */
export function ProgressBar({ label }: { label: string }) {
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let frame = 0;
    function update() {
      frame = 0;
      const el = bar.current;
      if (!el) return;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      el.style.transform = `scaleX(${p})`;
      el.parentElement?.setAttribute("aria-valuenow", String(Math.round(p * 100)));
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    // Fora da hidratação: a leitura de scrollHeight forçava layout síncrono.
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={0}
      className="pointer-events-none fixed inset-x-0 top-0 z-[50] h-[3px]"
    >
      <div
        ref={bar}
        className="gradient-bg h-full origin-left shadow-glow-cyan"
        style={{ transform: "scaleX(0)" }}
      />
    </div>
  );
}
