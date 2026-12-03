"use client";

import { useInView } from "./use-in-view";
import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "./use-reduced";

export interface CounterProps {
  /** Valor final. */
  to: number;
  from?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  /** Locale para separadores ("pt-BR" usa vírgula decimal). */
  locale?: string;
  duration?: number;
  className?: string;
  /**
   * Texto final exato (ex.: o valor já formatado do dicionário). Aparece no
   * HTML do servidor e ao fim da contagem, garantindo fidelidade ao conteúdo.
   */
  display?: string;
}

function format(n: number, decimals: number, locale: string) {
  return n.toLocaleString(locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/**
 * Número que conta até `to` quando entra na tela. O HTML do servidor já traz o
 * valor final (SEO, sem JS, movimento reduzido).
 */
export function Counter({
  to,
  from,
  decimals = 0,
  prefix = "",
  suffix = "",
  locale = "pt-BR",
  duration = 0.8,
  className,
  display,
}: CounterProps) {
  const ref = useRef<HTMLSpanElement>(null);
  // Dispara cedo (60% visível, margem negativa embaixo): quando o número chega
  // ao centro da tela, já está no valor final.
  const inView = useInView(ref, { once: true, amount: 0.6, margin: "0px 0px -12% 0px" });
  const reduced = usePrefersReducedMotion();
  const finalText = display ?? `${prefix}${format(to, decimals, locale)}${suffix}`;

  useEffect(() => {
    const el = ref.current;
    if (!el || !inView || reduced) return;
    // Começa perto do fim (80%), não do zero: nenhum print pega um número muito errado.
    const start = from ?? to * 0.8;
    // rAF próprio (sem o animate do motion, que pesava no JS inicial). Curva out-expo-ish.
    const ms = duration * 1000;
    const t0 = performance.now();
    let raf = 0;
    // Algarismos tabulares só durante a contagem (o número não dança); em repouso, os
    // proporcionais da fonte (na display, o "1" tabular vira um traço largo com bandeira).
    el.style.fontVariantNumeric = "tabular-nums";
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / ms);
      const p = 1 - Math.pow(1 - t, 4);
      // Nos últimos 10% já mostra o valor exato.
      el.textContent = p >= 0.9 ? finalText : `${prefix}${format(start + (to - start) * p, decimals, locale)}${suffix}`;
      if (t < 1) raf = requestAnimationFrame(tick);
      else {
        el.textContent = finalText;
        el.style.fontVariantNumeric = "";
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      el.textContent = finalText;
      el.style.fontVariantNumeric = "";
    };
  }, [inView, reduced, from, to, decimals, prefix, suffix, locale, duration, finalText]);

  return (
    <span className={className}>
      <span className="sr-only">{finalText}</span>
      <span ref={ref} aria-hidden="true">
        {finalText}
      </span>
    </span>
  );
}
