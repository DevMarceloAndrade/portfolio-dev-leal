"use client";

import { LazyMotion } from "motion/react";
import type { ReactNode } from "react";

const loadFeatures = () => import("./motion-features").then((mod) => mod.default);

/**
 * Os componentes usam `m.*` (casca leve); o motor de animação chega num chunk
 * separado, depois da hidratação. Tira ~30 KB do JS inicial (caminho do LCP).
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <LazyMotion features={loadFeatures}>{children}</LazyMotion>;
}
