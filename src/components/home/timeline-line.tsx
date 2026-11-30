"use client";

import { motion, useScroll, useSpring } from "motion/react";
import { useRef, type ReactNode } from "react";
import { usePrefersReducedMotion } from "@/components/fx";

/**
 * Lista da trajetória com a linha central que se desenha conforme a rolagem.
 * A linha fica atrás dos itens (posicionada pelo pai com `lineClassName`).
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
  const reduced = usePrefersReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 75%", "end 55%"] });
  const scaleY = useSpring(scrollYProgress, { stiffness: 120, damping: 24, mass: 0.4 });

  return (
    <div ref={ref} className={["relative", className].filter(Boolean).join(" ")}>
      <div aria-hidden="true" className={`${lineClassName} bg-border`} />
      <motion.div
        aria-hidden="true"
        className={`${lineClassName} origin-top`}
        style={{
          scaleY: reduced ? 1 : scaleY,
          background: "linear-gradient(180deg, var(--violet), var(--cyan) 55%, var(--lime))",
          boxShadow: "0 0 14px rgb(44 229 255 / 0.6)",
        }}
      />
      {children}
    </div>
  );
}
