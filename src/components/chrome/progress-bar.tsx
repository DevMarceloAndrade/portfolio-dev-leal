"use client";

import { useEffect, useRef } from "react";
import styles from "./progress-bar.module.css";

/** Barra fina de progresso de leitura no topo, com o gradiente-assinatura. */
export function ProgressBar({ label }: { label: string }) {
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Barra pelo CSS (animation-timeline): só o aria-valuenow, ao fim de cada rolagem.
    if (CSS.supports?.("animation-timeline: scroll()")) {
      const el = bar.current;
      if (el) el.style.transform = "";
      let t = 0;
      const sync = () => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const pct = max > 0 ? Math.round(Math.min(1, Math.max(0, window.scrollY / max)) * 100) : 0;
        bar.current?.parentElement?.setAttribute("aria-valuenow", String(pct));
      };
      // Depois que a rolagem para (scrollend, ou 200 ms sem scroll): a leitura cai fora dos quadros dela.
      const onScroll = () => {
        window.clearTimeout(t);
        t = window.setTimeout(sync, 200);
      };
      window.addEventListener("scroll", onScroll, { passive: true });
      return () => {
        window.clearTimeout(t);
        window.removeEventListener("scroll", onScroll);
      };
    }
    let frame = 0;
    // Altura do documento em cache, vinda do próprio ResizeObserver (entry.borderBoxSize):
    // nenhuma leitura de geometria na rolagem nem no rAF. Ler scrollHeight, mesmo dentro do
    // callback, forçava ~15 ms de layout quando outra seção (content-visibility) mudava de
    // altura no mesmo quadro (entrada de #consulta).
    let docH = -1;
    let lastPct = -1;
    function update() {
      frame = 0;
      const el = bar.current;
      if (!el || docH < 0) return;
      const max = docH - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      el.style.transform = `scaleX(${p})`;
      const pct = Math.round(p * 100);
      if (pct !== lastPct) {
        lastPct = pct;
        el.parentElement?.setAttribute("aria-valuenow", String(pct));
      }
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver((entries) => {
            const box = entries[0]?.borderBoxSize?.[0];
            docH = box ? box.blockSize : entries[0].contentRect.height;
            schedule();
          })
        : null;
    // O <html> tem a altura do conteúdo: a primeira observação chega depois do primeiro layout.
    ro?.observe(document.documentElement);
    if (!ro) {
      docH = document.documentElement.scrollHeight;
      schedule();
    }
    const remeasure = schedule;
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", remeasure);
    return () => {
      cancelAnimationFrame(frame);
      ro?.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", remeasure);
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
        className={`${styles.fill} gradient-bg h-full origin-left shadow-glow-cyan`}
        style={{ transform: "scaleX(0)" }}
      />
    </div>
  );
}
