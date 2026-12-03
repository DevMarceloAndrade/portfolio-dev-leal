"use client";

import type { CSSProperties, HTMLAttributes, PointerEvent, ReactNode } from "react";
import { useRef } from "react";
import styles from "./spotlight-card.module.css";

export interface SpotlightCardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  /** Cor do brilho (CSS). Padrão: violeta. */
  color?: string;
  /** Diâmetro do brilho em px. */
  size?: number;
}

const DEFAULT_SIZE = 420;

/**
 * Cartão com brilho e borda que seguem o cursor. Sem cursor (toque), fica
 * estático. Não define fundo, borda nem raio: passe pelas classes.
 *
 * Desempenho: os dois brilhos são discos com o gradiente já pintado, movidos só
 * por `transform` (composição). Nada de custom property por movimento, que
 * recalculava o estilo do cartão inteiro e repintava os dois gradientes.
 */
export function SpotlightCard({
  children,
  color,
  size,
  className,
  style,
  onPointerMove,
  onPointerLeave,
  ...rest
}: SpotlightCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const glow = useRef<HTMLSpanElement>(null);
  const ring = useRef<HTMLSpanElement>(null);
  const frame = useRef(0);
  const on = useRef(false);
  const r = size ?? DEFAULT_SIZE;
  const rr = r * 0.7;

  function handleMove(e: PointerEvent<HTMLDivElement>) {
    onPointerMove?.(e);
    if (e.pointerType !== "mouse") return;
    const el = ref.current;
    if (!el) return;
    const x = e.clientX;
    const y = e.clientY;
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      const b = el.getBoundingClientRect();
      // Os discos partem do centro do cartão (CSS): o deslocamento é relativo a ele.
      const dx = x - b.left - b.width / 2;
      const dy = y - b.top - b.height / 2;
      const t = `translate3d(calc(${dx}px - 50%), calc(${dy}px - 50%), 0)`;
      if (glow.current) glow.current.style.transform = t;
      if (ring.current) ring.current.style.transform = t;
      if (!on.current) {
        on.current = true;
        el.setAttribute("data-spot", "");
      }
    });
  }

  function handleLeave(e: PointerEvent<HTMLDivElement>) {
    onPointerLeave?.(e);
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    on.current = false;
    ref.current?.removeAttribute("data-spot");
  }

  const vars = {
    ...(color ? { "--spot-color": color } : {}),
    ...style,
  } as CSSProperties;

  return (
    <div
      ref={ref}
      className={[styles.card, className].filter(Boolean).join(" ")}
      style={vars}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      {...rest}
    >
      <span className={styles.glow} aria-hidden="true">
        <span ref={glow} className={styles.glowDot} style={{ width: r * 2, height: r * 2 }} />
      </span>
      <span className={styles.ring} aria-hidden="true">
        <span ref={ring} className={styles.ringDot} style={{ width: rr * 2, height: rr * 2 }} />
      </span>
      {children}
    </div>
  );
}
