"use client";

import { useEffect, useRef, type PointerEvent, type ReactNode } from "react";
import { useFinePointer, usePrefersReducedMotion } from "./use-reduced";

export interface MagneticProps {
  children: ReactNode;
  /** Quanto o elemento segue o cursor (0–1). */
  strength?: number;
  className?: string;
}

/* Mola amortecida (mesmos parâmetros de antes: rigidez 220, amortecimento 16, massa 0,4). */
const K = 220;
const C = 16;
const M = 0.4;

/**
 * Envolve um botão/link e o puxa levemente na direção do cursor. Desligado em
 * toque e com movimento reduzido. Renderiza um `span` inline-block.
 * A mola roda num rAF próprio e escreve só `transform` (sem biblioteca de animação).
 */
export function Magnetic({ children, strength = 0.3, className }: MagneticProps) {
  const fine = useFinePointer();
  const reduced = usePrefersReducedMotion();
  const active = fine && !reduced;
  const el = useRef<HTMLSpanElement>(null);
  const s = useRef({ tx: 0, ty: 0, x: 0, y: 0, vx: 0, vy: 0, raf: 0, last: 0 });

  useEffect(() => {
    const st = s.current;
    return () => cancelAnimationFrame(st.raf);
  }, []);

  function tick(now: number) {
    const st = s.current;
    const node = el.current;
    if (!node) return;
    // Passo limitado: uma aba em segundo plano não acumula um salto.
    const dt = Math.min(0.032, st.last ? (now - st.last) / 1000 : 1 / 60);
    st.last = now;
    const ax = (-K * (st.x - st.tx) - C * st.vx) / M;
    const ay = (-K * (st.y - st.ty) - C * st.vy) / M;
    st.vx += ax * dt;
    st.vy += ay * dt;
    st.x += st.vx * dt;
    st.y += st.vy * dt;
    const rest = Math.abs(st.x - st.tx) < 0.05 && Math.abs(st.y - st.ty) < 0.05 && Math.abs(st.vx) < 0.5 && Math.abs(st.vy) < 0.5;
    if (rest) {
      st.x = st.tx;
      st.y = st.ty;
      st.vx = st.vy = 0;
    }
    node.style.transform = st.x === 0 && st.y === 0 ? "" : `translate3d(${st.x.toFixed(2)}px, ${st.y.toFixed(2)}px, 0)`;
    st.raf = rest ? 0 : requestAnimationFrame(tick);
    if (rest) st.last = 0;
  }

  function target(x: number, y: number) {
    const st = s.current;
    st.tx = x;
    st.ty = y;
    if (!st.raf) st.raf = requestAnimationFrame(tick);
  }

  function move(e: PointerEvent<HTMLSpanElement>) {
    if (!active) return;
    const r = e.currentTarget.getBoundingClientRect();
    target((e.clientX - (r.left + r.width / 2)) * strength, (e.clientY - (r.top + r.height / 2)) * strength);
  }

  function leave() {
    target(0, 0);
  }

  return (
    <span ref={el} className={["inline-block", className].filter(Boolean).join(" ")} onPointerMove={move} onPointerLeave={leave}>
      {children}
    </span>
  );
}
