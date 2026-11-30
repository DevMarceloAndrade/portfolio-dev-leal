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

/**
 * Cartão com brilho e borda que seguem o cursor. Sem cursor (toque), fica
 * estático. Não define fundo, borda nem raio: passe pelas classes.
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
  const frame = useRef(0);

  function handleMove(e: PointerEvent<HTMLDivElement>) {
    onPointerMove?.(e);
    if (e.pointerType !== "mouse") return;
    const el = ref.current;
    if (!el) return;
    const x = e.clientX;
    const y = e.clientY;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${x - r.left}px`);
      el.style.setProperty("--my", `${y - r.top}px`);
      el.style.setProperty("--spot", "1");
    });
  }

  function handleLeave(e: PointerEvent<HTMLDivElement>) {
    onPointerLeave?.(e);
    cancelAnimationFrame(frame.current);
    ref.current?.style.setProperty("--spot", "0");
  }

  const vars = {
    ...(color ? { "--spot-color": color } : {}),
    ...(size ? { "--spot-size": `${size}px` } : {}),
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
      {children}
    </div>
  );
}
