"use client";

import { useEffect, useState, type RefObject } from "react";

export interface InViewOptions {
  /** Fica true na primeira entrada e não volta. */
  once?: boolean;
  /** Fração visível para contar como "na tela" (0–1). */
  amount?: number;
  /** rootMargin do IntersectionObserver (ex.: "0px 0px -12% 0px"). */
  margin?: string;
}

/**
 * true enquanto `ref` está na tela (ou desde a primeira vez, com `once`). Um
 * IntersectionObserver por elemento, sem biblioteca de animação: substitui o `useInView`
 * do motion, que levava ~45 KB de JS ao carregamento inicial de todas as páginas.
 */
export function useInView(ref: RefObject<Element | null>, { once = false, amount = 0, margin }: InViewOptions = {}): boolean {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        if (entry.isIntersecting) {
          setInView(true);
          if (once) io.disconnect();
        } else if (!once) {
          setInView(false);
        }
      },
      { threshold: amount, rootMargin: margin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, once, amount, margin]);
  return inView;
}
