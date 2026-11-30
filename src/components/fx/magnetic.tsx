"use client";

import { motion, useMotionValue, useSpring } from "motion/react";
import type { PointerEvent, ReactNode } from "react";
import { useFinePointer, usePrefersReducedMotion } from "./use-reduced";

export interface MagneticProps {
  children: ReactNode;
  /** Quanto o elemento segue o cursor (0–1). */
  strength?: number;
  className?: string;
}

/**
 * Envolve um botão/link e o puxa levemente na direção do cursor. Desligado em
 * toque e com movimento reduzido. Renderiza um `span` inline-block.
 */
export function Magnetic({ children, strength = 0.3, className }: MagneticProps) {
  const fine = useFinePointer();
  const reduced = usePrefersReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 220, damping: 16, mass: 0.4 });
  const sy = useSpring(y, { stiffness: 220, damping: 16, mass: 0.4 });
  const active = fine && !reduced;

  function move(e: PointerEvent<HTMLSpanElement>) {
    if (!active) return;
    const r = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - (r.left + r.width / 2)) * strength);
    y.set((e.clientY - (r.top + r.height / 2)) * strength);
  }

  function leave() {
    x.set(0);
    y.set(0);
  }

  return (
    <motion.span
      className={["inline-block", className].filter(Boolean).join(" ")}
      style={{ x: sx, y: sy }}
      onPointerMove={move}
      onPointerLeave={leave}
    >
      {children}
    </motion.span>
  );
}
