"use client";

import { useEffect, useRef, useSyncExternalStore, type ReactNode, type RefObject } from "react";
import { usePrefersReducedMotion } from "@/components/fx";
import styles from "./trajectory.module.css";

const noop = () => () => {};
/** Linha presa à rolagem pelo CSS (scroll-driven, no compositor), quando o navegador sabe. */
const cssTimeline = () => typeof CSS !== "undefined" && CSS.supports("animation-timeline: view()");

/**
 * Lista da trajetória com a linha central que se desenha conforme a rolagem.
 * A linha fica atrás dos itens (posicionada pelo pai com `lineClassName`).
 * Com `animation-timeline: view()` a linha é CSS puro (sem estilo escrito pelo JS a
 * cada quadro); sem ele, um plano B leve: progresso pela rolagem, suavizado num rAF.
 */
export function TimelineTrack({
  children,
  className,
  lineClassName,
}: {
  children: ReactNode;
  className?: string;
  lineClassName: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const native = useSyncExternalStore(noop, cssTimeline, () => true);

  return (
    <div ref={ref} className={["relative", className].filter(Boolean).join(" ")}>
      <div aria-hidden="true" className={`${lineClassName} bg-border`} />
      {native ? (
        <div aria-hidden="true" className={`${lineClassName} ${styles.lineFill}`} />
      ) : (
        <SpringLine target={ref} lineClassName={lineClassName} />
      )}
      {children}
    </div>
  );
}

/**
 * Plano B (sem scroll-driven animations): progresso de "topo do bloco a 75% da tela" até
 * "fim do bloco a 55%", aproximado por um rAF só enquanto falta chegar ao alvo.
 */
function SpringLine({ target, lineClassName }: { target: RefObject<HTMLDivElement | null>; lineClassName: string }) {
  const reduced = usePrefersReducedMotion();
  const line = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = target.current;
    const el = line.current;
    if (!box || !el) return;
    if (reduced) {
      el.style.transform = "scaleY(1)";
      return;
    }
    let cur = 0;
    let goal = 0;
    let raf = 0;
    const measure = () => {
      const r = box.getBoundingClientRect();
      const vh = window.innerHeight;
      const start = r.top - vh * 0.75;
      const end = r.bottom - vh * 0.55;
      goal = Math.min(1, Math.max(0, -start / Math.max(1, end - start)));
    };
    const frame = () => {
      cur += (goal - cur) * 0.18;
      if (Math.abs(goal - cur) < 0.001) cur = goal;
      el.style.transform = `scaleY(${cur.toFixed(4)})`;
      raf = cur === goal ? 0 : requestAnimationFrame(frame);
    };
    const onScroll = () => {
      measure();
      if (!raf) raf = requestAnimationFrame(frame);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [target, reduced]);
  return (
    <div
      ref={line}
      aria-hidden="true"
      className={`${lineClassName} origin-top`}
      style={{ transform: "scaleY(0)", background: "rgb(163 169 199 / 0.65)" }}
    />
  );
}
