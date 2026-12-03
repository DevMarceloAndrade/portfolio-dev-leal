"use client";

import { m, useScroll, useSpring } from "motion/react";
import { useRef, useSyncExternalStore, type ReactNode, type RefObject } from "react";
import { usePrefersReducedMotion } from "@/components/fx";
import styles from "./trajectory.module.css";

const noop = () => () => {};
/** Linha presa à rolagem pelo CSS (scroll-driven, no compositor), quando o navegador sabe. */
const cssTimeline = () => typeof CSS !== "undefined" && CSS.supports("animation-timeline: view()");

/**
 * Lista da trajetória com a linha central que se desenha conforme a rolagem.
 * A linha fica atrás dos itens (posicionada pelo pai com `lineClassName`).
 * Com `animation-timeline: view()` a linha é CSS puro (sem estilo escrito pelo JS a
 * cada quadro); o useSpring do motion fica só como plano B.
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

function SpringLine({ target, lineClassName }: { target: RefObject<HTMLDivElement | null>; lineClassName: string }) {
  const reduced = usePrefersReducedMotion();
  const { scrollYProgress } = useScroll({ target, offset: ["start 75%", "end 55%"] });
  const scaleY = useSpring(scrollYProgress, { stiffness: 120, damping: 24, mass: 0.4 });
  return (
    <m.div
      aria-hidden="true"
      className={`${lineClassName} origin-top`}
      style={{ scaleY: reduced ? 1 : scaleY, background: "rgb(163 169 199 / 0.65)" }}
    />
  );
}
