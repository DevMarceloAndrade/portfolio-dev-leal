"use client";

import { useInView } from "motion/react";
import { useRef, type ReactNode } from "react";

/** Acrescenta `playClass` quando o bloco entra na tela (dispara animações CSS pausadas). */
export function PlayInView({
  children,
  className,
  playClass,
  amount = 0.35,
}: {
  children: ReactNode;
  className?: string;
  playClass: string;
  amount?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount });
  return (
    <div ref={ref} className={[className, inView ? playClass : ""].filter(Boolean).join(" ")}>
      {children}
    </div>
  );
}
